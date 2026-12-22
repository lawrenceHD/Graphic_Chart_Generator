import { describe, expect, it } from 'vitest';
import { FULL_STAGE, MARK, SEQUENCE_MS, flyingSwatch, stageAt, swatchSlot } from './sequence';

const COUNTS = { swatches: 3, blocks: 6, thumbs: 10 } as const;

describe('stageAt (the 8 s "a guideline gets made" sequence)', () => {
  it('lasts 8 s, in the order asked by the owner', () => {
    expect(SEQUENCE_MS).toBe(8000);
    expect(MARK).toEqual({
      logo: 0,
      swatches: 1000,
      specimen: 3000,
      page: 4000,
      strip: 6500,
      export: 7000,
      end: 8000,
    });
  });

  it('shows nothing before it starts', () => {
    expect(stageAt(-1, COUNTS)).toEqual({
      logo: false,
      swatches: 0,
      specimen: false,
      blocks: 0,
      thumbs: 0,
      exported: false,
      done: false,
    });
  });

  it('sets the logo down first, with no swatch yet', () => {
    const stage = stageAt(500, COUNTS);
    expect(stage.logo).toBe(true);
    expect(stage.swatches).toBe(0);
  });

  it('lands the swatches one by one in the settings between 1 and 3 s', () => {
    expect(stageAt(1000, COUNTS).swatches).toBe(0);
    expect(stageAt(1700, COUNTS).swatches).toBe(1);
    expect(stageAt(2400, COUNTS).swatches).toBe(2);
    expect(stageAt(3000, COUNTS).swatches).toBe(3);
    expect(stageAt(2999, COUNTS).specimen).toBe(false);
  });

  it('composes the specimen at 3 s, then mounts the page block by block until 6.5 s', () => {
    expect(stageAt(3000, COUNTS).specimen).toBe(true);
    expect(stageAt(3999, COUNTS).blocks).toBe(0);
    expect(stageAt(4000, COUNTS).blocks).toBe(1);
    expect(stageAt(5300, COUNTS).blocks).toBe(4);
    expect(stageAt(6499, COUNTS).blocks).toBe(6);
  });

  it('fills the strip between 6.5 and 7 s, then exports', () => {
    expect(stageAt(6499, COUNTS).thumbs).toBe(0);
    expect(stageAt(6500, COUNTS).thumbs).toBe(1);
    expect(stageAt(6999, COUNTS).thumbs).toBe(10);
    expect(stageAt(6999, COUNTS).exported).toBe(false);
    expect(stageAt(7000, COUNTS).exported).toBe(true);
    expect(stageAt(7999, COUNTS).done).toBe(false);
  });

  it('ends on the full stage, which is also the server and no-script render', () => {
    expect(stageAt(8000, COUNTS)).toEqual({ ...FULL_STAGE, swatches: 3, blocks: 6, thumbs: 10 });
    expect(FULL_STAGE.done).toBe(true);
  });

  it('copes with empty counts', () => {
    expect(stageAt(5000, { swatches: 0, blocks: 0, thumbs: 0 }).blocks).toBe(0);
  });
});

describe('flyingSwatch', () => {
  it('names the swatch travelling along the cable, and none outside 1 to 3 s', () => {
    expect(flyingSwatch(999, 3)).toBeNull();
    expect(flyingSwatch(1000, 3)).toBe(0);
    expect(flyingSwatch(1700, 3)).toBe(1);
    expect(flyingSwatch(2999, 3)).toBe(2);
    expect(flyingSwatch(3000, 3)).toBeNull();
    expect(flyingSwatch(2000, 0)).toBeNull();
  });
});

describe('swatchSlot', () => {
  it('splits 1 to 3 s evenly: each swatch travels in its own slot', () => {
    expect(swatchSlot(0, 4)).toEqual({ start: 1000, end: 1500 });
    expect(swatchSlot(3, 4)).toEqual({ start: 2500, end: 3000 });
  });
});
