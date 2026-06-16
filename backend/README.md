# MovieLens Backend

A FastAPI-based REST API for managing movies, ratings, and tags using SQLite.

## Prerequisites

- Python 3.8 or higher
- pip (Python package manager)

## Installation

1. **Navigate to the project:**

   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

## Setup Database

Before running the server for the first time, initialize the database:

```bash
cd database
python3 setup_database.py
cd ..
```

This will create `database/movies.db` with the MovieLens data (movies, ratings, and tags).

## Running the Server

Start the development server:

```bash
python3 main.py
```

The API will be available at: `http://127.0.0.1:3000`

The server will auto-reload on code changes.

## API Endpoints

All endpoints are prefixed with `/movielens/api`

### Movies

- `GET /movies?search=<term>` - Search for movies
- `POST /movies` - Add a new movie

### Ratings

- `GET /ratings/<movieId>` - Get all ratings for a movie

### Recommendations

- `POST /recommendations` - Get personalized movie recommendations

The recommendation engine uses **Pearson correlation** to find similar users and predict ratings for unwatched movies.

## CORS Configuration

The backend allows requests from:

- `http://127.0.0.1:5500`
- `http://localhost:5500`

Update the `origins` list in `main.py` if you need to add more frontend URLs.

## Project Structure

```
backend/
├── main.py              # FastAPI application and API endpoints
├── requirements.txt     # Python dependencies
├── database/
│   ├── setup_database.py  # Database initialization script
│   ├── movies.db          # SQLite database (created by setup_database.py)
│   └── data/
│       ├── movies.csv     # Movie data
│       ├── ratings.csv    # Rating data
│       └── tags.csv       # Tag data
└── README.md            # This file
```

## Notes

- The database is SQLite, stored in `database/movies.db`
- Ensure the frontend is running on port 5500 for CORS requests to work
