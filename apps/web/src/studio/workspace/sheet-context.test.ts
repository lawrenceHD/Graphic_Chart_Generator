import { pageFormat, type BrandDocument, type Page } from '@app/document';
import { describe, expect, it } from 'vitest';
import { demoFor } from '../../landing/demo';
import { orderedPages } from './brand-view';
import { sheetContext } from './sheet-context';

const { document: DOC } = demoFor('la-meza');
const view = demoFor('la-meza').view;
const pages = orderedPages(DOC);
const first = pages[0];
const occurrence = { index: 0, count: 1 };

function context(document: BrandDocument, page: Page) {
  return sheetContext({
    page,
    format: pageFormat(document, page),
    view,
    number: 1,
    total: pages.length,
    year: 2026,
    occurrence,
  });
}

describe('context of a page, on the canvas and in print', () => {
  it('carries the type, the block overrides and the document format, not only a portrait flag', () => {
    if (first === undefined) throw new Error('no page');
    const blocks = { main: { hidden: true } };
    const page: Page = { ...first, overrides: { ...first.overrides, blocks } };
    const result = context({ ...DOC, format: 'a3-landscape' }, page);
    expect(result.type).toBe(page.type);
    expect(result.blocks).toEqual(blocks);
    expect(result.format).toBe('a3-landscape');
    expect(result.portrait).toBe(false);
  });

  it('lets the format of the page win over the one of the document', () => {
    if (first === undefined) throw new Error('no page');
    const page: Page = { ...first, overrides: { ...first.overrides, format: 'a3-portrait' } };
    const result = context({ ...DOC, format: 'letter-landscape' }, page);
    expect(result.format).toBe('a3-portrait');
    expect(result.portrait).toBe(true);
  });

  it('prints A4 landscape when nothing states a format', () => {
    if (first === undefined) throw new Error('no page');
    const page: Page = { ...first, overrides: { ...first.overrides, format: undefined } };
    expect(context({ ...DOC, format: undefined }, page).format).toBe('landscape');
  });
});
