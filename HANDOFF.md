# Sweety handoff

## Assignment

Kenpath's Junior Full Stack Developer assignment is due 18 December 2026. Build Sweety with JavaScript, React/Vite/React Router, Lucide, Recharts, Express, bcrypt, PostgreSQL/pg and SQL migrations, Vitest/Supertest/React Testing Library, Docker and Compose.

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

<!-- milestone -->
## Current milestone

Checkpoint commit: feat: implement validated and user-scoped reading CRUD

Protected reading collection and item routes are complete. Shared validators in shared/index.js enforce glucose, slots, and calendar dates. PostgreSQL handles concurrent uniqueness. Create on a full day returns DAY_FULL. Reading ownership and duplicate edits are tested. Backend: 25 passed. Lint and build passed.

Last verified remote commit before this milestone: 20dc5eddd8cd913b4043073f6c6732122e8db19f. Use the commands above to verify the commit containing this update.

Next: Implement the three report ranges and user-scoped statistics, then cover boundaries and empty reports.
