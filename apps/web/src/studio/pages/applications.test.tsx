import type { GuidelineSection } from '@app/contracts';
import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import fr from '../../../messages/fr.json' with { type: 'json' };
import { builtExample } from '../../landing/examples/build';
import type { BrandView } from '../workspace/brand-view';
import { Applications } from './applications';
import type { OutlineEntry } from './section';
import { SECTION_WORDS } from './section-words';
import type { SheetContext } from './sheet';
import { SHEET_WORDS } from './sheet-words';

const TABLE = ['menu-table', 'napkin-plate', 'place-cards'];

function renderPage(view: BrandView, sections: readonly GuidelineSection[], at: number): string {
  const outline: readonly OutlineEntry[] = sections.map((section) => ({
    type: 'mockup',
    title: section,
    section,
  }));
  const context: SheetContext = {
    view: { ...view, outline },
    words: SHEET_WORDS[view.language],
    number: at + 1,
    total: sections.length,
    portrait: false,
    title: sections[at] ?? '',
    background: undefined,
    year: 2026,
    section: sections[at] ?? null,
    occurrence: { index: at, count: sections.length },
  };
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="fr" messages={fr}>
      <Applications context={context} />
    </NextIntlClientProvider>,
  );
}

const scenesOf = (html: string): readonly string[] =>
  [...html.matchAll(/data-scene="([a-z0-9-]+)"/gu)].flatMap((match) => match[1] ?? []);

describe('mockup pages drawn with the brand universe', () => {
  const sections: readonly GuidelineSection[] = ['stationery', 'menu', 'packaging'];

  it('gives a travel brand no restaurant table on its menu page', () => {
    const shown = scenesOf(renderPage(builtExample('getyourguide').view, sections, 1));
    expect(shown).toHaveLength(3);
    for (const id of shown) expect(TABLE).not.toContain(id);
  });

  it('gives a restaurant its menu on the same page', () => {
    expect(scenesOf(renderPage(builtExample('la-meza').view, sections, 1))).toContain('menu-table');
  });

  it('shows the pattern of the brand when no fresh scene is left, never a notice', () => {
    const many: readonly GuidelineSection[] = [
      'stationery',
      'menu',
      'packaging',
      'signage',
      'social-media',
      'website',
      'merchandise',
      'uniform',
    ];
    const view = builtExample('getyourguide').view;
    const last = renderPage(view, many, many.length - 1);
    expect(scenesOf(last)).toHaveLength(0);
    expect(last).toContain(SECTION_WORDS[view.language].pattern.fixedText);
  });
});
