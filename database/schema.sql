-- MovieDatabase - referencyjny schemat SQL (SQLite-kompatybilny, zgodny z Prisma model)
-- UWAGA: Źródłem prawdy migracji w tym projekcie jest database/prisma/schema.prisma.
-- Ten plik służy jako czytelny eksport/referencja.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS User (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  passwordHash TEXT NOT NULL,
  displayName TEXT,
  role TEXT NOT NULL DEFAULT 'member',
  isActive INTEGER NOT NULL DEFAULT 1,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  lastLoginAt DATETIME
);

CREATE TABLE IF NOT EXISTS Session (
  id TEXT PRIMARY KEY,
  userId INTEGER NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  expiresAt DATETIME NOT NULL,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_session_userId ON Session(userId);

CREATE TABLE IF NOT EXISTS Genre (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tmdbId INTEGER UNIQUE,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS Movie (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tmdbId INTEGER UNIQUE,
  imdbId TEXT UNIQUE,
  title TEXT NOT NULL,
  originalTitle TEXT,
  originalLanguage TEXT,
  overview TEXT,
  tagline TEXT,
  releaseDate TEXT,
  releaseYear INTEGER,
  runtimeMinutes INTEGER,
  status TEXT NOT NULL DEFAULT 'Released',
  posterPath TEXT,
  backdropPath TEXT,
  tmdbRating REAL,
  tmdbVoteCount INTEGER,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_movie_title ON Movie(title);
CREATE INDEX IF NOT EXISTS idx_movie_releaseYear ON Movie(releaseYear);

CREATE TABLE IF NOT EXISTS MovieGenre (
  movieId INTEGER NOT NULL REFERENCES Movie(id) ON DELETE CASCADE,
  genreId INTEGER NOT NULL REFERENCES Genre(id) ON DELETE CASCADE,
  PRIMARY KEY (movieId, genreId)
);
CREATE INDEX IF NOT EXISTS idx_moviegenre_genreId ON MovieGenre(genreId);

CREATE TABLE IF NOT EXISTS Person (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tmdbId INTEGER UNIQUE,
  name TEXT NOT NULL,
  profilePath TEXT
);

CREATE TABLE IF NOT EXISTS MovieCast (
  movieId INTEGER NOT NULL REFERENCES Movie(id) ON DELETE CASCADE,
  personId INTEGER NOT NULL REFERENCES Person(id) ON DELETE CASCADE,
  characterName TEXT,
  castOrder INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (movieId, personId)
);
CREATE INDEX IF NOT EXISTS idx_moviecast_personId ON MovieCast(personId);

CREATE TABLE IF NOT EXISTS MovieCrew (
  movieId INTEGER NOT NULL REFERENCES Movie(id) ON DELETE CASCADE,
  personId INTEGER NOT NULL REFERENCES Person(id) ON DELETE CASCADE,
  department TEXT NOT NULL,
  job TEXT NOT NULL,
  PRIMARY KEY (movieId, personId, department, job)
);
CREATE INDEX IF NOT EXISTS idx_moviecrew_personId ON MovieCrew(personId);

CREATE TABLE IF NOT EXISTS Rating (
  userId INTEGER NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  movieId INTEGER NOT NULL REFERENCES Movie(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score >= 1 AND score <= 10),
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (userId, movieId)
);
CREATE INDEX IF NOT EXISTS idx_rating_movieId ON Rating(movieId);

CREATE TABLE IF NOT EXISTS UserMovieList (
  userId INTEGER NOT NULL REFERENCES User(id) ON DELETE CASCADE,
  movieId INTEGER NOT NULL REFERENCES Movie(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'want_to_watch' CHECK (status IN ('want_to_watch','watching','watched')),
  isFavorite INTEGER NOT NULL DEFAULT 0,
  addedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (userId, movieId)
);
CREATE INDEX IF NOT EXISTS idx_usermovielist_user_status ON UserMovieList(userId, status);
CREATE INDEX IF NOT EXISTS idx_usermovielist_movieId ON UserMovieList(movieId);

CREATE TABLE IF NOT EXISTS MovieStats (
  movieId INTEGER PRIMARY KEY REFERENCES Movie(id) ON DELETE CASCADE,
  ratingCount INTEGER NOT NULL DEFAULT 0,
  voteAverage REAL NOT NULL DEFAULT 0,
  watchlistCount INTEGER NOT NULL DEFAULT 0,
  refreshedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
