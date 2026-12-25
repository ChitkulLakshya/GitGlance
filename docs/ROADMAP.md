# Roadmap

## What testing the first version showed

| Finding | Effect | Now |
| --- | --- | --- |
| The API rejected `gitglances.vercel.app`, which was missing from its CORS list | Analysis fails with a 500 on the live site, unless `CLIENT_URL` is set there | The site's own requests work on any domain |
| The AI model `llama-3.1-8b-instant` was [shut down by Groq](https://console.groq.com/docs/deprecations) on 16 August 2026 for free and developer accounts | Every score becomes 0% | Uses `openai/gpt-oss-20b`, changeable through `GROQ_MODEL` |
| `engines.node` was `20.x`, which Vercel no longer builds | The next deployment would fail | `22.x` |
| AI made up scores for "design" and "speed" from the repo's name and star count | Numbers with nothing behind them, different every time | Scores come from checks. AI only explains them |
| When AI failed, the page showed 0% and "Analysis complete!" | Misleading | The report stands alone, and the AI section says what happened |
| An AI reply in the wrong shape crashed the page to blank white | Unusable | Replies are validated, and an error boundary contains crashes |
| Links ending in `#readme` broke the language chart, and `owner/repo` was refused | Confusing errors | Any common form works |
| Rate limits and outages all said "Repository not found" | Misleading | Each has its own message, with the reset time |
| Results vanished on reload and had no link | Nothing to share | Every report has a URL |
| The server's token could expose private repositories to visitors | Privacy risk | Private repositories are treated as missing |
| The first characters of the Groq key were written to the logs | Security risk | Removed |

## Ideas behind the scoring

- [OpenSSF Scorecard](https://github.com/ossf/scorecard): weighted, automated checks where each result shows its reason.
- [CHAOSS Starter Project Health](https://www.chaoss.community/starter-project-health-metrics-model/): release frequency, change request closure, and contributor absence factor (how few people are behind half the work).

## Next

1. **Score history.** Save one score per repository per day and draw the trend. Needs a small database.
2. **Issue response time.** The fourth CHAOSS starter metric. Costs extra GitHub requests per report.
3. **Sign in with GitHub.** Lets people check private repositories using their own rate limit.
4. **GitHub Action.** Comment on a pull request when it lowers the score.
