import { describe, expect, it } from 'vitest';
import { demoFor } from '../../demo';
import { listExamples } from '../../example-source';
import { guidelinePageCount } from './page-count';

describe('guidelinePageCount (the one number the home says)', () => {
  it('counts every page of the guideline but the tokens annex (packages/document/src/plans.ts)', () => {
    for (const example of listExamples()) {
      const { document } = demoFor(example.id);
      const annex = document.pages.filter((page) => page.type === 'tokens').length;
      expect(guidelinePageCount(document), example.id).toBe(document.pages.length - annex);
    }
  });

  it('counts the mockup pages: they are pages of the guideline', () => {
    const { document } = demoFor();
    const mockup = document.pages.find((page) => page.type === 'mockup');
    expect(mockup).toBeDefined();
    if (mockup === undefined) return;
    const more = { ...document, pages: [...document.pages, { ...mockup, id: 'second-mockup' }] };
    expect(guidelinePageCount(more)).toBe(guidelinePageCount(document) + 1);
  });
});
