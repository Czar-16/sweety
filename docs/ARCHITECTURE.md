# Sweety architecture

## Request flow

React Router renders the dashboard, reading history, reports, and doctor portal. `AuthProvider` restores the signed-in account and role through `GET /api/auth/me`. The dashboard and history share the reading dialog and validation. [Routes](../client/src/App.jsx) · [Auth provider](../client/src/context/AuthProvider.jsx) · [Reading form](../client/src/components/ReadingForm.jsx)

Browser requests use relative `/api` URLs. During development, Vite proxies them to Express. Express serves the built client and API from the same origin in the production build. The shared workspace supplies slot names, calendar helpers, and validation to the client and server. [Vite configuration](../client/vite.config.js) · [Express app](../server/src/app.js) · [Shared rules](../shared/index.js)

When a patient saves a reading, the client validates the date, slot, and glucose value, then sends the entry to Express. The API validates the payload again, takes the owner ID from the authenticated session, and uses parameterized SQL through `pg`. Detail, edit, and delete requests filter by both reading ID and owner ID. An edit locks the owned row in a transaction before applying changes, allowing concurrent edits to different fields to preserve each other's changes. [Reading dialog](../client/src/components/ReadingDialog.jsx) · [Reading API](../server/src/routes/readings.js) · [Database pool](../server/src/config/db.js)

## Sessions and roles

Registration normalizes emails, hashes passwords with bcrypt, and lets PostgreSQL assign the default `patient` role. Express regenerates the session ID on registration and sign-in. PostgreSQL stores the session, and the browser receives a signed `HttpOnly` cookie with `SameSite=Lax`. Sessions expire after eight hours of inactivity. Logout destroys the server-side session and clears the cookie. The API checks write origins and rate-limits registration and login. [Auth routes](../server/src/routes/auth.js) · [Session middleware](../server/src/middleware/auth.js)

Patient routes scope readings and reports to the authenticated account. The doctor API checks the caller's role and looks up the requested patient in `doctor_patients` before calculating or loading a cached report. The doctor portal uses the same report logic with read-only access. Removing an assignment prevents access on subsequent requests. The demo seed creates both fictional accounts and their assignment. [Doctor API](../server/src/routes/doctor.js) · [Assignment schema](../server/migrations/004_doctor_assignments.sql) · [Demo seed](../server/seeds/demo.js)

## Reading storage and validation

`readings.user_id` links each reading to its owner. A reading's selected calendar day is stored as a PostgreSQL `DATE`. Creation and update timestamps track when records changed. The shared validation checks that calendar dates exist and are no later than today in `APP_TIMEZONE`. PostgreSQL constrains glucose values to whole numbers from 40 to 600 mg/dL and accepts only the four defined slots. Uniqueness on `(user_id, reading_date, time_slot)` caps a day at four readings and prevents two concurrent requests from creating the same slot. [Initial schema](../server/migrations/001_initial.sql) · [Shared rules](../shared/index.js) · [Concurrency tests](../server/tests/readings.test.js)

The migration runner applies numbered SQL files in a transaction, records them in `schema_migrations`, and uses a transaction-scoped advisory lock to serialize concurrent runs. The repeatable demo seed adds readings only for unfilled dates and slots on the fictional patient account. [Migration runner](../server/src/migrate.js) · [Demo seed](../server/seeds/demo.js)

## Reports and background services

| Report | Inclusive range when 15 October 2026 is selected |
| --- | --- |
| Daily | 15 October 2026 |
| Month-to-date | 1–15 October 2026 |
| Monthly | 1–30 September 2026 |

PostgreSQL calculates the minimum, maximum, count, and average rounded to one decimal place across the authorized patient's readings in the selected range. The daily report returns readings in slot order. Empty periods return a count of zero and `null` for the glucose statistics. The Monthly chart groups readings by date and plots one average per day, with gaps for days without readings. History pagination uses a stable date-and-ID sort and returns the total count with the page. [Reports API](../server/src/routes/reports.js) · [Chart](../client/src/components/MonthlyChart.jsx) · [Readings API](../server/src/routes/readings.js)

When Redis is configured, the cache key includes the report subject, period, selected date, and current reading revision. A PostgreSQL trigger advances the revision in the same transaction as reading changes, so new requests use a new key. Old keys expire after five minutes. The API queries PostgreSQL on cache misses and Redis failures. [Cache service](../server/src/services/report-cache.js) · [Revision trigger](../server/migrations/002_report_revision.sql)

The optional BullMQ worker checks the preceding day at 00:05 in the configured timezone and records patients with fewer than four readings in a local PostgreSQL log. The patient-and-date key makes retries idempotent. [Worker](../server/src/reminder-worker.js) · [Reminder service](../server/src/services/reminders.js)

## Packaging and tests

The Docker build compiles the React client and packages it with Express. Compose waits for a healthy PostgreSQL instance before starting the application, which applies migrations before listening. PostgreSQL data persists in a named volume. [Dockerfile](../Dockerfile) · [Compose configuration](../docker-compose.yml)

Vitest and Supertest exercise the API against PostgreSQL, using a separate schema per test suite in the configured test database. React Testing Library covers the reading form's validation, focus, and submission behavior. See the README for setup and verification commands. [Backend tests](../server/tests/) · [Frontend tests](../client/src/tests/) · [README](../README.md)
