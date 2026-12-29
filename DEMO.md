# PaperTrail — 4-minute recording plan

Run the project locally and keep the browser and your editor open. These examples assume a fresh demo database. If you have imported the official JSON, choose equivalent references and verify their status before recording. Use your own words and show the code you actually understand.

**0:00–0:35 · The problem.** Start on Operations. Explain why a spreadsheet makes it easy to miss an overdue order. Point out the fixed date and the demo label. Show the total, late and at-risk counts. An order on hold can also be late, so the counts overlap.

**0:35–1:10 · Deadlines and filters.** Click Late and choose On hold in the stage filter to find DEMO-110. Clear the filters. Search for DEMO-107: fingerprinting received Friday 8 January is due Wednesday 13 January. Monday is day one because the weekend does not count.

**1:10–1:50 · Where to start.** Open Priority queue. DEMO-101 has 90 points: 50 for being late, 30 for the customer's approaching deadline, 10 for time in stage. There are only eight recommendations because two are delivered and two are on hold. Scroll to the separate hold review list. Explain the limitation about work duration.

**1:50–2:45 · Make a change.** Return to All orders and open DEMO-103. Enter your name, click Put on hold, and show why the empty reason cannot be submitted. Enter “Waiting for a clearer scan” and confirm. Show the history. Resume to Received and advance to Documents checked. Check the three separate entries and reload to show persistence.

**2:45–3:15 · Customer view.** Click Track order. Use DEMO-103 with anika@example.com first, then meera@example.com. Show the difference between the generic failure and the progress result. Staff names, history and hold reasons never appear here.

**3:15–4:00 · Code and tests.** Show your chosen feature. One option is the nested update in server/orders.ts: explain how the version prevents a second update and how a failed history insert rolls back the stage. Show the corresponding test in tests/api.test.ts. End with a limitation you would address before hosting.

## Practice for a live change

- Change the at-risk window from two to three working days. Which boundary test fails, and do you also want to change the customer deadline window?
- Explain why a Friday receipt starts counting on Monday and why an order due today is not late.
- Change the weight assigned to the customer deadline and predict which orders will move before running the tests.
- Explain why a separate customer response is necessary even if the React component hides internal fields.
