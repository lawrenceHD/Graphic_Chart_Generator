// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { demoFor } from '../../landing/demo';
import { renderFr } from '../intl-test-utils';
import { INITIAL_TIMELINE as EMPTY_TIMELINE } from '../timeline';
import type { Directing } from './mockup-inspector';
import { PageCanvas, type Selection } from './page-canvas';

// The WebGL stage and the network panel are not what is characterised here.
vi.mock('../mockups/mockup-stage', () => ({
  SCENES: ['mug-white', 'cards-desk'],
  MockupStage: () => <div data-testid="stage" />,
}));
vi.mock('../pages/mockup-plan', () => ({ sectionScenes: () => ['mug-white', 'cards-desk'] }));
vi.mock('./inspirations-panel', () => ({ InspirationsPanel: () => <div data-testid="inspi" /> }));
// Light renderers: the zoom tests re-render every sheet on each click.
vi.mock('../pages/pages', () => {
  const Sheet = () => <div />;
  const types = ['cover', 'manifesto', 'logo', 'clear-space', 'do-dont', 'palette', 'contrast'];
  const more = ['typography', 'tone-of-voice', 'mockup', 'tokens'];
  return { RENDERERS: Object.fromEntries([...types, ...more].map((type) => [type, Sheet])) };
});

const { document: DOC } = demoFor('la-meza');
const project = {
  id: '11111111-1111-4111-8111-111111111111',
  title: 'La Meza',
  industryLabel: null,
  language: 'fr' as const,
  briefText: null,
  status: 'ready',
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

function show(selection: Selection | null = null) {
  const onSelect = vi.fn<(next: Selection) => void>();
  const onSend = vi.fn();
  const onReload = vi.fn();
  renderFr(
    <PageCanvas
      phase="ready"
      timeline={EMPTY_TIMELINE}
      document={DOC}
      project={project}
      selection={selection}
      onSelect={onSelect}
      onSend={onSend}
      onReload={onReload}
      notices={[]}
      partial={false}
      sending={false}
      directing={directing}
      onDirected={vi.fn()}
    />,
  );
  return { onSelect, onSend, onReload };
}

afterEach(cleanup);

describe('PageCanvas (characterisation)', () => {
  it('lays every page down in reading order with the mockups after', () => {
    show();
    const sheets = document.querySelectorAll('[data-sheet]');
    expect(sheets).toHaveLength(DOC.pages.length);
    expect(
      document.querySelector('[data-mockups]')?.querySelectorAll('[data-testid="stage"]'),
    ).toHaveLength(2);
    expect(screen.getByTestId('inspi')).toBeTruthy();
  });

  it('selects a page from its label', () => {
    const { onSelect } = show();
    const first = document.querySelector('[data-sheet]');
    const label = first?.querySelector('button');
    if (!label) throw new Error('no label');
    fireEvent.click(label);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0]?.[0]).toEqual({
      kind: 'page',
      id: first?.getAttribute('data-sheet'),
    });
  });

  it('selects a page by pressing on the sheet itself', () => {
    const { onSelect } = show();
    const sheet = document.querySelector('[data-sheet] [role="button"]');
    if (!sheet) throw new Error('no sheet');
    fireEvent.pointerDown(sheet);
    expect(onSelect.mock.calls[0]?.[0]).toMatchObject({ kind: 'page' });
  });

  it('marks the selected page as pressed', () => {
    const id = DOC.pages[0]?.id;
    show({ kind: 'page', id: id ?? '' });
    const label = document.querySelector(`[data-sheet="${id ?? ''}"] button`);
    expect(label?.getAttribute('aria-pressed')).toBe('true');
  });

  it('selects a mockup scene from its label', () => {
    const { onSelect } = show();
    fireEvent.click(screen.getByRole('button', { name: /Tasse/u }));
    expect(onSelect.mock.calls[0]?.[0]).toMatchObject({ kind: 'mockup', id: 'mug-white' });
  });

  it('zooms in and out by 10 points within 30 and 160 percent', { timeout: 30000 }, () => {
    show();
    const readout = (): string => screen.getByText(/^\d+ %$/u).textContent;
    const start = Number.parseInt(readout(), 10);
    fireEvent.click(screen.getByRole('button', { name: 'Zoomer' }));
    expect(Number.parseInt(readout(), 10)).toBe(start + 10);
    fireEvent.click(screen.getByRole('button', { name: 'Dézoomer' }));
    fireEvent.click(screen.getByRole('button', { name: 'Dézoomer' }));
    expect(Number.parseInt(readout(), 10)).toBe(start - 10);
    for (let i = 0; i < 5; i += 1)
      fireEvent.click(screen.getByRole('button', { name: 'Dézoomer' }));
    expect(readout()).toBe('30 %');
    for (let i = 0; i < 13; i += 1) fireEvent.click(screen.getByRole('button', { name: 'Zoomer' }));
    expect(readout()).toBe('160 %');
  });

  it('zooms with ctrl+wheel only', () => {
    show();
    const area = screen.getByLabelText('Toile de la charte');
    const readout = (): number => Number.parseInt(screen.getByText(/^\d+ %$/u).textContent, 10);
    const start = readout();
    fireEvent.wheel(area, { deltaY: 100 });
    expect(readout()).toBe(start);
    fireEvent.wheel(area, { deltaY: -100, ctrlKey: true });
    expect(readout()).toBeGreaterThan(start);
  });

  it('toggles between one and two columns', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: /par ligne/u }));
    expect(screen.getByRole('button', { name: /par ligne/u })).toBeTruthy();
  });

  it('shows the intake form when empty, and asks for a logo before sending', () => {
    const onSend = vi.fn();
    renderFr(
      <PageCanvas
        phase="empty"
        timeline={EMPTY_TIMELINE}
        document={null}
        project={null}
        selection={null}
        onSelect={vi.fn()}
        onSend={onSend}
        onReload={vi.fn()}
        notices={[]}
        partial={false}
        sending={false}
        directing={directing}
        onDirected={vi.fn()}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Zoomer' })).toBeNull();
    const analyse = screen.getAllByRole('button').find((node) => node.hasAttribute('disabled'));
    expect(analyse).toBeTruthy();
    expect(onSend).not.toHaveBeenCalled();
  });

  it('offers a retry when loading failed without a document', () => {
    const onReload = vi.fn();
    renderFr(
      <PageCanvas
        phase="failed"
        timeline={EMPTY_TIMELINE}
        document={null}
        project={null}
        selection={null}
        onSelect={vi.fn()}
        onSend={vi.fn()}
        onReload={onReload}
        notices={[]}
        partial={false}
        sending={false}
        directing={directing}
        onDirected={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Relancer' }));
    expect(onReload).toHaveBeenCalledTimes(1);
  });
});
