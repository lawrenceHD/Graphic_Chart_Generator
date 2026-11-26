import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// next/font cannot run under Vitest: the layout and the stylesheet are read as text, and the font files
// they name must exist, or the build would fail at the first request (02-seo §8).
const here = dirname(fileURLToPath(import.meta.url));
const layoutPath = resolve(here, '../app/layout.tsx');
const layout = readFileSync(layoutPath, 'utf8');
const fonts = readFileSync(resolve(here, 'fonts.css'), 'utf8');

describe('preloaded faces of the first screen', () => {
  const sources = [...layout.matchAll(/src: '([^']+\.woff2)'/gu)].map((match) => match[1] ?? '');
  const variables = [...layout.matchAll(/variable: '(--[\w-]+)'/gu)].map((match) => match[1] ?? '');

  it('preloads exactly two faces, the display and the body, from installed files', () => {
    expect(sources).toHaveLength(2);
    expect(sources[0]).toContain('bricolage-grotesque-latin-wght');
    expect(sources[1]).toContain('geist-latin-wght');
    for (const source of sources)
      expect(existsSync(resolve(dirname(layoutPath), source))).toBe(true);
    expect(layout.match(/display: 'swap'/gu)).toHaveLength(2);
  });

  it('feeds the interface tokens, which keep the Fontsource family behind them', () => {
    expect(variables).toEqual(['--font-display-preloaded', '--font-sans-preloaded']);
    expect(fonts).toMatch(
      /--font-display:\s*var\(--font-display-preloaded,[^;]*'Bricolage Grotesque Variable'/u,
    );
    expect(fonts).toMatch(/--font-sans:\s*var\(--font-sans-preloaded,[^;]*'Geist Variable'/u);
  });
});
