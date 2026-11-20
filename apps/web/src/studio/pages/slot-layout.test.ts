import { describe, expect, it } from 'vitest';
import { gridColumn, rankRows, resolveBlock } from './slot-layout';

const SIDE = { column: 1, span: 3 } as const;

describe('resolveBlock', () => {
  it('keeps the archetype placement without an override', () => {
    expect(resolveBlock(SIDE, undefined)).toEqual({ column: 1, span: 3, order: null, scale: 1 });
  });

  it('applies the override over the defaults, field by field', () => {
    expect(resolveBlock(SIDE, { column: 5 })).toEqual({
      column: 5,
      span: 3,
      order: null,
      scale: 1,
    });
    expect(resolveBlock(SIDE, { span: 6, order: 2, scale: 1.5 })).toEqual({
      column: 1,
      span: 6,
      order: 2,
      scale: 1.5,
    });
  });

  it('returns null for a hidden block', () => {
    expect(resolveBlock(SIDE, { hidden: true })).toBeNull();
    expect(resolveBlock(SIDE, { hidden: false })).not.toBeNull();
  });

  it('never leaves the 12-column grid when only one of column and span is overridden', () => {
    expect(resolveBlock({ column: 4, span: 9 }, { column: 10 })).toMatchObject({
      column: 10,
      span: 3,
    });
    expect(resolveBlock({ column: 4, span: 9 }, { span: 12 })).toMatchObject({
      column: 4,
      span: 9,
    });
  });
});

describe('gridColumn', () => {
  it('writes a CSS grid line', () => {
    expect(gridColumn({ column: 4, span: 9 })).toBe('4 / span 9');
  });
});

describe('rankRows', () => {
  it('keeps the default order without overrides', () => {
    expect(rankRows([{ slot: 'lead' }, { slot: 'aside' }, { slot: 'content' }])).toEqual(
      new Map([
        ['lead', 1],
        ['aside', 2],
        ['content', 3],
      ]),
    );
  });

  it('orders by the override then by default position', () => {
    const rows = rankRows([{ slot: 'lead' }, { slot: 'aside' }, { slot: 'content', order: 0 }]);
    expect(rows.get('content')).toBe(1);
    expect(rows.get('lead')).toBe(2);
    expect(rows.get('aside')).toBe(3);
  });
});
