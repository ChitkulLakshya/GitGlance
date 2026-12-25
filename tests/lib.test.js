// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parseTarget, targetPath } from '../src/lib/parse-target';
import { formatCount, timeAgo } from '../src/lib/format';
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

describe('README reader', () => {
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
