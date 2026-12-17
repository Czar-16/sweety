# Sweety handoff

## Assignment

Kenpath's Junior Full Stack Developer assignment is due 18 December 2026. Build Sweety with JavaScript, React/Vite/React Router, Tailwind CSS, Lucide, Recharts, Express, bcrypt, PostgreSQL/pg and SQL migrations, Vitest/Supertest/React Testing Library, Docker and Compose.

Patients register, sign in and out, and can access only their own readings and reports. Readings support create, view, edit, and delete in four slots (Morning (fasting), After breakfast, After lunch, After dinner). Use exact errors “Please enter a glucose value.”, “Value must be between 40 and 600 mg/dl.”, “You already have an After lunch reading for this date.”, “You can add only 4 readings per day.”, and “Date cannot be in the future.” Validate real calendar dates, reject invalid slots, and enforce the slot and range constraints in PostgreSQL. Reports show highest, lowest, average to one decimal place, and count, with an empty state and a daily slot breakdown. Daily uses the selected date, month-to-date uses the month start through the selected date, and Monthly uses the full preceding calendar month.

Deliver responsive, accessible auth, dashboard, reading history and reports, fictional repeatable demo seed, verified README and setup, project guide, interview prep, screenshots, and a 2–3 minute demo script. Bonus order is pagination, monthly chart, Docker Compose, form tests, then optional Redis, BullMQ, and doctor access after the core is stable. Demo reminders must stay local. The user handles submission.

## Workflow and resume

Use only `https://github.com/Czar-16/sweety.git` and branch `main`. Review status and diff, run applicable checks, fix errors, update this file and TASKS.md, commit the completed milestone, push, and verify each remote SHA. Keep credentials, patient data, database dumps, and local environment files out of Git. Use installed Taste Skill for frontend design and Vercel Web Design Guidelines for review. Use installed Playwright CLI against the real local app. Inspect any third-party scripts before running them.

Architecture uses npm workspaces, a shared calendar and validation module, parameterized SQL, and PostgreSQL-backed Express sessions. The default calendar timezone is Asia/Kolkata. The Vite development proxy and production Express static serving keep the browser API same-origin.

Verify the checkout and checkpoint:
```sh
git rev-parse --show-toplevel
git status --short --branch
git log -1 --format='%h %s'
git ls-remote origin refs/heads/main
```

## File map and development commands

- `client/src/App.jsx` declares routes. `client/src/pages` contains the views. `client/src/components/ReadingForm.jsx` owns form validation and submission state.
- `server/src/app.js` registers middleware and routers. `server/src/routes` contains SQL-backed endpoint handlers. `shared/index.js` defines date and validation rules.
- `server/migrations` holds the base schema, revision trigger, reminder-log table, and doctor assignment schema. `server/seeds/demo.js` provisions fictional patient and doctor accounts. `server/tests` holds integration tests and `client/src/tests` holds React Testing Library tests.
- `server/src/services/report-cache.js` implements optional caching. `server/src/reminder-worker.js` runs the optional BullMQ job. The migration for reminders works without Redis and the base Compose stack has only the app and PostgreSQL.
- README documents startup commands and public demo logins. See `docs/PROJECT_GUIDE.md`, `docs/INTERVIEW_PREPARATION.md`, `docs/DEMO_SCRIPT.md`, and `docs/screenshots/` for submission and interview materials.

On this workspace the ignored `.env` already points to two separate Docker databases. Run `docker start sweety-dev-db sweety-test-db` if stopped. Use `npm ci` after a fresh checkout, then `npm run db:migrate`, `npm run db:seed`, and `npm run dev`. Open localhost:5173. For checks run `npm test`, `npm run lint`, and `npm run build`. For a self-contained local evaluation use `docker compose up --build --wait` and `docker compose exec -T app npm run db:seed`, then open localhost:8080. See README for local-only environment placeholders and example database commands.

<!-- milestone -->
## Current milestone

Checkpoint commit: fix: accept writes from the locally served frontend

Fixed the reported localhost:3000 registration failure. A configured HTTP loopback origin now also permits the same loopback host on the Express port when the request targets that origin. Chrome verified registration, saving a reading, login, and logout on localhost:3000. Verified registration validation on ports 3000, 5173, and 8080. All original required features and bonuses remain complete. Tests: 53 backend and 10 frontend passed. Lint, build, and Docker Compose health passed. No remaining blockers.

Last verified remote commit before this milestone: c48465b82f7da1e6f83fe8b36bc8c79232921f5e. Use the commands above to verify the commit containing this update.

Next: Review the running application and submit the GitHub repository to Kenpath. Local review is available on localhost:3000 and localhost:8080.
