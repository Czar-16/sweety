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
- `server/migrations` defines the PostgreSQL schema. `server/seeds/demo.js` populates fictional history. `server/tests` holds integration tests. README documents bootstrap for a new machine and the public demo login.

On this workspace the ignored `.env` already points to two separate Docker databases. Run `docker start sweety-dev-db sweety-test-db` if stopped. Use `npm ci` after a fresh checkout, then `npm run db:migrate`, `npm run db:seed`, and `npm run dev`. Open localhost:5173. For checks run `npm run test:server`, `npm run lint`, and `npm run build`.

<!-- milestone -->
## Current milestone

Checkpoint commit: feat: chart previous-month daily glucose averages

Monthly reports include one rounded aggregate per recorded day. The responsive Recharts line uses gaps for missing days and has an accessible data table. Playwright verified the chart and data table on the seeded report at desktop and phone widths. Backend: 40 passed. Lint and build passed.

Last verified remote commit before this milestone: 217300c33ffae98d7537aea0be650bb622690960. Use the commands above to verify the commit containing this update.

Next: Package the built frontend and API with a persistent Compose database, startup migrations, and health checks.
