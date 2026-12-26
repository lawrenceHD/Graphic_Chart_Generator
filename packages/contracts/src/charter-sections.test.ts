import { describe, expect, it } from 'vitest';
import { ChartPlanSchema } from './index.js';

describe('ChartSectionSchema.section', () => {
  it('names the guideline section of a page, optional for older plans', () => {
    const base = { type: 'palette', title: 'Couleurs', evidence: [] };
    expect(ChartPlanSchema.safeParse({ sections: [base] }).success).toBe(true);
    expect(ChartPlanSchema.safeParse({ sections: [{ ...base, section: 'palette' }] }).success).toBe(
      true,
    );
    expect(ChartPlanSchema.safeParse({ sections: [{ ...base, section: 'nope' }] }).success).toBe(
      false,
    );
  });
});
