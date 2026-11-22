import { describe, expect, it } from 'vitest';
import { hexToRgb } from './color.js';

describe('hexToRgb', () => {
  it('maps 8-bit channels to the 0..1 range Figma expects', () => {
    expect(hexToRgb('#336699')).toEqual({ r: 0.2, g: 0.4, b: 0.6 });
    expect(hexToRgb('#FF0000')).toEqual({ r: 1, g: 0, b: 0 });
    expect(hexToRgb('#000000')).toEqual({ r: 0, g: 0, b: 0 });
  });

  it('expands the short form', () => {
    expect(hexToRgb('#f00')).toEqual({ r: 1, g: 0, b: 0 });
  });

  it.each(['336699', '#33669', '#gggggg', 'rgb(0,0,0)', '#3366990'])('rejects %s', (value) => {
    expect(hexToRgb(value)).toBeNull();
  });
});
