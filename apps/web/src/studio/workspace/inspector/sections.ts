import type { PageType } from '@app/contracts';

// Right column (09 §7 PageInspector): it follows the selection. A page shows its own settings first, then
// the guideline values it is made of; every control emits one typed command, drawn at once and undoable.
export type Section = 'palette' | 'typography' | 'logo' | 'texts';

export const SECTIONS_BY_TYPE: Readonly<Record<PageType, readonly Section[]>> = {
  cover: ['palette', 'typography'],
  manifesto: ['texts', 'typography'],
  logo: ['logo', 'palette'],
  'clear-space': ['logo', 'palette'],
  'do-dont': ['logo', 'palette'],
  palette: ['palette'],
  contrast: ['palette'],
  typography: ['typography'],
  'tone-of-voice': ['texts', 'typography'],
  mockup: ['palette'],
  tokens: ['palette', 'typography', 'logo'],
};
