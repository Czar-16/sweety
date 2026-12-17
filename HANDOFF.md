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

Checkpoint commit: docs: finalize Sweety submission and interview materials

Submission-ready. All required patient features and all seven bonuses are complete. Remaining implementation work: none. Known blockers: none. npm test passed with 48 backend and 10 frontend tests, zero failures. Lint, production build, dependency audit, and committed-secret checks passed. Final Compose image started on a fresh volume, applied all four migrations, and seeded 109 fictional readings with zero duplicates on rerun. Playwright verified patient and doctor sign-in on the built app, chart and reports, and mobile CRUD on the dev app. Seven real screenshots and the 2:45 demo script are included. README contains demo credentials and exact run commands. The Compose app on localhost:8080 is available for local review.

Last verified remote commit before this milestone: 970f192eaee1629174092e2d59241706caf8451f. Use the commands above to verify the commit containing this update.

Next: Review the running application and submission materials. Record the walkthrough if desired, then submit the GitHub repository to Kenpath.
