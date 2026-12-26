import { BrandDocumentSchema } from '@app/document';
import { describe, expect, it } from 'vitest';
import { demoFor } from '../../landing/demo';

const { document: DEMO_DOCUMENT, view: DEMO_VIEW } = demoFor('la-meza');
import { assetUrl } from './document-client';
import { brandView, briefLead, briefStatement, orderedPages } from './brand-view';

const BRIEF = [
  "# LA MEZA — Brief d'identité visuelle",
  '',
  '> **Objet de ce document** : donner à une IA tout le contexte nécessaire.',
  '',
  '---',
  '',
  '## 1. Le projet en une phrase',
  '',
  "**LA MEZA** réunit des personnes qui ne se connaissent pas autour d'une même table. Le projet vise loin.",
  '',
  '- **Mission** : organiser et animer des rencontres conviviales.',
].join('\n');

describe('what the pages read from the brief (quoted, never invented)', () => {
  it('takes the first sentence of the prose, not the title or a quote', () => {
    expect(briefLead(BRIEF)).toBe(
      "LA MEZA réunit des personnes qui ne se connaissent pas autour d'une même table.",
    );
    expect(briefLead(null)).toBeNull();
    expect(briefLead('# Titre seulement')).toBeNull();
  });

  it('finds a labelled statement wherever it sits', () => {
    expect(briefStatement(BRIEF, ['mission'])).toBe(
      'organiser et animer des rencontres conviviales.',
    );
    expect(briefStatement(BRIEF, ['vision'])).toBeNull();
  });
});

describe('the typefaces the pages are set in', () => {
  const setIn = (typography: unknown) => {
    const { display, text } = brandView(
      BrandDocumentSchema.parse({
        ...DEMO_DOCUMENT,
        tokens: { ...DEMO_DOCUMENT.tokens, typography },
      }),
      { id: '', title: '', status: 'ready', language: 'fr', industryLabel: null, briefText: null },
    ).pairing;
    return [display.name, text.name];
  };
  const role = (family: string) => ({ family, weights: [700], origin: 'catalogue' });

  it('are the families chosen in the studio, not those of the pairing kept beside them', () => {
    const typography = { heading: role('Montserrat'), body: role('Work Sans') };
    expect(setIn({ pairingId: 'tech-grotesk', ...typography })).toEqual([
      'Montserrat',
      'Work Sans',
    ]);
    expect(setIn({ pairingId: 'tech-grotesk' })).toEqual(['Space Grotesk', 'Inter']);
  });

  it('are those of the pairing when a family is not served yet: never named without being shown', () => {
    const typography = { heading: role('Oswald'), body: role('Lato') };
    expect(setIn({ pairingId: 'tech-grotesk', ...typography })).toEqual(['Space Grotesk', 'Lato']);
  });
});

describe('the logo an image upload is shown with', () => {
  const UPLOAD = DEMO_DOCUMENT.assets.logoSanitizedId;
  const DRAWING = '01a1fa13-3b85-706e-a1e8-26ff8466d4b1';
  const shown = (needsReview: boolean) =>
    brandView(
      {
        ...DEMO_DOCUMENT,
        assets: {
          ...DEMO_DOCUMENT.assets,
          variants: [
            { assetId: UPLOAD, kind: 'color', needsReview: false },
            { assetId: DRAWING, kind: 'vector', needsReview },
          ],
        },
      },
      {
        id: UPLOAD,
        title: 'La Mèza',
        language: 'fr',
        industryLabel: null,
        briefText: null,
        status: 'ready',
      },
    ).logo;

  it('is the drawing made from it, sharp at every size, and the upload stays at hand', () => {
    expect(shown(false).color).toBe(assetUrl(DRAWING));
    expect(shown(false).upload).toBe(assetUrl(UPLOAD));
  });

  it('is the upload when the drawing lost something of it', () => {
    expect(shown(true).color).toBe(assetUrl(UPLOAD));
  });
});

describe('the landing example', () => {
  it('is a valid document, composed and edited by the real engine', () => {
    expect(BrandDocumentSchema.safeParse(DEMO_DOCUMENT).success).toBe(true);
    expect(DEMO_DOCUMENT.tokens.typography.pairingId).toBe('warm-serif');
    expect(DEMO_VIEW.colors.primary).toBe('#D88F7A');
    expect(orderedPages(DEMO_DOCUMENT).map((page) => page.type)).toEqual([
      'cover',
      'manifesto',
      'logo',
      'clear-space',
      'do-dont',
      'palette',
      'contrast',
      'typography',
      'tone-of-voice',
      'mockup',
      'tokens',
    ]);
  });
});
