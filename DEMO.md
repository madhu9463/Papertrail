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

Try the following against a fresh database. Use a name you are comfortable recording.

1. Open PT-1009. It is late, but it is on hold. Explain why you can restore its previous stage even though the imported reason is missing.
2. Open PT-1007 in two tabs. In the first, put it on hold with a reason. In the second, click the advance button after entering your name. Expect a conflict. Reload and check that there is only one history entry.
3. Resume PT-1007. Advance it to Documents checked. Look up PT-1007 and PT-1008 separately with priya.nair@example.com.
4. In `server/priority.ts`, change the customer-deadline score from 30 to 40. Predict how the two Priya Nair orders will move. Run `npm test` and explain why the expected queue changes. Revert your practice edit afterwards.

The assignment asks for your own learning experience. After trying the Prisma exercise, add a short note to the README on what was new, how you learned it, what confused you, what you personally checked and roughly how long you spent. Keep the recorded AI contribution separate from your own work.

## Publish the repository

The project contains its Git history. From the extracted `PaperTrail` folder, run `git status` and `git log --oneline`. Review the project and commit your own changes. Create an empty GitHub repository without a generated README. In the commands below replace `YOUR_USERNAME` and `YOUR_REPO` with your account and repository names.

```sh
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

Provide the repository URL and the MP4 through the assignment form. If the form requires a video link, use the link to the video in the repository or a share link the reviewer can open. The brief does not require public hosting of the app.
