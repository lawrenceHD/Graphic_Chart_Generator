import { describe, expect, it } from 'vitest';
import type { Charter } from './charter.js';
import { parseCharter } from './charter.js';
import { CHARTA_KEY, syncCharter } from './sync.js';
import type { FakeFigma } from './testing/fake-figma.js';
import { descendants, fakeFigma, FakeFrame, FakeText, isBoundPaint } from './testing/fake-figma.js';
import { LOGO_SVG, STUDIO_TOKENS, studioTokensText } from './testing/studio-tokens.js';

function charter(tokens: string = studioTokensText(), logo: string | null = LOGO_SVG): Charter {
  const result = parseCharter(tokens, logo);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function chartaPage(api: FakeFigma) {
  const page = api.root.children.find((p) => p.getPluginData(CHARTA_KEY) === 'maison-ebene:page');
  if (page === undefined) throw new Error('no Charta page');
  return page;
}

function frame(api: FakeFigma, name: string): FakeFrame {
  const found = chartaPage(api).children.find(
    (node) => node.getPluginData(CHARTA_KEY) === `maison-ebene:frame/${name}`,
  );
  if (!(found instanceof FakeFrame)) throw new Error(`no ${name} frame`);
  return found;
}

describe('syncCharter', () => {
  it('creates a paint style per role, bound to a variable of the Charta collection', async () => {
    const api = fakeFigma();
    await syncCharter(api, charter(), 'fr');

    expect(api.collections.map((c) => c.name)).toEqual(['Charta — Maison Ébène']);
    const primary = api.allVariables.find((v) => v.name === 'color/primary');
    expect(primary?.values.get(api.collections[0]?.defaultModeId ?? '')).toEqual({
      r: 0.2,
      g: 0.4,
      b: 0.6,
    });
    expect(api.allVariables.map((v) => v.name)).toContain('color/primary-scale/500');
    expect(api.allVariables.find((v) => v.name === 'logo/min-size')?.resolvedType).toBe('FLOAT');

    const names = api.paintStyles.map((style) => style.name);
    expect(names).toEqual([
      'Maison Ébène/primary',
      'Maison Ébène/accent',
      'Maison Ébène/neutral-light',
      'Maison Ébène/neutral-dark',
      'Maison Ébène/primary-scale/50',
      'Maison Ébène/primary-scale/500',
      'Maison Ébène/primary-scale/900',
    ]);
    const paint = api.paintStyles[0]?.paints[0];
    expect(isBoundPaint(paint) && paint.boundTo).toBe(primary?.id);
    expect(api.paintStyles[0]?.getPluginData(CHARTA_KEY)).toBe('maison-ebene:paint/primary');
  });

  it('creates text styles in the brand fonts', async () => {
    const api = fakeFigma();
    const report = await syncCharter(api, charter(), 'fr');
    expect(api.textStyles.map((s) => [s.name, s.fontName.family, s.fontSize])).toEqual([
      ['Maison Ébène/display', 'Fraunces', 48],
      ['Maison Ébène/text', 'Inter', 16],
    ]);
    expect(report.warnings).toEqual([]);
  });

  it('falls back to Inter and warns when a brand font is missing', async () => {
    const api = fakeFigma();
    api.missingFonts.add('Fraunces');
    const report = await syncCharter(api, charter(), 'fr');
    expect(api.textStyles[0]?.fontName).toEqual({ family: 'Inter', style: 'Bold' });
    expect(report.warnings).toEqual([{ code: 'FONT_FALLBACK', detail: 'Fraunces' }]);
  });

  it('lays out one auto-layout frame per charter page on a Charta page', async () => {
    const api = fakeFigma();
    await syncCharter(api, charter(), 'fr');
    const page = chartaPage(api);
    expect(page.name).toBe('Charta — Maison Ébène');
    expect(page.children.map((node) => node.getPluginData(CHARTA_KEY))).toEqual([
      'maison-ebene:frame/cover',
      'maison-ebene:frame/logo',
      'maison-ebene:frame/palette',
      'maison-ebene:frame/typography',
    ]);
    const palette = frame(api, 'palette');
    expect(palette.layoutMode).toBe('VERTICAL');
    expect(palette.primaryAxisSizingMode).toBe('AUTO');
    const swatches = descendants(palette).filter((node) => node.type === 'RECTANGLE');
    expect(swatches).toHaveLength(7);
    expect(swatches.every((swatch) => isBoundPaint(swatch.fills[0]))).toBe(true);
    const texts = descendants(frame(api, 'typography')).filter((n) => n instanceof FakeText);
    expect(texts.some((text) => text.textStyleId === api.textStyles[0]?.id)).toBe(true);
  });

  it('places the logo SVG and warns when it is missing or unreadable', async () => {
    const api = fakeFigma();
    await syncCharter(api, charter(), 'fr');
    const logos = descendants(frame(api, 'logo')).filter(
      (node) => node instanceof FakeFrame && node.svg === LOGO_SVG,
    );
    expect(logos).toHaveLength(1);

    const without = fakeFigma();
    const missing = await syncCharter(without, charter(studioTokensText(), null), 'fr');
    expect(missing.warnings).toEqual([{ code: 'LOGO_MISSING', detail: '' }]);

    const broken = fakeFigma();
    broken.invalidSvg.add(LOGO_SVG);
    const invalid = await syncCharter(broken, charter(), 'fr');
    expect(invalid.warnings).toEqual([{ code: 'LOGO_INVALID', detail: 'invalid svg' }]);
  });

  it('truncates the parser message of an unreadable logo', async () => {
    const api = fakeFigma();
    api.invalidSvg.add(LOGO_SVG);
    api.svgError = 'x'.repeat(500);
    const report = await syncCharter(api, charter(), 'fr');
    expect(report.warnings[0]?.detail).toHaveLength(200);
  });

  it('completes a rerun after a run that failed midway, without duplicates', async () => {
    const api = fakeFigma();
    api.missingFonts.add('Fraunces');
    api.missingFonts.add('Inter');
    await expect(syncCharter(api, charter(), 'fr')).rejects.toThrow(/could be loaded/u);
    expect(api.paintStyles).toHaveLength(7);
    expect(api.root.children).toHaveLength(1);

    api.missingFonts.clear();
    const rerun = await syncCharter(api, charter(), 'fr');
    expect(rerun.warnings).toEqual([]);
    expect(api.paintStyles).toHaveLength(7);
    expect(api.collections).toHaveLength(1);
    expect(api.textStyles).toHaveLength(2);
    expect(api.root.children).toHaveLength(2);
    expect(chartaPage(api).children).toHaveLength(4);
  });

  it('updates in place on a second run instead of duplicating', async () => {
    const api = fakeFigma();
    const first = await syncCharter(api, charter(), 'fr');
    const frameIds = chartaPage(api).children.map((node) => node.id);
    const recoloured = JSON.stringify({
      ...STUDIO_TOKENS,
      color: { ...STUDIO_TOKENS.color, primary: { $type: 'color', $value: '#ff0000' } },
    });
    const second = await syncCharter(api, charter(recoloured), 'fr');

    expect(first.created).toBeGreaterThan(0);
    expect(second.created).toBe(0);
    expect(second.updated).toBe(first.created);
    expect(api.paintStyles).toHaveLength(7);
    expect(api.textStyles).toHaveLength(2);
    expect(api.collections).toHaveLength(1);
    expect(api.root.children).toHaveLength(2);
    expect(chartaPage(api).children.map((node) => node.id)).toEqual(frameIds);
    const primary = api.allVariables.find((v) => v.name === 'color/primary');
    expect([...(primary?.values.values() ?? [])]).toEqual([{ r: 1, g: 0, b: 0 }]);
    expect(descendants(frame(api, 'logo')).filter((n) => n instanceof FakeFrame)).toHaveLength(1);
  });

  it('leaves styles it did not create untouched', async () => {
    const api = fakeFigma();
    const foreign = api.createPaintStyle();
    foreign.name = 'Maison Ébène/primary';
    await syncCharter(api, charter(), 'fr');
    expect(foreign.paints).toEqual([]);
    expect(api.paintStyles).toHaveLength(8);
  });

  it('writes the frame titles in the requested language', async () => {
    const api = fakeFigma();
    await syncCharter(api, charter(), 'en');
    const titles = descendants(frame(api, 'palette')).filter((n) => n instanceof FakeText);
    expect(titles[0]?.characters).toBe('Colours');
  });
});
