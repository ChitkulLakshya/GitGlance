import type { Check, Report } from "./api";
import { formatDay, plural } from "./format";

export const verdict = (score: number) =>
  score >= 85 ? "Excellent health" : score >= 70 ? "Good health" : score >= 55 ? "Fair health" : score >= 40 ? "Needs work" : "High risk";

/**
 * Checks that came out differently. Two partial passes can earn different
 * points, so compare `ratio` as well. Not `gain`: that also depends on which
 * other checks were scored.
 */
export const differences = (a: Report, b: Report) =>
  a.categories
    .flatMap((c, i) => c.checks.map((check, j) => ({ a: check, b: b.categories[i].checks[j] })))
    .filter((p) => p.a.status !== p.b.status || p.a.ratio !== p.b.ratio);

/** The count is a floor, or missing, while GitHub hasn't returned the full history. */
export const yearOfCommits = ({ total, complete }: Report["activity"]) =>
  complete ? plural(total, "commit") : total ? `at least ${plural(total, "commit")}` : "an unknown number of commits";

/** Everything short of a full pass, biggest win first. */
export const fixes = (report: Report): (Check & { category: string })[] =>
  report.categories
    .flatMap((c) => c.checks.map((check) => ({ ...check, category: c.label })))
    .filter((c) => c.fix && c.gain > 0)
    .sort((a, b) => b.gain - a.gain);

export const badgeMarkdown = (fullName: string, origin: string) =>
  `[![GitGlance score](${origin}/api/badge/${fullName}.svg)](${origin}/r/${fullName})`;

const MARK = { pass: "✅", partial: "🟡", fail: "❌", na: "➖" };

export const toMarkdown = (report: Report, link: string) => {
  const { repo } = report;
  const todo = fixes(report).slice(0, 5);
  return [
    `# ${repo.fullName}: ${report.score}/100`,
    "",
    ...(repo.description ? [repo.description, ""] : []),
    `**${verdict(report.score)}.** ${plural(repo.stars, "star")}, ${yearOfCommits(report.activity)} in the last year, ${repo.license ?? "no recognised"} license.`,
    "",
    ...(todo.length ? ["## Fix first", "", ...todo.map((c, i) => `${i + 1}. **${c.label}** (+${c.gain}): ${c.fix}`), ""] : []),
    "## Checks",
    "",
    ...report.categories.flatMap((c) => [
      `### ${c.label}: ${c.score === null ? "not scored" : `${c.score}/100`}`,
      "",
      ...c.checks.map((k) => `- ${MARK[k.status]} ${k.label}: ${k.detail}`),
      "",
    ]),
    `Checked ${formatDay(report.analyzedAt)} with [GitGlance](${link})`,
    "",
  ].join("\n");
};
