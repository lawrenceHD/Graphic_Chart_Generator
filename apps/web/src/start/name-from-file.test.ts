import { describe, expect, it } from 'vitest';
import { suggestNameFromFile } from './name-from-file';

describe('suggestNameFromFile', () => {
  it('turns a file name into a readable brand name', () => {
    expect(suggestNameFromFile('atelier-horizon.svg')).toBe('Atelier horizon');
    expect(suggestNameFromFile('la_meza.final.png')).toBe('La meza');
  });
  it('drops words that name the file kind, not the brand', () => {
    expect(suggestNameFromFile('Logo Atelier Horizon blanc.png')).toBe('Atelier Horizon');
    expect(suggestNameFromFile('horizon-logo-noir.svg')).toBe('Horizon');
  });
  it('proposes nothing when only generic words remain', () => {
    expect(suggestNameFromFile('logo.svg')).toBe('');
    expect(suggestNameFromFile('IMG_2043.jpeg')).toBe('');
    expect(suggestNameFromFile('Capture d’écran 2026-12-01.png')).toBe('');
  });
  it('keeps a name within the 120 characters the field accepts', () => {
    expect(suggestNameFromFile(`${'a'.repeat(300)}.png`)).toHaveLength(120);
  });
});
