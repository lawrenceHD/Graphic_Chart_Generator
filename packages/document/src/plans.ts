import {
  KIND_BASE_TYPE,
  type ChapterId,
  type ChartPlan,
  type ChartSection,
  type GuidelineSection,
  type PageKind,
  type PageType,
} from '@app/contracts';

// ADR-049 (revises ADR-038 and ADR-035 §1): the standard charter is the signature charter of
// docs/research/2026-11-22-charte-signature.md §5, 32 pages in six chapters, each opened by a divider. The
// compact edition (24 pages) folds each divider into the first page of its chapter, shows three objects
// and leaves out "brand in action" (its multi-object scene does not exist yet, spec §5 p. 30). The tokens
// page becomes an annex outside the count. Used when no research plan is available.

export const STANDARD_PAGE_COUNT = 32;
export const COMPACT_PAGE_COUNT = 24;
export const OBJECT_PAGES = { min: 3, standard: 4, max: 6 } as const;

export interface StandardPlanOptions {
  readonly compact?: boolean;
  /** Object pages, 3 to 6 (spec §5.1 rule 4); 4 by default, 3 in the compact edition. */
  readonly objects?: number;
}

type Language = 'fr' | 'en';
type Title = Readonly<Record<Language, string>>;

interface Entry {
  readonly type: PageType;
  readonly kind?: PageKind;
  readonly section?: GuidelineSection;
  readonly chapter?: ChapterId;
  readonly title: Title;
}

const t = (fr: string, en: string): Title => ({ fr, en });

const kind = (
  k: PageKind,
  chapter: ChapterId | undefined,
  title: Title,
  section?: GuidelineSection,
): Entry => ({
  type: KIND_BASE_TYPE[k],
  kind: k,
  ...(chapter === undefined ? {} : { chapter }),
  ...(section === undefined ? {} : { section }),
  title,
});

const page = (
  type: PageType,
  section: GuidelineSection,
  chapter: ChapterId | undefined,
  title: Title,
): Entry => ({
  type,
  section,
  ...(chapter === undefined ? {} : { chapter }),
  title,
});

const DIVIDER_TITLES: Readonly<Record<ChapterId, Title>> = {
  brand: t('La marque', 'The brand'),
  logo: t('Le logo', 'The logo'),
  color: t('La couleur', 'Colour'),
  typography: t('La typographie', 'Typography'),
  'graphic-language': t('Le langage graphique', 'Graphic language'),
  applications: t('Les applications', 'Applications'),
};

const divider = (chapter: ChapterId): Entry => kind('divider', chapter, DIVIDER_TITLES[chapter]);

function entries(objects: number): readonly Entry[] {
  return [
    page('cover', 'cover', undefined, t('Couverture', 'Cover')),
    page('manifesto', 'contents', undefined, t('Sommaire', 'Contents')),
    divider('brand'),
    page('manifesto', 'brand-story', 'brand', t('Manifeste', 'Manifesto')),
    page('tone-of-voice', 'tone-of-voice', 'brand', t('Ton de voix', 'Tone of voice')),
    divider('logo'),
    page('logo', 'logo', 'logo', t('Logo principal', 'Primary logo')),
    page(
      'logo',
      'logo-construction',
      'logo',
      t('Construction et forme-repère', 'Construction and key shape'),
    ),
    page(
      'clear-space',
      'clear-space',
      'logo',
      t('Zone de protection et tailles minimales', 'Clear space and minimum sizes'),
    ),
    page('logo', 'logo-variants', 'logo', t('Versions et fonds', 'Versions and backgrounds')),
    kind('logo-on-photo', 'logo', t('Logo sur photographie', 'Logo on photography')),
    kind('app-icon', 'logo', t('Favicon et icône d’application', 'Favicon and app icon')),
    page('do-dont', 'misuse', 'logo', t('Usages interdits', 'Logo misuse')),
    divider('color'),
    page('palette', 'palette', 'color', t('Palette et rôles', 'Palette and roles')),
    kind(
      'color-proportions',
      'color',
      t('Proportions 60/30/10', '60/30/10 proportions'),
      'color-ratio',
    ),
    kind(
      'forbidden-combinations',
      'color',
      t('Combinaisons autorisées et interdites', 'Allowed and forbidden combinations'),
    ),
    divider('typography'),
    page('typography', 'typography', 'typography', t('Spécimen', 'Specimen')),
    page(
      'typography',
      'type-hierarchy',
      'typography',
      t('Hiérarchie et grille', 'Hierarchy and grid'),
    ),
    divider('graphic-language'),
    kind('pattern', 'graphic-language', t('Motif', 'Pattern'), 'pattern'),
    kind('iconography', 'graphic-language', t('Iconographie', 'Iconography'), 'iconography'),
    kind('photography', 'graphic-language', t('Photographie', 'Photography'), 'photography'),
    divider('applications'),
    // The first object is the identity object of the universe (spec §5.1 rule 3); the scene of every
    // object page is chosen later by mockup-engine and written in page.sceneId.
    ...Array.from({ length: objects }, (_, index) =>
      kind(
        'object',
        'applications',
        t(`Application ${String(index + 1)}`, `Application ${String(index + 1)}`),
        index === 0 ? 'stationery' : undefined,
      ),
    ),
    kind('brand-in-action', 'applications', t('La marque en action', 'Brand in action')),
    kind(
      'governance',
      'applications',
      t('Gouvernance et livrables', 'Governance and deliverables'),
    ),
    kind('closing', undefined, t('Fin', 'Back cover'), 'closing'),
  ];
}

const section = (entry: Entry, language: Language): ChartSection => ({
  type: entry.type,
  title: entry.title[language],
  evidence: [],
  ...(entry.section === undefined ? {} : { section: entry.section }),
  ...(entry.kind === undefined ? {} : { kind: entry.kind }),
  ...(entry.chapter === undefined ? {} : { chapter: entry.chapter }),
});

export function standardChartPlan(
  language: Language,
  options: StandardPlanOptions = {},
): ChartPlan {
  const compact = options.compact === true;
  const wanted = options.objects ?? (compact ? OBJECT_PAGES.min : OBJECT_PAGES.standard);
  const objects = Math.min(OBJECT_PAGES.max, Math.max(OBJECT_PAGES.min, Math.round(wanted)));
  const all = entries(objects).map((entry) => section(entry, language));
  if (!compact) return { sections: all };
  const opened = new Set<ChapterId>();
  const sections = all
    .filter((entry) => entry.kind !== 'divider' && entry.kind !== 'brand-in-action')
    .map((entry): ChartSection => {
      if (entry.chapter === undefined || opened.has(entry.chapter)) return entry;
      opened.add(entry.chapter);
      return { ...entry, opener: true };
    });
  return { sections };
}
