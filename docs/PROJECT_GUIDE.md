# Sweety project guide

## What Sweety does

Sweety gives a patient a private place to record blood glucose readings and review them over time. The four daily slots are Morning (fasting), After breakfast, After lunch, and After dinner. The daily dashboard shows which slots are filled, the history page lets patients manage existing entries, and the report pages summarize the chosen dates. The 40–600 mg/dL input range is a data-entry rule.

## How the application fits together

| Part | What it does | Where to start |
| --- | --- | --- |
| React client | Displays and updates the dashboard, forms, and reports | [App.jsx](../client/src/App.jsx) |
| Express server | Handles API requests, validates inputs, and checks account access | [app.js](../server/src/app.js) |
| PostgreSQL | Stores accounts, readings, sessions, and other persistent records | [SQL migrations](../server/migrations/) |
| Shared package | Gives the browser and server the same slot names, date helpers, and reading rules | [shared/index.js](../shared/index.js) |

React Router maps the URL to a page. On a page refresh, `AuthProvider` calls `GET /api/auth/me` to find the current account. The route boundary waits for that check and directs signed-out visitors to the sign-in page. Tailwind CSS utilities and the tokens in `styles.css` supply the colors, spacing, responsive layout, and focus states. The reading dialog and form are reusable across the dashboard and history. Lucide provides icons. [Auth provider](../client/src/context/AuthProvider.jsx) · [Theme](../client/src/styles.css) · [Reading dialog](../client/src/components/ReadingDialog.jsx)

In development, the browser sends relative `/api` requests to Vite, which forwards them to Express. In the production build, Express serves the static React files and handles the API from the same origin. The client uses one `api()` function to submit requests, decode the JSON response, and pass status and field errors to the page. [Vite configuration](../client/vite.config.js) · [Client API](../client/src/services/api.js) · [Express setup](../server/src/app.js)

## Follow a reading from the browser to PostgreSQL

1. A patient opens **Add reading**, selects a date and slot, and enters a value. `ReadingForm` calls `readingErrors()` and focuses the first invalid field. During a save, the form disables the submit button.
2. On valid input, `ReadingDialog` calls `POST /api/readings` with `date`, `timeSlot`, and numeric `glucoseValue`. The browser includes its session cookie.
3. Express checks the session and account role, then validates the request body again. The server takes the owner ID from the session.
4. The route sends the `INSERT` and its parameter values separately to PostgreSQL through `pg`. Database constraints check that the data can be stored. On success the API returns HTTP 201 with the saved row.
5. The page closes the dialog, announces the success, and refreshes the affected view. On an API error, the form stays open and displays the message.

Read uses `GET /api/readings` or `GET /api/readings/:id`. Edit uses `PATCH` and can change any subset of date, slot, or glucose value. The server locks the owned row in a transaction, merges the changes, and updates it. Delete uses `DELETE` after confirmation and returns HTTP 204. Detail, edit, and delete all filter by the requested ID and the signed-in owner ID. [Form](../client/src/components/ReadingForm.jsx) · [Reading routes](../server/src/routes/readings.js)

## Accounts, sessions, and permissions

During registration the route trims and lowercases the email, validates account fields, and hashes the password with bcrypt before inserting the account. A hash is a one-way representation. Bcrypt salts its hashes and makes each guess costly through a configurable work factor. On sign-in, `bcrypt.compare()` checks the submitted password against the stored hash. [Auth routes](../server/src/routes/auth.js)

After a successful registration or sign-in, Express regenerates the session ID and stores the user ID in the PostgreSQL-backed session. The browser receives the signed session identifier in an `HttpOnly` cookie. `SameSite=Lax` and browser origin checks help protect write requests. HTTPS deployments enable `Secure`. Sessions expire after eight hours of inactivity, and logout destroys the session and clears the cookie. Registration and login are rate-limited. [Auth middleware](../server/src/middleware/auth.js) · [Auth routes](../server/src/routes/auth.js)

Authentication establishes the caller's identity. Authorization decides which action or data that identity can access. A patient can access only their own readings and reports. The doctor endpoints require a doctor role and check the `doctor_patients` relationship before loading each patient's report. The account role defaults to patient, and the public registration route uses that default. The seed script provisions a fictional doctor and creates an assignment. Doctors have read-only report access for assigned patients. [Role middleware](../server/src/middleware/auth.js) · [Doctor routes](../server/src/routes/doctor.js) · [Demo seed](../server/seeds/demo.js)

## The database and validation

A primary key uniquely identifies a row. A foreign key connects rows across tables. `readings.user_id` refers to `users.id`, so one patient can have many readings and each reading has one owner. `doctor_patients` represents assignments, with one unique doctor and patient pair per row. Session records carry expiry times. The app's connection pool reuses database connections across requests. [Database setup](../server/src/config/db.js) · [SQL migrations](../server/migrations/)

| Rule | Where Sweety enforces it |
| --- | --- |
| Glucose is required and must be a whole number from 40 to 600 | Shared validation provides field errors. PostgreSQL uses `NOT NULL`, `smallint`, and a range check. |
| Only four slot identifiers are allowed | The shared slot list feeds the form and API, and a database check enforces the list. |
| A patient can store each slot once per date | A unique constraint covers user, date, and slot. It also caps each day at four readings, even when requests arrive together. |
| Dates must exist and cannot be in the future | Shared validation checks format, month length, leap years, and today in the app timezone. |

A duplicate create can return a slot-specific conflict, or the daily-limit message if the date already has all four slots. Editing a reading can keep its own date and slot because PostgreSQL compares the resulting key with other rows. The database constraint is the final check for concurrent writes. [Shared rules](../shared/index.js) · [Reading routes](../server/src/routes/readings.js) · [Initial migration](../server/migrations/001_initial.sql)

A reading date is a calendar day stored as a PostgreSQL `DATE` and passed in `YYYY-MM-DD` format. The app derives today in `APP_TIMEZONE`, which defaults to `Asia/Kolkata`. Created and updated timestamps represent instants and use timezone-aware database columns. [Shared date helpers](../shared/index.js) · [Initial migration](../server/migrations/001_initial.sql)

Migrations are numbered SQL files. The runner records each applied file in `schema_migrations` and wraps the operation in a transaction. An advisory lock makes concurrent migration processes wait their turn. [Migration runner](../server/src/migrate.js)

## Reporting dates and calculations

| Report | Range when 15 October 2026 is selected |
| --- | --- |
| Daily | 15 October 2026 |
| Month-to-date | 1–15 October 2026 |
| Monthly | 1–30 September 2026 |

`reportRange()` computes the dates. `loadReport()` filters by the authorized account and an inclusive date range, then calculates minimum, maximum, count, and `round(avg(glucose_value), 1)` with SQL. For daily readings of 103, 132, and 124, the high is 132, the low is 103, the average is 119.7, and the count is 3. If the range has no readings, the API sends a count of zero and `null` glucose statistics, and the page displays an empty state. The daily response includes readings in the expected slot order. [Report routes](../server/src/routes/reports.js)

## How the bonuses work

- **Pagination.** History accepts `page` and `limit`. The SQL query returns page rows and total count from one statement and sorts by date and then ID to break ties. The default page size is 20. Previous and Next controls keep the page in the URL. [Reading routes](../server/src/routes/readings.js) · [History page](../client/src/pages/History.jsx)
- **Monthly chart.** PostgreSQL groups the previous month's readings by day and computes each recorded day's average. Recharts plots that series with gaps for days without data. The expandable table shows the same averages and reading counts. The report's overall average uses every reading in the period, so days with more readings contribute more to it. [Report routes](../server/src/routes/reports.js) · [Chart](../client/src/components/MonthlyChart.jsx)
- **Redis caching.** When Redis is available, reports are cached for five minutes. The key includes the deployment namespace, report subject, report type, selected date, and current reading revision. A PostgreSQL trigger advances the owning account's revision in the same transaction as a reading change, so later reports use a new key. Cache misses and Redis failures load the report from PostgreSQL. [Report cache](../server/src/services/report-cache.js) · [Revision migration](../server/migrations/002_report_revision.sql)
- **BullMQ reminders.** An optional worker schedules one job at 00:05 in the app timezone. It counts readings for the preceding calendar day and inserts local log rows for existing patients with fewer than four readings. The primary key on patient and date keeps repeated jobs from duplicating the record. [Worker](../server/src/reminder-worker.js) · [Reminder service](../server/src/services/reminders.js)
- **Doctor access.** The doctor portal uses the same report logic after the API checks the doctor role and confirms the patient assignment. When an assignment is removed, subsequent requests fail the assignment check even if the patient report is cached. [Doctor routes](../server/src/routes/doctor.js) · [Doctor access tests](../server/tests/doctor.test.js)

## Testing and running the project

Vitest runs both suites. Supertest sends HTTP requests to the Express application against actual PostgreSQL tables, including session persistence, concurrent slot writes, account isolation, and report date boundaries. Each backend suite creates a unique schema inside a dedicated database whose name ends in `_test`, applies the migrations, and drops its schema at the end. React Testing Library renders the form in a browser-like DOM to exercise typing, submitting, visible validation, and focus. [Backend tests](../server/tests/) · [Reading form tests](../client/src/tests/ReadingForm.test.jsx)

With the environment configured as in the README, use `npm test` for both suites, `npm run lint` for lint, and `npm run build` for the production frontend. Seed after migrating to generate fictional demo data. The seed uses stable demo identities and inserts a reading only when its date and slot are free. [Setup and commands](../README.md) · [Seed script](../server/seeds/demo.js)

Docker builds the React frontend in one stage and packages the compiled files with Express and the server's runtime dependencies. Compose starts PostgreSQL, waits for its health check, and starts the app container. The app applies migrations before it starts serving requests. A named volume preserves PostgreSQL data across app and container restarts. Cache and job worker setup are optional and documented in the README. [Dockerfile](../Dockerfile) · [Compose configuration](../docker-compose.yml) · [Optional services](../README.md)
