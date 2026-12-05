# PractiScore

My own full-stack iteration of PractiScore—built around **signing up for and coordinating shooting matches and classes** (clubs, squadding, match books, leaderboards, and shooter profiles) rather than live tablet scoring. Started as a back-end portfolio project and expanded into a full Symfony + Angular application.

## Tech Stack

- **API (`server/`)**: PHP 8.4+, Symfony 8.1, API Platform 4, Doctrine ORM & Migrations, PASETO cookie authentication, PHPUnit 13
- **Web App (`client/`)**: Angular 21, Angular Material 3, Leaflet (maps), Vitest 4 + jsdom

## Features

- **Match & Class Discovery (`/matches`)**: Filter by event type, match type, state, registration status, search, or radius from your location; switch between list, calendar, and interactive map views; add events via `.ics` download or Google Calendar.
- **Registration, Squadding & Match Book (`/matches/:id`)**: Capacity/price/round-count logistics, interactive squad board with in-place squad/division edits, auto-fill from your Classification Card, and a Match Book tab with check-in times, interactive packing checklist, range rules, and stage briefings.
- **Shooter Dashboard (`/home`)**: Personalized upcoming matches, new-match feed from followed clubs, and recent match results.
- **Clubs & Season Standings (`/clubs`)**: Club directory with map & distance sorting, contact details, range directions & rules, follow/unfollow, and filterable **Club Season / Series Standings** (`All matches`, `Best 3`, `Best 5`).
- **Leaderboards & Shareable Result Cards (`/scores`)**: Major/Minor point calculations, `% of leader`, Alpha %, category bitmasks, division/class/category filters, sorting, and shareable match result cards (copy summary text or download a PNG card).
- **Shooter Profiles, Classifications & Privacy (`/shooters`, `/profile`)**:
  - Public profiles with match history, embedded YouTube/Vimeo/Instagram videos, and multi-division **Classification Cards**
  - **Privacy & Alias Controls** (display a custom alias or `@username` across rosters, squad boards, leaderboards, and profiles; optionally hide gear and bio)
  - **Personal Stats** analytics in `Profile → My Scores` (career Alpha %, hit distribution bar, Alpha % trend, best finish, average penalties)
  - Home club selector and email verification status + resend
- **Reference & Tools**:
  - **Divisions & Classifications Guide (`/guide`)**: Public reference for USPSA, Steel Challenge, and IDPA divisions, power factors, and class thresholds.
  - **Shooter Calculators (`/tools`)**: Chronograph Power Factor calculator, Comstock Hit Factor & "What-If" time-cost simulator, and USPSA Classifier Simulator.

## Running Locally

### 1. API (`server/`)

Requires PHP 8.4+ (with `bcmath`, `ctype`, `dom`, `iconv`, `intl`, `mbstring`, `pdo`, and your database PDO driver) and Composer.

```sh
cd server
composer install
```

Create `server/.env.local` (not committed) with at least:

```sh
APP_ENV=dev
APP_SECRET=<random string>
TOKEN_PASSWORD=<random string, 32+ characters>
# PostgreSQL example:
DATABASE_URL="postgresql://app:password@127.0.0.1:5432/practiscore?serverVersion=16&charset=utf8"
# Or MariaDB/MySQL example:
# DATABASE_URL="mysql://practiscore:password@127.0.0.1:3306/practiscore?serverVersion=11.4.0-MariaDB&charset=utf8mb4"
CLIENT_URL=http://localhost:4200/
CORS_ALLOW_ORIGIN='^https?://(localhost|127\.0\.0\.1)(:[0-9]+)?$'
```

Create the database schema:

```sh
php bin/console doctrine:migrations:migrate
```

Start the API server from `server/` (matches `client/src/environments/environment.ts`):

```sh
php -S 127.0.0.1:8000
```

> After modifying a Doctrine entity, create a migration with `php bin/console doctrine:migrations:diff`.

### 2. Web Client (`client/`)

Requires Node.js 20.19+, 22 LTS, or 24+.

```sh
cd client
npm ci
npm start
```

Open `http://localhost:4200/`.

## Testing & CI

### Backend Tests (PHPUnit)

```sh
cd server
./vendor/bin/phpunit
```

Runs against a throwaway SQLite database (`var/test.db`) configured in `server/.env.test`, including full migration sync and reversibility verification (`MigrationTest`), so no external database server is required.

### Frontend Tests & Build (Vitest / Angular CLI)

```sh
cd client
npm test -- --watch=false
npm run build
```

### GitHub Actions

- **Server tests** (`.github/workflows/server-tests.yml`): Validates `composer.json` and runs PHPUnit on pushes to `master` and pull requests touching `server/**`.
- **Client tests** (`.github/workflows/client-tests.yml`): Runs `npm ci`, Vitest unit tests (`npm test -- --watch=false`), and the production Angular build (`npm run build`) on pushes to `master` and pull requests touching `client/**`.
