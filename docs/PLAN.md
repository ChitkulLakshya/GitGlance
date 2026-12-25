# Plan

What was decided, in what order it was done, and what comes next. The reasons come from the [research](RESEARCH.md).

## Goal

Someone pastes a GitHub link and, within seconds, knows how well the project is looked after, why, and what to fix first.

## Rules the work followed

1. **Evidence before opinion.** Every number can be traced to something on GitHub.
2. **AI is optional.** If it fails, the report is still complete.
3. **Say what went wrong.** Each kind of failure has its own message and a next step.
4. **Everything has a link.** Reports, profiles and comparisons survive a reload and can be shared.
5. **Keep what people know.** Same violet theme, same address, same original API addresses.
6. **No new infrastructure.** No database, no login, still one Vercel function.

## Order of work

| Phase | Work | Finished when | Status |
| --- | --- | --- | --- |
| 1. Test | Run every existing feature and write down what breaks | Each problem reproduced or read in the code | Done |
| 2. Research | Study health tools and platform limits | Scoring model chosen | Done |
| 3. Backend | GitHub client, checks, cache, limits, AI review | Automated tests pass | Done |
| 4. Features | Report, Fix first, compare, profiles, badge, export | Each works in a real browser | Done |
| 5. Redesign | New layout for desktop and phone in the violet theme | No sideways scrolling, no accessibility errors found by axe | Done |
| 6. Check | Full tests, then the Vercel preview with live data | Real GitHub and AI replies seen | Done |
| 7. Release | Pull request, `GITHUB_TOKEN`, merge | Live site shows a score and an AI review | Waiting for the owner |

## Problems fixed

| Problem in the first version | Now |
| --- | --- |
| The API rejected `gitglances.vercel.app` unless `CLIENT_URL` was set | The site's own requests work on any domain |
| The AI model had been retired | Uses `openai/gpt-oss-20b`, changeable through `GROQ_MODEL` |
| Required Node 20, which Vercel no longer builds | Node 22 |
| AI made up scores for "design" and "speed" | Rules set the score. AI only explains it |
| A failed AI call showed 0% and "Analysis complete!" | The report stands alone, and the AI section says what happened |
| An odd AI reply blanked the page | Replies are checked, and an error boundary contains crashes |
| `#readme` links and `owner/repo` didn't work | Any common form works |
| Every GitHub error said "Repository not found" | Each has its own message, with the reset time for rate limits |
| Results vanished on reload | Every report has its own address |
| Private repositories could be shown through the server's token | Treated as missing |
| Part of the Groq key was logged | Removed |

## Features added

| Feature | Why |
| --- | --- |
| 26 checks with evidence | Replaces invented scores |
| Fix first | Turns a score into a short list of jobs |
| AI review | Explains the results in plain language |
| Compare | Helps people choose between two projects |
| User and organisation profiles | Makes it easy to find a repository to check |
| Commit activity, contributors, languages and releases | Gives the score context |
| Share link, Markdown and JSON export | Lets results leave the site |
| README badge | Shows the score where people already look |
| Recent checks | Quick way back. Kept only in the visitor's browser |
| `github.com` shortcut | Swap the domain in any repository link to open its report |

## Decisions and trade-offs

| Decision | Instead of | Cost |
| --- | --- | --- |
| Rules for scoring | AI scoring | Can't judge code quality |
| Read files through GitHub's API | Clone the repository | Can't run tests or scan code |
| Cache in the function's memory | A shared cache such as Redis | Each server instance starts empty. Vercel's own cache helps |
| Rate limit in memory | A shared limiter | A speed bump, not a hard limit |
| Private repositories treated as missing | Showing them to people with access | Nobody can check private work yet |
| Unanswerable checks are left out | Counting them as failures | Two scores may rest on different numbers of checks |
| Old login and projects pages left in place | Deleting them | Unused code and packages remain |

## Known gaps

- **Old packages.** On 25 December 2026, `npm audit --omit=dev` listed 29 production packages with known problems, 4 of them critical. All but a few can be updated without breaking changes. Some come only from the unused login and projects code.
- **Browser tests are not in the repository.** They were run by hand. See [Testing](TESTING.md).
- **CI does not run the linter**, because older files still have 9 errors.
- **`bun.lockb` is out of date.** `package-lock.json` is the one in use.

## Next

In suggested order.

1. **Update vulnerable packages** and turn on Dependabot. Done when `npm audit --omit=dev` shows no critical or high problems.
2. **Remove the unused pages**, with Firebase, Google Sheets and Passport, if there is no plan to finish them. Done when lint passes and CI runs it.
3. **Add the browser tests to the repository and CI**, so new changes can't quietly break the interface.
4. **Raise GitGlance's own score.** The old `main` scored 41. A license, contribution guide, security policy, templates and a first release are the largest gaps left.
5. **Reword the "High risk" label** to something the evidence supports, such as "Poorly maintained".
6. **Score history.** Save one score per repository per day and draw the trend. Needs a small database.
7. **Issue response time**, the remaining CHAOSS starter measure. Costs extra GitHub requests.
8. **Sign in with GitHub**, so people can check private repositories with their own request limit.
9. **GitHub Action** that comments when a pull request lowers the score.
10. **Compare with Scorecard** on a few hundred repositories to test the weights.
