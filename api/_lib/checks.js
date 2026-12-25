/**
 * The scoring model. Pure functions only: facts in, scored checks out.
 *
 * Every check answers one question about the repository, says what it saw, and
 * says what to do about it. A check that can't be answered returns `na` and is
 * left out of the score instead of counting against the repo.
 */
const CATEGORIES = [
  { id: 'documentation', label: 'Documentation', weight: 20 },
  { id: 'testing', label: 'Testing & CI', weight: 20 },
  { id: 'maintenance', label: 'Maintenance', weight: 20 },
  { id: 'community', label: 'Community', weight: 15 },
  { id: 'security', label: 'Security', weight: 15 },
  { id: 'structure', label: 'Code structure', weight: 10 },
];

const DAY = 86_400_000;
const SOURCE = /\.(jsx?|tsx?|mjs|cjs|vue|svelte|py|go|rs|rb|java|kts?|cs|cpp|cc|c|h|hpp|php|swift|scala|dart|exs?|erl|hs|clj|lua|r|jl|zig|m|sh)$/i;
const VENDORED = /(^|\/)(node_modules|bower_components|__pycache__|\.next|\.venv|venv|\.gradle)\//;
const BUILD_OUTPUT = /^(dist|build|out|target)\//;
const TEST_FILE = new RegExp(
  [
    '(^|/)(tests?|__tests__|specs?|e2e|cypress|testing)/',
    '\\.(test|spec|cy)\\.[a-z]+$',
    '(^|/)test_[^/]+\\.py$',
    '_(test|spec)\\.(go|py|rb|dart|exs|cc|cpp|c)$',
    'Tests?\\.(java|kt|cs|swift|php|scala)$',
  ].join('|')
);
const CI_FILE = /^(\.github\/workflows\/[^/]+\.ya?ml|\.gitlab-ci\.yml|\.circleci\/config\.yml|\.travis\.yml|azure-pipelines\.yml|Jenkinsfile|\.buildkite\/.+|bitbucket-pipelines\.yml|\.drone\.yml|\.cirrus\.yml|appveyor\.yml)$/;
const LINT_FILE = /(^|\/)(\.?eslint(rc|\.config)[^/]*|\.?prettier(rc|\.config)[^/]*|biome\.jsonc?|\.stylelintrc[^/]*|\.?ruff\.toml|\.flake8|\.pylintrc|\.pre-commit-config\.yaml|\.golangci\.ya?ml|\.?rustfmt\.toml|\.?clippy\.toml|\.rubocop\.yml|\.clang-(format|tidy)|\.swiftlint\.yml|checkstyle\.xml|phpcs\.xml[^/]*|\.php-cs-fixer[^/]*|\.oxlintrc\.json|dprint\.json|analysis_options\.yaml)$/;
const MANIFEST = /(^|\/)(package\.json|requirements\.txt|pyproject\.toml|Pipfile|Cargo\.toml|go\.mod|Gemfile|composer\.json|pubspec\.yaml)$/;
const LOCKFILE = /(^|\/)(package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|poetry\.lock|uv\.lock|pdm\.lock|Pipfile\.lock|Cargo\.lock|go\.sum|Gemfile\.lock|composer\.lock|pubspec\.lock)$/;
const SECRET_FILE = /(^|\/)(\.env(\.local|\.production|\.prod)?|id_(rsa|dsa|ecdsa|ed25519)|[^/]+\.(pem|p12|pfx|keystore|jks)|credentials\.json|service-?account[^/]*\.json)$/i;
const SAMPLE_PATH = /(^|\/)(tests?|__tests__|fixtures?|testdata|examples?|samples?|docs?|mocks?|templates?|spec|e2e|integration)\//i;
const DEP_BOT = /^(\.github\/(dependabot\.ya?ml|renovate\.json5?)|\.gitlab\/renovate\.json5?|renovate\.json5?|\.renovaterc(\.json5?)?)$/;

const plural = (n, word) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;
const listSome = (paths, n = 3) =>
  paths.slice(0, n).join(', ') + (paths.length > n ? ` and ${paths.length - n} more` : '');

const ago = (days) => {
  if (days < 1) return 'today';
  if (days < 60) return `${plural(Math.floor(days), 'day')} ago`;
  if (days < 730) return `${plural(Math.round(days / 30.4), 'month')} ago`;
  return `${plural(Math.floor(days / 365), 'year')} ago`;
};

const README_LIMIT = 100_000;

/**
 * Read a README the way a visitor would: words, headings, code, how-to parts.
 * Anyone can put anything in a README, so the text is capped and no pattern may
 * scan past the next opening character. Otherwise a file full of "<" takes
 * minutes to parse and blocks every other visitor.
 */
const readReadme = (full) => {
  if (full == null) return null;
  const markdown = full.slice(0, README_LIMIT);
  const fences = /^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1/gm;
  const codeBlocks = (markdown.match(fences) || []).length + (markdown.match(/^\.\. code(-block)?::/gm) || []).length;
  // Without this, "# install deps" inside a shell snippet would count as a heading.
  const text = markdown
    .replace(fences, ' ')
    .split('<!--')
    .map((part, i) => (i && part.includes('-->') ? part.slice(part.indexOf('-->') + 3) : part))
    .join(' ');
  const prose = text
    .replace(/<[^<>]+>/g, ' ')
    .replace(/!\[[^[\]]*\]\([^()]*\)/g, ' ')
    .replace(/\[([^[\]]*)\]\([^()]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ');
  const words = (prose.match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
  const headings = [
    ...text.matchAll(/^ {0,3}#{1,4}[ \t]+(.+)$/gm),
    ...text.matchAll(/^(\S.*)\n(?:={3,}|-{3,}|~{3,})[ \t]*$/gm),
    ...text.matchAll(/<h[1-4][^<>]*>((?:(?!<h[1-4])[\s\S])*?)<\/h[1-4]>/gi),
  ].map((m) => m[1].replace(/<[^<>]+>/g, '').trim());
  const howTo = /install|usage|getting started|quick ?start|set ?up|how to|running|example|development|documentation/i;
  return { words, codeBlocks, headings: headings.length, hasGuide: headings.some((h) => howTo.test(h)) };
};

/** Smallest group of people behind half the commits (CHAOSS contributor absence factor). */
const absenceFactor = (contributors) => {
  const total = contributors.reduce((sum, c) => sum + c.commits, 0);
  if (!total) return null;
  let sum = 0;
  for (let i = 0; i < contributors.length; i += 1) {
    sum += contributors[i].commits;
    if (sum * 2 >= total) return i + 1;
  }
  return contributors.length;
};

/**
 * Who holds the project up today. A founder who left years ago can still own
 * most of the all-time commits, so recent work decides when there is enough.
 * Two samples can't settle it and give null: commits that cover only a few busy
 * days, unless they already show three people, and a contributor list cut short.
 */
const sharedKnowledge = ({ authors, brief }, { people, capped }) => {
  const recent = authors.reduce((sum, a) => sum + a.commits, 0) >= 10;
  const factor = absenceFactor(recent ? authors : people);
  const unsettled = recent ? brief && factor < 3 : brief || capped;
  return { absenceFactor: unsettled ? null : factor, absenceBasis: recent ? 'recent' : 'all' };
};

const pass = (detail) => ({ status: 'pass', ratio: 1, detail });
const partial = (ratio, detail, fix) => ({ status: 'partial', ratio, detail, fix });
const fail = (detail, fix) => ({ status: 'fail', ratio: 0, detail, fix });
const na = (detail) => ({ status: 'na', ratio: 0, detail });

const buildChecks = (facts) => {
  const { repo, files, truncated, readme, languages, commits, contributors, releases, pulls, profile, now } = facts;
  const community = profile?.files || {};
  const paths = files ? files.map((f) => f.path) : null;
  const own = paths ? paths.filter((p) => !VENDORED.test(p)) : [];
  const source = own.filter((p) => SOURCE.test(p));
  const find = (re) => own.filter((p) => re.test(p));

  // GitHub cuts off very large trees. "We didn't see it" is not "it isn't there".
  const missing = (result) => {
    if (!paths) return na("GitHub didn't return a file list.");
    if (truncated) return na('Too many files to list them all, so this could not be confirmed.');
    return result;
  };

  const checks = [];
  const add = (category, id, label, max, result) => checks.push({ category, id, label, max, ...result });

  // Documentation
  // null: there is no README. undefined: there may be one, but it couldn't be read.
  const r = readReadme(readme);
  const unreadable = readme === undefined && na("The README couldn't be read, so this is not scored.");
  add('documentation', 'readme', 'README explains the project', 10,
    unreadable ? unreadable
      : !r ? fail('No README found.', 'Add a README.md that says what the project does, who it is for and how to run it.')
      : r.words >= 250 && r.headings >= 3 ? pass(`${plural(r.words, 'word')} under ${plural(r.headings, 'heading')}.`)
      : r.words >= 80 ? partial(0.5, `${plural(r.words, 'word')} under ${plural(r.headings, 'heading')}. That is short for a newcomer.`, 'Expand the README past 250 words with sections for features, setup, configuration and usage.')
      : partial(0.2, `Only ${plural(r.words, 'word')}.`, 'Write a fuller README: what it does, a screenshot or example, setup and usage.'));
  add('documentation', 'readme-guide', 'Setup steps you can copy', 5,
    unreadable ? unreadable
      : !r ? fail('No README to hold setup steps.', 'Add a "Getting started" section with the exact commands to install and run the project.')
      : r.hasGuide && r.codeBlocks ? pass(`A how-to section and ${plural(r.codeBlocks, 'code block')}.`)
      : r.hasGuide || r.codeBlocks ? partial(0.5, r.hasGuide ? 'A how-to section, but no code blocks.' : 'Code blocks, but no setup or usage heading.', 'Put copyable install and run commands under a "Getting started" heading.')
      : fail('No setup section and no code blocks.', 'Add a "Getting started" section with the exact commands to install and run the project.'));
  add('documentation', 'description', 'Repository description', 3,
    repo.description ? pass('Set on GitHub.') : fail('Empty.', 'Add a one-line description in the About panel on GitHub.'));
  const topics = repo.topics || [];
  add('documentation', 'topics', 'Topics for discovery', 2,
    topics.length >= 3 ? pass(`${topics.length} topics.`)
      : topics.length ? partial(0.5, `Only ${plural(topics.length, 'topic')}.`, 'Add at least three topics so people can find the repo in GitHub search.')
      : fail('No topics.', 'Add at least three topics so people can find the repo in GitHub search.'));
  const docs = find(/^(docs?|documentation|website|wiki)\/|^changelog(\.[a-z]+)?$|^(history|changes)(\.[a-z]+)?$/i);
  add('documentation', 'extra-docs', 'Docs or changelog beyond the README', 3,
    docs.length ? pass(`Found ${listSome(docs, 2)}.`)
      : missing(fail('No docs folder or changelog.', 'Start a CHANGELOG.md, or a docs/ folder for anything too long for the README.')));

  // Testing & CI
  const tests = source.filter((p) => TEST_FILE.test(p));
  const nonTest = source.length - tests.length;
  const ratio = nonTest ? tests.length / nonTest : tests.length;
  add('testing', 'tests', 'Automated tests', 12,
    paths && !source.length ? na('No source files to test.')
      : tests.length && truncated ? missing()
      : tests.length && ratio >= 0.1 ? pass(`${plural(tests.length, 'test file')} for ${plural(nonTest, 'source file')}.`)
      : tests.length ? partial(0.5, `${plural(tests.length, 'test file')} for ${plural(nonTest, 'source file')}.`, 'Widen coverage, starting with the code that changes most often.')
      : languages[0]?.name === 'Rust' ? na('No test files, but Rust tests often live inside source files, which are not read here.')
      : missing(fail(`No test files among ${plural(source.length, 'source file')}.`, 'Add a test runner and cover the most important path first.')));
  const ci = find(CI_FILE);
  add('testing', 'ci', 'Continuous integration', 8,
    ci.length ? pass(`Runs from ${listSome(ci, 2)}.`)
      : missing(fail('No CI configuration found.', 'Add a GitHub Actions workflow that installs, lints, tests and builds on every pull request.')));
  const lint = find(LINT_FILE);
  add('testing', 'lint', 'Linting or formatting rules', 4,
    lint.length ? pass(`Configured in ${listSome(lint, 2)}.`)
      : paths && !source.length ? na('No source files to lint.')
      : missing(fail('No linter or formatter config found.', 'Add a linter and formatter config so style is settled by tools, not reviews.')));

  // Maintenance
  const lastCommit = commits.latest || repo.pushed_at;
  const idle = (now - Date.parse(lastCommit)) / DAY;
  add('maintenance', 'archived', 'Open for changes', 4,
    repo.archived ? fail('Archived: read-only on GitHub.', 'Unarchive it to keep maintaining it, or point people to a replacement in the README.')
      : pass('Not archived.'));
  add('maintenance', 'recency', 'Recent commits', 8,
    !lastCommit ? na("GitHub didn't say when the last commit was.")
      : idle <= 60 ? pass(`Last commit ${ago(idle)}.`)
      : idle <= 365 ? partial(idle <= 180 ? 0.6 : 0.3, `Last commit ${ago(idle)}.`, 'If the project is alive, merge pending work or publish a note about its status.')
      : fail(`Last commit ${ago(idle)}.`, 'Say in the README whether the project is finished, paused or looking for maintainers.'));
  const activeWeeks = commits.weeks.slice(-12).filter((w) => w.commits > 0).length;
  add('maintenance', 'cadence', 'Steady pace', 4,
    activeWeeks >= 6 ? pass(`Commits in ${activeWeeks} of the last 12 weeks.`)
      : !commits.complete ? na("GitHub didn't return the full commit history.")
      : activeWeeks >= 2 ? partial(0.5, `Commits in ${activeWeeks} of the last 12 weeks.`, 'Ship smaller changes more often so users can see progress.')
      : fail(`Commits in ${activeWeeks} of the last 12 weeks.`, 'Ship smaller changes more often so users can see progress.'));
  const latestRelease = releases?.[0];
  const releaseAge = latestRelease ? (now - Date.parse(latestRelease.published_at || latestRelease.created_at)) / DAY : null;
  add('maintenance', 'releases', 'Published releases', 4,
    !releases ? na("GitHub didn't return releases.")
      : !latestRelease ? fail('No releases.', 'Tag a version and publish a GitHub release with short notes.')
      : releaseAge <= 365 ? pass(`${latestRelease.tag_name}, ${ago(releaseAge)}.`)
      : partial(0.4, `${latestRelease.tag_name}, ${ago(releaseAge)}.`, 'Publish a new release for the changes since the last one.'));
  const { absenceFactor: factor, absenceBasis } = sharedKnowledge(commits, contributors);
  const work = absenceBasis === 'recent' ? 'recent commits' : 'all commits';
  add('maintenance', 'absence-factor', 'Shared knowledge', 3,
    factor === null ? na('Not enough contributor data to judge.')
      : factor >= 3 ? pass(`${factor} people wrote half of ${work}.`)
      : factor === 2 ? partial(0.7, `2 people wrote half of ${work}.`, 'Bring in another regular contributor so the project survives someone leaving.')
      : partial(0.3, `One person wrote at least half of ${work}.`, 'Label a few starter issues and review outside pull requests quickly to grow a second maintainer.'));

  // Community
  const licence = repo.license && repo.license.spdx_id !== 'NOASSERTION' ? repo.license : null;
  const hasLicenceFile = repo.license || find(/^(licen[cs]e|copying)(\.[a-z]+)?$/i).length;
  add('community', 'license', 'Open source license', 8,
    licence ? pass(`${licence.spdx_id || licence.name}.`)
      : hasLicenceFile ? partial(0.7, "A license file GitHub doesn't recognise.", 'Use an unmodified standard license text so GitHub can identify it.')
      : missing(fail('No license, so nobody else has clear permission to use the code.', 'Add a LICENSE file. MIT and Apache-2.0 are common choices.')));
  const meta = (re) => own.some((p) => re.test(p));
  add('community', 'contributing', 'Contribution guide', 3,
    community.contributing || meta(/^(\.github\/|docs\/)?contributing(\.[a-z]+)?$/i) ? pass('Found.')
      : missing(fail('No CONTRIBUTING file.', 'Add CONTRIBUTING.md covering local setup, branch rules and how to open a pull request.')));
  add('community', 'conduct', 'Code of conduct', 1,
    community.code_of_conduct || community.code_of_conduct_file || meta(/^(\.github\/|docs\/)?code[-_]of[-_]conduct(\.[a-z]+)?$/i) ? pass('Found.')
      : missing(fail('No code of conduct.', 'Add CODE_OF_CONDUCT.md. GitHub offers a ready template.')));
  const templates = [
    (community.issue_template || meta(/^\.github\/issue_template/i)) && 'issues',
    (community.pull_request_template || meta(/^(\.github\/|docs\/)?pull_request_template/i)) && 'pull requests',
  ].filter(Boolean);
  add('community', 'templates', 'Issue and pull request templates', 2,
    templates.length === 2 ? pass('Both found.')
      : templates.length ? missing(partial(0.5, `Only for ${templates[0]}.`, `Add a template for ${templates[0] === 'issues' ? 'pull requests' : 'issues'} too.`))
      : missing(fail('None found.', 'Add templates under .github/ so reports arrive with the details you need.')));
  add('community', 'pull-requests', 'Pull requests get merged', 4,
    !pulls || pulls.closed < 5 ? na('Too few closed pull requests to judge.')
      : pulls.mergedShare >= 0.6 ? pass(`${pulls.merged} of the last ${pulls.closed} closed were merged.`)
      : partial(pulls.mergedShare >= 0.3 ? 0.5 : 0.2, `${pulls.merged} of the last ${pulls.closed} closed were merged.`, 'State in the contribution guide what you accept, so fewer pull requests are turned away.'));

  // Security
  const secrets = find(SECRET_FILE).filter((p) => !SAMPLE_PATH.test(p));
  add('security', 'secrets', 'No secret-looking files', 6,
    secrets.length ? fail(`Check ${listSome(secrets)}.`, 'If these hold real keys, revoke the keys first, then remove the files and add them to .gitignore.')
      : missing(pass('No .env, key or credential files are committed.')));
  add('security', 'policy', 'Security policy', 4,
    meta(/^(\.github\/|docs\/)?security(\.[a-z]+)?$/i) ? pass('Found.')
      : missing(fail('No SECURITY.md in this repo.', 'Add SECURITY.md saying how to report a vulnerability privately.')));
  const manifests = find(MANIFEST);
  add('security', 'dependency-updates', 'Automatic dependency updates', 4,
    meta(DEP_BOT) ? pass('Dependabot or Renovate is configured.')
      : paths && !manifests.length ? na('No dependency manifest found.')
      : missing(fail('Neither Dependabot nor Renovate is configured.', 'Add .github/dependabot.yml with weekly updates for your package manager.')));
  const locks = find(LOCKFILE);
  add('security', 'lockfile', 'Locked dependency versions', 3,
    locks.length ? pass(`Found ${listSome(locks, 2)}.`)
      : paths && !manifests.length ? na('No dependency manifest found.')
      : missing(fail('Dependencies are declared but not locked.', 'Commit the lockfile so everyone installs the same versions.')));

  // Code structure
  const has = (re) => paths?.some((p) => re.test(p));
  const vendored = paths ? paths.filter((p) => VENDORED.test(p)) : [];
  const built = own.filter((p) => BUILD_OUTPUT.test(p) && /\.(js|css|map|class|o|exe|dll|jar)$/i.test(p));
  add('structure', 'gitignore', '.gitignore in place', 3,
    has(/^\.gitignore$/) ? pass('Found.') : missing(fail('Missing.', 'Add a .gitignore for your language. GitHub keeps templates for most of them.')));
  add('structure', 'generated', 'No generated files committed', 4,
    vendored.length ? fail(`${plural(vendored.length, 'installed or cached file')}, such as ${vendored[0]}.`, 'Remove them with git rm -r --cached and add the folder to .gitignore.')
      : built.length ? partial(0.5, `Build output is committed, such as ${built[0]}.`, "Build in CI instead, unless users install straight from this repo.")
      : missing(pass('None found.')));
  const big = files ? files.filter((f) => f.size > 5_000_000) : [];
  add('structure', 'large-files', 'No oversized files', 2,
    big.length ? partial(0.3, `${plural(big.length, 'file')} over 5 MB, such as ${big[0].path}.`, 'Move large binaries to Git LFS or a release asset.')
      : missing(pass('Everything is under 5 MB.')));
  const code = files ? files.filter((f) => SOURCE.test(f.path) && !VENDORED.test(f.path) && !BUILD_OUTPUT.test(f.path) && !/\.min\./.test(f.path)) : [];
  const giants = code.filter((f) => f.size > 60_000).sort((a, b) => b.size - a.size);
  add('structure', 'file-size', 'Source files stay readable', 4,
    paths && !code.length ? na('No source files.')
      : truncated ? missing()
      : giants.length / (code.length || 1) > 0.03 ? partial(0.3, `${plural(giants.length, 'source file')} over 60 KB. Largest: ${giants[0].path}.`, 'Split the largest files along the seams that already exist in them.')
      : missing(pass(giants.length ? `Only ${plural(giants.length, 'source file')} over 60 KB.` : 'No source file is over 60 KB.')));

  return checks;
};

const scoreRepo = (facts) => {
  const raw = buildChecks(facts);
  const groups = CATEGORIES.map((category) => {
    const checks = raw.filter((c) => c.category === category.id);
    const max = checks.reduce((sum, c) => sum + (c.status === 'na' ? 0 : c.max), 0);
    return { category, checks, max, got: checks.reduce((sum, c) => sum + c.ratio * c.max, 0) };
  });
  const totalWeight = groups.reduce((sum, g) => sum + (g.max ? g.category.weight : 0), 0) || 1;

  const categories = groups.map(({ category, checks, max, got }) => ({
    id: category.id,
    label: category.label,
    weight: category.weight,
    score: max ? Math.round((got / max) * 100) : null,
    checks: checks.map(({ max: points, category: _category, ...check }) => ({
      ...check,
      // What fixing this one check would add to the overall score.
      gain: check.status === 'na' ? 0 : Math.round((((1 - check.ratio) * points) / max) * (category.weight / totalWeight) * 1000) / 10,
    })),
  }));
  const score = Math.round(
    groups.reduce((sum, g) => sum + (g.max ? (g.got / g.max) * g.category.weight : 0), 0) / totalWeight * 100
  );
  return { score, categories };
};

module.exports = { CATEGORIES, scoreRepo, readReadme, absenceFactor, sharedKnowledge };
