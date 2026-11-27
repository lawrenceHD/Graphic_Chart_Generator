import { composeInitialDocument, standardChartPlan, type BrandDocument } from '@app/document';
import { DEMO_VIEW } from '../../landing/demo';
import { brandView, orderedPages, type BrandView } from '../workspace/brand-view';
import type { ProjectSummary } from '../workspace/document-client';
import { outlineOf, type OutlineEntry } from './section';

// Test support only: a signature charter composed by the real document engine (32 pages, or 24 compact),
// read through the studio's own brandView, so the tests draw what the studio draws.

export interface Palette {
  readonly primary: string;
  readonly accent: string;
  readonly neutralLight: string;
  readonly neutralDark: string;
}

export const KORA: Palette = {
  primary: '#C2410C',
  accent: '#0F766E',
  neutralLight: '#F6F1EA',
  neutralDark: '#1C1917',
};

export interface Charter {
  readonly document: BrandDocument;
  readonly view: BrandView;
  readonly outline: readonly OutlineEntry[];
}

export function composeCharter(
  options: { readonly compact?: boolean; readonly palette?: Palette; readonly name?: string } = {},
): Charter {
  const palette = options.palette ?? KORA;
  const name = options.name ?? 'Kora';
  const color = (hex: string, source: 'extracted' | 'derived') => ({ hex, source });
  const composed = composeInitialDocument(
    {
      brandName: name,
      language: 'fr',
      logoSanitizedId: 'logo',
      colors: {
        primary: color(palette.primary, 'extracted'),
        accent: color(palette.accent, 'derived'),
        neutralLight: color(palette.neutralLight, 'derived'),
        neutralDark: color(palette.neutralDark, 'derived'),
        extra: [],
      },
      variants: [{ assetId: 'logo', kind: 'color', needsReview: false }],
    },
    standardChartPlan('fr', { compact: options.compact === true }),
  );
  if (!composed.ok) throw new Error(`the test charter does not compose: ${composed.error.code}`);
  const project: ProjectSummary = {
    id: 'project',
    title: name,
    industryLabel: 'Voyage',
    language: 'fr',
    briefText: null,
    status: 'ready',
  };
  const view = brandView(composed.value, project);
  return {
    document: composed.value,
    // The demo's logo files: data URLs that render without a server.
    view: { ...view, logo: DEMO_VIEW.logo },
    outline: outlineOf(orderedPages(composed.value)),
  };
}
