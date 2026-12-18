# Architecture — MovieDatabase

## 1. Cel i kontekst
Dokument opisuje architekturę planowaną dla projektu **MovieDatabase**. Na tym etapie nie implementujemy aplikacji — definiujemy strukturę, moduły, przepływy danych i decyzje techniczne.

**Kontekst repo (istniejący szkielet):** `frontend/`, `backend/`, `database/`, `tests/`, `Docs/`, `public/`.

**Zatwierdzone decyzje:** MVP = katalog + auth + watchlista/obejrzane/ulubione + ocena 1–10; stack `React+Vite+TS` / `Fastify+Node+TS` / `Prisma+SQLite`; oceny 1–10; seed demo obowiązkowy, TMDB sync opcjonalny; **UI w języku PL**.

---

## 2. Stos technologiczny (rekomendacja)

| Warstwa | Wybór | Uzasadnienie |
|---|---|---|
| Język | **TypeScript (end-to-end)** | Wspólne typy, bezpieczniejsze zmiany |
| Frontend | **React + Vite + TypeScript** | Lekki, szybki dev, pasuje do folderu `frontend/` |
| Styling/UI | **Tailwind CSS + shadcn/ui (Radix)** | Szybkie, spójne, dostępne komponenty |
| Routing (FE) | **React Router** | Proste SPA routing dla katalogu/list/szczegółów |
| Backend | **Node.js + Fastify (lub Express) + TypeScript** | Proste REST API, dobra wydajność, pasuje do `backend/` |
| ORM/migracje | **Prisma** | Type-safe DB access, migracje, seed |
| Baza danych | **SQLite (MVP)** | Zero-config lokalnie; łatwa migracja do Postgres później |
| Auth | **Sesja cookie (HTTP-only) + Lucia-style / własny moduł auth** lub **Auth.js w wariancie BFF**; rekomendacja dla tego układu: **backend-issued session + bcrypt/argon2** | Proste i czytelne przy osobnym backendzie |
| Walidacja | **Zod** (FE+BE) | Jedne schematy walidacji kontraktów |
| Dane filmowe | **TMDB API** | Bogate metadane, darmowy klucz dev |
| Testy | **Vitest + React Testing Library** (unit/integration), **Playwright** (e2e smoke) | Szybkie testy + realne flow użytkownika |
| Jakość | **ESLint + Prettier** | Spójność kodu |
| Pakiety | **pnpm workspaces** (root) | Jedno repo, wspólne skrypty |

### Wariant alternatywny (gdyby zdecydować o monolicie)
**Next.js (App Router) full-stack** zamiast osobnego `frontend/backend`. Byłby prostszy operacyjnie, ale wymagałby zmiany struktury katalogów. Przy obecnym szkielecie rekomendowany jest wariant **FE+BE rozdzielone**.

---

## 3. Architektura wysokiego poziomu

```text
[Browser / React SPA]
        |
        | HTTPS/HTTP (JSON, cookie session)
        v
[Backend API (Fastify/Express)]
   |           |            \
   |           |             -> [TMDB API] (sync/import only)
   |           -> [Auth/Session]
   -> [Prisma ORM]
        |
        v
   [SQLite DB file]
```

### Zasady
- Frontend nie komunikuje się bezpośrednio z TMDB (klucz API tylko na backendzie).
- Backend jest źródłem prawdy dla mutacji (watchlist/rating/auth).
- Odczyty katalogu: z lokalnej DB (cache); TMDB używane do sync/seed.
- Walidacja wejścia na granicy API (Zod) + reguły domenowe w serwisach.

---

## 4. Struktura projektu (docelowa)

```text
MovieDatabase/
├── README.md
├── AGENTS.md
├── opencode.json
├── package.json                 # pnpm workspaces (root scripts)
├── pnpm-workspace.yaml
├── .env.example
├── Docs/
│   ├── Specs.md
│   ├── Architecture.md
│   ├── Workflow.md
│   ├── Database.md
│   └── QA-Report.md
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── app/                 # router, providers
│       ├── pages/               # Catalog, MovieDetails, Login, Register, Watchlist...
│       ├── components/
│       │   ├── ui/
│       │   ├── movies/
│       │   ├── lists/
│       │   └── layout/
│       ├── features/            # auth, movies, user-lists (hooks/api clients)
│       ├── lib/                 # api client, utils, env
│       ├── types/
│       └── styles/
├── backend/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── server.ts            # app bootstrap
│       ├── app.ts               # routes/plugins registration
│       ├── config/              # env, logger
│       ├── modules/
│       │   ├── auth/            # routes, controller, service, schema
│       │   ├── movies/          # catalog/search/details
│       │   ├── users/           # profile/me
│       │   ├── lists/           # watchlist/favorites/watched
│       │   ├── ratings/         # rate movie
│       │   └── sync/            # TMDB sync orchestration
│       ├── integrations/
│       │   └── tmdb/            # TMDB client, mappers
│       ├── db/                  # prisma client
│       ├── middleware/          # auth guard, error handler
│       └── shared/              # errors, utils, types
├── database/
│   ├── schema.sql               # referencyjny eksport SQL (opcjonalnie generowany)
│   ├── seed.sql                 # opcjonalny seed SQL
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   └── data/                    # sqlite file (dev, gitignored) / fixtures
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
└── public/
    └── images/                  # placeholdery
```

> Uwaga: to układ docelowy. Nie tworzymy teraz kodu aplikacji; implementacja ma go odzwierciedlać.

---

## 5. Moduły backendu (odpowiedzialności)

| Moduł | Odpowiedzialność |
|---|---|
| `auth` | rejestracja, login/logout, sesja, `me` |
| `movies` | lista/search/filter/sort/paginacja, szczegóły filmu |
| `ratings` | upsert oceny użytkownika, pobranie oceny własnej |
| `lists` | watchlist/favorite/watched (stan per user+movie) |
| `sync` | import TMDB/seed, upsert idempotentny, logowanie postępu |
| `tmdb integration` | klient HTTP, mapowanie odpowiedzi TMDB -> model DB |
| `db` | Prisma client singleton, transakcje |

### Kontrakty API (proponowane, MVP)
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET /api/movies` (query: `q`, `genre`, `year`, `minRating`, `sort`, `page`, `pageSize`)
- `GET /api/movies/:id`
- `GET /api/me/lists?type=watchlist|watched|favorites`
- `PUT /api/me/lists/:movieId` (status/favorite)
- `PUT /api/me/ratings/:movieId` (score)
- `DELETE /api/me/ratings/:movieId`
- `POST /api/admin/sync/tmdb` (chronione / tylko dev-maintainer)

---

## 6. Model danych (podsumowanie)

Szczegóły w `Docs/Database.md`. Kluczowe decyzje:
- **Normalizacja 3NF** dla danych katalogowych i relacji M:N.
- **`RATING`** jako osobna tabela faktu `(user_id, movie_id, score)`.
- **`USER_MOVIE_LIST`** jako pojedynczy stan per user+movie (`status`, `is_favorite`) — upraszcza MVP.
- **`MOVIE_STATS`** jako cache agregatów (nie source of truth).
- **`PERSON` oddzielnie od `APP_USER`**.

### Minimalny zestaw tabel MVP
`MOVIE, GENRE, MOVIE_GENRE, PERSON, MOVIE_CAST, MOVIE_CREW, APP_USER, RATING, USER_MOVIE_LIST, MOVIE_STATS`.

---

## 7. Przepływy kluczowe

### 7.1 Przeglądanie katalogu
1. FE wysyła `GET /api/movies?...`.
2. BE waliduje query (Zod), buduje zapytanie Prisma (filtry + paginacja).
3. BE zwraca `items + pageInfo`.
4. FE renderuje listę / empty / error.

### 7.2 Szczegóły filmu
1. FE `GET /api/movies/:id`.
2. BE pobiera movie + genres + cast/crew + stats.
3. Jeśli user zalogowany: dołącza stan własny (rating, list status).
4. FE renderuje kartę filmu i akcje.

### 7.3 Ocena filmu (upsert)
1. FE `PUT /api/me/ratings/:movieId` `{score}`.
2. BE auth guard + walidacja.
3. Transakcja: upsert `RATING`, przeliczenie/aktualizacja `MOVIE_STATS` (MVP synchronicznie).
4. Zwraca zaktualizowany stan.

### 7.4 Sync TMDB
1. Maintainer uruchamia `pnpm sync:tmdb` (CLI) lub endpoint dev.
2. BE pobiera strony z TMDB (popular/top_rated/ids).
3. Mapuje dane -> upsert `MOVIE/GENRE/PERSON/credits` po `tmdb_id`.
4. Loguje wynik; operacja idempotentna.

---

## 8. Bezpieczeństwo, wydajność, obserwowalność

### Bezpieczeństwo
- Hash haseł (bcrypt/argon2), hasła nigdy w logach.
- HTTP-only session cookie, `SameSite=Lax`, `Secure` w produkcji.
- Walidacja Zod na wszystkich mutacjach.
- Ownership checks (`user_id` z sesji, nie z body).
- Rate limit na auth endpoints (np. proste middleware).
- `.env` poza repo; TMDB key tylko backend.

### Wydajność
- Paginacja i limit pageSize (max np. 50).
- Indeksy DB zgodne z `Database.md`.
- Brak N+1 (Prisma `include/select` kontrolowane).
- Cache lokalny katalogu w DB (bez TMDB on-read).

### Obserwowalność (lekko)
- Strukturalne logi serwera (request id, sync status, błędy).
- Jednolity format błędów API (`code`, `message`, `details`).

---

## 9. Decyzje architektoniczne (skrót)

| Decyzja | Status | Uzasadnienie |
|---|---|---|
| Osobny FE + BE w jednym repo | proponowana | Zgodne z istniejącym szkieletem folderów |
| SQLite + Prisma na MVP | proponowana | Najniższy próg uruchomienia |
| TMDB jako źródło, DB jako cache | proponowana | Szybkie odczyty, odporność na limity API |
| `USER_MOVIE_LIST` jako jeden stan | proponowana | Prostsze upserty i zapytania |
| `MOVIE_STATS` jako cache | proponowana | Unikamy kosztownych agregacji na każdym widoku |
| TypeScript end-to-end | proponowana | Spójność i bezpieczeństwo typów |

---

## 10. Kierunek skalowania (po MVP)
- Migracja SQLite -> PostgreSQL.
- FTS/trigram dla wyszukiwania, ewentualnie Meilisearch.
- Async odświeżanie statystyk (job/queue).
- OAuth, CDN dla obrazów, cache HTTP.
- Podział na moduły/bounded contexts bez zmiany modelu domenowego.