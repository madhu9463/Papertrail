# PaperTrail walkthrough and submission

[Watch the 3:53 walkthrough](walkthrough/PaperTrail.mp4). The video uses actual browser captures, on-screen captions and the project's TypeScript source. No narration is required. The recording uses a disposable copy of the SQLite database. Running the project starts with the original orders, not the recorded changes.

## Walkthrough

| Time | What to look for |
| --- | --- |
| 0:00–0:53 | Operations: the 12 orders, overlapping status counts, PT-1009 on hold, and the weekend calculation for PT-1007. |
| 0:53–1:31 | Priority queue: nine eligible orders, the score breakdown, and the separate hold list. |
| 1:31–2:32 | Hold PT-1007, resume and advance. Reload to see the three history entries. Verify that PT-1005 cannot change. |
| 2:32–3:10 | Customer lookup: a wrong email, a correct email, the other Priya Nair order, a delay and a paused order. |
| 3:10–3:53 | The featured code is the version-checked Prisma update in `server/orders.ts`. The API tests show why a stale request cannot apply twice and why a failed history write cannot leave a changed order. |

## Practice before the call

Use a fresh database and a test name. The two-tab check is a way to explore Prisma if it is new to you. If you have used Prisma before, choose a different tool in the project that you have not used.

1. Open PT-1007 in two tabs. Enter a name in both. In the first, choose **Put on hold**, enter a reason and confirm. In the second, click **Move to Documents checked**. The server should reject the outdated request. Do not reload yet.
2. In the first tab, click **Resume order**. The stage is now Received again. In the second tab, try to advance it again. Expect another conflict. The two history entries should be the hold and the resume, not either failed attempt.
3. Reload the second tab, reopen PT-1007 and advance it. Check that there are now three entries. Look up PT-1007 and PT-1008 separately with priya.nair@example.com. Only PT-1007 should be at Documents checked.
4. Follow the version check in [server/orders.ts](server/orders.ts) and the matching test in [tests/api.test.ts](tests/api.test.ts). Explain why the server rejects the second attempt even though the stage looks unchanged.

The README distinguishes the AI-run checks from a personal learning experience. A useful way to explain this exercise is to compare the visible stage in the two tabs with the version returned by the API. The stage can return to its original value, but the version increases with each successful change.

For a live code change, try changing the customer-deadline score from 30 to 40 in [server/priority.ts](server/priority.ts). Predict where the two Priya Nair orders will land on the original data, run `npm test` and explain the difference. Undo your practice edit afterwards.

## Publish the repository

The project contains its Git history. Open a terminal in the extracted `PaperTrail` folder, including its hidden `.git` folder. Run `git status` and `git log --oneline`. Review the project and commit your own changes. Create an empty GitHub repository without a generated README. In the commands below replace `YOUR_USERNAME` and `YOUR_REPO` with your account and repository names.

```sh
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

Provide the repository URL and the MP4 through the assignment form. If the form requires a video link, use the link to the video in the repository or a share link the reviewer can open. The brief does not require public hosting of the app.
