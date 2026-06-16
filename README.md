# FilmWire

FilmWire is a simple full-stack movie discovery application built with vanilla JavaScript and FastAPI. Powered by an SQLite database, the platform allows users to browse the catalog, manage movie records, submit ratings, and receive personalized movie recommendations based on community data.

![FilmWire Application Screenshot](frontend/app-preview.png)

## Features

- **Movie Recommendations**: Rate movies to get a personalized list of up to 20 movie suggestions.
- **Two Ways to Search**:
  - Search for movies by typing in their title.
  - Search for movies using community tags.
- **Star Ratings**: Rate movies on a 5-star scale and see the average score from other users.
- **Add New Movies**: Fill out a quick form to add new movie titles, release years, and genres to the system.
- **Easy Browsing**: View the movie collection in a clean table that lets you click through page by page.

## Project Structure

```
movielens/
├── frontend/              # Web UI (HTML, CSS, JavaScript)
│   ├── index.html        # Main page
│   ├── index.css         # Styling
│   ├── index.js          # Frontend logic
│   └── README.md         # Frontend documentation
├── backend/              # FastAPI REST API
│   ├── main.py          # API endpoints
│   ├── requirements.txt  # Python dependencies
│   ├── database/
│   │   ├── setup_database.py  # Database initialization
│   │   └── data/              # CSV data files
│   └── README.md         # Backend documentation
└── README.md            # This file
```

## Quick Start

### Prerequisites

- Python 3.8+
- Node.js / npm (optional, for advanced frontend tooling)

### 1. Create a virtual environment (recommended):

```bash
python3 -m venv .venv
source .venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 2. Setup Backend

For detailed backend setup instructions, see [backend/README.md](backend/README.md)

The API is configured to run on `http://127.0.0.1:3000`.

### 3. Setup Frontend

In a new terminal:

```bash
cd frontend
python3 -m http.server 5500 --bind localhost
```

The frontend will be available at `http://localhost:5500`

### 3. Open in Browser

Navigate to `http://localhost:5500` and start using the app!

## Technology Stack

### Frontend

- HTML5
- CSS3 (custom styling)
- Vanilla JavaScript (ES6+)
- Font Awesome icons

### Backend

- **Framework**: FastAPI
- **Database**: SQLite
- **ORM**: SQLAlchemy
- **Validation**: Pydantic
- **Server**: Uvicorn

## API Documentation

The backend provides REST endpoints for:

- Movie search and management
- User ratings
- Movie recommendations

For detailed API documentation, see [backend/README.md](backend/README.md)

## Data Source

The application uses the [MovieLens](https://grouplens.org/datasets/movielens/latest/) dataset with:

- **Movies**: Movie titles and genres
- **Ratings**: User ratings (1-5 stars)
- **Tags**: Community-generated tags for movies

## Recommendation Algorithm

The recommendation system uses **Pearson correlation** to:

1. Find users with similar rating patterns
2. Identify highly-rated movies from similar users
3. Predict ratings for unwatched movies
4. Return the top 20 recommendations

## Configuration

### CORS Settings

The backend allows requests from:

- `http://127.0.0.1:5500`
- `http://localhost:5500`

Update `origins` in `backend/main.py` to add more frontend URLs.

### Database

The SQLite database is stored at `backend/database/movies.db` and initialized from CSV files in `backend/database/data/`

## Troubleshooting

### Frontend not connecting to API

- Ensure backend is running on port 3000
- Check browser Console (F12) for CORS errors
- Verify CORS origins in `backend/main.py`

### Database not found

- Run `python3 database/setup_database.py` from the `backend` directory
- Ensure CSV files exist in `backend/database/data/`

### Port already in use

- Change port numbers in the startup commands
- Or find and stop the process using the port:
  - Linux/Mac: `lsof -i :5500` or `lsof -i :3000`
  - Windows: `netstat -ano | findstr :5500`

> Note: The frontend is expected to run on port `5500` and the backend API on port `3000` by default. CORS is configured in `backend/main.py` for `http://127.0.0.1:5500` and `http://localhost:5500`.
