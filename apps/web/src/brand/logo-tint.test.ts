import { describe, expect, it } from 'vitest';
import { inkSvg, tintSvg } from './logo-tint';

describe('tintSvg — one-colour logo in a brand colour (R5 of 16_GUIDELINE_RULES.md)', () => {
  it('repaints the black of the monochrome variant, fills and strokes, nothing else', () => {
    const mono =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><g fill="#000000"><path d="M0 0H5V5Z"/></g><path stroke="#000000" fill="none" d="M1 1L9 9"/><rect fill="#00000080" width="1" height="1"/></svg>';

    const tinted = tintSvg(mono, '#d88f7a');

    expect(tinted).toContain('fill="#D88F7A"');
    expect(tinted).toContain('stroke="#D88F7A"');
    expect(tinted).toContain('fill="none"');
    // An eight-digit colour is not the variant's black.
    expect(tinted).toContain('#00000080');
  });

  it('refuses a colour that is not #RRGGBB (it is written into markup)', () => {
    expect(tintSvg('<svg fill="#000000"/>', 'red" onload="x')).toBeNull();
  });
});

describe('inkSvg — the silhouette of a logo in one colour', () => {
  it('repaints every colour, the stops of a gradient included', () => {
    const logo =
      '<svg xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g"><stop offset="0" stop-color="#7E89F5"/><stop offset="1" stop-color="#FDCA23"/></linearGradient></defs><g fill="url(#g)"><path d="M0 0H5V5Z"/></g><path fill="#333" stroke="#E20451" d="M1 1L9 9"/></svg>';
    const inked = inkSvg(logo, '#ffffff');

    expect(new Set(inked?.match(/#[\da-f]{3,6}\b/giu))).toEqual(new Set(['#FFFFFF']));
    expect(inked).toContain('fill="url(#g)"');
  });

  it('refuses a picture, and a colour that is not #RRGGBB', () => {
    expect(inkSvg('\u0089PNG', '#FFFFFF')).toBeNull();
    expect(inkSvg('<svg fill="#000000"/>', 'red')).toBeNull();
  });
});
