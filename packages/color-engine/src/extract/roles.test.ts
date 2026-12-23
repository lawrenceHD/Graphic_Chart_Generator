import { describe, expect, it } from 'vitest';
import { hexToOklab, hexToOklch } from '../oklab.js';
import { assignRoles, type AnalyzedRoles, type PaletteCluster } from './index.js';

// Clusters measured on real logos on 2026-12-23 (the worker's own rendering), so a rule is judged on what
// it does to a brand and not on ideal flat areas. Shares in percent.
const cluster = ([hex, percent]: readonly [string, number]): PaletteCluster => ({
  hex,
  share: percent / 100,
  oklab: hexToOklab(hex),
  oklch: hexToOklch(hex),
});
const roles = (...measured: readonly (readonly [string, number])[]): AnalyzedRoles =>
  assignRoles(measured.map(cluster));
const extras = (found: AnalyzedRoles): readonly string[] => found.extra.map(({ hex }) => hex);

const SLATE_AND_RED = [
  ['#3D485A', 59.4],
  ['#FE1E1E', 31.6],
  ['#363C52', 4.3],
  ['#B3115A', 2.6],
  ['#E82931', 1.6],
  ['#27282C', 0.6],
] as const;
const EIGHT_COLOURS = [
  ['#000043', 34.1],
  ['#E3405F', 22],
  ['#05B89B', 20.7],
  ['#775DE2', 8.7],
  ['#DCB900', 8.2],
  ['#079100', 2.3],
  ['#781B61', 2.2],
  ['#DB2E03', 1.8],
] as const;

describe('roles on real logos: a dominant colour always has a role', () => {
  it('gives the dark neutral role to the slate covering 59 % of the logo, not to a 0.6 % residue', () => {
    const found = roles(...SLATE_AND_RED);

    expect(found.primary.hex).toBe('#FE1E1E');
    expect(found.neutralDark).toMatchObject({ hex: '#3D485A', source: 'extracted' });
  });

  it('gives the light neutral role to the most present light colour, not to the lightest one', () => {
    const found = roles(['#F7EBDD', 96.9], ['#E2B029', 2.5], ['#F8FCEE', 0.6]);

    expect(found.neutralLight).toMatchObject({ hex: '#F7EBDD', source: 'extracted' });
  });

  it('never takes a near-black residue as the accent', () => {
    const found = roles(
      ['#2E28EA', 66.1],
      ['#010101', 11.8],
      ['#2B23D0', 10],
      ['#050505', 7.1],
      ['#1E15BC', 1.7],
      ['#000000', 1.6],
      ['#050B6A', 1.3],
      ['#000007', 0.5],
    );

    expect(found.accent.hex).toBe('#050B6A');
    expect(found.neutralDark.hex).toBe('#010101');
  });

  it('prefers the accent the eye sees: chroma weighted by the surface', () => {
    const found = roles(['#B6DEFF', 48.6], ['#66CC66', 46.9], ['#17AD49', 4.5]);

    expect(found.accent.hex).toBe('#66CC66');
    expect(extras(found)).toEqual(['#17AD49']);
  });

  it('takes a muted colour of the logo as the accent before inventing one', () => {
    const found = roles(['#C2512E', 70], ['#A6B49B', 30]);

    expect(found.accent).toMatchObject({ hex: '#A6B49B', source: 'extracted' });
  });
});

describe('roles on real logos: no colour is lost', () => {
  it('keeps the eight colours of an eight-colour logo', () => {
    const found = roles(...EIGHT_COLOURS);
    const kept = [found.primary, found.accent, ...found.extra].map(({ hex }) => hex);

    expect(new Set(kept)).toEqual(new Set(EIGHT_COLOURS.map(([hex]) => hex)));
  });

  it('keeps a mid grey that covers 42 % of the logo as an extra colour', () => {
    const found = roles(['#D2023C', 43.9], ['#A9A9A9', 42.1], ['#B30F41', 14]);

    expect(extras(found)).toEqual(['#A9A9A9']);
  });

  it('does not list a rendering shade of a colour that already has a role', () => {
    const found = roles(['#144DF6', 60.1], ['#67DE9E', 31.6], ['#1149DA', 6], ['#72CFA2', 2.3]);

    expect(found.accent.hex).toBe('#67DE9E');
    expect(extras(found)).toEqual([]);
  });
});
