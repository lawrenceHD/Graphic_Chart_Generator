// @vitest-environment jsdom
import type { Command } from '@app/document';
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { demoFor } from '../../../landing/demo';
import { renderFr } from '../../intl-test-utils';
import { orderedPages } from '../brand-view';
import { PagesPanel } from './pages-panel';

const pages = orderedPages(demoFor('la-meza').document);
const first = pages[0];
const second = pages[1];
const last = pages.at(-1);

function panel({ busy = false, selectedId = first?.id ?? null } = {}) {
  const onSelect = vi.fn<(pageId: string) => void>();
  const onRun = vi.fn<(command: Command) => void>();
  renderFr(
    <PagesPanel
      pages={pages}
      selectedId={selectedId}
      busy={busy}
      onSelect={onSelect}
      onRun={onRun}
      newId={() => 'new-page'}
    />,
  );
  return { onSelect, onRun };
}

const row = (id: string | undefined): HTMLElement => {
  const node = document.querySelector<HTMLElement>(`[data-page="${id ?? ''}"]`);
  if (node === null) throw new Error(`no row ${id ?? ''}`);
  return node;
};

describe('pages panel of the left rail', () => {
  afterEach(cleanup);

  it('lists every page in reading order, numbered, the selected one marked current', () => {
    const { onSelect } = panel();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(pages.length);
    const titleOfFirst = within(row(first?.id)).getAllByRole('button')[0];
    expect(titleOfFirst?.getAttribute('aria-current')).toBe('true');
    expect(titleOfFirst?.textContent).toContain('01');
    const titleOfSecond = within(row(second?.id)).getAllByRole('button')[0];
    expect(titleOfSecond?.getAttribute('aria-current')).toBeNull();
    if (titleOfSecond !== undefined) fireEvent.click(titleOfSecond);
    expect(onSelect).toHaveBeenCalledWith(second?.id);
  });

  it('moves a page down with its button and announces the new place', () => {
    const { onRun } = panel();
    fireEvent.click(within(row(first?.id)).getByRole('button', { name: /^Descendre la page 1/ }));
    expect(onRun).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'ReorderPage', pageId: first?.id, afterPageId: second?.id }),
    );
    expect(screen.getByRole('status').textContent).toContain(
      `position 2 sur ${String(pages.length)}`,
    );
  });

  it('cannot move the first page up nor the last one down', () => {
    panel();
    const up = within(row(first?.id)).getByRole('button', { name: /^Monter/ });
    const down = within(row(last?.id)).getByRole('button', { name: /^Descendre/ });
    expect(up).toHaveProperty('disabled', true);
    expect(down).toHaveProperty('disabled', true);
  });

  it('asks before removing; Escape keeps the page and gives the focus back to the remove button', () => {
    const { onRun } = panel();
    const remove = within(row(second?.id)).getByRole('button', { name: /^Supprimer la page 2/ });
    fireEvent.click(remove);
    const ask = screen.getByRole('group', { name: /^Supprimer / });
    expect(document.activeElement).toBe(within(ask).getByRole('button', { name: 'Annuler' }));
    fireEvent.keyDown(ask, { key: 'Escape' });
    expect(screen.queryByRole('group')).toBeNull();
    expect(document.activeElement).toBe(remove);
    expect(onRun).not.toHaveBeenCalled();
  });

  it('removes the page once confirmed, with the page as the expected state', () => {
    const { onRun } = panel();
    fireEvent.click(within(row(second?.id)).getByRole('button', { name: /^Supprimer la page 2/ }));
    const ask = screen.getByRole('group', { name: /^Supprimer / });
    fireEvent.click(within(ask).getByRole('button', { name: 'Supprimer' }));
    expect(onRun).toHaveBeenCalledWith({ type: 'RemovePage', pageId: second?.id, expect: second });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Ajouter une page' }));
  });

  it('adds a page of the chosen type after the selected one and selects it', () => {
    const { onRun, onSelect } = panel();
    const add = screen.getByRole('button', { name: 'Ajouter une page' });
    expect(add.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(add);
    expect(add.getAttribute('aria-expanded')).toBe('true');
    const types = screen.getByRole('list', { name: 'Type de page à ajouter' });
    fireEvent.click(within(types).getByRole('button', { name: 'Palette' }));
    expect(onSelect).toHaveBeenCalledWith('new-page');
    expect(onRun).toHaveBeenCalledWith({
      type: 'AddPage',
      pageId: 'new-page',
      pageType: 'palette',
      afterPageId: first?.id,
      expect: null,
    });
  });

  it('locks every change while a command runs', () => {
    panel({ busy: true });
    expect(screen.getByRole('button', { name: 'Ajouter une page' })).toHaveProperty(
      'disabled',
      true,
    );
    expect(row(second?.id).getAttribute('draggable')).toBe('false');
  });

  it('says where the pages will come from when there is none yet', () => {
    renderFr(
      <PagesPanel pages={[]} selectedId={null} busy={false} onSelect={vi.fn()} onRun={vi.fn()} />,
    );
    expect(
      screen.getByText('Les pages apparaissent ici dès que la charte est prête.'),
    ).toBeTruthy();
  });
});
