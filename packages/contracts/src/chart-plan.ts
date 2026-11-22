import { z } from 'zod';
import { PAGE_CAPACITY, PageTypeSchema, type PageType } from './document-types.js';
import {
  ChapterIdSchema,
  KIND_BASE_TYPE,
  KIND_CAPACITY,
  PageCompositionSchema,
  PageFrameSchema,
  PageKindSchema,
  type PageKind,
} from './page-kinds.js';
import { GuidelineSectionSchema } from './reference.js';

export const MAX_CHART_SECTIONS = 40;
export const MAX_SECTION_EVIDENCE = 20;

const planText = z
  .string()
  .refine((value) => value === value.normalize('NFC'))
  .refine((value) => !/<[A-Za-z/!]/u.test(value));

// Identifier of a reference in the research corpus that backs a section (07_AI_COPILOT.md).
export const EvidenceRefSchema = planText.min(1).max(64);
export type EvidenceRef = z.infer<typeof EvidenceRefSchema>;

export const ChartSectionSchema = z
  .object({
    type: PageTypeSchema,
    title: planText.min(1).max(80),
    evidence: z.array(EvidenceRefSchema).max(MAX_SECTION_EVIDENCE),
    // The guideline section the page shows (ADR-035): the studio draws a page by its section, not its rank.
    section: GuidelineSectionSchema.optional(),
    // ADR-049: the signature charter. A kind rides on its base type; the chapter numbers the page; an opener
    // is the first page of a chapter that carries the divider in compact mode; frame and composition, when
    // the plan sets them, win over the rules of the document.
    kind: PageKindSchema.optional(),
    chapter: ChapterIdSchema.optional(),
    opener: z.literal(true).optional(),
    frame: PageFrameSchema.optional(),
    composition: PageCompositionSchema.optional(),
  })
  .strict()
  .refine(
    (section) => section.kind === undefined || KIND_BASE_TYPE[section.kind] === section.type,
    {
      message: 'A kind rides on its base type.',
    },
  );
export type ChartSection = z.infer<typeof ChartSectionSchema>;

// Ordered sections of a charter: the plan drives the number, the order and the titles of the pages.
// A section with a kind counts against the capacity of its kind, the others against their type.
export const ChartPlanSchema = z
  .object({ sections: z.array(ChartSectionSchema).min(1).max(MAX_CHART_SECTIONS) })
  .strict()
  .superRefine((plan, context) => {
    const types = new Map<PageType, number>();
    const kinds = new Map<PageKind, number>();
    for (const { type, kind } of plan.sections) {
      if (kind === undefined) types.set(type, (types.get(type) ?? 0) + 1);
      else kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
    }
    for (const [type, count] of types) {
      if (count > PAGE_CAPACITY[type]) {
        context.addIssue({
          code: 'custom',
          path: ['sections'],
          message: `Too many sections of type ${type} (capacity ${String(PAGE_CAPACITY[type])}).`,
        });
      }
    }
    for (const [kind, count] of kinds) {
      if (count > KIND_CAPACITY[kind]) {
        context.addIssue({
          code: 'custom',
          path: ['sections'],
          message: `Too many sections of kind ${kind} (capacity ${String(KIND_CAPACITY[kind])}).`,
        });
      }
    }
  });
export type ChartPlan = z.infer<typeof ChartPlanSchema>;
