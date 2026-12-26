import type { GuidelineSection } from './reference.js';

/** Subjects of the sector the research may put on the object pages of the charter (ADR-051). */
export const SECTOR_SECTIONS = [
  'menu',
  'packaging',
  'signage',
  'social-media',
  'website',
  'merchandise',
  'uniform',
  'vehicle',
] as const satisfies readonly GuidelineSection[];
