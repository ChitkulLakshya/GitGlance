# Scoring

Every rule lives in [`api/_lib/checks.js`](../api/_lib/checks.js). If this page and that file disagree, the file is right.

The score measures how well a project is looked after. It doesn't say whether the code is correct, fast or secure, and it doesn't predict the project's future.

## How the total is worked out

1. Each check earns between none and all of its points.
2. A category's score is the points earned divided by the points available, as a percentage.
3. The total is the average of the categories, using the weights below.
4. A check that can't be answered is marked "Not scored" (`na` in the API) and is taken out of both sides of the sum. If a whole category can't be answered, its weight is taken out too.

| Category | Weight | Checks |
| --- | --- | --- |
| Documentation | 20 | 5 |
| Testing & CI | 20 | 3 |
| Maintenance | 20 | 5 |
| Community | 15 | 5 |
| Security | 15 | 4 |
| Code structure | 10 | 4 |

| Score | Label |
| --- | --- |
| 85 to 100 | Excellent health |
| 70 to 84 | Good health |
| 55 to 69 | Fair health |
| 40 to 54 | Needs work |
| 0 to 39 | High risk |

"Fix first" lists every check that lost marks, ordered by how much the total would rise if that one check passed.

## Worked example

GitGlance's own `main` branch, before the rebuild, on 25 December 2026:

| Category | Points | Score | Weight | Adds |
| --- | --- | --- | --- | --- |
| Documentation | 15 of 23 | 65 | 20 | 13.0 |
| Testing & CI | 4 of 24 | 17 | 20 | 3.3 |
| Maintenance | 7.3 of 23 | 32 | 20 | 6.3 |
| Community | 0 of 14 | 0 | 15 | 0 |
| Security | 9 of 17 | 53 | 15 | 7.9 |
| Code structure | 13 of 13 | 100 | 10 | 10.0 |
| **Total** | | | | **41** |

Community has 14 points instead of 18 because there were too few closed pull requests to judge.

## The checks

"Worth" is how much of the 100 a check controls when every check can be answered.

### Documentation

| Check | Points | Worth | Full marks | Part marks | None |
| --- | --- | --- | --- | --- | --- |
| README explains the project | 10 | 8.7 | 250 words and 3 headings | 80 words: half. Fewer: a fifth | No README |
| Setup steps you can copy | 5 | 4.3 | A setup or usage heading, and a code block | One of the two: half | Neither |
| Repository description | 3 | 2.6 | Set on GitHub | | Empty |
| Topics for discovery | 2 | 1.7 | 3 topics | 1 or 2: half | No topics |
| Docs or changelog beyond the README | 3 | 2.6 | A docs folder or changelog | | Neither |

Words inside code blocks, links, badges and HTML tags don't count. A `#` comment inside a code block isn't mistaken for a heading.

### Testing & CI

| Check | Points | Worth | Full marks | Part marks | None |
| --- | --- | --- | --- | --- | --- |
| Automated tests | 12 | 10.0 | 1 test file for every 10 source files | Some tests: half | No test files |
| Continuous integration | 8 | 6.7 | A config for GitHub Actions, GitLab, CircleCI, Travis, Azure, Jenkins or similar | | None found |
| Linting or formatting rules | 4 | 3.3 | A config for ESLint, Prettier, Biome, Ruff, RuboCop or similar | | None found |

This counts test files. It doesn't run them or measure coverage. A Rust project with no test files gets "na", because Rust tests often sit inside source files.

### Maintenance

| Check | Points | Worth | Full marks | Part marks | None |
| --- | --- | --- | --- | --- | --- |
| Open for changes | 4 | 3.5 | Not archived | | Archived |
| Recent commits | 8 | 7.0 | Within 60 days | Within 180 days: 60%. Within a year: 30% | Over a year |
| Steady pace | 4 | 3.5 | Commits in 6 of the last 12 weeks | 2 to 5 weeks: half | 0 or 1 week |
| Published releases | 4 | 3.5 | A release within a year | An older release: 40% | No releases |
| Shared knowledge | 3 | 2.6 | 3 or more people wrote half of the commits | 2 people: 70%. 1 person: 30% | |

Shared knowledge uses up to 100 of the latest commits from the past year. Bots and merges are left out. With fewer than 10 commits left, it uses GitHub's all-time totals instead, which may include merges.

It isn't scored when:

- the 100 commits cover less than 30 days and point to only 1 or 2 people. On a very busy project, that says little about who does the work.
- the 100 commits cover less than 30 days and fewer than 10 are left without bots and merges.
- it needs the all-time totals, but GitHub lists 100 or more people. GitGlance reads only the first 100, so it can't tell what half of the work is.

### Community

| Check | Points | Worth | Full marks | Part marks | None |
| --- | --- | --- | --- | --- | --- |
| Open source license | 8 | 6.7 | A license GitHub recognises | An unrecognised license file: 70% | No license |
| Contribution guide | 3 | 2.5 | Found | | Missing |
| Code of conduct | 1 | 0.8 | Found | | Missing |
| Issue and pull request templates | 2 | 1.7 | Both | One: half | Neither |
| Pull requests get merged | 4 | 3.3 | 60% of recent closed ones merged | 30%: half. Less: a fifth | |

The last check looks at up to 50 recently updated closed pull requests, without bots. It needs at least 5. Guides, conduct and templates set for a whole organisation count too, when GitHub reports them.

### Security

| Check | Points | Worth | Full marks | Part marks | None |
| --- | --- | --- | --- | --- | --- |
| No secret-looking files | 6 | 5.3 | None found | | A `.env`, private key or credentials file |
| Security policy | 4 | 3.5 | `SECURITY.md` found | | Missing |
| Automatic dependency updates | 4 | 3.5 | Dependabot or Renovate configured | | Neither |
| Locked dependency versions | 3 | 2.6 | A lockfile | | Dependencies without one |

Secrets are found by file name only. The contents are never read, and test, example and documentation folders are skipped. Projects with no dependency file get "na" for the last two.

### Code structure

| Check | Points | Worth | Full marks | Part marks | None |
| --- | --- | --- | --- | --- | --- |
| .gitignore in place | 3 | 2.3 | Found | | Missing |
| No generated files committed | 4 | 3.1 | None found | Build output: half | Installed packages or caches such as `node_modules` |
| No oversized files | 2 | 1.5 | Nothing over 5 MB | Any over 5 MB: 30% | |
| Source files stay readable | 4 | 3.1 | At most 3% of source files over 60 KB | More: 30% | |

## When the facts are incomplete

A check is only scored on what was actually seen:

| Situation | Not scored |
| --- | --- |
| GitHub cut the file list short, as it does for very large repositories | Anything that depends on files that weren't listed, including a clean result for secrets, generated files and file sizes. A secret-looking file that *was* listed still fails |
| The README couldn't be loaded, or is over 1 MB | Both README checks |
| GitHub didn't return all recent commits | Steady pace, unless the commits seen already earn full marks |

Only the first 100,000 characters of a README are read.

## Changing a rule

1. Edit the check in `api/_lib/checks.js`. Return `pass`, `partial`, `fail` or `na`, with a detail line that says what was seen.
2. Add a fix for anything short of a pass.
3. Add or update a test in `tests/api.test.js`, then run `npm test`.
4. Update this page. If you add or remove a check, also update the number 26 in the README.

Changing points moves everyone's scores, including badges already in READMEs.
