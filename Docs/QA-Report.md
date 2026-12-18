# QA Report — MovieDatabase (MVP)

## Zakres testów (manualny przegląd + testy statyczne)
Data: 2026-12-18
Środowisko: lokalne (kod w repo, bez uruchomionego runtime w tym środowisku)

## Co sprawdzono
- Spójność dokumentacji: `Specs.md`, `Architecture.md`, `Workflow.md`, `Database.md`, `README.md`.
- Spójność modelu danych: `database/prisma/schema.prisma` vs `database/schema.sql` (referencyjny) vs `Docs/Database.md`.
- Backend (Fastify/TS): routing, walidacja Zod, auth sesyjny, endpointy katalogu, ratingów, list użytkownika.
- Frontend (React/Vite/TS): routing, ekrany katalogu/szczegółów/logowania/rejestracji/list, obsługa stanów loading/error.
- Seed danych demo: `database/prisma/seed.ts` (użytkownicy, filmy, gatunki, cast/crew, przykładowe oceny/listy).

## Wyniki statyczne
- `node/pnpm` nie są zainstalowane w tym środowisku, więc **nie wykonano** `pnpm install/lint/test/build` ani migracji runtime.
- Dodano minimalne testy unit (Vitest) do uruchomienia po instalacji zależności:
  - `backend/src/shared/validators.test.ts`
  - `frontend/src/lib/format.test.ts`

## Scenariusze krytyczne (do wykonania po `pnpm install && pnpm db:migrate && pnpm db:seed && pnpm dev`)
1. **Rejestracja/logowanie**: utworzenie konta, login, logout, odczyt `/api/auth/me`.
2. **Katalog**: wyszukiwanie po tytule, filtry (gatunek/rok/min. ocena), sortowanie, paginacja.
3. **Szczegóły filmu**: wyświetlenie metadanych, obsady, reżysera.
4. **Watchlista/obejrzane/ulubione**: dodanie, zmiana statusu, usunięcie, widok list.
5. **Ocena 1–10**: zapis, aktualizacja, usunięcie oceny; odświeżenie statystyk.
6. **Autoryzacja**: brak dostępu do mutacji bez sesji (401), użytkownik modyfikuje tylko własne dane.

## Znalezione uwagi / ryzyka
1. **Brak runtime w środowisku** – niezweryfikowane uruchomienie aplikacji i migracje na żywo. (Blokada środowiska)
2. **Wyszukiwanie `contains` w SQLite** – case-insensitive zależy od danych/kolacji; dla ASCII działa zwykle OK, dla PL znaków może być ograniczone. MVP akceptowalne; do poprawy przy Postgres/FTS.
3. **Sesje w DB bez cron czyszczenia** – wygasłe sesje są odrzucane, ale mogą zostawać w tabeli (do dodania prosty cleanup w Phase 3+).
4. **Sync TMDB** – wymaga klucza API i sieci; bez klucza aplikacja działa na seedzie (zgodnie z planem).
5. **Brak pełnego E2E** – dodano testy jednostkowe minimalne; Playwright E2E do dopięcia po instalacji deps.

## Rekomendowane komendy weryfikacji (lokalnie)
```bash
pnpm install
cp .env.example .env
pnpm db:generate
pnpm --filter backend exec prisma migrate dev --name init --schema ../database/prisma/schema.prisma
pnpm db:seed
pnpm lint
pnpm test
pnpm dev
```

## Status QA
**PASS (warunkowo)** – kod i dokumentacja są spójne na poziomie MVP; wymagane potwierdzenie przez uruchomienie lokalne (install+migrate+seed+dev) w środowisku z Node.js/pnpm.
