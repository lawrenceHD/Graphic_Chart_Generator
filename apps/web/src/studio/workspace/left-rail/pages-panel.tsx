'use client';

import { PAGE_TYPES, type PageType } from '@app/contracts';
import type { Command, Page } from '@app/document';
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { addCommand, canAdd, moveCommand, removeCommand } from './page-commands';

const two = (value: number): string => String(value).padStart(2, '0');
const randomId = (): string => crypto.randomUUID();
const ICON =
  'grid size-8 shrink-0 place-items-center rounded-md text-ink-2 hover:bg-canvas hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent';

// The guideline as a list: number, title and type of each page; reorder by dragging or with the move
// buttons (both write ReorderPage), add a page by type (AddPage), remove one after a confirmation
// (RemovePage). Every change is a command, so each one is undoable from the top bar or the history.
export function PagesPanel({
  pages,
  selectedId,
  busy,
  onSelect,
  onRun,
  newId = randomId,
}: {
  /** Pages in reading order. */
  readonly pages: readonly Page[];
  readonly selectedId: string | null;
  readonly busy: boolean;
  readonly onSelect: (pageId: string) => void;
  readonly onRun: (command: Command) => void;
  readonly newId?: () => string;
}) {
  const t = useTranslations('workspace.rail.pages');
  const types = useTranslations('workspace.pageTypes');
  const [confirming, setConfirming] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [moved, setMoved] = useState('');
  const refocus = useRef<{ id: string; direction: 'up' | 'down' } | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);

  // A moved row keeps its button focused (the DOM node is moved, which can drop the focus).
  useEffect(() => {
    const target = refocus.current;
    if (target === null) return;
    refocus.current = null;
    const row = list.current?.querySelector(`[data-page="${CSS.escape(target.id)}"]`);
    const wanted = row?.querySelector<HTMLButtonElement>(`[data-move="${target.direction}"]`);
    const fallback = row?.querySelector<HTMLButtonElement>('[data-title]');
    (wanted !== null && wanted !== undefined && !wanted.disabled ? wanted : fallback)?.focus();
  }, [pages]);

  const cancel = (pageId: string): void => {
    setConfirming(null);
    list.current
      ?.querySelector(`[data-page="${CSS.escape(pageId)}"]`)
      ?.querySelector<HTMLButtonElement>('[data-remove]')
      ?.focus();
  };
  const titleOf = (page: Page): string => (page.title === '' ? types(page.type) : page.title);
  const move = (page: Page, toIndex: number, direction: 'up' | 'down'): void => {
    const command = moveCommand(pages, page.id, toIndex);
    if (command === null) return;
    refocus.current = { id: page.id, direction };
    setMoved(t('moved', { title: titleOf(page), position: toIndex + 1, total: pages.length }));
    onRun(command);
  };
  const drop = (toIndex: number): void => {
    const page = pages.find((entry) => entry.id === dragging);
    setDragging(null);
    setOver(null);
    if (page !== undefined) move(page, toIndex, 'up');
  };
  const add = (type: PageType): void => {
    // After the selected page, else at the end.
    const after = selectedId ?? pages.at(-1)?.id ?? null;
    const pageId = newId();
    setAdding(false);
    addButton.current?.focus();
    onSelect(pageId);
    onRun(addCommand(type, after, pageId));
  };

  if (pages.length === 0) return <p className="m-0 p-4 text-sm text-ink-2">{t('empty')}</p>;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p className="sr-only" role="status">
        {moved}
      </p>
      <ol ref={list} className="m-0 min-h-0 flex-1 list-none overflow-y-auto p-2">
        {pages.map((page, index) => {
          const selected = page.id === selectedId;
          const asking = confirming === page.id;
          const title = titleOf(page);
          return (
            <li
              key={page.id}
              data-page={page.id}
              draggable={!busy && !asking}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData('text/plain', page.id);
                setDragging(page.id);
              }}
              onDragOver={(event) => {
                if (dragging === null) return;
                event.preventDefault();
                setOver(index);
              }}
              onDrop={(event) => {
                event.preventDefault();
                drop(index);
              }}
              onDragEnd={() => {
                setDragging(null);
                setOver(null);
              }}
              className={`group mb-1 rounded-lg border ${selected ? 'border-ink bg-elevated' : 'border-transparent hover:bg-elevated'} ${over === index && dragging !== page.id ? 'border-t-2 border-t-ink' : ''} ${dragging === page.id ? 'opacity-50' : ''}`}
            >
              <div className="flex items-center gap-1 p-1">
                <GripVertical
                  aria-hidden="true"
                  className="size-4 shrink-0 cursor-grab text-ink-3 group-hover:text-ink-2"
                />
                <button
                  type="button"
                  data-title=""
                  aria-current={selected ? 'true' : undefined}
                  onClick={() => {
                    onSelect(page.id);
                  }}
                  className="flex min-w-0 flex-1 items-baseline gap-2 rounded-md px-1 py-1 text-left"
                >
                  <span className="tabular font-mono text-xs text-ink-3">{two(index + 1)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 block text-sm break-words text-ink" title={title}>
                      {title}
                    </span>
                    {title === types(page.type) ? null : (
                      <span className="block truncate text-xs text-ink-3">{types(page.type)}</span>
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  data-move="up"
                  disabled={busy || index === 0}
                  aria-label={t('moveUp', { n: index + 1, title })}
                  onClick={() => {
                    move(page, index - 1, 'up');
                  }}
                  className={ICON}
                >
                  <ArrowUp aria-hidden="true" className="size-4" />
                </button>
                <button
                  type="button"
                  data-move="down"
                  disabled={busy || index === pages.length - 1}
                  aria-label={t('moveDown', { n: index + 1, title })}
                  onClick={() => {
                    move(page, index + 1, 'down');
                  }}
                  className={ICON}
                >
                  <ArrowDown aria-hidden="true" className="size-4" />
                </button>
                <button
                  type="button"
                  data-remove=""
                  disabled={busy || pages.length <= 1}
                  aria-label={t('remove', { n: index + 1, title })}
                  onClick={() => {
                    setConfirming(page.id);
                  }}
                  className={ICON}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              </div>
              {asking ? (
                // Inline and non-modal, hence a group and not an alertdialog. The safe choice takes the
                // focus; Escape or Cancel gives it back to the remove button of the row.
                <div
                  role="group"
                  aria-label={t('confirmTitle', { title })}
                  onKeyDown={(event) => {
                    if (event.key !== 'Escape') return;
                    event.stopPropagation();
                    cancel(page.id);
                  }}
                  className="px-3 pb-3"
                >
                  <p className="m-0 text-xs leading-relaxed text-ink-2">
                    {t('confirm', { title })}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirming(null);
                        addButton.current?.focus();
                        onRun(removeCommand(page));
                      }}
                      className="h-8 rounded-md bg-danger px-3 text-xs font-medium text-canvas"
                    >
                      {t('confirmRemove')}
                    </button>
                    <button
                      type="button"
                      autoFocus
                      onClick={() => {
                        cancel(page.id);
                      }}
                      className="h-8 rounded-md border border-line-strong px-3 text-xs font-medium text-ink"
                    >
                      {t('cancel')}
                    </button>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      <div className="shrink-0 border-t border-line p-2">
        <button
          ref={addButton}
          type="button"
          aria-expanded={adding}
          disabled={busy}
          onClick={() => {
            setAdding(!adding);
          }}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-md border border-line-strong text-sm font-medium text-ink hover:bg-elevated disabled:opacity-50"
        >
          <Plus aria-hidden="true" className="size-4" />
          {t('add')}
        </button>
        {adding ? (
          <ul
            aria-label={t('addLabel')}
            className="m-0 mt-2 grid list-none grid-cols-2 gap-1.5 p-0"
          >
            {PAGE_TYPES.map((type) => {
              const allowed = canAdd(pages, type);
              return (
                <li key={type}>
                  <button
                    type="button"
                    disabled={!allowed}
                    title={allowed ? undefined : t('full')}
                    onClick={() => {
                      add(type);
                    }}
                    className="h-8 w-full rounded-md border border-line px-2 text-left text-xs text-ink hover:bg-elevated disabled:text-ink-3 disabled:opacity-60"
                  >
                    {types(type)}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
