import { contrastRatio } from '@app/color-engine';
import { describe, expect, it } from 'vitest';
import { listExamples } from '../../example-source';
import { brandVars, DAY_PAPER, NIGHT_PAPER } from './brand-vars';

const colors = (primary: string, accent: string) => ({
  primary,
  accent,
  neutralLight: '#FAFAF7',
  neutralDark: '#101010',
});

describe('brandVars', () => {
  it('uses the primary as the brand field and the better of white or near-black on it', () => {
    const vars = brandVars(colors('#1D4ED8', '#F59E0B'));
    expect(vars['--brand']).toBe('#1D4ED8');
    expect(contrastRatio(vars['--on-brand'], '#1D4ED8')).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps the primary as text colour where it reads on the paper', () => {
    const vars = brandVars(colors('#1D4ED8', '#F59E0B'));
    expect(vars['--brand-ink-day']).toBe('#1D4ED8');
  });

  it('falls back to a darker brand colour for text when the primary is too light on day paper', () => {
    const vars = brandVars(colors('#14BF96', '#0B7A60'));
    expect(vars['--brand-ink-day']).toBe('#0B7A60');
  });

  it('never returns a text colour under 4.5:1 on either paper', () => {
    for (const example of listExamples()) {
      const map = Object.fromEntries(example.colors.map((color) => [color.role, color.hex]));
      const vars = brandVars({
        primary: map.primary ?? '',
        accent: map.accent ?? '',
        neutralLight: map.neutralLight ?? '',
        neutralDark: map.neutralDark ?? '',
      });
      expect(contrastRatio(vars['--brand-ink-day'], DAY_PAPER)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(vars['--brand-ink-night'], NIGHT_PAPER)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(vars['--on-brand'], vars['--brand'])).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('still answers for a mid-grey brand that reads on neither paper', () => {
    const vars = brandVars(colors('#8A8A8A', '#9A9A9A'));
    expect(contrastRatio(vars['--brand-ink-day'], DAY_PAPER)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(vars['--brand-ink-night'], NIGHT_PAPER)).toBeGreaterThanOrEqual(4.5);
  });
});
