import type { Metadata } from 'next';
import { z } from 'zod';
import { LOCALES, type Locale } from '../i18n/locale';

/** Public pages, with whether search engines should index them (auth screens carry no content). */
export const PUBLIC_PAGES = [
  { path: '/', indexable: true, changeFrequency: 'weekly', priority: 1 },
  { path: '/tarifs', indexable: true, changeFrequency: 'monthly', priority: 0.6 },
  { path: '/connexion', indexable: false, changeFrequency: 'yearly', priority: 0 },
  { path: '/inscription', indexable: false, changeFrequency: 'yearly', priority: 0 },
] as const;

/** Routes crawlers must not enter: API, studio, projects, guest entry. */
export const DISALLOWED_PATHS = ['/api/', '/studio/', '/projets', '/start'] as const;

const SiteOrigin = z.url().transform((value) => new URL(value).origin);

export function parseSiteOrigin(source: unknown): string {
  return SiteOrigin.parse(source);
}

const OG_LOCALES = { fr: 'fr_FR', en: 'en_US' } satisfies Record<Locale, string>;

export type PageSeo = {
  readonly title: string;
  readonly description: string;
  /** Path starting with "/". */
  readonly path: string;
  readonly locale: Locale;
  readonly siteOrigin: string;
  readonly siteName: string;
  readonly indexable?: boolean;
  /** Absolute or site-relative URL of a 1200x630 image; omitted when none exists yet. */
  readonly image?: string;
  /** Text alternative of the image (og:image:alt, twitter:image:alt). */
  readonly imageAlt?: string;
};

/**
 * Canonical, Open Graph and Twitter metadata. The locale lives in a cookie (no URL segment), so both
 * languages share one URL: only a canonical is emitted, never hreflang pairs pointing at the same address.
 */
export function buildPageMetadata(seo: PageSeo): Metadata {
  const url = new URL(seo.path, parseSiteOrigin(seo.siteOrigin)).toString();
  const imageUrl = seo.image === undefined ? undefined : new URL(seo.image, url).toString();
  const images =
    imageUrl === undefined
      ? undefined
      : [seo.imageAlt === undefined ? imageUrl : { url: imageUrl, alt: seo.imageAlt }];
  const other = LOCALES.filter((l) => l !== seo.locale);

  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: url },
    robots:
      seo.indexable === false ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: 'website',
      url,
      siteName: seo.siteName,
      title: seo.title,
      description: seo.description,
      locale: OG_LOCALES[seo.locale],
      alternateLocale: other.map((l) => OG_LOCALES[l]),
      ...(images === undefined ? {} : { images }),
    },
    twitter: {
      card: images === undefined ? 'summary' : 'summary_large_image',
      title: seo.title,
      description: seo.description,
      ...(images === undefined ? {} : { images }),
    },
  };
}

/** The questions of the home FAQ, in display order: the page and its FAQPage data read the same keys. */
export const HOME_FAQ_KEYS = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7'] as const;

/** Charter blocks named in the application's featureList (labels from `homePage.inside.blocks`). */
export const HOME_FEATURE_BLOCKS = [
  'logo',
  'logo-variants',
  'clear-space',
  'misuse',
  'palette',
  'color-ratio',
  'typography',
  'type-hierarchy',
  'pattern',
  'stationery',
  'tokens',
] as const;

/** A translator scoped to `homePage`, such as `getTranslations('homePage')`. */
type HomeTranslator = (key: string) => string;

export type FaqEntry = { readonly question: string; readonly answer: string };

export function homeFaq(t: HomeTranslator): readonly FaqEntry[] {
  return HOME_FAQ_KEYS.map((key) => ({
    question: t(`faq.items.${key}.q`),
    answer: t(`faq.items.${key}.a`),
  }));
}

export function homeFeatures(t: HomeTranslator): readonly string[] {
  return HOME_FEATURE_BLOCKS.map((id) => t(`inside.blocks.${id}.label`));
}

export type HomeJsonLdInput = {
  /** Absolute URL of the home page. */
  readonly url: string;
  readonly description: string;
  /** Language of the rendered page, hence of the FAQ texts. */
  readonly locale: Locale;
  /** The FAQ shown in the page HTML; empty when the page shows none. */
  readonly faq: readonly FaqEntry[];
  readonly features: readonly string[];
};

/**
 * Structured data of the home page (02-seo §5): organisation, website, application and, only when the page
 * shows it, the FAQ. No rating, review, user count or sameAs: none exists. The only offer is the real free
 * plan; paid prices are indicative and stay out.
 */
export function buildHomeJsonLd(input: HomeJsonLdInput): Record<string, unknown> {
  const { url } = input;
  const graph: Record<string, unknown>[] = [
    { '@type': 'Organization', '@id': `${url}#organisation`, name: 'Charta', url },
    {
      '@type': 'WebSite',
      '@id': `${url}#site`,
      name: 'Charta',
      url,
      inLanguage: 'fr',
      publisher: { '@id': `${url}#organisation` },
    },
    {
      '@type': 'SoftwareApplication',
      name: 'Charta',
      url,
      description: input.description,
      applicationCategory: 'DesignApplication',
      operatingSystem: 'Web',
      inLanguage: [...LOCALES],
      featureList: [...input.features],
      publisher: { '@id': `${url}#organisation` },
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    },
  ];
  if (input.faq.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      inLanguage: input.locale,
      mainEntity: input.faq.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

/** JSON for a script element: `<`, `>` and `&` are escaped, so no text can close the element. */
export function serialiseJsonLd(value: unknown): string {
  const backslash = String.fromCharCode(92);
  return JSON.stringify(value).replace(
    /[<>&]/gu,
    (char) => `${backslash}u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );
}
