# Final Report — MovieDatabase

## 1. Status
Zrealizowano etap planowania oraz zaimplementowano **MVP aplikacji** (kod + dokumentacja) zgodnie z zaakceptowanym planem.

- UI: **PL** (zatwierdzone)
- Stack: **React + Vite + TypeScript / Fastify + Node + TypeScript / Prisma + SQLite** (zatwierdzone)
- MVP: katalog + auth + watchlista/obejrzane/ulubione + ocena 1–10 (zatwierdzone)
- Seed demo: tak; sync TMDB: opcjonalny (wymaga `TMDB_API_KEY`)

## 2. Co zostało dostarczone

### Dokumentacja (plan + projekt)
- `Docs/Specs.md` – wizja, zakres MVP/Phase 2, wymagania, NFR, zatwierdzone decyzje
- `Docs/Architecture.md` – architektura, struktura, moduły, API, przepływy
- `Docs/Workflow.md` – fazy, role, workflow dev, quality gates, DoD
- `Docs/Database.md` – model domeny, encje, relacje, indeksy, **ERD Mermaid**
- `Docs/QA-Report.md` – raport QA
- `Docs/Final-Report.md` – niniejszy raport

### Baza danych / dane
- `database/prisma/schema.prisma` – schemat Prisma (SQLite)
- `database/prisma/seed.ts` – seed demo (gatunki, 20 filmów, osoby/cast/crew, 2 konta demo, przykładowe oceny i listy)
- `database/schema.sql` – referencyjny SQL schema
- `database/seed.sql` – referencyjny SQL seed (komentarz/instrukcja; właściwy seed: Prisma)

### Backend (`backend/`)
- Fastify API + CORS + cookie session
- Auth: register/login/logout/me (hasła bcrypt, sesje w DB)
- Movies: lista z filtrami/sortem/paginacją, szczegóły filmu
- Ratings: upsert/delete oceny 1–10 + odświeżanie `MovieStats`
- Lists: watchlist/watched/favorites (stan per user+movie)
- Sync TMDB: opcjonalny skrypt (`backend/src/modules/sync/*`)

### Frontend (`frontend/`)
- React + Vite UI (PL)
- Strony: katalog, szczegóły filmu, logowanie, rejestracja, watchlista, obejrzane, ulubione
- Integracja z API (`/api` proxy do backendu), obsługa loading/error/success

### Konfiguracja projektu
- `pnpm-workspace.yaml`, root `package.json` (skrypty)
- `.env.example`, `.gitignore`
- `README.md` (instrukcja uruchomienia)

## 3. API (MVP)
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/genres`
- `GET /api/movies` (query: `q, genre, year, minRating, sort, page, pageSize`)
- `GET /api/movies/:id`
- `GET /api/me/lists?type=watchlist|watched|favorites`
- `PUT /api/me/lists/:movieId`
- `DELETE /api/me/lists/:movieId`
- `PUT /api/me/ratings/:movieId`
- `DELETE /api/me/ratings/:movieId`

## 4. Jak uruchomić (lokalnie)
Wymagane: Node.js 20+ i pnpm.

```bash
pnpm install
cp .env.example .env
pnpm db:generate
pnpm --filter backend exec prisma migrate dev --name init --schema ../database/prisma/schema.prisma
pnpm db:seed
pnpm dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3001/api/health
- Demo login: `user@moviedb.local` / `Haslo123!`

Opcjonalny sync TMDB:
```bash
# ustaw TMDB_API_KEY w .env
pnpm sync:tmdb
```

## 5. Ograniczenia / uwagi
- W tym środowisku nie było `node/pnpm`, więc nie wykonano instalacji zależności, migracji runtime ani builda/testów automatycznych.
- Wyszukiwanie w SQLite (`contains`) ma ograniczenia dla case-insensitive PL znaków (akceptowalne dla MVP).
- Brak pełnych testów E2E Playwright (dodano minimalne unit testy).

## 6. Następne kroki (rekomendowane)
1. Uruchomić lokalnie kroki z sekcji 4 i potwierdzić działanie flow MVP.
2. Dodać E2E smoke (login, search, details, watchlist, rating).
3. Dodać cleanup wygasłych sesji.
4. (Phase 2) Recenzje, rekomendacje, import/export, OAuth, Postgres/FTS.
