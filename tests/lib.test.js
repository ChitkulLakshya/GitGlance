// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parseTarget, targetPath } from '../src/lib/parse-target';
import { formatCount, timeAgo } from '../src/lib/format';
import { differences, toMarkdown } from '../src/lib/report';
import checks from '../api/_lib/checks.js';

describe('parseTarget', () => {
  it.each([
    ['https://github.com/facebook/react', '/r/facebook/react'],
    ['github.com/vercel/next.js/tree/canary?tab=readme#top', '/r/vercel/next.js'],
    ['git@github.com:a/b.git', '/r/a/b'],
    ['ssh://git@github.com/a/b.git', '/r/a/b'],
    [' facebook/react ', '/r/facebook/react'],
    ['@torvalds', '/u/torvalds'],
    ['https://github.com/torvalds/', '/u/torvalds'],
  ])('%s opens %s', (input, path) => expect(targetPath(parseTarget(input))).toBe(path));

  it.each(['', '   ', 'https://gitlab.com/a/b', 'two words', 'a/..', '-bad/x', 'javascript:alert(1)'])(
    'rejects "%s"', (input) => expect(parseTarget(input)).toBeNull());
});

describe('format', () => {
  it('shortens large numbers only', () => {
    expect(formatCount(9999)).toBe('9,999');
    expect(formatCount(245_300)).toBe('245.3K');
  });
  it.each([[0.01, 'just now'], [0.5, '12 hours ago'], [1, 'yesterday'], [60, '2 months ago'], [350, 'last year'], [800, '2 years ago']])(
    '%s days old reads "%s"', (days, text) => {
      const now = Date.now();
      expect(timeAgo(new Date(now - days * 86_400_000).toISOString(), now)).toBe(text);
    });
});

describe('missing data', () => {
  it('does not invent a date', () => expect(timeAgo(null)).toBe('Unknown'));

  it.each([
    [{ total: 100, complete: true }, '0 stars, 100 commits in the last year'],
    [{ total: 100, complete: false }, 'at least 100 commits in the last year'],
    [{ total: 0, complete: false }, 'an unknown number of commits in the last year'],
  ])('exports %o as "%s"', (activity, text) => {
    const report = { repo: { fullName: 'a/b', stars: 0, license: 'MIT' }, score: 50, categories: [], activity, analyzedAt: '2026-01-01' };
    expect(toMarkdown(report, 'https://x.test')).toContain(text);
  });
});

describe('comparing reports', () => {
  const report = (...checks) => ({ categories: [{ checks }] });
  const partial = { status: 'partial', ratio: 0.5, gain: 4 };
  it.each([
    ['another status', { status: 'pass', ratio: 1, gain: 0 }, 1],
    ['the same status but other points', { ...partial, ratio: 0.8 }, 1],
    ['the same result, worth more elsewhere', { ...partial, gain: 9 }, 0],
  ])('%s', (_label, other, count) => expect(differences(report(partial), report(other))).toHaveLength(count));
});

describe('shared knowledge', () => {
  const by = (...counts) => counts.map((commits) => ({ commits }));
  it.each([
    ['recent work decides', [by(40, 30, 30), false], [by(900), false], 2, 'recent'],
    ['a few busy days cannot show that few people do it', [by(40, 30, 30), true], [by(900), false], null, 'recent'],
    ['a few busy days of mostly merges prove nothing', [by(3, 3, 3), true], [by(900, 20), false], null, 'all'],
    ['a few busy days can prove it is shared', [by(20, 20, 20, 20, 20), true], [by(900), false], 3, 'recent'],
    ['a quiet repo uses its whole history', [by(3), false], [by(50, 40, 30), false], 2, 'all'],
    ['a contributor list cut short proves nothing', [by(3), false], [by(500, 500, 30), true], null, 'all'],
  ])('%s', (_label, [authors, brief], [people, capped], factor, basis) => {
    expect(checks.sharedKnowledge({ authors, brief }, { people, capped })).toEqual({ absenceFactor: factor, absenceBasis: basis });
  });
});

describe('README reader', () => {
  it.each(['<', '<!--', '![', '[', '[](', '<h1>', '```\n', '# ', '<h1></h'])('is not slowed down by a file full of "%s"', (text) => {
    const start = performance.now();
    checks.readReadme(text.repeat(200_000));
    expect(performance.now() - start).toBeLessThan(500);
  });
  it('still drops comments, and keeps text after an unclosed one', () => {
    expect(checks.readReadme('one <!-- hidden words --> two <!-- three').words).toBe(3);
  });
  it('does not count shell comments as headings', () => {
    expect(checks.readReadme('# Title\n\n```sh\n# install\nnpm i\n```\n')).toMatchObject({ headings: 1, codeBlocks: 1, hasGuide: false });
  });
  it('understands HTML and underlined headings', () => {
    expect(checks.readReadme('<h1 align="center">App</h1>\n\nInstallation\n------------\n\nRun it.')).toMatchObject({ headings: 2, hasGuide: true });
  });
  it('ignores badges and links when counting words', () => {
    expect(checks.readReadme('[![ci](https://a.b/c.svg)](https://a.b) Hello world').words).toBe(2);
  });
});
