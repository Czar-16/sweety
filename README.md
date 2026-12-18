# Sweety — Blood Glucose Tracker

Sweety helps patients record blood glucose readings throughout the day and review their history. Each account has a private reading log with a daily schedule, editable history, and three calendar-based reports. This is a glucose tracking tool.

![Desktop patient dashboard showing daily progress, glucose statistics, four time slots, and recent readings](docs/screenshots/dashboard.png)

*Patient dashboard showing the day’s progress and recent glucose readings.*

## Features

- Accounts with persistent sign-in, private reading history, and sign-out.
- Four daily glucose slots with add, edit, delete, validation, and progress.
- Daily, month-to-date, and previous-calendar-month reports with exact dates and an empty state.
- Read-only doctor reporting for assigned patients.

## Screenshots

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <a href="docs/screenshots/login.png"><img src="docs/screenshots/login.png" alt="Sign-in page with email and password fields" width="440"></a><br>
      <strong>Sign-in</strong><br>
      Email and password access to a private account.
    </td>
    <td width="50%" align="center" valign="top">
      <a href="docs/screenshots/add-reading.png"><img src="docs/screenshots/add-reading.png" alt="Add reading dialog showing an after-lunch glucose entry" width="440"></a><br>
      <strong>Add a reading</strong><br>
      Enter a glucose value for a selected date and time slot.
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <a href="docs/screenshots/reading-history.png"><img src="docs/screenshots/reading-history.png" alt="Reading history table with edit, delete, and pagination controls" width="440"></a><br>
      <strong>Reading history</strong><br>
      Browse, edit, or delete saved readings.
    </td>
    <td width="50%" align="center" valign="top">
      <a href="docs/screenshots/monthly-report.png"><img src="docs/screenshots/monthly-report.png" alt="Monthly report with summary statistics and a daily average line chart" width="440"></a><br>
      <strong>Monthly report</strong><br>
      Review the previous month’s glucose statistics and daily averages.
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <a href="docs/screenshots/doctor-portal.png"><img src="docs/screenshots/doctor-portal.png" alt="Doctor portal with an assigned patient selected and their monthly report open" width="440"></a><br>
      <strong>Doctor portal</strong><br>
      View reports for an assigned patient with read-only access.
    </td>
    <td width="50%" align="center" valign="top">
      <a href="docs/screenshots/dashboard-mobile.png"><img src="docs/screenshots/dashboard-mobile.png" alt="Mobile patient dashboard with daily progress, summary cards, and time slots" width="128"></a><br>
      <strong>Mobile dashboard</strong><br>
      Check daily progress and manage readings on a phone.
    </td>
  </tr>
</table>

## Run locally

You need Node.js 22.12+ (developed on Node.js 24), npm, and PostgreSQL 16+. These two Docker commands start isolated development and test databases. The passwords below are local examples.

```sh
npm ci
docker run -d --name sweety-dev-db -e POSTGRES_USER=sweety -e POSTGRES_PASSWORD=sweety_dev_only -e POSTGRES_DB=sweety -p 127.0.0.1:55432:5432 postgres:16
docker run -d --name sweety-test-db -e POSTGRES_USER=sweety -e POSTGRES_PASSWORD=sweety_test_only -e POSTGRES_DB=sweety_test -p 127.0.0.1:55433:5432 postgres:16
cp .env.example .env
```

If you already have PostgreSQL, create separate databases for development and testing and set the URLs accordingly. For the example containers, set `DATABASE_URL=postgresql://sweety:sweety_dev_only@127.0.0.1:55432/sweety` and `TEST_DATABASE_URL=postgresql://sweety:sweety_test_only@127.0.0.1:55433/sweety_test` in `.env`. Replace the session secret placeholder with a random value. Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.

Once PostgreSQL accepts connections:

```sh
npm run db:migrate
npm run db:seed
npm run dev
```

Open [Sweety on localhost](http://localhost:5173). Seeding is optional and targets a fictional patient. It adds sample days in the current and preceding months and can be repeated safely. Use these fictional accounts after seeding:

| Demo account | Email | Password |
| --- | --- | --- |
| Patient | `demo@sweety.example` | `SweetyDemo2026!` |
| Assigned doctor | `doctor@sweety.example` | `SweetyDoctor2026!` |

Run only the API with `npm run dev:server` or only Vite with `npm run dev:client`. To serve the production build on port 3000:

```sh
npm run build
npm start
```

## Run with Docker Compose

Copy `.env.example` to `.env` if you have not done so. Set `POSTGRES_PASSWORD` to a random hexadecimal string and `SESSION_SECRET` to a random value of at least 32 characters. Compose uses its own internal database URL.

```sh
docker compose up --build --wait
docker compose exec -T app npm run db:seed
```

Open [Sweety on port 8080](http://localhost:8080). The app waits for PostgreSQL, applies migrations at startup, and serves the built frontend and API from one port. PostgreSQL stores data in the named volume and is reachable only on the Compose network. `docker compose down` stops the stack and preserves the data. Use `http://localhost` on the configured port for the local browser origin.

### Environment

| Variable | Purpose |
| --- | --- |
| `PORT` | Express port and Vite API proxy target. Default 3000. |
| `DATABASE_URL` | Development or deployment PostgreSQL connection. |
| `TEST_DATABASE_URL` | Separate test database URL. The database name must end in `_test`. |
| `SESSION_SECRET` | Random session signing secret with at least 32 characters. |
| `CLIENT_ORIGIN` | Browser origin allowed for writes. The default `http://localhost:5173` supports the Vite proxy. When configured for HTTP loopback, Sweety also accepts same-origin writes to the built app on the configured server port. For deployments, set it to the public HTTPS origin. |
| `APP_TIMEZONE` | IANA timezone for checking “today” and calculating seed dates. Defaults to `Asia/Kolkata`. |
| `COOKIE_SECURE` | Enable for HTTPS. Local loopback HTTP uses `false`. |
| `POSTGRES_PASSWORD` | Random hexadecimal database password required for Docker Compose. |
| `SWEETY_HTTP_PORT` | Loopback port for Docker Compose. Defaults to 8080. |
| `REDIS_URL` | Optional private Redis URL for report caching. |
| `REDIS_KEY_PREFIX` | Redis namespace, unique per deployment that shares a Redis server. Defaults to `sweety`. |
| `TRUST_PROXY` | Number of trusted reverse proxies. The default is zero. |

### Tests and checks

```sh
npm test
npm run lint
npm run build
```

Run just the backend with `npm run test:server` or just the frontend with `npm run test:client`. Vitest and Supertest exercise the real Express API against PostgreSQL. Each suite creates a uniquely named schema in the test database, applies migrations, and drops only its own schema afterward. Development data is unaffected.

## Architecture and schema

React, Vite, React Router, Lucide, Tailwind CSS, and Recharts render the client. Requests use relative `/api` URLs. Express validates inputs and reads the account identity from a server-side session. The `pg` pool sends parameterized SQL to PostgreSQL. PostgreSQL provides constraints, ownership filters, and aggregation.

| Location | Responsibility |
| --- | --- |
| `client/src` | Pages, components, auth state, and API calls |
| `server/src` | Express app, route handlers, middleware, and configuration |
| `server/migrations`, `server/seeds` | SQL changes and fictional fixture generation |
| `shared` | Calendar date and glucose validation used by browser and server |
| `server/tests` | Integration tests and isolated database setup |

`users` stores a UUID, name, normalized unique email, bcrypt hash, and timestamps. `readings` stores a UUID, owner UUID, calendar date, slot, glucose value, and timestamps. The foreign key ties each reading to one account. A range check and slot check protect the stored values. A unique constraint on owner, date, and slot also limits a day to four readings under concurrent writes. The history index supports owner-scoped ordering. `sessions` stores expiring server-side sessions. Versioned migrations use a transaction and advisory lock. `doctor_patients` holds doctor-to-patient assignments with foreign keys to users. `reminder_logs` uses a unique key for each patient and calendar date.

## API

Successful JSON responses use `{ "data": ... }`. Errors use `{ "error": { "code": "...", "message": "...", "fields": { ... } } }`, with field messages where applicable. Reading creation returns 201. Successful logout and deletion return 204. Expired or missing sessions return 401. An inaccessible or missing reading returns 404. Validation failures return 400, and conflicts return 409.

| Method and path | Input or result |
| --- | --- |
| `POST /api/auth/register` | `name`, `email`, `password`. Creates an account and signs it in. |
| `POST /api/auth/login` | `email`, `password`. Starts a new session. |
| `GET /api/auth/me` | Current account and app timezone. |
| `POST /api/auth/logout` | Revokes the browser session. |
| `GET /api/readings?page=1&limit=20` | Owned history and `pagination` metadata alongside `data`. |
| `POST /api/readings` | `date`, `timeSlot`, `glucoseValue`. |
| `GET /api/readings/:id` | A single owned reading. |
| `PATCH /api/readings/:id` | Changes one or more reading fields. |
| `DELETE /api/readings/:id` | Deletes an owned reading. |
| `GET /api/reports/daily?date=YYYY-MM-DD` | Selected date, statistics, and ordered reading breakdown. |
| `GET /api/reports/month-to-date?date=YYYY-MM-DD` | First day of the selected month through the selected date. |
| `GET /api/reports/monthly?date=YYYY-MM-DD` | Entire calendar month preceding the selected month. |
| `GET /api/doctor/patients` | Read-only directory of the signed-in doctor’s assigned patients. |
| `GET /api/doctor/patients/:patientId/reports/:type?date=YYYY-MM-DD` | Report for an assigned patient, using one of the three periods above. |
| `GET /api/health` | 200 if PostgreSQL responds, otherwise 503. |

History is ordered by date descending, then by reading ID descending. Page size defaults to 20 and accepts 1–100. Pagination metadata contains `page`, `limit`, `total`, and `totalPages`.
The Monthly report includes a trend with the average and count for each recorded day. The chart leaves gaps for days without readings and has a keyboard-accessible data table.

### Validation and reports

Send a real calendar date in `YYYY-MM-DD`. Dates after today in the configured timezone are rejected. Use one of `morning_fasting`, `after_breakfast`, `after_lunch`, and `after_dinner`. A glucose value is required and must be a whole number from 40 through 600 mg/dL. Duplicate slots and full days return distinct messages. An edit can keep its existing date and slot.

All report ranges include both endpoints. With 15 October 2026 selected, Daily covers 15 October, Month-to-date covers 1–15 October, and Monthly covers 1–30 September. Highest and lowest show individual values. Average uses all readings in the range and is rounded to one decimal place. Empty reports have a count of zero and missing glucose statistics.

### Optional Redis caching

Leave `REDIS_URL` empty for a database-only setup. For local development:

```sh
docker run -d --name sweety-dev-redis -p 127.0.0.1:56379:6379 redis:7-alpine
```

Set `REDIS_URL=redis://127.0.0.1:56379` for the API process. Keys include the user, report type, date, and reading revision, and expire after five minutes. A PostgreSQL trigger advances the revision in the same transaction as each reading mutation. The API falls back to PostgreSQL if Redis is unavailable.

### Optional daily reminder worker

With PostgreSQL migrated and Redis available, run the worker in a separate terminal:

```sh
REDIS_URL=redis://127.0.0.1:56379 npm run worker:reminders
```

One BullMQ scheduler runs at 00:05 in `APP_TIMEZONE` and checks the preceding calendar day. A worker job records incomplete days in PostgreSQL, including zero-reading days for accounts that already existed. The account/date primary key makes retries safe. The worker writes a log only. A stopped worker can delay its queued job, and the scheduler does not backfill every day missed during downtime.

### Doctor access

Public registration creates patient accounts. The demo seed provisions a fictional doctor assigned to Jamie. Doctor endpoints verify the account role and check the assignment on each request before loading the report or cache. Doctors can use all three report periods in their portal. Assignment management belongs to an administrator with database access, outside the public API.

## Completed bonuses

Pagination with validated limits and stable ordering, a Recharts monthly line chart with a data table, Docker Compose, React Testing Library form tests, Redis report caching, BullMQ reminder logging, and assigned-patient doctor reporting.

## Notes and limitations

The input range defines acceptable data entry. Sweety presents values and units without clinical classifications. A single configurable calendar timezone defines today across all accounts. Sessions expire after eight hours of inactivity. Authentication rate limits apply per API process. The Compose package is designed for a local evaluation. Live deployments require HTTPS and their own secret configuration.

With more time, I would add password recovery, audited assignment management, automated browser tests in CI, and per-account timezones. I would also move rate-limit state into shared infrastructure for a multi-instance deployment.

## Learn and demonstrate

[Project guide](docs/PROJECT_GUIDE.md) · [Interview preparation](docs/INTERVIEW_PREPARATION.md) · [2–3 minute demo script](docs/DEMO_SCRIPT.md) · [Development checklist](TASKS.md) · [Session handoff](HANDOFF.md)
