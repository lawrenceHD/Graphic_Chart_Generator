import {
  MAX_SECTION_EVIDENCE,
  SECTOR_SECTIONS,
  type ChartPlan,
  type GuidelineSection,
} from '@app/contracts';
import { standardChartPlan } from '@app/document';
import type { ArtDirection } from '../references/direction.js';

// The researched plan is the signature charter of ADR-049 (32 pages), never another document (ADR-051):
// the research says on which references each page rests, and which objects of the sector are shown.

/** Language of the page titles: the language of the project, English unless told otherwise. */
export type PlanLanguage = 'fr' | 'en';

// Guideline sections the charter shows inside another page.
const SHOWN_ON: Partial<Record<GuidelineSection, GuidelineSection>> = {
  values: 'brand-story',
  'minimum-size': 'clear-space',
  'grid-layout': 'type-hierarchy',
  illustration: 'pattern',
};

const isSector = (section: GuidelineSection): boolean =>
  SECTOR_SECTIONS.some((sector) => sector === section);

const EVIDENCE_MAX = 64;

// Evidence ids come from the index file: kept only if the contract would accept them.
function cleanEvidence(evidence: readonly string[]): string[] {
  return evidence
    .map((id) => id.normalize('NFC').slice(0, EVIDENCE_MAX))
    .filter((id) => id.length > 0 && !/<[A-Za-z/!]/u.test(id))
    .slice(0, MAX_SECTION_EVIDENCE);
}

interface Support {
  readonly evidence: readonly string[];
  readonly support: number;
}

// What the references say of each page: evidence gathered without repeats, the best support kept.
function supportByPage(sections: ArtDirection['sections']): ReadonlyMap<GuidelineSection, Support> {
  const pages = new Map<GuidelineSection, Support>();
  for (const { section, evidence, support } of sections) {
    const shown = SHOWN_ON[section] ?? section;
    const known = pages.get(shown);
    pages.set(shown, {
      evidence: [...new Set([...(known?.evidence ?? []), ...evidence])],
      support: Math.max(known?.support ?? 0, support),
    });
  }
  return pages;
}

/**
 * The page plan of a sourced art direction. Never throws: an empty direction gives the standard plan,
 * flagged as degraded.
 */
export function planFromDirection(
  direction: Pick<ArtDirection, 'sections'>,
  language: PlanLanguage = 'en',
): {
  plan: ChartPlan;
  degraded: boolean;
  /** Sector sections left out because every object page was taken. */
  capped: number;
} {
  const standard = standardChartPlan(language);
  if (direction.sections.length === 0) return { plan: standard, degraded: true, capped: 0 };
  const pages = supportByPage(direction.sections);
  // The identity object keeps the first object page (spec §5.1 rule 3); the sector shares out the others.
  const subjects = [...pages]
    .filter(([section]) => isSector(section))
    .sort(([, a], [, b]) => b.support - a.support)
    .map(([section]) => section);
  const sections = standard.sections.map((page) => {
    const section = page.section ?? (page.kind === 'object' ? subjects.shift() : undefined);
    if (section === undefined) return page;
    return { ...page, section, evidence: cleanEvidence(pages.get(section)?.evidence ?? []) };
  });
  return { plan: { sections }, degraded: false, capped: subjects.length };
}
