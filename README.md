# PaperTrail

The operations team can see which document orders are late, choose what to work on next, and record each change. Customers can check one order using its reference and email. The app uses TypeScript, React, Express, Prisma and SQLite.

[Watch the 3:53 walkthrough](walkthrough/PaperTrail.mp4) · [Practice the two-tab check](DEMO.md#practice-before-the-call) · [Submission steps](DEMO.md#publish-the-repository)

## Run locally

Use Node.js 22.13+ or Node 24 LTS with npm. From the directory containing `package.json`, run:

```sh
npm ci
npm test
npm start
```

Open [Operations](http://127.0.0.1:3000/) or [Track order](http://127.0.0.1:3000/track). Stop with Ctrl+C. No account, API key, database service or environment file is required.

The API tests use temporary SQLite files. Start generates Prisma Client, applies the migration, imports `orders.json` on first use, checks TypeScript, builds React and serves both pages. Restarting preserves changes and history.

## Check the initial data

The bundled `orders.json` contains 12 records, PT-1001 through PT-1012. On a fresh database, the dashboard shows **4 late, 4 at risk, 2 on hold and 1 delivered**. These counts overlap: PT-1009 is late and on hold. The priority queue shows nine eligible orders.

The references, customer names and visible email text match the assignment screenshot. The screenshot cuts off the remaining columns, so the service, date and stage values are those in the supplied project file. The [sample tests](tests/sample.test.ts) check the results against that file.

- Choose **Late**, then **On hold** in the stage filter. Only PT-1009 should remain. Its due date is 6 January.
- Search for **Priya Nair**. PT-1007 and PT-1008 are distinct orders. Both were received on Friday 8 January. The first working day is Monday, so the three-day fingerprinting deadline is Wednesday 13 January.
- On Track order, use **PT-1003** and **mei.tanaka@example.com**. The order is Received, with a 12 January target. A different email gives a generic error. Try PT-1001 with asha.menon@example.com to see the delay message.

## Rules and decisions

**Business date.** `server/config.ts` sets today to Monday 11 January 2027. Change it there and restart to simulate another day. Day one is the first weekday after receipt. Count Monday through Friday in UTC and ignore public holidays. Police certificates take 10 working days, apostilles 7 and fingerprinting 3.

**Status.** Delivered orders are complete. An unfinished order is Late after its target, At risk on the target date or within the next two working days, and On track otherwise. Holds do not pause the clock. A customer's `neededBy` affects priority, not the service deadline.

**Workflows.** Received → Documents checked → Submitted → Issued → Delivered. The server selects the next stage. Any unfinished stage can go on hold with a nonblank reason. Resume restores the saved stage, clears the active reason and restarts time in stage. Delivered is final. Each action records the typed name, actual timestamp, previous and new stage, and any hold reason. The business date is used for `stageSince`; the audit timestamp uses the real clock.

**Untidy input.** `server/import.ts` maps `receivedOn` to `receivedAt` and `DOCS_CHECKED` to `DOCUMENTS_CHECKED` in both `stage` and `heldFrom`. It trims whitespace, normalizes email case and uses the reference as the unique key. It rejects duplicate references, impossible dates and unknown services or stages before writing. Missing optional dates give no priority bonus. A stage date before receipt is ignored with a warning. A missing email disables tracking for that record.

**Existing holds.** PT-1009 arrived with no reason, so the staff page shows “No reason recorded.” It can resume to Documents checked because that previous stage is known. New holds always require a reason. If the previous stage is unknown, the app blocks resume rather than guessing. The import does not manufacture history.

**Customer privacy.** The lookup requires the reference and email together. The response includes only the reference, service, stage, progress, customer-facing message and an applicable target date. It omits names, emails, staff notes, hold reasons and history. Late orders show a delay message instead of a past target. Paused and delivered orders show no target. These restrictions apply to the tracking endpoint; the local staff routes have no login.

## Part 2 — Which ten should the team handle first?

Rank up to ten orders that staff can advance. Delivered orders are finished, and held orders need a separate review. Give 50 points for a missed service deadline or 20 for an at-risk order. Add 30 if the customer's deadline has passed or falls within two working days, and 10 if the order has spent at least three working days in its current stage. This gives weight to missed promises, customer urgency and stalled work. Break ties by earlier service deadline, then reference.

The sample has nine eligible orders. PT-1001 ranks first: 50 points for being late plus 10 for waiting. It beats two other 60-point orders because its service deadline came first.

The ranking can pick badly if an overdue submission is waiting on an outside authority while staff could finish a quick delivery. Before adding more rules, I would ask which stages staff can influence, how long each action takes and when a customer deadline should outweigh a service target.

## AI use and verification

I asked ChatGPT to compare two versions of PaperTrail, check the selected ZIP against Globeia’s brief and address the gaps. ChatGPT generated the implementation, tests, documentation and captioned walkthrough. I wanted to check whether the whole submission met the brief, not just whether the app ran.

The first version used demo records and missed the source code `DOCS_CHECKED`. The revised importer maps it in both `stage` and `heldFrom`. That lets staff see the correct stage for PT-1002 and resume PT-1009 at Documents checked.

**Checks run by ChatGPT:** All 50 automated tests passed on Node 24, and the TypeScript and Vite production build succeeded. The review compared all 12 deadlines with an independent working-day calculation and checked that customer tracking hid staff names and hold reasons. The [API tests](tests/api.test.ts) also verified that a failed history insert rolls back the stage change.

## Time and learning

### Time and learning

**New tool — Prisma.** I chose Prisma as a new tool for this project to understand how an ORM simplifies database interactions, schema management, migrations and order updates in a TypeScript application.

**How I learned it.** I used AI-assisted explanations and explored the project's database schema, action validation and database update logic to understand how Prisma interacts with SQLite.

**What was confusing.** If the server already checked the version of an order, why check it again when saving? And if an order returns to the same stage, why reject a request from a second tab?

**How the question was investigated.** With ChatGPT's assistance, the order update flow was traced from the [Prisma schema](prisma/schema.prisma) through [action validation](server/transitions.ts) to the [database update](server/orders.ts). ChatGPT tested both cases against SQLite. The first check compares the browser's version with the order just read. The second includes that version in the database update's `where` clause to prevent concurrent updates from overwriting each other.

**What the checks showed.** In the [two-tab exercise](DEMO.md#practice-before-the-call), PT-1007 went from Received to On hold and back to Received. Its version went from 0 to 2, so the old tab's request received HTTP 409. Reloading allowed the tab to advance the order. Only the three successful changes appeared in the order history.

In a separate check on PT-1008, ChatGPT simulated a second operator saving a hold between the first operator's read and write. Although the first version check had already passed, Prisma rejected the outdated write, and the hold was the only history entry.

**What I learned.** The stage tells us where the order is now, whereas the version tells us whether it has changed since it was last read. This approach, known as optimistic concurrency control, prevents conflicting updates and maintains consistent order history.

**AI usage.** I used ChatGPT to assist with implementation, debugging, automated testing, documentation and understanding concurrency handling. ChatGPT also performed automated verification and browser-based checks.

**Time spent.** I spent approximately 6 hours completing the overall assignment, including AI-assisted development, learning, testing and documentation.

## Limitations and next steps

This is a local exercise, not a public deployment. The staff pages use typed names rather than verified identities. Before hosting, add staff authentication and authorization, protect customer lookups against repeated guesses, and replace the fixed business date with a configurable business clock. The ranking does not estimate task duration or identify external dependencies.

The supplied records use `prisma/orders.db`. The optional fallback fixture in `data/demo-orders.json` uses a separate database if the root JSON is absent. To start over, stop the app and move `prisma/orders.db` outside the project as a backup before restarting. Never commit a working database.

See [DEMO.md](DEMO.md) for the walkthrough, practice checks and GitHub submission steps.
