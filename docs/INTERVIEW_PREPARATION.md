# Sweety interview preparation

## Project overview

**How would you explain Sweety in 30 seconds?**

Sweety is a private blood glucose log with four slots per day. The patient creates and manages readings and checks daily, month-to-date, and previous-month reports. React renders the pages, Express enforces account access and validation, and PostgreSQL stores readings and calculates the statistics.

**Why did you choose PostgreSQL and direct SQL?**

The data has relationships and rules that fit a relational database. A reading belongs to one account, and the user, date, and slot together must be unique. PostgreSQL gives me foreign keys, constraints, transactions, and report aggregates. The small number of queries made parameterized SQL with `pg` straightforward to review. [Schema](../server/migrations/001_initial.sql) · [Reading routes](../server/src/routes/readings.js)

**Why share validation between the frontend and backend?**

The browser can give immediate feedback. The server protects the API when a request skips the form. Both use `readingErrors()`, so they agree on the allowed slots, numeric range, and actual calendar dates. Database constraints enforce requirements that can be decided from the data, including the allowed slots and their uniqueness. [Shared validation](../shared/index.js)

## Data integrity and access

**What happens when two requests submit the same slot at the same time?**

Both may pass request validation. PostgreSQL's unique constraint lets one insert succeed and rejects the other. The handler recognizes that constraint violation and returns HTTP 409 with the appropriate message. Four allowed distinct slots plus the uniqueness constraint means a day can hold at most four readings. [Create route](../server/src/routes/readings.js) · [Concurrency tests](../server/tests/readings.test.js)

**How can I change a glucose value while keeping the same time slot?**

`PATCH` locks the owned row inside a transaction, combines it with the submitted fields, and saves that row. Keeping its own date and slot preserves the existing unique key. Moving it onto a key held by a different row raises a conflict. Locking the row keeps simultaneous partial edits from overwriting unrelated fields with an old copy. [Update route](../server/src/routes/readings.js)

**Why use bcrypt?**

Bcrypt gives each password a salted hash and uses a cost factor that makes guesses more expensive. I store the hash and use `bcrypt.compare()` on login. The API also validates the password's byte length to stay within bcrypt's 72-byte input limit. [Auth routes](../server/src/routes/auth.js)

**How does sign-in survive a reload, and how does logout really end it?**

The browser carries a signed session cookie. Express uses that identifier to load the session from PostgreSQL, and the React app calls `/api/auth/me` when it starts. Login regenerates the ID, and logout destroys its database-backed session and clears the cookie. [Auth middleware](../server/src/middleware/auth.js) · [Auth provider](../client/src/context/AuthProvider.jsx)

**What keeps one patient from accessing another patient's readings?**

The server takes the user ID from the authenticated session. Each record query includes an owner predicate, and a detail, edit, or delete request also includes the reading ID. An unowned record produces the same 404 as a missing one. The API also rejects unexpected reading payload fields. [Reading routes](../server/src/routes/readings.js) · [Isolation tests](../server/tests/readings.test.js)

**How do you prevent a patient from enrolling as a doctor or a doctor from looking up unassigned patients?**

Public registration inserts the standard patient account and the database supplies the default role. The route checks the current role in PostgreSQL. On each doctor report request, it checks that the requested patient is assigned to the signed-in doctor before passing the patient's ID to the report code. [Role middleware](../server/src/middleware/auth.js) · [Doctor routes](../server/src/routes/doctor.js) · [Doctor tests](../server/tests/doctor.test.js)

## Reports and optional services

**How are month-to-date and Monthly different in Sweety?**

Month-to-date starts on the first day of the selected month and ends on the selected date. Monthly covers the entire previous calendar month. For January the previous month is December of the prior year, and the date helpers calculate the correct last day of February. PostgreSQL applies inclusive boundaries. [Report routes](../server/src/routes/reports.js) · [Date tests](../server/tests/reports.test.js)

**Why store a date separately from creation time?**

A reading date is the calendar day the patient selected. Creation time is the instant the record was saved. A user can log yesterday's reading today. Storing the day as a SQL `DATE` keeps the report filters stable, and the shared timezone rule determines whether the selected date is in the future. [Schema](../server/migrations/001_initial.sql) · [Shared date helpers](../shared/index.js)

**How do the summary and chart compute averages?**

The summary averages every individual reading in the whole selected range and rounds once to one decimal place. The Monthly chart groups readings by day and plots one average per recorded day. SQL returns null for missing overall statistics, and the chart shows gaps for days without data. [Report SQL](../server/src/routes/reports.js) · [Chart component](../client/src/components/MonthlyChart.jsx)

**How do you keep cached reports current?**

The cache key contains the report subject and the subject's current reading revision, plus the period type and chosen date. A trigger changes the revision when a reading changes in PostgreSQL. Later requests use a new key, while old keys expire after five minutes. If Redis is down, the API calculates the report from PostgreSQL. [Revision migration](../server/migrations/002_report_revision.sql) · [Cache service](../server/src/services/report-cache.js)

**What happens if the reminder worker retries a job?**

The log insert uses `ON CONFLICT DO NOTHING` against the patient/date primary key. A retry can finish without creating a second log for a patient who already has one on that day. The job examines the previous day in the configured timezone. [Reminder service](../server/src/services/reminders.js) · [Reminder tests](../server/tests/reminders.test.js)

## Design choices, testing, and deployment

**What regression would you show first?**

I would show the test that races duplicate reading requests and expects one creation and one 409. It verifies server responses and a real PostgreSQL constraint together. I would also open the ownership tests and one report boundary test to explain what data could be incorrectly exposed or counted. [Reading tests](../server/tests/readings.test.js) · [Report tests](../server/tests/reports.test.js)

**What do the browser-facing form tests add?**

They verify what the patient sees. Submitting an empty value shows “Please enter a glucose value.” and focuses the glucose input. Valid input reaches the submit callback with a number, and duplicate errors leave the entered value intact. [React Testing Library suite](../client/src/tests/ReadingForm.test.jsx)

**How are tests isolated from development data?**

The server suite requires a dedicated `TEST_DATABASE_URL` ending in `_test`. It uses a generated schema name, applies the same migrations as the app, and removes only that schema on cleanup. Supertest can retain cookies to exercise a real sign-in and later authorized requests. [Test database helper](../server/tests/test-db.js) · [Auth tests](../server/tests/auth.test.js)

**How would you run the app in Docker?**

I configure the local environment file, start Compose, and explicitly seed demo data. Compose waits for PostgreSQL to become healthy. The app container applies migrations and serves the compiled React files and Express API on a single port. A named volume keeps PostgreSQL data across restarts. [Docker instructions](../README.md#run-with-docker-compose)

**What would you improve with more time?**

For a production deployment, I would add password recovery and account verification, structured operational metrics, and database backup and restore practice. If reading histories become much larger, I would measure the current SQL and consider cursor pagination. The current offset pagination is simple for the expected assignment data volume and can shift pages when readings are inserted.
