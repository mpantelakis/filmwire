import sqlite3
import pandas as pd

conn = sqlite3.connect("./movies.db")
cursor = conn.cursor()

cursor.execute("DROP TABLE IF EXISTS ratings")
cursor.execute("DROP TABLE IF EXISTS tags")
cursor.execute("DROP TABLE IF EXISTS movies")
cursor.execute("DROP TABLE IF EXISTS users")

cursor.execute("""
    CREATE TABLE users (
        userId INTEGER PRIMARY KEY
    )
""")

cursor.execute("""
    CREATE TABLE movies (
        movieId INTEGER PRIMARY KEY,
        title TEXT NOT NULL,
        genres TEXT
    )
""")

cursor.execute("""
    CREATE TABLE ratings (
        userId INTEGER NOT NULL,
        movieId INTEGER NOT NULL,
        rating REAL NOT NULL,
        timestamp INTEGER,
        PRIMARY KEY (userId, movieId),
        FOREIGN KEY (userId) REFERENCES users(userId),
        FOREIGN KEY (movieId) REFERENCES movies(movieId)
    )
""")

cursor.execute("""
    CREATE TABLE tags (
        userId INTEGER NOT NULL,
        movieId INTEGER NOT NULL,
        tag TEXT NOT NULL,
        timestamp INTEGER,
        PRIMARY KEY (userId, movieId, tag),
        FOREIGN KEY (userId) REFERENCES users(userId),
        FOREIGN KEY (movieId) REFERENCES movies(movieId)
    )
""")

print("Tables created successfully with primary and foreign keys.\n")

# Load data from CSV files
print("Loading data from CSV files...")
movies_df = pd.read_csv("./data/movies.csv")
tags_df = pd.read_csv("./data/tags.csv")
ratings_df = pd.read_csv("./data/ratings.csv")

# Insert movies
movies_df.to_sql("movies", conn, if_exists="append", index=False)
print(f"✓ Inserted {len(movies_df)} movies")

# Extract unique users from ratings and tags
unique_users = pd.concat([
    ratings_df[['userId']], 
    tags_df[['userId']]
]).drop_duplicates().reset_index(drop=True)

# Insert users
unique_users.to_sql("users", conn, if_exists="append", index=False)
print(f"✓ Inserted {len(unique_users)} users")

# Insert ratings
ratings_df.to_sql("ratings", conn, if_exists="append", index=False)
print(f"✓ Inserted {len(ratings_df)} ratings")

# Insert tags
tags_df.to_sql("tags", conn, if_exists="append", index=False)
print(f"✓ Inserted {len(tags_df)} tags")

print("\nDatabase summary:")
cursor.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;")
tables = cursor.fetchall()

for table in tables:
    table_name = table[0]
    cursor.execute(f"SELECT COUNT(*) FROM {table_name}")
    row_count = cursor.fetchone()[0]
    print(f" - {table_name}: {row_count} rows")

conn.commit()
conn.close()
print("\nDatabase setup completed successfully!")
