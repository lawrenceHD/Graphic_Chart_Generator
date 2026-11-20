import type { PageType } from '@app/contracts';
import { PAGE_FORMATS, PAGE_SLOTS, type BlockOverrides, type PageFormat } from '@app/document';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEMO_VIEW } from '../../landing/demo';
import { formatAspect } from './page-format';
import { RENDERERS } from './pages';
import type { SheetContext } from './sheet';
import { SHEET_WORDS } from './sheet-words';
import { MAIN_SLOT } from './slot-grid';

function render(
  type: PageType,
  extra: Partial<Pick<SheetContext, 'blocks' | 'format' | 'portrait' | 'occurrence'>> = {},
): string {
  const Renderer = RENDERERS[type];
  const context: SheetContext = {
    view: DEMO_VIEW,
    words: SHEET_WORDS[DEMO_VIEW.language],
    number: 1,
    total: 16,
    portrait: false,
    title: 'Page',
    background: undefined,
    year: 2026,
    type,
    ...extra,
  };
  return renderToStaticMarkup(<Renderer context={context} />);
}

const slotTag = (html: string, slot: string): string | undefined =>
  new RegExp(`<div data-slot="${slot}"[^>]*>`, 'u').exec(html)?.[0];

describe('slots of the sheet frame', () => {
  it('places the lead, the content and the aside where the archetype puts them without override', () => {
    const html = render('palette');
    expect(slotTag(html, 'lead')).toContain('grid-column:1 / span 3');
    expect(slotTag(html, 'aside')).toContain('grid-column:1 / span 3');
    expect(slotTag(html, 'swatches')).toContain('grid-column:4 / span 9');
    expect(html).not.toContain('--u-page) *');
    expect(render('palette', { blocks: {} })).toBe(html);
  });

  it('gives the content the whole width when the side blocks are hidden', () => {
    const html = render('palette', {
      blocks: { lead: { hidden: true }, aside: { hidden: true } },
    });
    expect(slotTag(html, 'lead')).toBeUndefined();
    expect(slotTag(html, 'aside')).toBeUndefined();
    expect(slotTag(html, 'swatches')).toContain('grid-column:1 / span 12');
  });

  it('moves, orders and scales a block from its override', () => {
    const blocks: BlockOverrides = { swatches: { column: 2, span: 8, order: 3, scale: 1.5 } };
    const tag = slotTag(render('palette', { blocks }), 'swatches') ?? '';
    expect(tag).toContain('grid-column:2 / span 8');
    expect(tag).toContain('order:3');
    expect(tag).toContain('--u:calc(var(--u-page) * 1.5)');
  });

  it('names a real slot of the page type for the content, whatever the type', () => {
    for (const [type, main] of Object.entries(MAIN_SLOT)) {
      const slots: readonly string[] | undefined = Object.entries(PAGE_SLOTS).find(
        ([name]) => name === type,
      )?.[1];
      expect(slots, type).toContain(main);
    }
  });

  it('stacks the blocks in portrait, in the order of the overrides', () => {
    const html = render('palette', { format: 'portrait', blocks: { swatches: { order: 0 } } });
    expect(slotTag(html, 'swatches')).toContain('grid-row:1');
    expect(slotTag(html, 'lead')).toContain('grid-row:2');
    expect(slotTag(html, 'lead')).toContain('grid-column:1 / span 12');
    expect(html).toContain('grid-template-rows:minmax(0,1fr) auto auto');
  });
});

describe('slots of the full-bleed pages', () => {
  const variants = [0, 1, 2].map((index) => ({ index, count: 3 }));

  it.each(variants)(
    'cover %# draws title, logo and meta where it did, and honours the overrides',
    (occurrence) => {
      const plain = render('cover', { occurrence });
      expect(slotTag(plain, 'title') ?? plain).toContain('data-slot="title"');
      expect(plain).toContain('data-slot="logo"');
      expect(plain).not.toContain('transform:scale');
      const hidden = render('cover', { occurrence, blocks: { logo: { hidden: true } } });
      expect(hidden).not.toContain('data-slot="logo"');
      expect(hidden).toContain('data-slot="title"');
      const quiet = render('cover', { occurrence, blocks: { subtitle: { hidden: true } } });
      expect(quiet).not.toContain('data-slot="subtitle"');
      expect(plain).toContain('data-slot="subtitle"');
    },
  );

  it('moves a cover block onto the grid columns and scales it from its corner', () => {
    const html = render('cover', {
      occurrence: { index: 0, count: 3 },
      blocks: { title: { column: 7, span: 5, scale: 1.5 } },
    });
    const tag = slotTag(html, 'title') ?? '';
    expect(tag).toContain('left:50%');
    expect(tag).toContain('width:41.666');
    expect(tag).toContain('transform:scale(1.5)');
    expect(tag).toContain('transform-origin:left top');
  });

  it('puts the mark or the versions of each logo page on a slot', () => {
    for (const index of [0, 1, 2]) {
      const html = render('logo', { occurrence: { index, count: 3 } });
      expect(html, String(index)).toMatch(/data-slot="(logo|versions)"/u);
    }
  });
});

describe('formats of the sheet', () => {
  const content: readonly PageType[] = ['palette', 'typography', 'logo', 'cover', 'tokens'];

  it.each(PAGE_FORMATS)(
    '%s: every page takes the ratio of its format and stays in the page',
    (format: PageFormat) => {
      for (const type of content) {
        const html = render(type, { format });
        expect(html, `${type} ${format}`).toContain(`aspect-ratio:${formatAspect(format)}`);
        expect(html).toContain(`data-format="${format}"`);
        expect(html).toContain('overflow-hidden');
      }
    },
  );

  it('keeps the legacy portrait flag for a context without format', () => {
    expect(render('palette', { portrait: true })).toContain('data-format="portrait"');
  });
});
