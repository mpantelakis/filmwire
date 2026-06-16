from typing_extensions import Annotated
from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session
from pydantic import BaseModel
from typing import List
from fastapi.middleware.cors import CORSMiddleware
import math
from collections import defaultdict

sqlite_file_name = "./database/movies.db"
sqlite_url = f"sqlite:///{sqlite_file_name}"

connect_args = {"check_same_thread": False}
engine = create_engine(sqlite_url, connect_args=connect_args)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

app = FastAPI()

origins = ["http://127.0.0.1:5500", "http://localhost:5500"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_session():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


SessionDep = Annotated[Session, Depends(get_session)]

baseURL = "/movielens/api"


class MovieCreate(BaseModel):
    title: str
    genres: str


class UserRating(BaseModel):
    movieId: int
    rating: float


class RecommendationRequest(BaseModel):
    ratings: List[UserRating]


# ----------


class TagRequest(BaseModel):
    search: str


# ----------


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    origin = request.headers.get("origin")
    headers = {}
    if origin in origins:
        headers["Access-Control-Allow-Origin"] = origin

    return JSONResponse(
        status_code=500,
        content={
            "message": "An unexpected error occurred on the server. Please try again later.",
        },
        headers=headers,
    )


@app.get(baseURL + "/")
def read_root():
    return {"message": "MovieLens API is running!"}


@app.get(baseURL + "/movies")
def search_movies(session: SessionDep, search: str):

    query = text("SELECT movieId, title, genres FROM movies WHERE title LIKE :search")
    result = session.execute(query, {"search": f"%{search}%"}).mappings().all()

    if not result:
        return {"status": "success", "movies": []}

    return {"status": "success", "movies": [dict(row) for row in result]}


@app.get(baseURL + "/ratings/{movieId}")
def get_ratings(session: SessionDep, movieId: int):
    query = text("SELECT rating FROM ratings WHERE movieId = :movieId")
    result = session.execute(query, {"movieId": movieId}).mappings().all()

    if not result:
        raise HTTPException(
            status_code=404, detail="No Ratings found for the specified movieId"
        )

    return {"status": "success", "ratings": [dict(row) for row in result]}


@app.post(baseURL + "/movies")
def add_movie(movie: MovieCreate, session: SessionDep):

    query = text("INSERT INTO movies (title, genres) " "VALUES (:title, :genres)")

    session.execute(query, {"title": movie.title, "genres": movie.genres})
    movie_id = session.execute(text("SELECT last_insert_rowid()")).scalar_one()
    session.commit()

    return {"status": "success", "movieId": movie_id}


@app.post(baseURL + "/recommendations")
def get_recommendations(request: RecommendationRequest, session: SessionDep):

    user_u_ratings = {item.movieId: item.rating for item in request.ratings}
    if not user_u_ratings:
        raise HTTPException(
            status_code=400,
            detail="Not enough personal ratings to make recommendations.",
        )

    u_movie_ids = list(user_u_ratings.keys())
    avg_r_u = sum(user_u_ratings.values()) / len(user_u_ratings)

    placeholders = ", ".join([":id_" + str(i) for i in range(len(u_movie_ids))])
    co_rated_movies_query = text(f"""
        SELECT userId, movieId, rating
        FROM ratings
        WHERE movieId IN ({placeholders})
    """)

    params = {"id_" + str(i): movie_id for i, movie_id in enumerate(u_movie_ids)}

    co_rated_movies = (
        session.execute(
            co_rated_movies_query,
            params,
        )
        .mappings()
        .all()
    )

    ratings_per_user = defaultdict(dict)
    for row in co_rated_movies:
        userId = row["userId"]
        movieId = row["movieId"]
        rating = row["rating"]
        ratings_per_user[userId][movieId] = rating

    avg_rating_per_user = {
        userId: sum(ratings.values()) / len(ratings)
        for userId, ratings in ratings_per_user.items()
    }

    similarities = {}
    for userId, ratings in ratings_per_user.items():
        common_movies = set(ratings.keys()) & set(user_u_ratings.keys())
        if not common_movies:
            continue

        numerator = sum(
            (ratings[movieId] - avg_rating_per_user[userId])
            * (user_u_ratings[movieId] - avg_r_u)
            for movieId in common_movies
        )
        denominator = math.sqrt(
            sum(
                (ratings[movieId] - avg_rating_per_user[userId]) ** 2
                for movieId in common_movies
            )
        ) * math.sqrt(
            sum((user_u_ratings[movieId] - avg_r_u) ** 2 for movieId in common_movies)
        )

        if denominator > 0:
            similarities[userId] = numerator / denominator
        else:
            similarities[userId] = 0.0

    # Select top-K most similar users (K=10)
    sorted_similarities = sorted(
        [item for item in similarities.items() if item[1] > 0],
        key=lambda x: x[1],
        reverse=True,
    )[:10]

    if not sorted_similarities:
        raise HTTPException(
            status_code=404,
            detail="Not enough personal ratings to make recommendations.",
        )

    # Find the most similar users IDs
    most_similar_users = list(dict(sorted_similarities).keys())

    most_similar_users_placeholders = ", ".join(
        [f":v_{i}" for i in range(len(most_similar_users))]
    )
    candidate_movies_query = text(f"""
        SELECT userId, movieId, rating
        FROM ratings
        WHERE userId IN ({most_similar_users_placeholders})
          AND movieId NOT IN ({placeholders})
    """)

    candidate_params = {f"v_{i}": uid for i, uid in enumerate(most_similar_users)}
    candidate_params.update(params)
    candidate_movies = (
        session.execute(candidate_movies_query, candidate_params).mappings().all()
    )

    # Dictionary mapping: { similarity_score } for easy neighbor score lookups
    neighbor_sim_map = dict(sorted_similarities)

    # Group candidate ratings by movie, tracking WHO left the rating:
    # Structure: { movieId: [ (userId, rating), (userId, rating) ] }
    movie_voter_records = defaultdict(list)
    for row in candidate_movies:
        movie_voter_records[row["movieId"]].append((row["userId"], row["rating"]))

    predicted_ratings = {}

    # Run the Pearson prediction equation across every individual unique candidate movie
    for movie_id, ratings_list in movie_voter_records.items():
        numerator_sum = 0.0
        denominator_sum = 0.0

        for user_v_id, r_vi in ratings_list:
            sim_u_v = neighbor_sim_map[user_v_id]
            r_bar_v = avg_rating_per_user[user_v_id]

            # sim(u, v) * (rv,i - r̄v)
            numerator_sum += sim_u_v * (r_vi - r_bar_v)
            # |sim(u, v)|
            denominator_sum += abs(sim_u_v)

        # Guard against zero-division errors if similarity cancels out
        if denominator_sum > 0:
            predicted_ratings[movie_id] = avg_r_u + (numerator_sum / denominator_sum)

    # Sort candidate entries descending based on their final computed score values
    top_movie_predictions = sorted(
        predicted_ratings.items(), key=lambda x: x[1], reverse=True
    )[:20]

    if not top_movie_predictions:
        return {"status": "success", "recommendations": []}

    recommended_ids = [item[0] for item in top_movie_predictions]
    prediction_lookup = dict(top_movie_predictions)

    movie_details_placeholders = ", ".join(
        [f":m_{i}" for i in range(len(recommended_ids))]
    )
    movies_metadata_query = text(f"""
        SELECT movieId, title, genres 
        FROM movies 
        WHERE movieId IN ({movie_details_placeholders})
    """)
    movie_metadata_params = {f"m_{i}": mid for i, mid in enumerate(recommended_ids)}
    movie_metadata_rows = (
        session.execute(movies_metadata_query, movie_metadata_params).mappings().all()
    )

    recommendations_payload = []
    for row in movie_metadata_rows:
        m_id = row["movieId"]
        recommendations_payload.append(
            {
                "movieId": m_id,
                "title": row["title"],
                "genres": row["genres"],
                "predictedRating": round(prediction_lookup[m_id], 2),
            }
        )

    # Sort final records list explicitly so the absolute highest-rated movie sits at index 0
    recommendations_payload.sort(key=lambda x: x["predictedRating"], reverse=True)

    return {"status": "success", "recommendations": recommendations_payload}


# ----------


@app.post(baseURL + "/tags/movies")
def get_movies_by_tag(request: TagRequest, session: SessionDep):
    keyword = request.search.strip()
    if not keyword:
        raise HTTPException(
            status_code=400,
            detail="No tag provided for filtering movies.",
        )
    if len(keyword) < 5:
        sql_query = text("""
            SELECT m.movieId, m.title, m.genres, t.tag AS matchingTag
            FROM tags t
            JOIN movies m ON t.movieId = m.movieId
            WHERE LOWER(t.tag) = LOWER(:keyword)
        """)
        bind_params = {"keyword": keyword}
    else:
        prefix = keyword[:5].lower()
        sql_query = text("""
            SELECT m.movieId, m.title, m.genres, t.tag AS matchingTag
            FROM tags t
            JOIN movies m ON t.movieId = m.movieId
            WHERE LOWER(t.tag) LIKE :prefix
        """)
        bind_params = {"prefix": f"{prefix}%"}

    result = session.execute(sql_query, bind_params).mappings().all()

    if not result:
        return {"status": "success", "movies": []}

    return {"status": "success", "movies": [dict(row) for row in result]}


# ----------

if __name__ == "__main__":
    import uvicorn

    print("Starting the MovieLens API Server...")
    uvicorn.run("main:app", host="127.0.0.1", port=3000, reload=True)
