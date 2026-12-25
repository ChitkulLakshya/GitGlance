# Research

How GitGlance came to score repositories the way it does. Written on 25 December 2026.

This is a design study, not a peer-reviewed paper. It combines tests of the first version of GitGlance with published work by other people. Each source is marked with how it was read, because not all of them could be opened in full. See [How far to trust each source](#how-far-to-trust-each-source).

## Summary

- The first version asked an AI model to invent scores from a repository's name, description and a few counts. It had no evidence for any of them.
- OpenSSF Scorecard shows a better way: many small automated checks, each with a reason, combined by weight.
- CHAOSS supplies measures of project health, including how few people hold a project up.
- A year-long study of 38 projects found that numbers taken without context are not enough to predict whether a project will last. So GitGlance describes a project's upkeep. It does not predict its future.
- The result is 26 checks on public facts. The AI explains the results and never sets the score.

## 1. Questions

1. Does the first version work, and are its scores meaningful?
2. How do established tools measure the health of a repository?
3. Which of those measures can be read from public GitHub data, quickly, without cloning the code?
4. Where can a single score mislead people?
5. What is a language model good for here, and what should it not do?

## 2. Method

1. **Test first.** The original code (commit `aa7aeb4`) was run and tested before anything was changed: type check, build, every page, every form and the API. GitHub calls used real data. A local stand-in replaced Groq.
2. **Read.** Published documentation and studies on repository health, plus the documentation of the services GitGlance depends on.
3. **Choose measures.** A measure was kept only if it could be read from public data, explained in one sentence, and acted on by a maintainer.
4. **Try it on real repositories** and look for results that seem unfair.

## 3. What testing the first version showed

### 3.1 The score had nothing behind it

The model received eight facts: name, description, language, stars, forks, last update, and whether issues and the wiki were on. From these it was asked to score design, speed, performance, documentation and maintainability from 0 to 100.

It never saw a source file, the README or a test. No reader could tell where a number came from, and nothing made the model give the same answer twice.

### 3.2 Problems found

| # | Problem | Effect | How it was found |
| --- | --- | --- | --- |
| 1 | The production address was missing from the API's list of allowed sites | Every analysis fails with a 500, unless `CLIENT_URL` is set | Reproduced locally in production mode. Not confirmed on the live site |
| 2 | The AI model was retired by its provider | Scores become 0% | Groq's deprecation notice [9] |
| 3 | Node 20 was required, which Vercel no longer builds | The next deployment would fail | Vercel's platform notes [10] |
| 4 | When AI failed, the page showed 0% and "Analysis complete!" | A failure looked like a terrible repository | Tested |
| 5 | An AI reply in an unexpected shape crashed the page | Blank white screen | Tested |
| 6 | Links ending in `#readme` broke the language chart | Missing data | Tested |
| 7 | `owner/repo` without a full link was refused | Confusing error | Tested |
| 8 | A number or broken JSON sent to the API gave a 500 | Wrong error type | Tested |
| 9 | Rate limits and outages all said "Repository not found" | People blame their link | Tested |
| 10 | Results disappeared on reload | Nothing to share or return to | Tested |
| 11 | `/login`, `/repos`, `/projects` and `/suggestions` led to 404 pages | Unfinished features left in the code | Tested |
| 12 | The first seven characters of the Groq key were logged | Part of a secret in plain text | Read in the code |
| 13 | A server token able to read private repositories would show them to anyone | Privacy risk | Read in the code |

**Answer to question 1:** the plumbing worked in development, but the scores were not measurements.

## 4. What published work says

### 4.1 OpenSSF Scorecard

Scorecard is an automated tool from the Open Source Security Foundation that rates a project's security practices [1, 2].

**How it scores.** Each check gives 0 to 10. The total is "a weight-based average of the individual checks weighted by risk":

| Risk level | Weight | Examples |
| --- | --- | --- |
| Critical | 10 | Dangerous-Workflow |
| High | 7.5 | Maintained, Code-Review, Branch-Protection, Dependency-Update-Tool |
| Medium | 5 | Security-Policy, Pinned-Dependencies |
| Low | 2.5 | License, CI-Tests, Contributors |

**Rules that were useful here**

| Check | Scorecard's rule |
| --- | --- |
| Maintained | Archived projects get the lowest score. At least one commit a week over the last 90 days gets the highest |
| License | 6 of 10 points for a license file, 3 for it being at the top level, 1 for an FSF or OSI license |
| Security-Policy | Looks for `SECURITY.md`, a contact for reports, and text about disclosure and timing |
| Dependency-Update-Tool | Looks for Dependabot or Renovate. It can only tell whether the tool is enabled, not whether anyone merges its updates |
| Contributors | Counts the companies behind recent commits |

**Its own warnings.** The checks "are heuristics; there are false positives and false negatives". The total "tells you nothing about what individual behaviors a repository is or is not doing". For several checks, a low score "is therefore not a definitive indication that the project is at risk".

**A large study of it.** Zahan and others applied Scorecard to the npm and PyPI ecosystems and collected scores for 832,422 npm packages and 191,483 PyPI packages [3]. As reported in search summaries of the paper:

- 90% of packages had branch protection turned off.
- Only 3.2% of npm and 2.5% of PyPI packages had a `security.md`.
- Maintained, Code Review, Branch Protection and Security Policy mattered most in their model of vulnerability counts.

**What GitGlance took:** many small checks, a reason beside every result, weighted totals, and archived projects losing marks for upkeep.

**What it did differently:** Scorecard is about security. GitGlance also covers documentation, tests, community and tidiness, so it uses its own categories and weights. The two scores can't be compared.

### 4.2 CHAOSS

CHAOSS is a Linux Foundation project that defines ways to measure the health of open source communities. Its Starter Project Health model has four measures [4]:

| CHAOSS measure | In GitGlance? |
| --- | --- |
| Release frequency | Partly. The check looks at how recent the latest release is |
| Change request closure ratio | Adapted. The check uses the share of closed pull requests that were *merged*, which is a different measure |
| Contributor absence factor | Yes, under the name "Shared knowledge" |
| Time to first response | No. It costs extra GitHub requests for each report. See the [plan](PLAN.md#next) |

**Contributor absence factor** is the smallest number of people who made half of all contributions. It used to be called the bus factor [5].

CHAOSS gives a worked example: eight people with 1000, 202, 90, 33, 332, 343, 42 and 433 contributions. Half of the total is 1,237.5. The top two reach 1,433, so the answer is 2. GitGlance's own function, given the same numbers, also returns 2.

CHAOSS also notes that a small project may be comfortable with 2, while a large organisation should expect far more. GitGlance doesn't adjust for project size, which is a known weakness.

### 4.3 The case against a single score

Yehudi and two co-authors followed 38 open source projects for a year, combining surveys with data taken from their code repositories [6]. Their title states the result: individual, context-free online community health indicators fail to identify open source software sustainability.

According to the abstract, similar numbers often meant different things in different projects. The authors warn that relying on them for important decisions could do harm.

This is the most important source for GitGlance, because it argues against part of the idea. It led to these choices:

- The score is described as project upkeep, never as a prediction.
- Every number sits next to the evidence for it, so a reader can disagree.
- Checks that can't be answered are left out instead of counted as failures.
- No check rewards stars or forks.

One thing still falls short. The lowest band is labelled "High risk", which says more than the evidence supports. The [plan](PLAN.md#next) suggests changing it.

## 5. What the platforms allow

| Fact | Source | What it means for GitGlance |
| --- | --- | --- |
| GitHub allows 60 requests an hour without a token and 5,000 with a personal one | GitHub's documented limits | A report takes 8 to 11 requests, so a server without a token manages about 6 an hour |
| Going over the limit returns 403 or 429, with headers saying how many requests remain and when the limit resets | GitHub docs [7] | The page can say exactly when to try again |
| Repository statistics return 202 while GitHub works them out in the background. Merge commits are left out | GitHub docs [8] | GitGlance tries up to three times, then says the chart is incomplete |
| GitHub cuts off very long file lists and marks them `truncated` | GitHub API | A file that isn't listed can't be called missing |
| Files on `raw.githubusercontent.com` don't use up the API limit | Seen in testing | The README and `package.json` are read from there |
| `llama-3.1-8b-instant` was shut down on 16 August 2026 for free and developer accounts | Groq docs [9] | Moved to `openai/gpt-oss-20b`, with a setting to change it |
| Groq's published limits and prices for that model differ between its pages | Search summaries | Check your own limits in the Groq console |
| Vercel deprecated Node 20 on 1 October 2026 | Vercel [10] | Moved to Node 22 |

## 6. What this led to

| Finding | Decision |
| --- | --- |
| AI scores had no evidence | Rules set the score. The same facts always give the same score |
| Scorecard shows a reason for every check | Every check has a detail line, and a fix when marks are lost |
| Numbers without context mislead | Checks that can't be answered are left out, and the limits are stated |
| Not every reader wants 26 results | "Fix first" ranks problems by the points they would add |
| AI is good at summarising | It writes a short review from the check results and is told not to judge code it hasn't seen |
| AI services fail and change | The report works without AI, replies are checked, and the model is a setting |
| README text goes into the AI prompt | It is marked as untrusted, and the model is told to ignore instructions in it |

### One correction from real use

At first, "Shared knowledge" used all commits ever made. `expressjs/express` then looked dependent on one person, because an early author still owns much of its history. The check now uses the latest commits when at least 10 are available, which better answers who holds the project up *today*.

## 7. Results on real repositories

| Repository | Score | Checked on |
| --- | --- | --- |
| `facebook/react` | 98 | Vercel preview, before the correction above |
| `expressjs/express` | 87 | Vercel preview, before the correction above |
| `ChitkulLakshya/GitGlance`, `main` branch before the rebuild | 41 | Vercel preview, 25 December 2026 |

These show the score separates well-kept projects from neglected ones. Three repositories are not a validation study.

## 8. Limits of this work

- **The weights are judgement.** They follow the sources in spirit, but no data was used to fit them.
- **Nothing here proves that a higher score means a better project.** That would need many repositories and an independent measure of outcomes.
- **Presence is not quality.** A test file may test nothing, and a security policy may be ignored.
- **One size for all.** A finished small library is judged by the same rules as a large framework.
- **GitHub only.** Work discussed or hosted elsewhere isn't seen.
- **The AI still slips.** It is told not to treat test files as coverage, yet a review on 25 December 2026 described missing tests as "indicating low test coverage".

## 9. Questions for further study

1. Do scores change after maintainers follow the "Fix first" list?
2. How closely do GitGlance and Scorecard agree across a few hundred repositories?
3. Would weights that depend on project size or age be fairer?
4. Do readers trust a score more when they can see the evidence?

## How far to trust each source

Several sites were blocked in the environment where this was written, so some sources were only seen through search results.

| Label | Meaning |
| --- | --- |
| **Read** | The page itself was opened and read |
| **Summary** | Only search results or excerpts were seen. Open the link before quoting it |

## Sources

1. OpenSSF, *Scorecard* README. https://github.com/ossf/scorecard. **Read**
2. OpenSSF, *Scorecard checks*. https://github.com/ossf/scorecard/blob/main/docs/checks.md. **Read**
3. Zahan et al., *OpenSSF Scorecard: On the Path Toward Ecosystem-wide Automated Security Metrics*. https://arxiv.org/abs/2208.03412. **Summary**
4. CHAOSS, *Metrics Model: Starter Project Health*. https://www.chaoss.community/kb/metrics-model-starter-project-health/. **Summary**
5. CHAOSS, *Metric: Contributor Absence Factor*. https://www.chaoss.community/kb/metric-contributor-absence-factor/. **Summary**
6. Yehudi et al., *Individual context-free online community health indicators fail to identify open source software sustainability*. https://arxiv.org/abs/2309.12120. **Summary**
7. GitHub, *Rate limits for the REST API*. https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api. **Read**, from the page's source file. The figures of 60 and 5,000 sit in a shared snippet that was not opened
8. GitHub, *REST API endpoints for repository statistics*. https://docs.github.com/en/rest/metrics/statistics. **Read**, from the page's source file
9. Groq, *Model deprecations*. https://console.groq.com/docs/deprecations. **Summary**
10. Vercel, *Node.js 26 LTS is now generally available*. https://vercel.com/changelog/node-js-26-lts-is-now-generally-available-on-vercel. **Summary**
