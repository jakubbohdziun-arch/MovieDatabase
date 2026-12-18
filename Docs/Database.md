# Database — MovieDatabase

## 1. Cel dokumentu
Ten dokument definiuje projekt bazy danych dla aplikacji **MovieDatabase** (MVP + kierunek rozwoju). Jest to etap projektowy — bez implementacji aplikacji.

**Założenia projektowe (MVP):**
- Silnik: **SQLite** (lokalny plik, zero-config) z migracjami przez Prisma.
- Tryb pracy: read-heavy (przeglądanie/wyszukiwanie) z okazjonalnymi zapisami (oceny, listy użytkownika).
- Czas: `created_at`/`updated_at` w UTC (ISO-8601). `release_date` jako data kalendarzowa (`DATE`).
- Klucze: surrogate `INTEGER`/`BIGINT` PK dla encji głównych; klucze naturalne dla słowników (`country_code`, `language_code`).
- Integralność: FK, `UNIQUE`, `CHECK`, kaskady usuwania tam, gdzie to bezpieczne.
- Źródło metadanych: TMDB (cache lokalny). Przechowujemy identyfikatory zewnętrzne (`tmdb_id`, `imdb_id`) dla idempotentnego importu.

> Uwaga: schemat logiczny jest zgodny z relacyjnym modelem 3NF. Wdrożenie MVP używa SQLite/Prisma; docelowo możliwa migracja do PostgreSQL (FTS, trigramy, partycjonowanie) bez zmiany modelu domenowego.

---

## 2. Analiza domeny

### 2.1 Subdomeny
| Subdomena | Odpowiedzialność |
|---|---|
| **Catalog** | Filmy i metadane: gatunki, słowa kluczowe, firmy, kraje, języki, kolekcje/franczyzy. |
| **People & Credits** | Osoby (aktorzy, reżyserzy, scenarzyści, ekipa) i ich udział w filmach. |
| **Identity** | Użytkownicy aplikacji (konto ≠ osoba z katalogu). |
| **Engagement** | Oceny, recenzje, głosy na recenzje, watchlista/status oglądania, cache statystyk. |

### 2.2 Zakres encji
**MVP (core):** `MOVIE`, `GENRE`, `MOVIE_GENRE`, `PERSON`, `MOVIE_CAST`, `MOVIE_CREW`, `APP_USER`, `RATING`, `USER_MOVIE_LIST`, `MOVIE_STATS`.

**MVP+ (wysoka wartość, niski koszt):** `COLLECTION`, `COMPANY`, `MOVIE_COMPANY`, `COUNTRY`, `MOVIE_COUNTRY`, `LANGUAGE`, `KEYWORD`, `MOVIE_KEYWORD`, `REVIEW`, `REVIEW_VOTE`.

**Phase 2 (opcjonalnie):** `AWARD`, `MOVIE_AWARD`, `PERSON_AWARD`, snapshoty popularności, tłumaczenia.

### 2.3 Kluczowe reguły domenowe
1. **Osoba może mieć wiele ról w tym samym filmie** (aktor i reżyser) — osobne tabele `MOVIE_CAST` i `MOVIE_CREW` (nie jedna tabela „rola”).
2. **Ocena to fakt per (user, movie)** — max 1; aktualizacja przez upsert.
3. **Recenzja jest osobnym bytem** od oceny (można ocenić bez recenzji); w v1 unikalna per (user, movie).
4. **Agregaty** (`vote_average`, `rating_count`, `review_count`) są pochodne — trzymane w `MOVIE_STATS` (cache), nie jako źródło prawdy w `MOVIE`.
5. **`PERSON` ≠ `APP_USER`** — opcjonalne powiązanie 1:1 (`APP_USER.person_id`) dla „claim profile”.
6. **Relacje wiele-do-wielu** (gatunki/kraje/firmy/słowa kluczowe/obsada) tylko przez tabele łączące (brak CSV).
7. **Popularność/trend** jest zmienna w czasie — w v1 cache w `MOVIE_STATS`; historia dopiero w tabeli snapshotów.

---

## 3. Encje i atrybuty (model logiczny)

Legenda: **PK** klucz główny, **FK** klucz obcy, **UK** unikalny, **NN** not null, **?** nullable.

### 3.1 `MOVIE`
| Atrybut | Typ | Ograniczenia | Opis |
|---|---|---|---|
| `movie_id` | INTEGER/BIGINT | PK | Surrogate key. |
| `title` | VARCHAR(255) | NN | Tytuł wyświetlany. |
| `original_title` | VARCHAR(255) | ? | Tytuł oryginalny. |
| `original_language` | VARCHAR(5) | FK → `LANGUAGE.language_code` | ISO 639-1/BCP-47. |
| `release_date` | DATE | ? | Data premiery (lokalna). |
| `runtime_minutes` | SMALLINT | CHECK >= 0 | 0 = nieznane. |
| `overview` | TEXT | ? | Opis fabuły. |
| `tagline` | VARCHAR(500) | ? | Tagline. |
| `status` | VARCHAR(20) | NN, default `Released` | `Rumored/Planned/In Production/Post Production/Released/Canceled`. |
| `budget` | BIGINT | CHECK >= 0 | USD. |
| `revenue` | BIGINT | CHECK >= 0 | USD, 0 = nieznane. |
| `adult` | BOOLEAN | NN, default false | Flaga treści dla dorosłych. |
| `poster_path` | TEXT | ? | Ścieżka/URL plakatu. |
| `backdrop_path` | TEXT | ? | Tło. |
| `homepage` | TEXT | ? | Strona oficjalna. |
| `imdb_id` | VARCHAR(20) | UK, ? | np. `tt1375666`. |
| `tmdb_id` | INTEGER | UK, ? | Stabilny klucz importu. |
| `collection_id` | BIGINT | FK → `COLLECTION`, ? | Franczyza. |
| `created_at` | TIMESTAMP | NN | Audit. |
| `updated_at` | TIMESTAMP | NN | Audit. |

### 3.2 Słowniki
| Encja | Atrybuty |
|---|---|
| `GENRE` | `genre_id` PK, `name` NN UK, `tmdb_id` UK? |
| `KEYWORD` | `keyword_id` PK, `name` NN UK, `tmdb_id` UK? |
| `COUNTRY` | `country_code` CHAR(2) PK (ISO 3166-1), `name` NN UK |
| `LANGUAGE` | `language_code` VARCHAR(5) PK (ISO 639-1/BCP-47), `name` NN UK |
| `COMPANY` | `company_id` PK, `name` NN UK, `description`?, `headquarters`?, `logo_path`?, `tmdb_id` UK? |
| `COLLECTION` | `collection_id` PK, `name` NN UK, `overview`?, `poster_path`?, `tmdb_id` UK? |

### 3.3 `PERSON`
| Atrybut | Typ | Ograniczenia | Opis |
|---|---|---|---|
| `person_id` | BIGINT | PK | Surrogate key. |
| `name` | VARCHAR(255) | NN | Imię i nazwisko. |
| `biography` | TEXT | ? | Bio. |
| `birth_date` / `death_date` | DATE | CHECK death >= birth | Daty życia. |
| `place_of_birth` | VARCHAR(255) | ? | Miejsce urodzenia. |
| `gender` | SMALLINT | CHECK in (0,1,2,3) | 0 unknown, 1 female, 2 male, 3 non-binary. |
| `profile_path` | TEXT | ? | Zdjęcie. |
| `imdb_id` / `tmdb_id` | VARCHAR(20) / INT | UK? | Klucze importu. |
| `created_at` / `updated_at` | TIMESTAMP | NN | Audit. |

### 3.4 Tabele łączące (katalog / credits)
| Encja | Atrybuty | Klucz / reguły |
|---|---|---|
| `MOVIE_GENRE` | `movie_id` FK, `genre_id` FK | PK `(movie_id, genre_id)`. |
| `MOVIE_KEYWORD` | `movie_id` FK, `keyword_id` FK | PK `(movie_id, keyword_id)`. |
| `MOVIE_COUNTRY` | `movie_id` FK, `country_code` FK | PK `(movie_id, country_code)`. |
| `MOVIE_COMPANY` | `movie_id` FK, `company_id` FK, `is_primary` BOOL | PK `(movie_id, company_id)`; max 1 primary per movie (partial unique w PG / walidacja w app dla SQLite MVP). |
| `MOVIE_CAST` | `movie_id` FK, `person_id` FK, `character_name`, `cast_order`, `billing` | PK `(movie_id, person_id)`; billing order rośnie. |
| `MOVIE_CREW` | `movie_id` FK, `person_id` FK, `department` NN, `job` NN, `job_order` | PK `(movie_id, person_id, department, job)` — wspiera wiele ról tej samej osoby. |

### 3.5 `APP_USER`
| Atrybut | Typ | Ograniczenia | Opis |
|---|---|---|---|
| `user_id` | BIGINT | PK | Surrogate key. |
| `username` | VARCHAR(50) | NN UK | Publiczny handle. |
| `email` | VARCHAR(255) | NN UK | Normalizowany lowercase. |
| `password_hash` | TEXT | NN | Argon2id/bcrypt (nigdy plaintext). |
| `display_name` | VARCHAR(100) | ? | Nazwa wyświetlana. |
| `avatar_url` | TEXT | ? | Avatar. |
| `role` | VARCHAR(20) | NN, default `member` | `member/moderator/admin`. |
| `is_active` | BOOLEAN | NN, default true | Soft-disable. |
| `person_id` | BIGINT | FK → `PERSON`, UK? | Opcjonalne powiązanie z osobą. |
| `created_at` / `last_login_at` | TIMESTAMP | NN / ? | Audit. |

### 3.6 `RATING`
| Atrybut | Typ | Ograniczenia | Opis |
|---|---|---|---|
| `user_id` | BIGINT | PK cz.1, FK → `APP_USER` CASCADE | Oceniający. |
| `movie_id` | BIGINT | PK cz.2, FK → `MOVIE` CASCADE | Film. |
| `score` | SMALLINT | NN, CHECK 1..10 | Skala 1–10 (UI może mapować na gwiazdki). |
| `created_at` / `updated_at` | TIMESTAMP | NN | Audit. |

### 3.7 `REVIEW`, `REVIEW_VOTE`
| Encja | Atrybuty | Reguły |
|---|---|---|
| `REVIEW` | `review_id` PK, `user_id` FK NN, `movie_id` FK NN, `title`?, `body` NN (min 20 znaków), `contains_spoiler` BOOL NN default false, `helpful_count` INT default 0, `not_helpful_count` INT default 0, `created_at`, `updated_at` | UK `(user_id, movie_id)` w v1. |
| `REVIEW_VOTE` | `review_id` PK/FK, `user_id` PK/FK, `vote` SMALLINT CHECK in (-1,1), `created_at` | Jeden głos użytkownika na recenzję. |

### 3.8 `USER_MOVIE_LIST` (watchlista / status oglądania)
| Atrybut | Typ | Ograniczenia | Opis |
|---|---|---|---|
| `user_id` | BIGINT | PK cz.1, FK → `APP_USER` CASCADE | Użytkownik. |
| `movie_id` | BIGINT | PK cz.2, FK → `MOVIE` CASCADE | Film. |
| `status` | VARCHAR(20) | NN, CHECK | `want_to_watch` / `watching` / `watched`. |
| `is_favorite` | BOOLEAN | NN, default false | Ulubione (flaga niezależna od statusu). |
| `added_at` | TIMESTAMP | NN | Pierwsze dodanie. |
| `updated_at` | TIMESTAMP | NN | Ostatnia zmiana. |

> Decyzja modelowa (spójna z planem MVP): jedna tabela stanu per user+movie zamiast osobnych tabel watchlist/favorites/watched. Upraszcza zapytania i upsert.

### 3.9 `MOVIE_STATS` (cache, denormalizacja kontrolowana)
| Atrybut | Typ | Opis |
|---|---|---|
| `movie_id` | BIGINT | PK/FK → `MOVIE` 1:1. |
| `rating_count` | INT | Liczba ocen. |
| `vote_average` | DECIMAL(3,1) | Średnia 1..10. |
| `review_count` | INT | Liczba recenzji. |
| `watchlist_count` | INT | Liczba wpisów na listach. |
| `popularity_score` | DECIMAL(12,3) | Cache popularności. |
| `refreshed_at` | TIMESTAMP | Ostatnie przeliczenie. |

### 3.10 Opcjonalnie (Phase 2): nagrody
`AWARD(award_id, name UK, organization, first_year)`, `MOVIE_AWARD(movie_id, award_id, award_year, category, won)`, `PERSON_AWARD(person_id, award_id, award_year, category, won)`.

---

## 4. Relacje i kardynalności

| Relacja | Kardynalność | Uwagi |
|---|---|---|
| `COLLECTION` 1 — N `MOVIE` | 1:0..N | `MOVIE.collection_id` nullable, `ON DELETE SET NULL`. |
| `LANGUAGE` 1 — N `MOVIE` | 1:0..N | `original_language`, `RESTRICT`. |
| `MOVIE` M — N `GENRE` | przez `MOVIE_GENRE` | CASCADE po stronie filmu, RESTRICT na słowniku. |
| `MOVIE` M — N `KEYWORD` | przez `MOVIE_KEYWORD` | jw. |
| `MOVIE` M — N `COUNTRY` | przez `MOVIE_COUNTRY` | jw. |
| `MOVIE` M — N `COMPANY` | przez `MOVIE_COMPANY` | jw. |
| `MOVIE` M — N `PERSON` (aktor) | przez `MOVIE_CAST` | CASCADE movie, RESTRICT person. |
| `MOVIE` M — N `PERSON` (crew) | przez `MOVIE_CREW` | jw. |
| `MOVIE` 1 — 0..1 `MOVIE_STATS` | 1:0..1 | CASCADE. |
| `APP_USER` M — N `MOVIE` (ocena) | przez `RATING` | max 1 na parę, CASCADE. |
| `APP_USER` M — N `MOVIE` (recenzja) | przez `REVIEW` | max 1 na parę (v1), CASCADE. |
| `REVIEW` M — N `APP_USER` (głos) | przez `REVIEW_VOTE` | max 1 na parę, CASCADE. |
| `APP_USER` M — N `MOVIE` (lista) | przez `USER_MOVIE_LIST` | max 1 na parę, CASCADE. |
| `APP_USER` 0..1 — 0..1 `PERSON` | opcjonalnie | `APP_USER.person_id` UNIQUE, `SET NULL`. |

---

## 5. Schemat relacyjny i normalizacja

- **1NF:** brak pól wielowartościowych/CSV (gatunki, kraje, obsada itd. w tabelach łączących).
- **2NF:** atrybuty niekluczowe zależą od całego klucza złożonego (np. `RATING.score` od `(user_id, movie_id)`, `MOVIE_CAST.character_name` od `(movie_id, person_id)`).
- **3NF:** brak zależności przechodnich (nazwy gatunków/osób/użytkowników nie są duplikowane w tabelach faktów). Pochodne agregaty wydzielone do `MOVIE_STATS`/liczników cache.
- **Denormalizacja kontrolowana (świadoma):** `MOVIE_STATS`, `REVIEW.helpful_count/not_helpful_count` — cache odświeżany transakcyjnie (MVP) lub asynchronicznie (scale).

### 5.1 Katalog tabel
Core (MVP): `MOVIE, GENRE, MOVIE_GENRE, PERSON, MOVIE_CAST, MOVIE_CREW, APP_USER, RATING, USER_MOVIE_LIST, MOVIE_STATS` (10).
MVP+: `COLLECTION, LANGUAGE, COUNTRY, COMPANY, KEYWORD, MOVIE_COMPANY, MOVIE_COUNTRY, MOVIE_KEYWORD, REVIEW, REVIEW_VOTE` (+10).
Phase 2: `AWARD, MOVIE_AWARD, PERSON_AWARD` (+3).

---

## 6. Indeksy (rekomendacje)

### Automatyczne / unikalne
- Wszystkie PK.
- UK: `APP_USER(email)`, `APP_USER(username)`, `MOVIE(tmdb_id)`, `MOVIE(imdb_id)`, `PERSON(tmdb_id)`, `PERSON(imdb_id)`, nazwy słowników, `(user_id,movie_id)` dla rating/list/review.

### Krytyczne indeksy FK (szczególnie poza SQLite)
- `MOVIE_GENRE(genre_id, movie_id)` (odwrotność PK).
- `MOVIE_KEYWORD(keyword_id, movie_id)`, `MOVIE_COUNTRY(country_code, movie_id)`, `MOVIE_COMPANY(company_id, movie_id)`.
- `MOVIE_CAST(person_id, movie_id)`, `MOVIE_CREW(person_id, movie_id, department)`.
- `RATING(movie_id, user_id)` (wyszukiwanie ocen per film).
- `REVIEW(movie_id, created_at DESC)`, `REVIEW(user_id, created_at DESC)`.
- `USER_MOVIE_LIST(user_id, status, added_at DESC)`, `USER_MOVIE_LIST(movie_id, status)`.
- `MOVIE(collection_id)`, `MOVIE(original_language)`.

### Wzorce zapytań (browse/search)
- `MOVIE(release_date DESC)` / `(status, release_date DESC)` dla katalogu.
- `MOVIE(title)` (lub FTS/trigram w Postgres) dla wyszukiwania po tytule.
- `MOVIE_STATS(vote_average DESC, rating_count DESC)` dla top-rated (z progiem min. głosów).
- Indeksy częściowe (Postgres): tylko `status='Released'`, tylko aktywni użytkownicy.

### Uwagi
- Nie indeksować osobno niskokardynalnych booleanów (`adult`) bez partial index.
- `RATING`/`REVIEW_VOTE` to tabele write-heavy — utrzymywać indeksy oszczędnie.
- Po bulk imporcie: `ANALYZE`/rebuild statystyk.

---

## 7. Typowe zapytania / access patterns

1. **Lista filmów (katalog, paginacja, sort):** filtrowanie po gatunku/roku/min. ocenie, sort po `popularity`/`vote_average`/`release_date`/`title`.
2. **Szczegóły filmu:** film + gatunki + top obsada + reżyser/crew + `MOVIE_STATS`.
3. **Wyszukiwanie po tytule:** `LIKE/ILIKE` (MVP SQLite) / FTS+trigram (Postgres).
4. **Filmografia osoby:** join `MOVIE_CAST`/`MOVIE_CREW` → `MOVIE` po `person_id`.
5. **Upsert oceny:** `INSERT ... ON CONFLICT(user_id,movie_id) DO UPDATE`.
6. **Stan użytkownika dla filmu:** rating + wpis `USER_MOVIE_LIST` dla `(user_id, movie_id)`.
7. **Watchlista/favorites/watched użytkownika:** lista po `user_id` + `status`/`is_favorite`.
8. **Top rated (z progiem):** `MOVIE_STATS.rating_count >= N ORDER BY vote_average DESC`.
9. **Podobne filmy:** wspólne gatunki/słowa kluczowe (prosty content-based).
10. **Odświeżenie statystyk:** przeliczenie `AVG/COUNT` z `RATING` do `MOVIE_STATS`.

Przykład (upsert oceny, Postgres/SQLite):
```sql
INSERT INTO RATING (user_id, movie_id, score, created_at, updated_at)
VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (user_id, movie_id)
DO UPDATE SET score = EXCLUDED.score, updated_at = CURRENT_TIMESTAMP;
```

---

## 8. Diagram ERD (Mermaid)

```mermaid
erDiagram
    COLLECTION   ||--o{ MOVIE          : "groups franchise"
    LANGUAGE     ||--o{ MOVIE          : "original language"
    MOVIE        ||--o| MOVIE_STATS    : "cached aggregates"
    MOVIE        ||--o{ MOVIE_GENRE    : "classified by"
    GENRE        ||--o{ MOVIE_GENRE    : "classifies"
    MOVIE        ||--o{ MOVIE_KEYWORD  : "tagged by"
    KEYWORD      ||--o{ MOVIE_KEYWORD  : "tags"
    MOVIE        ||--o{ MOVIE_COUNTRY  : "produced in"
    COUNTRY      ||--o{ MOVIE_COUNTRY  : "country"
    MOVIE        ||--o{ MOVIE_COMPANY  : "produced by"
    COMPANY      ||--o{ MOVIE_COMPANY  : "produces"
    MOVIE        ||--o{ MOVIE_CAST     : "has cast"
    PERSON       ||--o{ MOVIE_CAST     : "acts in"
    MOVIE        ||--o{ MOVIE_CREW     : "has crew"
    PERSON       ||--o{ MOVIE_CREW     : "works on"
    APP_USER     |o--o| PERSON         : "optional link"
    MOVIE        ||--o{ RATING         : "rated by"
    APP_USER     ||--o{ RATING         : "rates"
    MOVIE        ||--o{ REVIEW         : "reviewed in"
    APP_USER     ||--o{ REVIEW         : "writes"
    REVIEW       ||--o{ REVIEW_VOTE    : "voted on"
    APP_USER     ||--o{ REVIEW_VOTE    : "votes"
    MOVIE        ||--o{ USER_MOVIE_LIST : "listed"
    APP_USER     ||--o{ USER_MOVIE_LIST : "tracks"
    AWARD        ||--o{ MOVIE_AWARD    : "movie award"
    MOVIE        ||--o{ MOVIE_AWARD    : "wins"
    AWARD        ||--o{ PERSON_AWARD   : "person award"
    PERSON       ||--o{ PERSON_AWARD   : "wins"

    MOVIE {
        BIGINT movie_id PK
        VARCHAR title "NOT NULL"
        VARCHAR original_title
        VARCHAR original_language FK
        DATE release_date
        SMALLINT runtime_minutes
        TEXT overview
        VARCHAR status
        BIGINT budget
        BIGINT revenue
        BOOLEAN adult
        TEXT poster_path
        TEXT backdrop_path
        VARCHAR imdb_id UK
        INT tmdb_id UK
        BIGINT collection_id FK
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    MOVIE_STATS {
        BIGINT movie_id PK "FK -> MOVIE"
        INT rating_count
        DECIMAL vote_average
        INT review_count
        INT watchlist_count
        DECIMAL popularity_score
        TIMESTAMP refreshed_at
    }
    GENRE {
        INT genre_id PK
        VARCHAR name UK
        INT tmdb_id UK
    }
    MOVIE_GENRE {
        BIGINT movie_id PK "FK -> MOVIE"
        INT genre_id PK "FK -> GENRE"
    }
    PERSON {
        BIGINT person_id PK
        VARCHAR name "NOT NULL"
        TEXT biography
        DATE birth_date
        DATE death_date
        SMALLINT gender
        TEXT profile_path
        VARCHAR imdb_id UK
        INT tmdb_id UK
    }
    MOVIE_CAST {
        BIGINT movie_id PK "FK -> MOVIE"
        BIGINT person_id PK "FK -> PERSON"
        VARCHAR character_name
        INT cast_order
    }
    MOVIE_CREW {
        BIGINT movie_id PK "FK -> MOVIE"
        BIGINT person_id PK "FK -> PERSON"
        VARCHAR department
        VARCHAR job
    }
    APP_USER {
        BIGINT user_id PK
        VARCHAR username UK
        VARCHAR email UK
        TEXT password_hash
        VARCHAR display_name
        VARCHAR role
        BOOLEAN is_active
        BIGINT person_id FK "UK nullable -> PERSON"
        TIMESTAMP created_at
    }
    RATING {
        BIGINT user_id PK "FK -> APP_USER"
        BIGINT movie_id PK "FK -> MOVIE"
        SMALLINT score "1..10"
        TIMESTAMP updated_at
    }
    REVIEW {
        BIGINT review_id PK
        BIGINT user_id FK
        BIGINT movie_id FK
        TEXT body
        BOOLEAN contains_spoiler
        INT helpful_count
        TIMESTAMP created_at
    }
    REVIEW_VOTE {
        BIGINT review_id PK "FK -> REVIEW"
        BIGINT user_id PK "FK -> APP_USER"
        SMALLINT vote "-1/+1"
    }
    USER_MOVIE_LIST {
        BIGINT user_id PK "FK -> APP_USER"
        BIGINT movie_id PK "FK -> MOVIE"
        VARCHAR status "want/watching/watched"
        BOOLEAN is_favorite
        TIMESTAMP added_at
    }
    COLLECTION {
        BIGINT collection_id PK
        VARCHAR name UK
        INT tmdb_id UK
    }
    COMPANY {
        BIGINT company_id PK
        VARCHAR name UK
        INT tmdb_id UK
    }
    MOVIE_COMPANY {
        BIGINT movie_id PK "FK"
        BIGINT company_id PK "FK"
        BOOLEAN is_primary
    }
    COUNTRY {
        CHAR country_code PK
        VARCHAR name UK
    }
    MOVIE_COUNTRY {
        BIGINT movie_id PK "FK"
        CHAR country_code PK "FK"
    }
    LANGUAGE {
        VARCHAR language_code PK
        VARCHAR name UK
    }
    KEYWORD {
        BIGINT keyword_id PK
        VARCHAR name UK
        INT tmdb_id UK
    }
    MOVIE_KEYWORD {
        BIGINT movie_id PK "FK"
        BIGINT keyword_id PK "FK"
    }
    AWARD {
        BIGINT award_id PK
        VARCHAR name UK
        VARCHAR organization
    }
    MOVIE_AWARD {
        BIGINT movie_id PK "FK"
        BIGINT award_id PK "FK"
        SMALLINT award_year PK
        VARCHAR category PK
        BOOLEAN won
    }
    PERSON_AWARD {
        BIGINT person_id PK "FK"
        BIGINT award_id PK "FK"
        SMALLINT award_year PK
        VARCHAR category PK
        BOOLEAN won
    }
```

> Uwaga Mermaid: w tabelach łączących kolumny oznaczone jako `PK` są jednocześnie FK (ograniczenie notacji Mermaid).

---

## 9. Dane referencyjne i seed

- **Gatunki:** kanoniczna lista TMDB (19) ze stabilnymi ID (Action, Adventure, Animation, Comedy, Crime, Documentary, Drama, Family, Fantasy, History, Horror, Music, Mystery, Romance, Science Fiction, Thriller, TV Movie, War, Western).
- **Kraje/języki:** ISO 3166-1 / ISO 639-1 (pełne listy lub podzbiór używany w danych).
- **Demo:** 30–50 filmów (realne `tmdb_id`/`imdb_id`), kilka osób/firm, 3 użytkownicy (`admin`, `critic`, `member`) z hasłami hashowanymi, przykładowe oceny/recenzje/watchlista.
- **Zasady seedów:** idempotentne (`ON CONFLICT DO NOTHING/UPDATE`), transakcyjne, osobno od migracji; demo nigdy na produkcji.
- **Import TMDB:** normalizacja whitespace/wielkości liter emaili/IMDb ID, traktowanie `0` runtime/revenue jako unknown, deduplikacja creditów po kluczu złożonym.
- **Atrybucja:** przy danych TMDB wymagane oznaczenie „This product uses the TMDB API but is not endorsed or certified by TMDB”.

---

## 10. Otwarte decyzje (do potwierdzenia)

1. **Skala ocen:** 1–10 (rekomendowane, zgodne z TMDB) vs 0.5–5.0.
2. **Jedna recenzja na user+film** (v1, rekomendowane) vs wersjonowanie.
3. **Wiele postaci jednego aktora w filmie:** v1 jako tekst; później `MOVIE_CAST_CHARACTER`.
4. **Odświeżanie `MOVIE_STATS`:** synchronicznie w transakcji (MVP) vs async job (scale).
5. **Wyszukiwanie:** SQLite `LIKE` + indeksy (MVP) → Postgres FTS/trigram (faza 2).
6. **Soft delete:** tylko `APP_USER.is_active` w v1; katalog hard-delete z FK.