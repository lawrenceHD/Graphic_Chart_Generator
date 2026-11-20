// @vitest-environment jsdom
import type { Command } from '@app/document';
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { demoFor } from '../../landing/demo';
import { renderFr } from '../intl-test-utils';
import { Inspector } from './inspector';
import type { Directing } from './mockup-inspector';
import type { Selection } from './page-canvas';

// Characterisation of the right column: what it shows per selection, and the one command each control emits.
const { document: DOC } = demoFor('la-meza');
const colors = {
  primary: '#112233',
  accent: '#CC8800',
  neutralLight: '#F5F0EA',
  neutralDark: '#1A1A1A',
};
const directing: Directing = {
  choices: () => ({}),
  directions: {},
  canUndo: false,
  canRedo: false,
  onChoose: vi.fn(),
  onReset: vi.fn(),
  onUndo: vi.fn(),
  onRedo: vi.fn(),
};

function show(selection: Selection | null) {
  const onRun = vi.fn<(command: Command) => void>();
  const onPreview = vi.fn<(command: Command | null) => void>();
  renderFr(
    <Inspector
      document={DOC}
      selection={selection}
      onPreview={onPreview}
      onRun={onRun}
      brand="La Meza"
      colors={colors}
      directing={directing}
    />,
  );
  return { onRun, onPreview };
}

function pageOf(type: string) {
  const page = DOC.pages.find((entry) => entry.type === type);
  if (page === undefined) throw new Error(`no ${type} page`);
  return page;
}
function input(node: HTMLElement | undefined): HTMLInputElement {
  if (!(node instanceof HTMLInputElement)) throw new Error('not an input');
  return node;
}
function textarea(): HTMLTextAreaElement {
  const node = screen.getAllByRole('textbox').find((entry) => entry instanceof HTMLTextAreaElement);
  if (node === undefined) throw new Error('no textarea');
  return node;
}
const labels = (): string[] => screen.getAllByRole('region').map((node) => node.ariaLabel ?? '');

afterEach(cleanup);

describe('Inspector (characterisation)', () => {
  it('shows an empty state without a document', () => {
    renderFr(
      <Inspector
        document={null}
        selection={null}
        onPreview={vi.fn()}
        onRun={vi.fn()}
        brand=""
        colors={colors}
        directing={directing}
      />,
    );
    expect(screen.getByRole('heading', { level: 3 })).toBeTruthy();
    expect(screen.queryAllByRole('region')).toHaveLength(0);
  });

  it('shows palette, typography and logo when nothing is selected', () => {
    show(null);
    expect(labels()).toEqual(['Palette', 'Typographie', 'Règles du logo']);
  });

  it('follows the page type: a cover gets its settings, palette and typography', () => {
    const page = pageOf('cover');
    show({ kind: 'page', id: page.id });
    expect(labels()).toEqual(['Page', 'Palette', 'Typographie']);
    expect(input(screen.getByLabelText('Titre de la page')).value).toBe(page.title);
  });

  it('a manifesto page offers the brand texts and typography', () => {
    show({ kind: 'page', id: pageOf('manifesto').id });
    expect(labels()).toEqual(['Page', 'Textes de la marque', 'Typographie']);
    expect(textarea().value).toBe(DOC.brand.mission);
  });

  it('commits a typed colour as one SetColorToken', () => {
    const { onRun } = show(null);
    const field = input(screen.getAllByRole('textbox')[0]);
    fireEvent.change(field, { target: { value: '#abcdef' } });
    fireEvent.blur(field);
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onRun.mock.calls[0]?.[0]).toMatchObject({ type: 'SetColorToken', token: 'primary' });
    expect(JSON.stringify(onRun.mock.calls[0]?.[0]).toLowerCase()).toContain('#abcdef');
  });

  it('flags an invalid hex without running a command', () => {
    const { onRun } = show(null);
    const field = input(screen.getAllByRole('textbox')[0]);
    fireEvent.change(field, { target: { value: 'zz' } });
    fireEvent.blur(field);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(onRun).not.toHaveBeenCalled();
  });

  it('previews while dragging the hue and commits once on release', () => {
    const { onRun, onPreview } = show(null);
    const range = input(screen.getAllByRole('slider')[0]);
    fireEvent.change(range, { target: { value: '10' } });
    expect(onPreview).toHaveBeenCalledTimes(1);
    expect(onRun).not.toHaveBeenCalled();
    fireEvent.pointerUp(range);
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(onRun.mock.calls[0]?.[0]).toMatchObject({ type: 'SetColorToken', token: 'primary' });
  });

  it('switches a page to portrait, and pressing the active format does nothing', () => {
    const page = pageOf('cover');
    const { onRun } = show({ kind: 'page', id: page.id });
    fireEvent.click(screen.getByRole('button', { name: /Portrait/u }));
    expect(onRun).toHaveBeenLastCalledWith({
      type: 'SetPageOverride',
      pageId: page.id,
      key: 'format',
      value: 'portrait',
    });
    const count = onRun.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: /Paysage/u }));
    expect(onRun.mock.calls.length).toBe(count);
  });

  it('renames a page on blur and ignores an empty title', () => {
    const page = pageOf('cover');
    const { onRun } = show({ kind: 'page', id: page.id });
    const title = input(screen.getByLabelText('Titre de la page'));
    fireEvent.change(title, { target: { value: 'Nouveau titre' } });
    fireEvent.blur(title);
    expect(onRun).toHaveBeenCalledWith({
      type: 'SetPageField',
      pageId: page.id,
      field: 'title',
      value: 'Nouveau titre',
      expect: page.title,
    });
    fireEvent.change(title, { target: { value: '   ' } });
    fireEvent.blur(title);
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(title.value).toBe(page.title);
  });

  it('sets a page background from a swatch', () => {
    const page = pageOf('cover');
    const { onRun } = show({ kind: 'page', id: page.id });
    const swatch = screen
      .getAllByRole('button')
      .find((node) => node.hasAttribute('aria-pressed') && node.style.background !== '');
    if (swatch === undefined) throw new Error('no swatch');
    fireEvent.click(swatch);
    expect(onRun.mock.calls.at(-1)?.[0]).toMatchObject({
      type: 'SetPageOverride',
      pageId: page.id,
      key: 'background',
    });
  });

  it('picks another typography pairing', () => {
    const { onRun } = show(null);
    const other = within(screen.getByRole('radiogroup'))
      .getAllByRole('radio')
      .find((node) => node.getAttribute('aria-checked') === 'false');
    if (other === undefined) throw new Error('no other pairing');
    fireEvent.click(other);
    expect(onRun.mock.calls[0]?.[0]).toMatchObject({
      type: 'SetTypographyPairing',
      expect: DOC.tokens.typography.pairingId,
    });
  });

  it('edits the logo rules through SetLogoRules carrying the other rules', () => {
    const { onRun } = show({ kind: 'page', id: pageOf('logo').id });
    const clear = screen
      .getAllByRole('slider')
      .find((node) => node.getAttribute('min') === '10' && node.getAttribute('max') === '50');
    if (clear === undefined) throw new Error('no clear-space slider');
    fireEvent.change(clear, { target: { value: '30' } });
    fireEvent.pointerUp(clear);
    expect(onRun).toHaveBeenCalledWith({
      type: 'SetLogoRules',
      ...DOC.tokens.logo,
      clearSpaceRatio: 0.3,
    });
  });

  it('commits a trimmed brand text on blur only when it changed', () => {
    const { onRun } = show({ kind: 'page', id: pageOf('manifesto').id });
    const area = textarea();
    fireEvent.blur(area);
    expect(onRun).not.toHaveBeenCalled();
    fireEvent.change(area, { target: { value: '  Une mission  ' } });
    fireEvent.blur(area);
    expect(onRun).toHaveBeenCalledWith({
      type: 'SetBrandField',
      field: 'mission',
      value: 'Une mission',
    });
  });
});
