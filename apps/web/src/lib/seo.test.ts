import { describe, expect, it } from 'vitest';
import productEn from '../../messages/product.en.json' with { type: 'json' };
import productFr from '../../messages/product.fr.json' with { type: 'json' };
import {
  DISALLOWED_PATHS,
  HOME_FAQ_KEYS,
  HOME_FEATURE_BLOCKS,
  PUBLIC_PAGES,
  buildHomeJsonLd,
  buildPageMetadata,
  homeFaq,
  homeFeatures,
  parseSiteOrigin,
  serialiseJsonLd,
} from './seo';

// Reads a dotted key in a messages object, the way next-intl's `t` does.
const translator =
  (messages: unknown) =>
  (key: string): string => {
    let node: unknown = messages;
    for (const part of key.split('.')) {
      node = typeof node === 'object' && node !== null ? Reflect.get(node, part) : undefined;
    }
    if (typeof node !== 'string') throw new Error(`missing message ${key}`);
    return node;
  };

const graphOf = (data: Record<string, unknown>): Record<string, unknown>[] => {
  const graph = data['@graph'];
  if (!Array.isArray(graph)) throw new Error('no @graph');
  return graph.filter((node): node is Record<string, unknown> => typeof node === 'object');
};
const nodeOf = (data: Record<string, unknown>, type: string): Record<string, unknown> => {
  const node = graphOf(data).find((entry) => entry['@type'] === type);
  if (node === undefined) throw new Error(`no ${type}`);
  return node;
};

describe('home structured data (02-seo §5)', () => {
  const t = translator(productFr.homePage);
  const data = buildHomeJsonLd({
    url: 'https://charta.example/',
    description: t('metaDescription'),
    locale: 'fr',
    faq: homeFaq(t),
    features: homeFeatures(t),
  });

  it('describes the organisation, the website and the application', () => {
    expect(graphOf(data).map((node) => node['@type'])).toEqual([
      'Organization',
      'WebSite',
      'SoftwareApplication',
      'FAQPage',
    ]);
    expect(nodeOf(data, 'WebSite')).toMatchObject({
      inLanguage: 'fr',
      url: 'https://charta.example/',
    });
    expect(nodeOf(data, 'SoftwareApplication')).toMatchObject({
      inLanguage: ['fr', 'en'],
      offers: { '@type': 'Offer', price: '0' },
      featureList: homeFeatures(t),
    });
  });

  it('carries no rating, review or user count', () => {
    expect(JSON.stringify(data)).not.toMatch(
      /aggregateRating|review|ratingValue|userInteractionCount/iu,
    );
  });

  it('builds the FAQ from the very keys the page shows, in their order', () => {
    for (const messages of [productFr, productEn]) {
      expect(Object.keys(messages.homePage.faq.items)).toEqual([...HOME_FAQ_KEYS]);
    }
    const entities = nodeOf(data, 'FAQPage')['mainEntity'];
    expect(entities).toEqual(
      Object.values(productFr.homePage.faq.items).map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    );
  });

  it('lists the features from the labels of the charter blocks', () => {
    expect(homeFeatures(t)).toEqual(
      HOME_FEATURE_BLOCKS.map((id) => t(`inside.blocks.${id}.label`)),
    );
  });

  it('omits the FAQ when the page shows none', () => {
    const bare = buildHomeJsonLd({
      url: 'https://charta.example/',
      description: 'x',
      locale: 'en',
      faq: [],
      features: [],
    });
    expect(graphOf(bare).map((node) => node['@type'])).not.toContain('FAQPage');
  });
});

describe('serialiseJsonLd', () => {
  it('cannot close the script element', () => {
    const text = serialiseJsonLd({ name: '</script><script>alert(1)</script>' });
    expect(text).not.toContain('<');
    expect(JSON.parse(text)).toEqual({ name: '</script><script>alert(1)</script>' });
  });
});

describe('home metadata (02-seo §2)', () => {
  it('uses the keyword title and the meta description, in both languages', () => {
    expect(productFr.homePage.metaTitle).toBe(
      'Créer une charte graphique à partir de votre logo · Charta',
    );
    expect(productEn.homePage.metaTitle).toBe('Create brand guidelines from your logo · Charta');
    for (const messages of [productFr, productEn]) {
      expect(messages.homePage.metaDescription.length).toBeLessThanOrEqual(160);
      expect(messages.homePage.metaDescription).not.toMatch(/\d/u);
    }
  });
});

const base = {
  title: 'Charta',
  description: 'Une charte.',
  path: '/tarifs',
  locale: 'fr',
  siteOrigin: 'https://charta.example/ignored',
  siteName: 'Charta',
} as const;

describe('parseSiteOrigin', () => {
  it('keeps the origin only', () => {
    expect(parseSiteOrigin('https://charta.example/a?b=1')).toBe('https://charta.example');
  });
  it('rejects a non-URL', () => {
    expect(() => parseSiteOrigin('nope')).toThrow();
  });
});

describe('buildPageMetadata', () => {
  it('emits an absolute canonical and no hreflang', () => {
    const meta = buildPageMetadata(base);
    expect(meta.alternates).toEqual({ canonical: 'https://charta.example/tarifs' });
  });
  it('sets og locale and the alternate one', () => {
    const meta = buildPageMetadata({ ...base, locale: 'en' });
    expect(meta.openGraph).toMatchObject({ locale: 'en_US', alternateLocale: ['fr_FR'] });
  });
  it('uses a summary card without image, a large one with image', () => {
    expect(buildPageMetadata(base).twitter).toMatchObject({ card: 'summary' });
    const withImage = buildPageMetadata({ ...base, image: '/og.png' });
    expect(withImage.twitter).toMatchObject({
      card: 'summary_large_image',
      images: ['https://charta.example/og.png'],
    });
  });
  it('describes the share image for Open Graph and Twitter', () => {
    const meta = buildPageMetadata({ ...base, image: '/og.png', imageAlt: 'Une planche' });
    expect(meta.openGraph).toMatchObject({
      images: [{ url: 'https://charta.example/og.png', alt: 'Une planche' }],
    });
    expect(meta.twitter).toMatchObject({
      images: [{ url: 'https://charta.example/og.png', alt: 'Une planche' }],
    });
  });
  it('marks non-indexable pages noindex', () => {
    expect(buildPageMetadata({ ...base, indexable: false }).robots).toEqual({
      index: false,
      follow: false,
    });
  });
});

describe('public pages', () => {
  it('lists auth screens as non-indexable and keeps the funnel out of crawls', () => {
    const noindex = PUBLIC_PAGES.filter((p) => !p.indexable).map((p) => p.path);
    expect(noindex).toEqual(['/connexion', '/inscription']);
    expect(DISALLOWED_PATHS).toContain('/api/');
  });
});
