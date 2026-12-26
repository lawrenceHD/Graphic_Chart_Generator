import type { FontFamily } from '@app/contracts';
import { servedFace } from '../../../brand/pairings';

// Families bundled with the app (src/styles/fonts.css, CSP font-src 'self'): the ones of the eight closed
// pairings. Any other family of the open list is served by the server in lot S3; until then the editor
// draws it in a neutral face and says the preview is approximate. No font is ever loaded from a CDN.
const FALLBACK = 'ui-sans-serif, system-ui, sans-serif';

export interface FontPreview {
  readonly css: string;
  readonly approximate: boolean;
}

export function previewOf(family: FontFamily): FontPreview {
  const css = servedFace(family)?.css;
  return css === undefined ? { css: FALLBACK, approximate: true } : { css, approximate: false };
}
