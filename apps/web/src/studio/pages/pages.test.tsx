import type { GuidelineSection, PageType } from '@app/contracts';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEMO_VIEW } from '../../landing/demo';
import { HeadingScope } from './heading';
import { RENDERERS } from './pages';
import { SHEET_WORDS } from './sheet-words';
import type { SheetContext } from './sheet';
import type { BrandView } from '../workspace/brand-view';
import type { OutlineEntry } from './section';
import { SECTION_WORDS } from './section-words';
import { othersIn } from './palette-overview';

type Rendered = Exclude<PageType, 'mockup'>;

// Same title and number for every page: only the rank can make two renderings differ.
function render(type: Rendered, index: number, count: number): string {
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
    occurrence: { index, count },
  };
  return renderToStaticMarkup(<Renderer context={context} />);
}

// The landing shows the sheets inside a "none" heading scope: no page may add an h1-h6 to it (02-seo §3).
const RENDERED_TYPES = Object.keys(RENDERERS).filter((type): type is Rendered => type !== 'mockup');
describe('heading scope', () => {
  it('keeps the cover h1 and the section h2 in the studio', () => {
    expect(render('cover', 0, 1)).toMatch(/<h1[\s>]/u);
    expect(render('palette', 0, 1)).toMatch(/<h2[\s>]/u);
  });

  it.each(RENDERED_TYPES)('%s emits no heading on the landing', (type) => {
    for (let index = 0; index < 3; index += 1) {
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
        occurrence: { index, count: 3 },
      };
      const html = renderToStaticMarkup(
        <HeadingScope value="none">
          <Renderer context={context} />
        </HeadingScope>,
      );
      expect(html, `${type} ${String(index)}`).not.toMatch(/<h[1-6][\s>]/u);
    }
  });
});

const distinct = (type: Rendered, count: number): number =>
  new Set(Array.from({ length: count }, (_, index) => render(type, index, count))).size;

describe('cover', () => {
  it('carries the title, the edition and the logo of the brand, whatever cover its tone selects', () => {
    const words = SHEET_WORDS[DEMO_VIEW.language];
    const html = render('cover', 0, 1);
    expect(html).toContain(words.guideline);
    expect(html).toContain(words.edition(2026));
    expect(html).toMatch(/<img[^>]*alt="[^"]+"/u);
    expect(html.match(/<h1/gu)).toHaveLength(1);
  });

  it('does not repeat itself when a guideline holds two covers', () => {
    expect(render('cover', 0, 2)).not.toBe(render('cover', 1, 2));
  });
});

describe('pages of one type never repeat', () => {
  it.each(['palette', 'typography', 'do-dont'] as const)('%s, 11 pages', (type) => {
    expect(distinct(type, 11)).toBe(11);
  });

  it.each([
    ['manifesto', 4],
    ['logo', 4],
    ['clear-space', 3],
    ['contrast', 2],
  ] as const)('%s has its own content on each of its %i first pages', (type, capacity) => {
    expect(distinct(type, capacity)).toBe(capacity);
  });

  it.each(['manifesto', 'logo', 'clear-space', 'contrast'] as const)(
    '%s carries the logo past its content: no repeated page, no message about the plan',
    (type) => {
      const html = render(type, 9, 11);
      expect(html).toContain(`alt="${DEMO_VIEW.name}"`);
      expect(html).not.toBe(render(type, 0, 11));
      expect(html).not.toMatch(/\bplan\b|charte n’a pas/iu);
    },
  );

  it('the first manifesto page stays the single-page rendering', () => {
    expect(render('manifesto', 0, 4)).toBe(render('manifesto', 0, 1));
  });
});

describe('palette pages', () => {
  it('show only the colours of their group', () => {
    const accent = render('palette', 1, 3);
    expect(accent).toContain(DEMO_VIEW.colors.accent);
    expect(accent).not.toContain(`>${SHEET_WORDS.fr.roles.primary}<`);
  });
});

describe('sheet rules', () => {
  it('uses no monospace face on the sheets', () => {
    for (const type of ['palette', 'do-dont', 'typography', 'manifesto', 'logo'] as const)
      for (let index = 0; index < 4; index += 1)
        expect(render(type, index, 4)).not.toMatch(/monospace|font-mono/u);
  });
});

// ADR-035: a page drawn by the section its plan gave it, read from the document outline.
function renderSection(
  type: PageType,
  section: GuidelineSection,
  view: BrandView = DEMO_VIEW,
): string {
  const outline: readonly OutlineEntry[] = [
    { type: 'cover', title: 'Couverture', section: 'cover' },
    { type, title: 'Page', section },
    { type: 'palette', title: 'Couleurs', section: 'palette' },
  ];
  const Renderer = RENDERERS[type];
  const context: SheetContext = {
    view: { ...view, outline },
    words: SHEET_WORDS[view.language],
    number: 2,
    total: 3,
    portrait: false,
    title: 'Page',
    background: undefined,
    year: 2026,
    occurrence: { index: 0, count: 2 },
  };
  return renderToStaticMarkup(<Renderer context={context} />);
}

describe('pages drawn by their section', () => {
  const words = SECTION_WORDS[DEMO_VIEW.language];

  it('the contents of an older charter lists every page with its number, and who it is for', () => {
    const html = renderSection('manifesto', 'contents');
    expect(html).toContain(words.contents.audience(DEMO_VIEW.name));
    expect(html).toContain(words.contents.filesText);
    expect(html).toMatch(/>01<\/span><span[^>]*>Couverture</u);
    expect(html).toMatch(/>03<\/span><span[^>]*>Couleurs</u);
  });

  it('the brand platform keeps the manifesto, not the contents', () => {
    const html = renderSection('manifesto', 'brand-story');
    expect(html).not.toContain(words.contents.filesText);
    expect(html).toContain(DEMO_VIEW.mission.slice(0, 20));
  });

  it('the hierarchy gives every level in pt and px, with leading and tracking', () => {
    const html = renderSection('typography', 'type-hierarchy');
    expect(html).toContain('24,5 pt · 39 px');
    expect(html).toContain('10 pt · 16 px');
    expect(html).toContain('15 pt');
    for (const dont of words.hierarchy.donts) expect(html).toContain(dont);
  });

  it('the families give the fallback of each face for office suites and the web', () => {
    const html = renderSection('typography', 'typography');
    expect(html).toContain(words.families.fallback);
    expect(html).toMatch(/Georgia|Arial/u);
    expect(html).toContain(DEMO_VIEW.pairing.display.name);
    expect(html).not.toBe(renderSection('typography', 'type-hierarchy'));
  });

  it('the logo anatomy and the versions are two different pages', () => {
    expect(renderSection('logo', 'logo')).not.toBe(renderSection('logo', 'logo-variants'));
  });

  it('the visual language shows the pattern with what is fixed and what is free', () => {
    const html = renderSection('mockup', 'pattern');
    expect(html).toContain(words.pattern.fixedText);
    expect(html).toContain(words.pattern.freeText);
  });

  it('a page with no scene for its subject shows the pattern of the brand, never a notice', () => {
    expect(renderSection('mockup', 'vehicle')).toBe(renderSection('mockup', 'pattern'));
  });
});

describe('measured values', () => {
  const words = SECTION_WORDS.fr;

  it('the palette prints the share of each colour measured on the logo, and the Pantone caution', () => {
    const view: BrandView = { ...DEMO_VIEW, shares: { primary: 0.62 } };
    const html = renderSection('palette', 'palette', view);
    expect(html).toContain(words.palette.share(62));
    expect(html).toContain(words.palette.pantone);
  });

  it('the clear-space page gives the minimum of each version and what x is', () => {
    const full = { heightPx: 24, widthPx: 68, heightMm: 5, widthMm: 14.5 };
    const view: BrandView = {
      ...DEMO_VIEW,
      rules: {
        ...DEMO_VIEW.rules,
        origin: 'measured',
        clearSpaceSource: 'element',
        versions: { full },
      },
    };
    const html = renderSection('clear-space', 'clear-space', view);
    expect(html).toContain(words.clearSpace.element);
    expect(html).toContain(words.clearSpace.size('68 px', '24 px'));
    expect(html).toContain(words.clearSpace.size('14,5 mm', '5 mm'));
    expect(html).toContain(words.clearSpace.symbolNone);
  });

  it('draws the logo in the version that reads on the paper of the page, dark paper included', () => {
    const white = DEMO_VIEW.logo['mono-white'];
    if (white === null) throw new Error('the demo has no white logo');
    const { neutralDark, neutralLight } = DEMO_VIEW.colors;
    const ClearSpacePage = RENDERERS['clear-space'];
    const page = (background: string, index: number): string =>
      renderToStaticMarkup(
        <ClearSpacePage
          context={{
            view: DEMO_VIEW,
            words: SHEET_WORDS.fr,
            number: 1,
            total: 16,
            portrait: false,
            title: 'Page',
            background,
            year: 2026,
            occurrence: { index, count: 3 },
          }}
        />,
      );
    const sources = (html: string) =>
      new Set([...html.matchAll(/<img src="([^"]+)"/gu)].map((match) => match[1]));
    const escaped = white.replaceAll('&', '&amp;').replaceAll("'", '&#x27;');
    for (const index of [0, 1, 2]) {
      expect([...sources(page(neutralDark, index))], String(index)).toEqual([escaped]);
      expect([...sources(page(neutralLight, index))], String(index)).not.toContain(escaped);
    }
  });

  it('claims no measure for default rules, and leaves the doubt out of the client’s page', () => {
    const view: BrandView = { ...DEMO_VIEW, rules: { ...DEMO_VIEW.rules, origin: 'default' } };
    const html = renderSection('clear-space', 'clear-space', view);
    expect(html).not.toContain(words.clearSpace.element);
    expect(html).not.toContain(words.clearSpace.convention);
    expect(html).not.toMatch(/par défaut|à confirmer/iu);
  });
});

describe('section passed with the page', () => {
  it('keeps the page drawn by its section after the user renames it', () => {
    const context: SheetContext = {
      view: DEMO_VIEW,
      words: SHEET_WORDS.fr,
      number: 5,
      total: 15,
      portrait: false,
      title: 'Titre renommé',
      background: undefined,
      year: 2026,
      occurrence: { index: 0, count: 2 },
      section: 'contents',
    };
    const html = renderToStaticMarkup(<RENDERERS.manifesto context={context} />);
    expect(html).toContain(SECTION_WORDS.fr.contents.filesText);
  });
});

describe('the logo is never turned, flipped or distorted', () => {
  it('on any cover or visual language page', () => {
    for (let index = 0; index < 3; index += 1)
      expect(render('cover', index, 3)).not.toMatch(/rotate\(|scale[XY]?\(-/u);
    expect(renderSection('mockup', 'pattern')).not.toMatch(/rotate\(|scale[XY]?\(-/u);
  });
});

describe('content stays inside the A4 sheet', () => {
  it('bounds the content row to the space between head and folio, in landscape', () => {
    expect(render('typography', 0, 1)).toContain('grid-template-rows:minmax(0,1fr)');
  });

  it('sets the tone examples right under the axes, under their label', () => {
    const view: BrandView = {
      ...DEMO_VIEW,
      tone: { ...DEMO_VIEW.tone, examples: ['Une phrase.', 'Une autre.', 'La dernière.'] },
    };
    const html = renderSection('tone-of-voice', 'tone-of-voice', view);
    expect(html).toContain(SHEET_WORDS.fr.tone.examples);
    expect(html).not.toContain('mt-auto grid grid-cols-3');
  });
});

describe('palette of the whole logo (ADR-050)', () => {
  const extra = ['#B23A48', '#2F6690', '#F4A259', '#5B8E7D', '#8CB369', '#BC4B51'];
  const view: BrandView = {
    ...DEMO_VIEW,
    extra,
    shares: { primary: 0.62, accent: 0.3, neutralLight: 0.04, neutralDark: 0.04 },
  };

  it('prints the values of every colour, those without a role included', () => {
    const html = renderSection('palette', 'palette', view);
    for (const hex of [...Object.values(view.colors), ...extra])
      expect(html, hex).toContain(`>${hex}</dd>`);
    expect(html).toContain(SECTION_WORDS.fr.palette.others);
    expect(html).toContain(SECTION_WORDS.fr.palette.share(4));
  });

  it('gives the values of each other colour a line they fit on, whatever their number', () => {
    // HEX, RGB and CMYK need 9 units of width, 12 with the colour beside them.
    for (const room of [46, 60, 90])
      for (const count of [1, 3, 4, 6, 8, 9, 12]) {
        const { across, beside, height } = othersIn(count, room);
        const cell = (room - (across - 1) * 1.2) / across;
        expect(cell, `${String(count)} in ${String(room)}`).toBeGreaterThanOrEqual(beside ? 12 : 9);
        expect(Math.ceil(count / across) * 4.6).toBeLessThan(height);
      }
  });

  it('keeps the strip of other colours out of a palette that has none', () => {
    expect(renderSection('palette', 'palette', { ...view, extra: [] })).not.toContain(
      SECTION_WORDS.fr.palette.others,
    );
  });

  it('names the colour spaces in the language of the document', () => {
    for (const index of [0, 1, 6]) {
      const html = (language: 'fr' | 'en'): string => {
        const Renderer = RENDERERS.palette;
        return renderToStaticMarkup(
          <Renderer
            context={{
              view: { ...view, language },
              words: SHEET_WORDS[language],
              number: 1,
              total: 16,
              portrait: false,
              title: 'Page',
              background: undefined,
              year: 2026,
              occurrence: { index, count: 11 },
            }}
          />,
        );
      };
      expect(html('fr'), String(index)).toMatch(/>RVB</u);
      expect(html('en'), String(index)).toMatch(/>RGB</u);
      expect(html('en'), String(index)).not.toMatch(/>RVB<|>CMJN</u);
    }
  });
});
