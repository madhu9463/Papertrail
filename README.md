# PaperTrail

An order tracker for document services. Staff can find deadline risks, decide what to work on next, and record each change. Customers can check one order using its reference and email.

## Run locally

Install **Node.js 22.13+ or 24 LTS** (with npm). From the project directory, after cloning or extracting:

```sh
npm ci
npm test
npm start
```

The tests use their own temporary SQLite database. Start generates Prisma Client, applies the migration, loads an empty database, checks TypeScript, builds React and launches Express. Open [Operations](http://127.0.0.1:3000/) or [Track order](http://127.0.0.1:3000/track). Press Ctrl+C to stop. No external database, API key, or login is needed.

**Quick check with the demo data:** enter `DEMO-103` and `meera@example.com` on Track order. Try a different email to see the generic failure. On Operations, select Late and then filter by On hold: the only matching demo order is DEMO-110. Clear filters to see the full list.

## Dataset and assumptions

**The supplied PDF shows only the left side of the JSON. The 12 records in `data/demo-orders.json` are invented for testing, not the official Globeia records.** The dashboard labels them as demo data.

- To use Globeia's data, copy the complete JSON array from the original page (use the code block's copy button) into **`orders.json` in the project root** before the first start. It takes precedence over the demo. Verify the count and dates against the original.
- If you ran the demo already, stop the app and move `prisma/papertrail.db` outside the project as a backup. Start again. The app refuses to mix datasets and never replaces existing orders or their history on restart. Replacing one official file with another also requires a fresh database.
- The importer accepts `reference`, `customerName`, `email`, `service`, `receivedAt`, `stage`, `stageSince`, `neededBy`, `heldFrom`, and `holdReason`. It accepts alternate receipt keys `receivedOn`, `receivedDate`, `received`, `dateReceived`, plus `serviceType`, `currentStage` and `reason`. See `server/import.ts` for mappings. Dates are ISO calendar dates, YYYY-MM-DD.
- Trim whitespace, uppercase references, lowercase email, and accept stage/service names or codes. Repeated customers are valid. Duplicate references, unknown service/stage, invalid dates or missing required fields reject the import with a row number. Missing names show as “Unknown customer”; missing or unusable emails cannot track.
- Missing optional dates earn no priority bonus. A stage date earlier than receipt is ignored with a warning. A legacy hold without a reason shows “No reason recorded”; an unknown or invalid previous stage disables resume. The app does not invent past events.

## How the rules work

- `server/config.ts` fixes the business day at **11 January 2027**. Change it there and restart to simulate another day. Receipt day is day zero. Count Monday–Friday in UTC and ignore public holidays: police certificates take 10 working days, apostilles 7, fingerprinting 3. For instance, a fingerprint order on Friday 8 January is due Wednesday 13 January.
- Delivered always means Completed. Other orders are Late after the target; At risk on the due date or within the next two working days; otherwise On track. A hold does not pause the deadline. A customer's requested date does not replace the service target.
- Received → Documents checked → Submitted → Issued → Delivered. The API chooses the next stage. A hold needs a reason and saves the current stage. Resume restores it, clears the active hold and restarts time in stage. Delivered is final.
- Changes use the fixed business date for `stageSince` and the real clock for the audit timestamp, displayed in the browser's local time. This keeps the assignment reproducible while preserving the actual sequence of edits.
- A typed employee name identifies each change, not a verified identity. The server checks the version before the write. Prisma updates the order and inserts its history row in one transaction. A stale request gets HTTP 409 instead of applying a second change.

## Part 2 — Which ten should we handle first?

I rank orders staff can advance now. Delivered orders are finished. Held orders go into a separate review list, since they may need a customer reply. A late order gets 50 points, or 20 if it is due today or within two working days. I add 30 for a customer deadline already passed or within that same window, and 10 for at least three working days in the current stage. This balances missed promises, customer urgency and stalled work. I take up to ten, breaking ties by earliest service deadline, then reference. Each row explains its score.

This can pick badly when an overdue request needs hours of external follow-up while several quick deliveries could be completed immediately. I'd ask: How long does each action take? Which holds can staff resolve themselves? Should a customer's deadline outweigh the service target?

## What to look at in the code

| Path | Purpose |
| --- | --- |
| `client/` | React and TypeScript pages, Tailwind CSS, order dialog, and customer tracking |
| `server/dates.ts` | Working-day math and status, independent of the browser |
| `server/priority.ts` | Explainable scoring, tie-breakers and limit |
| `server/transitions.ts` | Server-side validation and legal state changes |
| `server/orders.ts` | Prisma queries and the atomic history write |
| `server/tracking.ts` | Explicit allowlist of customer-safe fields |
| `prisma/` | SQLite schema and migration |
| `tests/` | Vitest rules and Supertest API tests with temporary SQLite |

The operations endpoints are `GET /api/orders`, `GET /api/orders/:reference` and `POST /api/orders/:reference/actions`. A change body looks like `{"action":"hold","employee":"Sam","reason":"Missing scan","version":0}`. For `advance` or `resume`, omit reason. A successful update returns 204; reload the order to see its current version. Customer tracking uses `POST /api/track` with `reference` and `email` in the body, not in the URL.

## Limitations and next steps

This is a **local exercise**, not a public deployment. The customer endpoint returns no internal notes, employee names, email addresses or history. There is no staff authentication, so anyone who can reach the staff endpoints can see all orders. Keep the server on loopback and use only fictional records. Before hosting, add staff authentication and authorization, protect customer lookup against guessing, and replace the fixed business date with an explicit timezone-aware clock. The full official import remains unverified until the original JSON is available.

## Before submitting — complete these notes yourself

- **New tool:** [Name the tool you actually learned. Prisma is one option: trace an Order and its related Change rows in the schema, then follow the nested write in server/orders.ts. Describe how you learned it and one thing that confused you.]
- **AI use:** ChatGPT generated the initial implementation, tests and documentation. [Describe what you personally checked and a specific mistake you found or change you made. For example, verify the priority order and decide whether you agree with the scoring.]
- **Time spent and unfinished work:** [Record your actual time, what is still missing, and what you would improve next.]
- **Submission:** Verify the real data, create a GitHub repository and push your reviewed commits. Use [the demo guide](DEMO.md) to record your own 3–5 minute walkthrough, including the code you chose to explain.
