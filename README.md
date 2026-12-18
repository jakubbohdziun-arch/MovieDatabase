# MovieDatabase

Lokalna aplikacja webowa do przeglądania katalogu filmów i zarządzania prywatną biblioteką (watchlista, obejrzane, ulubione, oceny 1–10).

Projekt zrealizowany jako MVP zgodnie z dokumentacją w `Docs/`.

## Funkcje (MVP)
- Katalog filmów z wyszukiwaniem, filtrami (gatunek, rok, min. ocena), sortowaniem i paginacją.
- Szczegóły filmu (opis, gatunki, reżyser, obsada, ocena TMDB).
- Rejestracja / logowanie / wylogowanie (sesja cookie).
- Biblioteka użytkownika: watchlista, obejrzane, ulubione.
- Ocena filmu w skali 1–10 (upsert).
- Seed demo (działa bez klucza TMDB).
- Opcjonalny sync z TMDB (gdy podasz `TMDB_API_KEY`).

## Stack
- Frontend: React + Vite + TypeScript
- Backend: Node.js + Fastify + TypeScript
- DB: SQLite + Prisma
- Walidacja: Zod

## Wymagania
- Node.js 20+
- pnpm 9+

## Szybki start
```bash
# 1) Instalacja zależności
pnpm install

# 2) Konfiguracja env
cp .env.example .env
# (opcjonalnie) uzupełnij TMDB_API_KEY w .env

# 3) Generacja klienta Prisma + migracja + seed demo
pnpm db:generate
pnpm --filter backend exec prisma migrate dev --name init --schema ../database/prisma/schema.prisma
pnpm db:seed

# 4) Uruchomienie (frontend + backend)
pnpm dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001/api/health

## Konta demo (po seedzie)
- `user@moviedb.local` / `Haslo123!`
- `admin@moviedb.local` / `Haslo123!`

## Skrypty
- `pnpm dev` – uruchamia frontend i backend równolegle
- `pnpm dev:frontend` / `pnpm dev:backend`
- `pnpm build` – build workspace
- `pnpm lint` – typecheck (TS)
- `pnpm test` – testy (Vitest)
- `pnpm db:generate` – Prisma generate
- `pnpm db:migrate` – migracja dev
- `pnpm db:seed` – seed demo
- `pnpm sync:tmdb` – import popularnych filmów z TMDB (wymaga `TMDB_API_KEY`)

## Zmienne środowiskowe
Patrz `.env.example`:
- `PORT` – port backendu (domyślnie 3001)
- `SESSION_SECRET` – sekret sesji
- `DATABASE_URL` – ścieżka SQLite (domyślnie `file:../database/data/dev.db`)
- `TMDB_API_KEY` – opcjonalny klucz TMDB
- `TMDB_API_BASE_URL` – domyślnie `https://api.themoviedb.org/3`

## Struktura
```text
frontend/   # React + Vite UI (PL)
backend/    # Fastify API, auth, movies, ratings, lists, sync TMDB
database/   # Prisma schema, seed, SQL referencyjny
Docs/       # Specs, Architecture, Workflow, Database, QA/Final report
tests/      # (miejsce na testy e2e/integration)
public/     # assety statyczne
```

## API (MVP)
- `POST /api/auth/register` `{username,email,password,displayName?}`
- `POST /api/auth/login` `{email,password}`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/genres`
- `GET /api/movies?q=&genre=&year=&minRating=&sort=&page=&pageSize=`
- `GET /api/movies/:id`
- `GET /api/me/lists?type=watchlist|watched|favorites` (auth)
- `PUT /api/me/lists/:movieId` `{status?, isFavorite?}` (auth)
- `DELETE /api/me/lists/:movieId` (auth)
- `PUT /api/me/ratings/:movieId` `{score:1..10}` (auth)
- `DELETE /api/me/ratings/:movieId` (auth)

## Dokumentacja
- `Docs/Specs.md` – wymagania i zakres
- `Docs/Architecture.md` – architektura
- `Docs/Workflow.md` – workflow i milestone’y
- `Docs/Database.md` – model danych + ERD Mermaid
- `Docs/QA-Report.md` – raport QA
- `Docs/Final-Report.md` – raport końcowy

## Uwagi
- TMDB: „This product uses the TMDB API but is not endorsed or certified by TMDB.” Dane/obrazy pochodzą z TMDB (gdy używasz sync).
- MVP używa SQLite lokalnie; migracja do PostgreSQL możliwa w kolejnej fazie.
