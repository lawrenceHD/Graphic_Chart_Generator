// @vitest-environment jsdom
import type { BrandDocument, Command } from '@app/document';
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { demoFor } from '../../../landing/demo';
import { renderFr } from '../../intl-test-utils';
import { TypographyPicker } from './typography-picker';

const { document: BASE } = demoFor('la-meza');

function families(
  heading: { family: 'Sora' | 'Fraunces' | 'Inter'; origin: 'catalogue' | 'logo-detected' },
  body: { family: 'Sora' | 'Fraunces' | 'Inter'; origin: 'catalogue' | 'logo-detected' },
): BrandDocument {
  return {
    ...BASE,
    tokens: {
      ...BASE.tokens,
      typography: {
        pairingId: 'modern-geometric',
        heading: { ...heading, weights: [700] },
        body: { ...body, weights: [400, 700] },
      },
    },
  };
}

function show(document: BrandDocument) {
  const onRun = vi.fn<(command: Command) => void>();
  renderFr(<TypographyPicker document={document} onRun={onRun} />);
  return { onRun };
}

afterEach(cleanup);

describe('TypographyPicker origin and free choice', () => {
  it('names the family of each role with where it comes from', () => {
    show(
      families(
        { family: 'Fraunces', origin: 'logo-detected' },
        { family: 'Inter', origin: 'catalogue' },
      ),
    );
    const heading = screen.getByRole('group', { name: 'Titres' });
    expect(within(heading).getByText('Fraunces')).toBeTruthy();
    expect(within(heading).getByText('Détectée dans le logo')).toBeTruthy();
    const body = screen.getByRole('group', { name: 'Texte' });
    expect(within(body).getByText('Catalogue')).toBeTruthy();
  });

  it('reads a closed pairing as its two catalogue families', () => {
    show({ ...BASE, tokens: { ...BASE.tokens, typography: { pairingId: 'modern-geometric' } } });
    expect(
      within(screen.getByRole('group', { name: 'Titres' })).getByText('Plus Jakarta Sans'),
    ).toBeTruthy();
    expect(within(screen.getByRole('group', { name: 'Texte' })).getByText('Inter')).toBeTruthy();
  });

  it('warns that the preview is approximate for a family not served locally', () => {
    show(
      families({ family: 'Sora', origin: 'catalogue' }, { family: 'Inter', origin: 'catalogue' }),
    );
    const heading = screen.getByRole('group', { name: 'Titres' });
    expect(within(heading).getByText(/Aperçu approché/u)).toBeTruthy();
    expect(
      within(screen.getByRole('group', { name: 'Texte' })).queryByText(/Aperçu approché/u),
    ).toBeNull();
  });

  it('filters the list and writes the whole typography when a family is picked', () => {
    const doc = families(
      { family: 'Fraunces', origin: 'logo-detected' },
      { family: 'Inter', origin: 'catalogue' },
    );
    const { onRun } = show(doc);
    fireEvent.click(screen.getByRole('button', { name: 'Changer la police des titres' }));
    const box = screen.getByRole('combobox', { name: 'Chercher une police' });
    fireEvent.change(box, { target: { value: 'sora' } });
    const options = screen.getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(['Sora']);
    fireEvent.click(options[0] ?? box);
    expect(onRun).toHaveBeenCalledWith({
      type: 'SetTypography',
      typography: {
        pairingId: 'modern-geometric',
        heading: { family: 'Sora', weights: [700], origin: 'catalogue' },
        body: { family: 'Inter', weights: [400, 700], origin: 'catalogue' },
      },
      expect: doc.tokens.typography,
    });
  });

  it('is operable with the keyboard alone', () => {
    const { onRun } = show(
      families(
        { family: 'Fraunces', origin: 'catalogue' },
        { family: 'Inter', origin: 'catalogue' },
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Changer la police du texte' }));
    const box = screen.getByRole('combobox', { name: 'Chercher une police' });
    fireEvent.change(box, { target: { value: 'lato' } });
    fireEvent.keyDown(box, { key: 'ArrowDown' });
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(onRun).toHaveBeenCalledTimes(1);
    const [command] = onRun.mock.calls[0] ?? [];
    expect(command?.type).toBe('SetTypography');
    expect(JSON.stringify(command)).toContain('"family":"Lato"');
  });

  it('closes on Escape and gives the focus back to its button', () => {
    show(
      families(
        { family: 'Fraunces', origin: 'catalogue' },
        { family: 'Inter', origin: 'catalogue' },
      ),
    );
    const opener = screen.getByRole('button', { name: 'Changer la police des titres' });
    fireEvent.click(opener);
    fireEvent.keyDown(screen.getByRole('combobox', { name: 'Chercher une police' }), {
      key: 'Escape',
    });
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('says so when no family matches', () => {
    show(
      families(
        { family: 'Fraunces', origin: 'catalogue' },
        { family: 'Inter', origin: 'catalogue' },
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Changer la police des titres' }));
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'zzzz' } });
    expect(screen.getByText('Aucune police ne correspond.')).toBeTruthy();
  });

  it('keeps the eight pairings as presets', () => {
    const { onRun } = show(
      families(
        { family: 'Fraunces', origin: 'catalogue' },
        { family: 'Inter', origin: 'catalogue' },
      ),
    );
    const presets = screen.getAllByRole('radio');
    expect(presets).toHaveLength(8);
    expect(presets.every((preset) => preset.getAttribute('aria-checked') === 'false')).toBe(true);
    fireEvent.click(presets[0] ?? document.body);
    expect(onRun.mock.calls[0]?.[0]?.type).toBe('SetTypographyPairing');
  });
});
