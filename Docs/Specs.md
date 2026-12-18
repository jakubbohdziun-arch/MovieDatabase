# Specs — MovieDatabase

## 1. Podsumowanie
**MovieDatabase** to lokalnie uruchamialna aplikacja webowa do przeglądania katalogu filmów oraz zarządzania osobistą biblioteką (watchlista, obejrzane, ulubione, oceny). Projekt ma być realistyczny dla małego/średniego zespołu: prosty stack, czytelna architektura, możliwość rozbudowy.

> Status: **etap planowania**. Ten dokument definiuje zakres i wymagania. Implementacja rozpocznie się dopiero po akceptacji planu.

---

## 2. Wizja i cele

### Wizja
Umożliwić użytkownikowi szybkie odkrywanie filmów i prowadzenie prywatnej listy „co obejrzeć / obejrzane / ulubione”, w oparciu o lokalną bazę danych zasilaną danymi z TMDB (z możliwością pracy na seedzie demo).

### Cele produktu
1. **Discovery:** szybkie wyszukiwanie i filtrowanie filmów.
2. **Szczegóły filmu:** czytelna karta filmu z metadanymi i obsadą.
3. **Personal tracking:** watchlista, status oglądania, ulubione, ocena 1–10.
4. **Low-friction setup:** uruchomienie lokalnie bez zewnętrznego serwera DB (SQLite).
5. **Maintainability:** modularny kod, migracje, testy, dokumentacja.

### Non-goals (MVP)
- Streaming/odtwarzanie wideo, torrenty/download.
- Funkcje społecznościowe (feed, obserwowanie, publiczne profile).
- Zaawansowane rekomendacje ML.
- Rozbudowany panel admin/CMS (poza seed/sync).

---

## 3. Użytkownicy i przypadki użycia

### Użytkownicy docelowi
| Użytkownik | Potrzeby |
|---|---|
| Entuzjasta filmów (primary) | Szuka, zapisuje, ocenia, organizuje listy |
| Oglądacz okazjonalny | Szybki podgląd informacji o filmie |
| Maintainer/dev (internal) | Łatwy setup, seed/sync, utrzymanie |

### Główne przypadki użycia (MVP)
1. Przegląd katalogu filmów (lista/kafelki, paginacja, sortowanie).
2. Wyszukanie filmu po tytule + filtry (gatunek, rok, min. ocena).
3. Podgląd szczegółów filmu (plakat, opis, gatunki, runtime, data premiery, ocena TMDB, obsada/reżyser).
4. Rejestracja/logowanie (email + hasło).
5. Dodanie/usunięcie filmu z watchlisty.
6. Oznaczenie jako obejrzane / ulubione.
7. Wystawienie oceny osobistej (1–10) i jej aktualizacja.
8. Podgląd „Moja watchlista / Obejrzane / Ulubione”.
9. Maintainer: import/seed danych (TMDB lub dane demo).

### User stories (MVP)
- Jako użytkownik mogę wyszukać film po tytule, aby szybko go znaleźć.
- Jako użytkownik mogę filtrować filmy, aby zawęzić wyniki.
- Jako użytkownik mogę zobaczyć szczegóły filmu, aby zdecydować co obejrzeć.
- Jako użytkownik mogę zapisać film na watchliście.
- Jako użytkownik mogę ocenić i oznaczyć film jako obejrzany.
- Jako maintainer mogę zasilić bazę danymi demo/TMDB.

---

## 4. Zakres funkcjonalny

### 4.1 MVP (Phase 1)

#### A. Katalog i discovery
- Lista filmów z paginacją (np. 20/strona).
- Sortowanie: popularność, ocena, data premiery, tytuł.
- Wyszukiwanie po tytule (case-insensitive, partial match).
- Filtry: gatunek, rok (lub zakres), minimalna ocena.
- Stany UI: loading / empty / error.

#### B. Szczegóły filmu
- Strona filmu: tytuł, plakaty/tło, opis, gatunki, runtime, data premiery, język, ocena TMDB (średnia/liczba głosów).
- People highlights: reżyser + top 5 obsady.
- Akcje użytkownika (zalogowany): watchlista / ulubione / obejrzane / ocena.

#### C. Konta i auth
- Rejestracja i logowanie email+hasło.
- Hashowanie haseł (bcrypt/argon2).
- Sesja cookie-based.
- Wylogowanie, podstawowy profil (nazwa, email).

#### D. Biblioteka użytkownika
- Listy: Watchlist, Favorites, Watched.
- Ocena per user+movie (1–10, integer), update/remove.
- Paginacja/sortowanie (ostatnio dodane, ocena, data premiery).

#### E. Dane i integracja TMDB
- Baza SQLite + migracje (Prisma).
- Moduł klienta TMDB (fetch metadanych).
- Komenda sync/seed (idempotentny upsert po `tmdb_id`).
- Lokalny seed demo (działa bez klucza TMDB).

#### F. Jakość podstawowa
- Walidacja danych wejściowych (client + server, Zod).
- Responsywny UI.
- README z instrukcją uruchomienia.
- Podstawowe testy unit/integration dla serwisów.

### 4.2 Phase 2 (nice-to-have)
- Recenzje tekstowe (CRUD własnych), głosy helpful.
- Rekomendacje „podobne filmy” (gatunki/obsada) i proste heurystyki.
- Zaawansowane filtry (aktor/reżyser, język, dekada, multi-genre).
- Import/export list i ocen (CSV/JSON).
- Profil użytkownika rozszerzony + statystyki.
- OAuth (Google/GitHub), PWA/offline, i18n.
- Panel admin (sync, inspekcja danych).
- Opcjonalne opakowanie desktop (Tauri/Electron) — tylko jeśli potrzebne.

### 4.3 Kryteria akceptacji MVP
- Aplikacja uruchamia się lokalnie wg README; katalog jest widoczny po seedzie.
- Wyszukiwanie + min. 3 filtry działają i zwracają poprawne wyniki.
- Strona szczegółów filmu pokazuje komplet metadanych dla rekordu w katalogu.
- Niezalogowany nie może mutować danych osobistych; zalogowany może.
- Watchlista/ulubione/obejrzane/ocena są trwałe per użytkownik.
- Podstawowe testy i lint przechodzą lokalnie.

---

## 5. Wymagania niefunkcjonalne

### Wydajność
- Paginacja dla list (brak unbounded queries).
- Indeksy na polach wyszukiwania/filtrów (`title`, `release_date`, `tmdb_id`, FK).
- Obrazy lazy-load; brak wywołań TMDB na każdy page view (DB = source of read).
- Cel: typowa nawigacja lokalna < 500 ms dla stron opartych o DB.

### Użyteczność i dostępność
- Responsywność (>=360px, tablet, desktop).
- Czytelna nawigacja: Catalog, Movie details, Watchlist, Favorites, Watched, Auth.
- Stany loading/empty/error (w tym brak TMDB key / fallback do seed).
- Podstawy a11y: semantyka HTML, labelki, focus, alt dla plakatów.

### Bezpieczeństwo (baseline)
- Hasła: bcrypt/argon2, brak plaintext.
- Walidacja Zod po stronie serwera dla mutacji.
- Prisma (parametryzowane zapytania) — brak SQL string concat.
- Autoryzacja: użytkownik modyfikuje tylko własne dane.
- Sekrety w `.env` (nie commitować), `.env.example` w repo.
- Klucz TMDB tylko po stronie backendu.

### Utrzymanie
- TypeScript strict, podział na warstwy (UI/services/data/integration).
- Zmiany schematu tylko przez migracje.
- Lint/format/test scripts; gotowość pod CI.
- Dokumentacja: `README.md`, `Docs/Specs.md`, `Docs/Architecture.md`, `Docs/Workflow.md`, `Docs/Database.md`.

### Niezawodność
- Idempotentny sync TMDB (upsert po `tmdb_id`).
- Obsługa timeoutów/błędów TMDB z czytelnym komunikatem.
- Seed fallback dla trybu demo/offline.

---

## 6. Ryzyka i założenia

| Ryzyko | Wpływ | Mitigacja |
|---|---|---|
| Limit/błąd TMDB API | Brak świeżych danych | Cache w DB, seed fallback, retry-safe sync |
| Scope creep | Opóźnienie MVP | Twardy zakres MVP + backlog Phase 2 |
| Zmiany modelu danych | Koszt migracji | Minimalny MVP schema, migracje Prisma |
| Błędy auth/autoryzacji | Wyciek danych | Auth.js/session, hash haseł, walidacja, ownership checks |
| Niespójne metadane TMDB | Dziury w UI | Pola nullable, placeholdery, defensive rendering |

**Założenia:** Node.js 20+ i pnpm dostępne lokalnie; mała skala użytkowników; TMDB key opcjonalny (seed wystarczy do demo); UI MVP: **PL** (zatwierdzone).

---

## 7. Decyzje produktowe (zatwierdzone / otwarte)
- **Zatwierdzone:** zakres MVP = katalog + auth + watchlista/obejrzane/ulubione + ocena 1–10 (bez recenzji społecznościowych w MVP).
- **Zatwierdzone:** stack = `frontend/` React+Vite+TS, `backend/` Fastify/Node+TS, Prisma+SQLite, Zod, TMDB.
- **Zatwierdzone:** skala oceny **1–10**.
- **Zatwierdzone:** seed demo obowiązkowy; sync TMDB opcjonalny (gdy dostępny klucz API).
- **Zatwierdzone:** język UI MVP = **PL**.
- **Otwarte (techniczne, do ustalenia przy implementacji):** szczegóły sesji auth (cookie session), zakres pól creditów w MVP snapshot vs tabele (rekomendacja: tabele `MOVIE_CAST`/`MOVIE_CREW`), deployment local-only na MVP.