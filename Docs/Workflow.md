# Workflow — MovieDatabase

## 1. Cel
Dokument opisuje sposób pracy nad projektem MovieDatabase: fazy, milestone’y, workflow deweloperski, quality gates i Definition of Done. Obowiązuje zasada: **najpierw plan i akceptacja, potem implementacja**.

---

## 2. Fazy realizacji (milestones)

### Phase 0 — Foundation (setup) 
**Zakres**
- Inicjalizacja workspace (pnpm workspaces, TS, lint/format/test config).
- Szkielet `frontend/` (Vite+React+TS) i `backend/` (Fastify/Express+TS).
- Prisma + SQLite, pierwsza migracja, seed demo.
- Podstawowy layout/nawigacja i health endpoint.

**Exit criteria**
- `pnpm install`, `pnpm dev`, `pnpm lint`, `pnpm test` działają.
- Migracja i seed wykonują się czysto na świeżym środowisku.

### Phase 1 — Catalog MVP (read-only)
**Zakres**
- Model katalogu (`MOVIE/GENRE/PERSON/credits`) + import/seed.
- Endpointy listy/szczegółów + UI katalogu.
- Wyszukiwanie, filtry, sortowanie, paginacja.
- Strona szczegółów filmu.

**Exit criteria**
- Katalog zasilony danymi demo/TMDB.
- Wyszukiwanie/filtry/paginacja działają poprawnie.

### Phase 2 — Auth & Personal Library
**Zakres**
- Rejestracja/logowanie/logout/sesja.
- `USER_MOVIE_LIST` (watchlist/watched/favorite) + `RATING`.
- Widoki: Watchlist, Watched, Favorites.
- Autoryzacja i ownership checks.

**Exit criteria**
- Zalogowany użytkownik zarządza własną biblioteką; stan trwały po odświeżeniu.

### Phase 3 — Polish, Testy, Dokumentacja
**Zakres**
- UI polish, responsywność, stany loading/empty/error, a11y pass.
- Testy unit/integration + e2e smoke (login, search, add watchlist, rate).
- Aktualizacja README i Docs.
- Przegląd wydajności (indeksy, limity, N+1).

**Exit criteria**
- Spełnione kryteria akceptacji MVP z `Specs.md`.

### Phase 4 — Post-MVP (wybrane)
- Recenzje/głosy, rekomendacje, import/export, OAuth, PWA, admin sync panel, migracja do Postgres.

---

## 3. Proponowany podział pracy (agenci/role)

| Rola | Odpowiedzialność | Artefakty |
|---|---|---|
| **Planning Agent** | Zakres, wymagania, priorytety, ryzyka, milestone’y | `Docs/Specs.md`, sekcje planu |
| **Data Analyst / DB Designer** | Model domeny, schemat DB, ERD, indeksy, zapytania | `Docs/Database.md`, `database/*` |
| **Backend Agent** | API, auth, serwisy, integracja TMDB, DB access | `backend/*` |
| **Frontend Agent** | UI/UX, strony, integracja z API, stany widoków | `frontend/*` |
| **QA Agent** | Test plan, testy, regresja, raport jakości | `tests/*`, `Docs/QA-Report.md` |
| **DevOps/Integrator (opc.)** | skrypty, env, CI, build | root config/CI |

**Zasada współpracy:** Planning + Data Analyst dostarczają podstawę; Backend/Frontend implementują równolegle na ustalonych kontraktach; QA wchodzi od Phase 1 (testy przyrostowe).

---

## 4. Workflow deweloperski

### Branching
- `main` — stabilny.
- Feature branches: `feat/<obszar>-<krótki-opis>` (np. `feat/catalog-filters`).
- Fix branches: `fix/<opis>`.

### Commity / PR
- Małe, logiczne commity; konwencja: `feat: ...`, `fix: ...`, `docs: ...`, `test: ...`, `chore: ...`.
- PR zawiera: opis zmiany, sposób testu, wpływ na DB/env, screenshot (dla UI).

### Praca z kontraktem API
- Kontrakty endpointów uzgadniane przed równoległą implementacją FE/BE.
- Schematy Zod współdzielone (lub dublowane kontrolowanie) dla request/response.

### Zmiany DB
- Tylko przez migracje Prisma (`prisma migrate`).
- Każda zmiana schematu: migracja + aktualizacja seeda + aktualizacja `Docs/Database.md`.
- Sync/import TMDB idempotentny (`upsert` po `tmdb_id`).

### Sekrety i env
- `.env` lokalnie, nigdy w commit.
- `.env.example` aktualizowany przy każdej nowej zmiennej (`DATABASE_URL`, `TMDB_API_KEY`, `SESSION_SECRET` itd.).

---

## 5. Quality gates (przed merge/release)

Minimalne bramki:
- `pnpm lint` — pass.
- `pnpm test` — pass (unit/integration).
- `pnpm build` — pass (FE+BE).
- `pnpm test:e2e` — smoke dla krytycznych ścieżek (gdy dostępne).
- Migracje stosują się na czystej bazie.
- Brak sekretów w diffie.

### Checklista PR
- [ ] Zakres zgodny ze Specs/milestone.
- [ ] Walidacja wejścia i obsługa błędów.
- [ ] Brak regresji w istniejących flow.
- [ ] Testy dodane/zaktualizowane.
- [ ] Docs zaktualizowane (jeśli dotyczy).

---

## 6. Definition of Done (DoD)

Funkcja jest „Done” gdy:
1. Zaimplementowana zgodnie z akceptacją/Specsem.
2. Ma walidację i obsługę stanów błędu/empty/loading (UI).
3. Ma test (unit/integration/e2e — adekwatnie do ryzyka).
4. Przechodzi lint/test/build.
5. Nie łamie istniejących funkcji.
6. Dokumentacja/kontrakt API zaktualizowane.
7. Zmiany DB (jeśli są) mają migrację i seed.

---

## 7. Strategia testów (wysoki poziom)

| Poziom | Cel | Narzędzie |
|---|---|---|
| Unit | logika serwisów, walidatory, mappery TMDB | Vitest |
| Integration | endpointy API + DB (SQLite test) | Vitest + supertest |
| E2E smoke | krytyczne flow użytkownika | Playwright |
| Manual exploratory | UX, edge cases, responsywność | checklist QA |

Krytyczne ścieżki E2E (MVP): rejestracja/login → wyszukiwanie filmu → szczegóły → dodaj do watchlisty → oceń.

---

## 8. Ryzyka procesowe i mitigacje
- **Brak klucza TMDB:** używać seeda demo; sync opcjonalny.
- **Dryf FE/BE kontraktu:** uzgodnić kontrakt przed implementacją, walidacja Zod.
- **Zmiany schematu w trakcie:** małe migracje, review modelu przed Phase 2.
- **Scope creep:** backlog Phase 2, nie mieszać z MVP.

---

## 9. Kolejność startu implementacji (po akceptacji)
1. Zatwierdzenie tego planu i dokumentów.
2. Phase 0: setup workspace + Prisma/SQLite + seed.
3. Phase 1: katalog + search/filter/details.
4. Phase 2: auth + personal library.
5. Phase 3: testy, polish, QA report.