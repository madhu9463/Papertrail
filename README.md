# PaperTrail

The operations team can see which document orders are late, choose what to work on next, and record each change. Customers can check one order using its reference and email. The app uses TypeScript, React, Express, Prisma and SQLite.

[Watch the 3:53 walkthrough](walkthrough/PaperTrail.mp4) · [Walkthrough guide and submission steps](DEMO.md)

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

The root `orders.json` contains all 12 supplied records, PT-1001 through PT-1012. On a fresh database, the dashboard shows **4 late, 4 at risk, 2 on hold and 1 delivered**. These counts overlap: PT-1009 is late and on hold. The priority queue shows nine eligible orders.

- Choose **Late**, then **On hold** in the stage filter. Only PT-1009 should remain. Its due date is 6 January.
- Search for **Priya Nair**. PT-1007 and PT-1008 are distinct orders. Both were received on Friday 8 January. The first working day is Monday, so the three-day fingerprinting deadline is Wednesday 13 January.
- On Track order, use **PT-1003** and **mei.tanaka@example.com**. The order is Received, with a 12 January target. A different email gives a generic error. Try PT-1001 with asha.menon@example.com to see the delay message.

## Rules and decisions

**Business date.** `server/config.ts` sets today to Monday 11 January 2027. Change it there and restart to simulate another day. Day one is the first weekday after receipt. Count Monday through Friday in UTC and ignore public holidays. Police certificates take 10 working days, apostilles 7 and fingerprinting 3.

**Status.** Delivered orders are complete. An unfinished order is Late after its target, At risk on the target date or within the next two working days, and On track otherwise. Holds do not pause the clock. A customer's `neededBy` affects priority, not the service deadline.

**Workflows.** Received → Documents checked → Submitted → Issued → Delivered. The server selects the next stage. Any unfinished stage can go on hold with a nonblank reason. Resume restores the saved stage, clears the active reason and restarts time in stage. Delivered is final. Each action records the typed name, actual timestamp, previous and new stage, and any hold reason. The business date is used for `stageSince`; the audit timestamp uses the real clock.

**Untidy input.** `server/import.ts` maps `receivedOn` to `receivedAt` and `DOCS_CHECKED` to `DOCUMENTS_CHECKED` in both `stage` and `heldFrom`. It trims whitespace, normalizes email case and uses the reference as the unique key. It rejects duplicate references, impossible dates and unknown services or stages before writing. Missing optional dates give no priority bonus. A stage date before receipt is ignored with a warning. A missing email disables tracking for that record.

**Existing holds.** PT-1009 arrived with no reason, so the staff page shows “No reason recorded.” It can resume to Documents checked because that previous stage is known. New holds always require a reason. If the previous stage is unknown, the app blocks resume rather than guessing. The import does not manufacture history.

**Customer privacy.** The lookup requires the reference and email together. The response includes only the reference, service, stage, progress, customer-facing message and an applicable target date. It omits names, emails, staff notes, hold reasons and history. Late orders show a delay message instead of a past target. Paused and delivered orders show no target.

## Part 2 — Which ten should the team handle first?

Rank up to ten orders that staff can advance. Delivered orders are finished, and held orders need a separate review. Give 50 points for a missed service deadline or 20 for an at-risk order. Add 30 if the customer's deadline has passed or falls within two working days, and 10 if the order has spent at least three working days in its current stage. This gives weight to missed promises, customer urgency and stalled work. Break ties by earlier service deadline, then reference.

The sample has nine eligible orders. PT-1001 ranks first: 50 points for being late plus 10 for waiting. It beats two other 60-point orders because its service deadline came first.

The ranking can pick badly if an overdue submission is waiting on an outside authority while staff could finish a quick delivery. Before adding more rules, I would ask which stages staff can influence, how long each action takes and when a customer deadline should outweigh a service target.

## Prisma: the learning exercise

Prisma connects the TypeScript code to SQLite. Start with the `Order` and `Change` models in [the schema](prisma/schema.prisma). Compare them with [the migration](prisma/migrations/20270101_initial/migration.sql), then follow `updateOrder` in [server/orders.ts](server/orders.ts). The migration creates tables; generating Prisma Client creates the typed code that queries those tables. They are different steps.

The subtle part is why the code reads the order and still checks its version when writing. Another tab might have changed it between those steps. The second check prevents a stale update. The nested `history.create` makes the order update and its history entry succeed or fail together. [The API tests](tests/api.test.ts) demonstrate both cases with SQLite.

To try this, open the same order in two tabs. Hold it in the first and attempt to advance it in the second. The second tab should report a conflict. Reopen the order and confirm that only one history entry was saved.

## AI use and verification

ChatGPT generated the implementation, tests, documentation and captioned walkthrough. The applicant requested a comparison of two implementations, selected this version and supplied the complete JSON. The first version used demo orders and did not recognize `DOCS_CHECKED`. The revised importer handles the supplied stage codes without changing the JSON. Customer tracking now explains a delay instead of displaying an expired target.

The AI-assisted verification ran 49 automated tests, checked the production build and exercised the browser workflow. It checked every sample deadline, held and resumed PT-1007, advanced it once, reloaded the page and confirmed that PT-1008 was unchanged. [The sample tests](tests/sample.test.ts) cover the exact resulting queue on a fresh database. The recording used a separate working database; its changes are not included.

The AI-assisted implementation and verification took roughly 45 minutes of elapsed project time, estimated from the commit history. That is not a claim about the applicant's personal study time.

## Limitations and next steps

This is a local exercise, not a public deployment. The staff pages use typed names rather than verified identities. Before hosting, add staff authentication and authorization, protect customer lookups against repeated guesses, and replace the fixed business date with a configurable business clock. The ranking does not estimate task duration or identify external dependencies.

The supplied records use `prisma/orders.db`. The optional fallback fixture in `data/demo-orders.json` uses a separate database if the root JSON is absent. To start over, stop the app and move `prisma/orders.db` outside the project as a backup before restarting. Never commit a working database.

See [DEMO.md](DEMO.md) for the walkthrough, practice checks and GitHub submission steps.
