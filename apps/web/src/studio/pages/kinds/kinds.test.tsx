import { PAGE_KINDS, SCENE_UNIVERSES } from '@app/contracts';
import { slotsOf, type PageFormat } from '@app/document';
import { chooseMockups } from '@app/mockup-engine';
import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import fr from '../../../../messages/fr.json' with { type: 'json' };
import { SCENE_CATALOGUE, isSceneId } from '../../mockups/scene-catalogue';
import { isLightMark, orderedPages, type BrandView } from '../../workspace/brand-view';
import { sheetContext } from '../../workspace/sheet-context';
import { composeCharter, type Charter } from '../charter.fixture';
import { HeadingScope, type HeadingScopeValue } from '../heading';
import { SECTION_WORDS } from '../section-words';
import { TEXT_FLOOR } from '../units';
import { occurrencesOf } from '../variant';
import { verdictOf } from './color-pairs';
import { proportionRoles } from './color-proportions';
import { gradingOf, gradingRamps } from './grading';
import { rendererOf } from './index';
import { allocateKinds, pageTitle } from './kind-scenes';
import { KIND_WORDS } from './kind-words';
import { versionsOn } from './logo-on-photo';
import { contrastRatio } from '../../../brand/color';
import { MotifGrid, groundFor, markOn, readsOn } from '../art/mark';
import { objectFacts } from './object-facts';
import { PHOTOS, rulePhoto, universePhotos } from './photo-library';
import { frameAround } from './photo-view';

interface Drawn {
  readonly name: string;
  readonly html: string;
  readonly slots: readonly string[];
}

// Every page of a composed charter, drawn as the canvas and the print view draw it.
function draw(
  charter: Charter,
  {
    view = charter.view,
    format = 'landscape',
    scope = 'h1',
  }: {
    readonly view?: BrandView;
    readonly format?: PageFormat;
    readonly scope?: HeadingScopeValue;
  } = {},
): readonly Drawn[] {
  const pages = orderedPages(charter.document);
  const occurrences = occurrencesOf(pages);
  return pages.map((page, index) => {
    const Renderer = rendererOf(page);
    const context = sheetContext({
      page,
      format,
      view,
      number: index + 1,
      total: pages.length,
      year: 2026,
      occurrence: occurrences[index] ?? { index: 0, count: 1 },
    });
    return {
      name: `${String(index + 1)} ${page.kind ?? page.type}`,
      slots: slotsOf(page.type, page.kind),
      html: renderToStaticMarkup(
        <NextIntlClientProvider locale="fr" messages={fr}>
          <HeadingScope value={scope}>
            <Renderer context={context} />
          </HeadingScope>
        </NextIntlClientProvider>,
      ),
    };
  });
}

const EXTRA = ['#B23A48', '#2F6690', '#F4A259', '#5B8E7D', '#8CB369', '#BC4B51'];
const FULL = composeCharter({ extra: EXTRA });
const COMPACT = composeCharter({ compact: true });
const ENGLISH = composeCharter({ language: 'en', extra: EXTRA });
const textOf = (html: string): string => html.replace(/<style[\s\S]*?<\/style>|<[^>]+>/gu, ' ');

describe('signature charter, every page (ADR-049)', () => {
  it('draws the 32 pages of the base and the 24 of the compact edition, all twelve kinds included', () => {
    expect(draw(FULL)).toHaveLength(32);
    expect(draw(COMPACT)).toHaveLength(24);
    const kinds = new Set(orderedPages(FULL.document).flatMap((page) => page.kind ?? []));
    expect([...kinds].sort()).toEqual([...PAGE_KINDS].sort());
  });

  it.each(['landscape', 'portrait', 'screen-16-9'] as const)(
    'leaves no page blank and prints no notice of the studio, %s',
    (format) => {
      for (const charter of [FULL, COMPACT, ENGLISH])
        for (const page of draw(charter, { format })) {
          expect(page.html, page.name).toMatch(/^(<link[^>]*>)*<article/u);
          expect(textOf(page.html), page.name).not.toMatch(/\b(undefined|NaN|null)\b/u);
          expect(textOf(page.html), page.name).not.toMatch(
            /à compléter|à rédiger|à vérifier|to complete|to write|copilot|Valeur \d|Value \d/iu,
          );
        }
    },
  );

  it('sets no text under the floor of the guideline, in any format', () => {
    for (const format of ['landscape', 'portrait'] as const)
      for (const page of draw(FULL, { format })) {
        const sizes = [...page.html.matchAll(/font-size:calc\(var\(--u\) \* ([\d.]+)\)/gu)];
        for (const [, size] of sizes)
          expect(Number(size), page.name).toBeGreaterThanOrEqual(TEXT_FLOOR.caption);
      }
  });

  it('emits no heading inside the landing (02-seo §3)', () => {
    for (const page of draw(FULL, { scope: 'none' }))
      expect(page.html, page.name).not.toMatch(/<h[1-6][\s>]/u);
  });

  it('keeps an English charter in English, units and percentages included', () => {
    for (const page of draw(ENGLISH)) {
      expect(page.html, page.name).not.toMatch(/>(RVB|CMJN)</u);
      expect(textOf(page.html), page.name).not.toMatch(/\d %/u);
    }
  });

  it('names its blocks with the slots the document accepts, and hides each of them on request', () => {
    const pages = orderedPages(FULL.document);
    for (const page of draw(FULL)) {
      const drawn = [...page.html.matchAll(/data-slot="([^"]+)"/gu)].map((match) => match[1]);
      for (const slot of drawn) expect(page.slots, page.name).toContain(slot);
    }
    for (const page of pages.filter((entry) => entry.kind !== undefined)) {
      const Renderer = rendererOf(page);
      const number = pages.indexOf(page) + 1;
      const all = Object.fromEntries(
        slotsOf(page.type, page.kind).map((slot) => [slot, { hidden: true }]),
      );
      const context = sheetContext({
        page: { ...page, overrides: { ...page.overrides, blocks: all } },
        format: 'landscape',
        view: FULL.view,
        number,
        total: pages.length,
        year: 2026,
        occurrence: { index: 0, count: 1 },
      });
      const html = renderToStaticMarkup(
        <NextIntlClientProvider locale="fr" messages={fr}>
          <Renderer context={context} />
        </NextIntlClientProvider>,
      );
      expect(html, page.kind).not.toContain('data-slot=');
    }
  });
});

describe('scenes of the applications (spec §5.1)', () => {
  it.each([null, ...SCENE_UNIVERSES])(
    'gives six objects and "brand in action" their own scenes, universe %s',
    (universe) => {
      const plan = composeCharter({ objects: 6 }).outline;
      for (const mood of ['luxe', 'ludique', 'sobre'] as const)
        for (const logo of ['wide', 'square', 'unknown'] as const) {
          const { scenes } = chooseMockups({ universe, mood, logo }, SCENE_CATALOGUE);
          const candidates = scenes.flatMap(({ sceneId, category }) =>
            isSceneId(sceneId) ? [{ id: sceneId, category }] : [],
          );
          const pages = allocateKinds(plan, candidates);
          const shown = pages.flat();
          expect(new Set(shown).size).toBe(shown.length);
          plan.forEach(({ layout }, index) => {
            if (layout?.kind === 'object') expect(pages[index]).toHaveLength(1);
            if (layout?.kind === 'brand-in-action') expect(pages[index]).toHaveLength(2);
          });
        }
    },
  );

  it('opens with the identity object, then never shows one family twice in a row', () => {
    const plan = FULL.outline;
    const pages = allocateKinds(plan, [
      { id: 'mug-white', category: 'hospitality' },
      { id: 'a4-sheet', category: 'stationery' },
      { id: 'cards-stack', category: 'stationery' },
      { id: 'tote-terracotta', category: 'apparel' },
      { id: 'gift-box', category: 'packaging' },
      { id: 'laptop-desk', category: 'digital' },
    ]);
    const objects = pages.filter((_, index) => plan[index]?.layout?.kind === 'object').flat();
    expect(objects).toEqual(['a4-sheet', 'mug-white', 'cards-stack', 'tote-terracotta']);
  });

  it('shows on each object page the subject the references of the sector asked for', () => {
    const wanted = ['stationery', 'packaging', 'uniform', 'vehicle'] as const;
    let rank = 0;
    const plan = FULL.outline.map((entry) => {
      if (entry.layout?.kind !== 'object') return entry;
      const section = wanted[rank] ?? null;
      rank += 1;
      return { ...entry, section };
    });
    const pages = allocateKinds(plan, [
      { id: 'mug-white', category: 'hospitality' },
      { id: 'a4-sheet', category: 'stationery' },
      { id: 'tote-terracotta', category: 'apparel' },
      { id: 'gift-box', category: 'packaging' },
      { id: 'laptop-desk', category: 'digital' },
    ]);
    const objects = pages.filter((_, index) => plan[index]?.layout?.kind === 'object').flat();
    // The library has no vehicle: that page takes the best scene left, of another family.
    expect(objects).toEqual(['a4-sheet', 'gift-box', 'tote-terracotta', 'mug-white']);
  });

  it('keeps the scene the document names, and gives it to no other page', () => {
    const plan = FULL.outline.map((entry) =>
      entry.layout?.kind === 'object'
        ? { ...entry, layout: { ...entry.layout, sceneId: 'mug-white' } }
        : entry,
    );
    const pages = allocateKinds(plan.slice(0, 27), [{ id: 'mug-white', category: 'hospitality' }]);
    expect(pages.flat().every((id) => id === 'mug-white')).toBe(true);
  });

  it('draws the pattern of the brand on an object page left without a scene, never a blank page', () => {
    const [first] = FULL.outline.flatMap((entry, index) =>
      entry.layout?.kind === 'object' ? [index] : [],
    );
    if (first === undefined) throw new Error('no object page');
    // More object pages than the library has scenes: the last ones cannot be served.
    const entry = FULL.outline[first];
    if (entry === undefined) throw new Error('no entry');
    const many = [...FULL.outline.slice(0, first), ...Array.from({ length: 60 }, () => entry)];
    const page = orderedPages(FULL.document)[first];
    if (page === undefined) throw new Error('no page');
    const Renderer = rendererOf(page);
    const context = sheetContext({
      page,
      format: 'landscape',
      view: { ...FULL.view, outline: many },
      number: many.length,
      total: many.length,
      year: 2026,
      occurrence: { index: 0, count: 1 },
    });
    const html = renderToStaticMarkup(
      <NextIntlClientProvider locale="fr" messages={fr}>
        <Renderer context={context} />
      </NextIntlClientProvider>,
    );
    expect(html).toContain('<article');
    expect(html).not.toContain('data-scene=');
  });

  it('names an object page by its object, in the contents, the divider and the page', () => {
    const at = FULL.outline.findIndex((entry) => entry.layout?.kind === 'object');
    const title = pageTitle(FULL.view, at + 1, 'Application 1');
    expect(title).not.toMatch(/Application/u);
    const pages = draw(FULL);
    for (const index of [1, at - 1, at]) expect(textOf(pages[index]?.html ?? '')).toContain(title);
    expect(pages.map((page) => textOf(page.html)).join(' ')).not.toMatch(/Application \d/u);
  });

  it('keeps the name the user gave to an object page', () => {
    const at = FULL.outline.findIndex((entry) => entry.layout?.kind === 'object');
    expect(pageTitle(FULL.view, at + 1, 'Carte de fidélité')).toBe('Carte de fidélité');
  });

  it('knows the name, the format and the stock of every scene, in both languages', () => {
    for (const { id } of SCENE_CATALOGUE) {
      if (!isSceneId(id)) throw new Error(id);
      for (const language of ['fr', 'en'] as const)
        for (const text of Object.values(objectFacts(id, language))) expect(text, id).not.toBe('');
    }
  });
});

describe('two pages of the logo chapter never say the same thing', () => {
  it('draws the primary logo without guides, the construction with its guides and its key shape', () => {
    const pages = draw(FULL);
    const at = (section: string) =>
      pages[FULL.outline.findIndex((entry) => entry.section === section)]?.html ?? '';
    const primary = at('logo');
    const construction = at('logo-construction');
    expect(primary).toContain(`alt="${FULL.view.name}"`);
    expect(primary).not.toContain('border-dashed');
    expect(construction).toContain('border-dashed');
    // No measure in this charter: the outline of the logo, never a shape the logo does not have.
    expect(construction).toContain('data-landmark="silhouette"');
    expect(construction).toContain(SECTION_WORDS.fr.logo.silhouette);
  });

  it('shows the primitive measured on the logo, and says it carries the folio when it does', () => {
    const { signature } = FULL.view;
    if (signature === undefined) throw new Error('no signature');
    const view: BrandView = {
      ...FULL.view,
      signature: {
        ...signature,
        landmark: { kind: 'circle', closed: true },
        numbering: { ...signature.numbering, inLandmark: true },
        defaulted: [],
      },
    };
    const index = FULL.outline.findIndex((entry) => entry.section === 'logo-construction');
    const html = draw(FULL, { view })[index]?.html ?? '';
    expect(html).toContain('data-landmark="circle"');
    expect(html).toContain(SECTION_WORDS.fr.logo.shapeFolio);
  });

  it('repeats the body of no page of the charter', () => {
    for (const charter of [FULL, COMPACT]) {
      const titles = charter.outline.map((entry) => entry.title);
      const seen = new Map<string, string>();
      draw(charter).forEach(({ html, name }, index) => {
        const body = html
          .replaceAll(titles[index] ?? '', '')
          .replace(/ data-(folio|tab|page)="[^"]*"|(top|bottom):[\d.]+%/gu, '')
          .replace(/>\d+(\.\d+)?</gu, '><');
        expect(seen.get(body), `${name} repeats a page`).toBeUndefined();
        seen.set(body, name);
      });
    }
  });
});

describe('a brand whose only logo is in colour', () => {
  const only = (view: BrandView): BrandView => ({
    ...view,
    logo: { ...view.logo, 'mono-black': null, 'mono-white': null, favicon: null },
  });
  const view = only(FULL.view);
  const { primary, neutralLight, neutralDark } = view.colors;

  it('never sets it on one of its own colours', () => {
    expect(readsOn(view, primary)).toBe(false);
    expect(readsOn(FULL.view, primary)).toBe(true);
    expect(groundFor(view, primary)).toBe(neutralLight);
    expect(groundFor(FULL.view, primary)).toBe(primary);
    // A dark neutral read on the logo is a colour of the logo; a derived one is not.
    const sources = { ...view.sources, neutralDark: 'extracted' as const };
    expect(readsOn({ ...view, sources }, neutralDark)).toBe(false);
  });

  it('is set in the mosaic of the brand on flats where it reads only', () => {
    for (const kind of ['repeat', 'checker', 'scatter'] as const) {
      const html = renderToStaticMarkup(<MotifGrid view={view} kind={kind} cols={4} rows={5} />);
      const grounds = [...html.matchAll(/data-ground="([^"]+)"/gu)].map((match) => match[1] ?? '');
      expect(grounds.length, kind).toBeGreaterThan(0);
      for (const ground of grounds) expect(readsOn(view, ground), `${kind} ${ground}`).toBe(true);
    }
  });

  it('puts the icon, the poster and the back cover on a ground where it reads', () => {
    const color = view.logo.color.replaceAll('&', '&amp;').replaceAll("'", '&#x27;');
    for (const kind of ['app-icon', 'color-proportions', 'closing']) {
      const page = draw(FULL, { view }).find((entry) => entry.name.endsWith(kind));
      expect(page?.html, kind).toContain(color);
      const grounds = [...(page?.html ?? '').matchAll(/data-ground="([^"]+)"/gu)].map(
        (match) => match[1] ?? '',
      );
      expect(grounds.length, kind).toBeGreaterThan(0);
      for (const ground of grounds) expect(readsOn(view, ground), `${kind} ${ground}`).toBe(true);
    }
  });

  it('keeps it beside the photograph, on a plain ground, and says why', () => {
    const page = draw(FULL, {
      view: { ...view, colors: { ...view.colors, primary: '#B3B4B8' } },
    }).find((entry) => entry.name.endsWith('logo-on-photo'));
    expect(page?.html).toContain(KIND_WORDS.fr.photo.beside);
    expect(page?.html).toContain('<image');
    expect(page?.html).not.toContain(KIND_WORDS.fr.photo.right);
  });
});

describe('a brand whose logo file is white', () => {
  const measured = { ...FULL.view.sources, primary: 'extracted', accent: 'derived' } as const;
  const signature = FULL.view.signature;
  if (signature === undefined) throw new Error('no signature');
  const white: BrandView = {
    ...FULL.view,
    colors: { ...FULL.view.colors, primary: '#FFFFFF' },
    sources: { ...measured, neutralLight: 'derived', neutralDark: 'derived' },
    extra: [],
    signature: { ...signature, flatFrame: 'dark' },
  };
  // The usual next step: the person gives the brand its colour, the file stays white.
  const recoloured: BrandView = {
    ...white,
    colors: { ...white.colors, primary: '#B3261E' },
    sources: { ...white.sources, primary: 'user' },
  };
  const alone = (view: BrandView): BrandView => ({
    ...view,
    logo: { ...view.logo, 'mono-black': null, 'mono-white': null, favicon: null },
  });

  it('is known from the colours measured on it, even once the person changed the main colour', () => {
    expect(isLightMark(white)).toBe(true);
    expect(isLightMark(recoloured)).toBe(true);
    expect(isLightMark(FULL.view)).toBe(false);
  });

  it('takes its black version on a light ground, and a dark ground when it has none', () => {
    expect(markOn(white, '#FFFFFF')).toBe(white.logo['mono-black']);
    expect(markOn(recoloured, '#B3261E')).toBe(white.logo['mono-white']);
    expect(readsOn(alone(recoloured), '#FFFFFF')).toBe(false);
    expect(readsOn(alone(recoloured), '#B3261E')).toBe(true);
    expect(groundFor(alone(white), white.colors.neutralLight)).toBe(white.colors.neutralDark);
  });

  it('never sets the white file on a light ground', () => {
    const escaped = (src: string) => src.replaceAll('&', '&amp;').replaceAll("'", '&#x27;');
    for (const view of [white, recoloured, alone(white), alone(recoloured)]) {
      const pages = draw(FULL, { view });
      const at = (section: string) =>
        pages[FULL.outline.findIndex((entry) => entry.section === section)]?.html ?? '';
      const [, home] = /data-home="([^"]+)"/u.exec(at('logo')) ?? [];
      expect(home).toBeDefined();
      expect(contrastRatio(home ?? '#FFFFFF', '#FFFFFF')).toBeGreaterThanOrEqual(2.2);
      // One panel of the misuse page shows it lost on purpose: the low contrast it forbids.
      if (view.logo['mono-black'] !== null)
        expect(at('misuse').split(`src="${escaped(view.logo.color)}"`).length - 1).toBe(1);
    }
  });
});

describe('portrait pages', () => {
  const page = (section: string) => {
    const index = FULL.outline.findIndex((entry) => entry.section === section);
    return draw(FULL, { format: 'portrait' })[index]?.html ?? '';
  };

  it('stacks the clear-space drawing under its measure, never the title over it', () => {
    expect(page('clear-space')).toContain('data-stacked="true"');
    expect(draw(FULL)[8]?.html).not.toContain('data-stacked');
  });

  it('gives the photograph of an object more than half of the page', () => {
    const pages = draw(FULL, { format: 'portrait' }).filter(({ name }) => name.endsWith('object'));
    expect(pages.length).toBeGreaterThan(0);
    for (const { html, name } of pages) {
      const photo = /data-slot="object"[^>]*height:calc\(var\(--u\) \* ([\d.]+)\)/u.exec(html);
      expect(Number(photo?.[1] ?? 0), name).toBeGreaterThan(50);
    }
  });
});

describe('French typography', () => {
  it('never lets a line start with a colon, a percent sign or a closing quote', () => {
    for (const { html, name } of draw(FULL)) {
      const broken = html.replace(/<[^>]*>/gu, '|').match(/[^|]{0,24} (?=[:;?!%»])[^|]{0,8}/u);
      expect(broken?.[0], name).toBeUndefined();
    }
  });
});

describe('contents (spec §5 p. 2)', () => {
  it('lists every page of the six chapters once, with the folio printed at its foot', () => {
    const pages = draw(FULL);
    const contents = pages[1]?.html ?? '';
    const folios = pages.flatMap((page) =>
      [...page.html.matchAll(/data-folio="([^"]+)"/gu)].map((match) => match[1] ?? ''),
    );
    expect(folios.length).toBeGreaterThan(15);
    for (const folio of folios) expect(contents.split(`>${folio}</span>`), folio).toHaveLength(2);
  });
});

describe('app icon (spec §5 p. 12)', () => {
  it('never draws the logo larger in its square than the page allows', () => {
    const size = { heightPx: 24, widthPx: 96, heightMm: 5, widthMm: 20 };
    const wide: BrandView = {
      ...FULL.view,
      rules: { ...FULL.view.rules, versions: { full: size } },
    };
    for (const view of [FULL.view, wide]) {
      const page = draw(FULL, { view }).find((entry) => entry.name.endsWith('app-icon'));
      const sides = [...(page?.html ?? '').matchAll(/width:([\d.]+)%;height:\1%/gu)]
        .map((match) => Number(match[1]))
        .filter((side) => side > 50);
      expect(sides.length).toBeGreaterThan(3);
      expect(KIND_WORDS.fr.icon.margin).toContain('70\u00a0%');
      for (const side of sides) expect(side).toBeLessThanOrEqual(70);
    }
  });
});

describe('logo on photography (spec §5 p. 11)', () => {
  it('leads with the version that contrasts most, at 3:1 or more on every rule photograph', () => {
    for (const universe of [null, ...SCENE_UNIVERSES]) {
      const photo = rulePhoto(universe);
      if (photo === null) throw new Error(`no rule photograph for ${String(universe)}`);
      const versions = versionsOn(FULL.view, photo.calm);
      const ratios = versions.map((version) => version.ratio);
      expect(ratios).toEqual([...ratios].sort((a, b) => b - a));
      expect(ratios[0]).toBeGreaterThanOrEqual(3);
    }
  });

  it('shows no placement as right when no version of the logo reaches 3:1: the logo keeps its paper', () => {
    const mean = rulePhoto(null)?.calm.mean ?? '#B3B4B8';
    const view: BrandView = {
      ...FULL.view,
      colors: { ...FULL.view.colors, primary: mean },
      logo: { ...FULL.view.logo, 'mono-black': null, 'mono-white': null },
    };
    const page = draw(FULL, { view }).find((entry) => entry.name.endsWith('logo-on-photo'));
    expect(page?.html).toContain('<article');
    expect(page?.html).not.toContain(KIND_WORDS.fr.photo.right);
    expect(page?.html).not.toContain('Contraste mesuré');
  });
});

describe('photographs (spec §5 p. 24)', () => {
  it('prints a photograph larger than the page from a JPEG, which a PDF keeps as it is', () => {
    // A WebP is unpacked in the PDF: 2400 x 3217 px weighed 15 MB, half of the charter.
    for (const { id, image, file } of PHOTOS)
      if (image.width * image.height > 4_000_000) expect(file, id).toMatch(/\.jpg$/u);
  });

  it('grades a subject, not a bare wall, as soon as the universe has one', () => {
    for (const universe of SCENE_UNIVERSES) {
      const [hero, ...others] = universePhotos(universe, 3);
      if (hero?.texture === true)
        for (const photo of others) expect(photo.texture, universe).toBe(true);
    }
    expect(universePhotos('restaurant', 1)[0]?.id).toBe('plate');
    expect(universePhotos('tech', 1)[0]?.texture).not.toBe(true);
  });

  it('has three pictures for every universe, never the one of the logo rule', () => {
    for (const universe of [null, ...SCENE_UNIVERSES]) {
      const photos = universePhotos(universe, 3);
      expect(photos, String(universe)).toHaveLength(3);
      expect(photos.map(({ id }) => id)).not.toContain(rulePhoto(universe)?.id);
    }
  });

  it('crops inside the photograph, whatever the aspect asked', () => {
    for (const photo of PHOTOS) {
      expect(photo.crop.x + photo.crop.width).toBeLessThanOrEqual(photo.image.width);
      expect(photo.crop.y + photo.crop.height).toBeLessThanOrEqual(photo.image.height);
      for (const aspect of [0.4, 0.68, 1, 1.6, 3]) {
        const frame = frameAround(photo.crop, photo.calm ?? photo.crop, aspect);
        expect(frame.width / frame.height).toBeCloseTo(aspect, 5);
        expect(frame.x).toBeGreaterThanOrEqual(photo.crop.x - 1e-6);
        expect(frame.y).toBeGreaterThanOrEqual(photo.crop.y - 1e-6);
        expect(frame.x + frame.width).toBeLessThanOrEqual(photo.crop.x + photo.crop.width + 1e-6);
        expect(frame.y + frame.height).toBeLessThanOrEqual(photo.crop.y + photo.crop.height + 1e-6);
      }
    }
  });

  it('grades with ramps that rise and stay in range', () => {
    for (const [low, high] of gradingRamps(FULL.view, gradingOf(FULL.view))) {
      expect(low).toBeGreaterThanOrEqual(0);
      expect(high).toBeLessThanOrEqual(1);
      expect(high).toBeGreaterThan(low);
    }
  });
});

describe('colour rules (spec §5 p. 16 and 17)', () => {
  it('forbids under 3:1, allows titles from 3:1 and any text from 4.5:1', () => {
    expect([2.99, 3, 4.49, 4.5].map(verdictOf)).toEqual(['forbidden', 'large', 'large', 'text']);
  });

  it('gives the 60 to the paper when the primary is vivid, to the primary when it is quiet', () => {
    expect(proportionRoles(FULL.view)[0]).toBe('neutralLight');
    const quiet: BrandView = {
      ...FULL.view,
      colors: { ...FULL.view.colors, primary: '#3D485A' },
    };
    expect(proportionRoles(quiet)[0]).toBe('primary');
  });
});
