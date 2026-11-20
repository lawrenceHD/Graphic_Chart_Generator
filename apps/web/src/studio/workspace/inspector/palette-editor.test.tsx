// @vitest-environment jsdom
import type { BrandDocument, Command } from '@app/document';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { demoFor } from '../../../landing/demo';
import { renderFr } from '../../intl-test-utils';
import { PaletteEditor } from './palette-editor';

const { document: BASE } = demoFor('la-meza');

function withColors(
  primary: Partial<BrandDocument['tokens']['colors']['primary']>,
  accent: Partial<BrandDocument['tokens']['colors']['accent']>,
): BrandDocument {
  const { colors } = BASE.tokens;
  return {
    ...BASE,
    tokens: {
      ...BASE.tokens,
      colors: {
        ...colors,
        primary: { ...colors.primary, ...primary },
        accent: { ...colors.accent, ...accent },
      },
    },
  };
}

function show(document: BrandDocument) {
  const onRun = vi.fn<(command: Command) => void>();
  renderFr(<PaletteEditor document={document} onPreview={vi.fn()} onRun={onRun} />);
  return { onRun };
}

afterEach(cleanup);

describe('PaletteEditor origin', () => {
  it('badges a measured colour with its share of the logo', () => {
    show(withColors({ source: 'extracted', origin: 'measured', share: 0.42 }, {}));
    expect(screen.getByText('Mesurée · 42 % du logo')).toBeTruthy();
  });

  it('badges a measured colour without a share as simply measured', () => {
    show(withColors({ source: 'extracted', origin: 'measured', share: undefined }, {}));
    const row = screen.getByRole('button', { name: /Primaire|Principale/u });
    expect(row.textContent).toContain('Mesurée');
    expect(row.textContent).not.toContain('du logo');
  });

  it('badges a user colour as modified', () => {
    show(withColors({ source: 'user', origin: 'user' }, {}));
    expect(screen.getByText('Modifiée')).toBeTruthy();
  });

  it('explains a proposed colour and keeps it as the user colour on request', () => {
    const { onRun } = show(withColors({}, { source: 'derived', origin: 'proposed' }));
    expect(screen.getAllByText('Proposée').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /Accent/u }));
    expect(screen.getByText('Proposée : calculée par Charta, absente de votre logo.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Garder cette couleur' }));
    expect(onRun).toHaveBeenCalledWith({
      type: 'SetColorToken',
      token: 'accent',
      hex: BASE.tokens.colors.accent.hex,
      source: 'user',
      expect: BASE.tokens.colors.accent.hex,
    });
  });

  it('says why a proposed colour cannot be removed instead of offering a dead button', () => {
    show(withColors({}, { source: 'derived', origin: 'proposed' }));
    fireEvent.click(screen.getByRole('button', { name: /Accent/u }));
    expect(screen.queryByRole('button', { name: 'Retirer' })).toBeNull();
    expect(screen.getByText(/ne peut pas être retirée/u)).toBeTruthy();
  });

  it('offers no keep action on a measured colour', () => {
    show(withColors({ source: 'extracted', origin: 'measured', share: 0.5 }, {}));
    expect(screen.queryByRole('button', { name: 'Garder cette couleur' })).toBeNull();
  });
});
