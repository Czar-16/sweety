# Sweety demo script

**Aim for 2 minutes 45 seconds.** Run the app and seed the fictional demo accounts before recording. Open sign-in in a fresh browser session. Use the app's current date. The seed gives that day two readings on a fresh demo database, so After lunch is available. If a rehearsal left a lunch entry, remove that rehearsal entry before recording. [Setup and demo credentials](../README.md)

| Time | Show on screen | Say |
| --- | --- | --- |
| 0:00–0:20 | Sign in as the demo patient. Point out the date, four statistics, and the two filled slots. | “Sweety gives patients a private daily glucose log. The dashboard shows today's readings, progress through the four time slots, and recent history.” |
| 0:20–0:55 | Open **Add reading**, select **After lunch**, and submit with the value blank. Enter **39** and submit again. Enter **128** and save. Point out the updated progress and success message. | “A value is required and must be a whole number from 40 to 600 milligrams per deciliter. The range is an input rule. Each patient can save one reading per date and slot.” |
| 0:55–1:20 | Open **Readings**. Edit today's After lunch entry from **128** to **136**. Save, then click its delete control and confirm. Advance to the next history page and return. | “History supports editing and confirmed deletion. Here I remove the entry I just created. The history is paginated, with the newest dates first.” |
| 1:20–1:58 | Open **Reports**. Show **Daily** and its time slots. Open **Month-to-date** and point out the range. Open **Monthly** and point out that the range is the preceding calendar month. Hover on one chart point or expand **View chart data**. | “Daily covers the chosen date. Month-to-date stops at that date. Monthly shows the full previous calendar month. The cards summarize individual readings. Each point on the chart is one day's average.” |
| 1:58–2:22 | Sign out and sign in as the seeded doctor. Show Jamie Parker in the assigned patient view and open one report. | “The doctor account can view reports for its assigned demo patient. Patient reading changes stay in the patient account.” |
| 2:22–2:45 | Show the README setup, test commands, and optional services. If the test results are already visible in a terminal, briefly show the completed run. | “Docker Compose starts the app and PostgreSQL. The test suites cover validation and account isolation. Redis can cache reports, and the optional BullMQ worker records incomplete days in PostgreSQL.” |

Finish on the monthly report or the README. Use fictional accounts and readings throughout the recording.
