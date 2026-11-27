import type { Signature } from '@app/document';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { BrandView } from '../workspace/brand-view';
import { ChapterFolio, folioHolder } from './chapter-folio';
import { composeCharter } from './charter.fixture';
import { framePaint } from './frames';
import { LandmarkShape, PatternField, rankOf, TabBand, Watermark } from './signature';

const charter = composeCharter();

function withSignature(view: BrandView, change: (signature: Signature) => Signature): BrandView {
  const signature = view.signature;
  if (signature === undefined) throw new Error('the test charter has no signature');
  return { ...view, signature: change(signature) };
}

const circled = withSignature(charter.view, (signature) => ({
  ...signature,
  landmark: { kind: 'circle', closed: true },
  numbering: { inLandmark: true },
}));

describe('tab band (spec §3.4)', () => {
  it('goes down the outer edge with the rank of the chapter', () => {
    const paint = framePaint(charter.view, 'white');
    const first = renderToStaticMarkup(<TabBand paint={paint} rank={1} />);
    const third = renderToStaticMarkup(<TabBand paint={paint} rank={3} />);
    expect(first).toContain('top:0%');
    expect(third).toMatch(/top:33\.3+\d*%/u);
    expect(third).toContain(`background:${paint.tab}`);
  });

  it('ranks the pages outside the chapters first', () => {
    expect(rankOf(undefined)).toBe(1);
    expect(rankOf('color')).toBeGreaterThan(rankOf('logo'));
  });
});

describe('folio (spec §3.5)', () => {
  it('stays bare when the landmark is not a closed primitive', () => {
    expect(folioHolder(charter.view)).toBeNull();
    const html = renderToStaticMarkup(
      <ChapterFolio view={charter.view} paint={framePaint(charter.view, 'white')} folio="02.4" />,
    );
    expect(html).toContain('02.4');
    expect(html).not.toContain('<svg');
  });

  it('sits inside the landmark when the signature says so', () => {
    expect(folioHolder(circled)?.kind).toBe('circle');
    const html = renderToStaticMarkup(
      <ChapterFolio view={circled} paint={framePaint(circled, 'white')} folio="02.4" />,
    );
    expect(html).toContain('<circle');
    expect(html).toContain('02.4');
  });
});

describe('signature shapes (spec §3.1 to §3.3)', () => {
  it('draws nothing for a silhouette the logo kit gave no path for', () => {
    const html = renderToStaticMarkup(
      <LandmarkShape landmark={{ kind: 'silhouette', closed: false }} color="#000000" />,
    );
    expect(html).toBe('');
  });

  it('draws no watermark on a document without a signature', () => {
    const { signature, ...bare } = charter.view;
    expect(signature).toBeDefined();
    const html = renderToStaticMarkup(
      <Watermark view={bare} paint={framePaint(bare, 'white')} rank={1} height={0.9} />,
    );
    expect(html).toBe('');
  });

  it('repeats the logo once per cell of the pattern, in the colours of the variant', () => {
    const view = withSignature(charter.view, (signature) => ({
      ...signature,
      pattern: { ...signature.pattern, tiling: 'checker', rotations: [] },
    }));
    const variant = view.signature?.pattern.variants[0];
    if (variant === undefined) throw new Error('the test charter has no pattern variant');
    const html = renderToStaticMarkup(
      <PatternField view={view} variant={variant} cols={4} aspect={2} />,
    );
    expect(html.match(/-webkit-mask-image/gu)).toHaveLength(8);
    expect(html).toContain(`background:${view.colors[variant.ground]}`);
  });
});
