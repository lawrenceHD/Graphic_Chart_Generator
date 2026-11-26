import { apply, type BrandDocument, type Command } from '@app/document';
import { describe, expect, it } from 'vitest';
import { demoFor } from '../../../landing/demo';
import { orderedPages } from '../brand-view';
import { addCommand, canAdd, moveCommand, removeCommand } from './page-commands';

const { document: DOC } = demoFor('la-meza');
const pages = orderedPages(DOC);
const ids = (document: BrandDocument): string[] => orderedPages(document).map((page) => page.id);

function run(document: BrandDocument, command: Command | null): BrandDocument {
  if (command === null) throw new Error('no command');
  const applied = apply(document, command);
  if (!applied.ok) throw new Error(`refused: ${applied.error.code}`);
  return applied.value.doc;
}

describe('page commands of the left rail', () => {
  it('moves a page down by one place', () => {
    const next = run(DOC, moveCommand(pages, pages[1]?.id ?? '', 2));
    expect(ids(next)).toEqual([pages[0], pages[2], pages[1], ...pages.slice(3)].map((p) => p?.id));
  });

  it('moves a page to the very first place', () => {
    const next = run(DOC, moveCommand(pages, pages[3]?.id ?? '', 0));
    expect(ids(next)[0]).toBe(pages[3]?.id);
    expect(ids(next)).toHaveLength(pages.length);
  });

  it('moves a page to the last place', () => {
    const next = run(DOC, moveCommand(pages, pages[0]?.id ?? '', pages.length - 1));
    expect(ids(next).at(-1)).toBe(pages[0]?.id);
  });

  it('gives nothing for a move that changes nothing or leaves the list', () => {
    expect(moveCommand(pages, pages[2]?.id ?? '', 2)).toBeNull();
    expect(moveCommand(pages, pages[2]?.id ?? '', -1)).toBeNull();
    expect(moveCommand(pages, pages[2]?.id ?? '', pages.length)).toBeNull();
    expect(moveCommand(pages, 'unknown', 0)).toBeNull();
  });

  it('removes a page and the removal is undone by its inverse', () => {
    const target = pages[2];
    if (target === undefined) throw new Error('no page');
    const removed = apply(DOC, removeCommand(target));
    expect(removed.ok).toBe(true);
    if (!removed.ok) return;
    expect(ids(removed.value.doc)).not.toContain(target.id);
    const back = apply(removed.value.doc, removed.value.inverse);
    expect(back.ok && ids(back.value.doc)).toEqual(ids(DOC));
  });

  it('adds a page of a type right after the given page', () => {
    const next = run(DOC, addCommand('manifesto', pages[1]?.id ?? null, 'new-page'));
    expect(ids(next)[2]).toBe('new-page');
    expect(orderedPages(next)[2]?.type).toBe('manifesto');
  });

  it('adds a page first when no page is given', () => {
    expect(ids(run(DOC, addCommand('logo', null, 'new-page')))[0]).toBe('new-page');
  });

  it('refuses a type that has reached the number of distinct pages it can fill', () => {
    const covers = pages.filter((page) => page.type === 'cover').length;
    expect(canAdd(pages, 'cover')).toBe(covers < 1);
    expect(canAdd([], 'cover')).toBe(true);
  });
});
