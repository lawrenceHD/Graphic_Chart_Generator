// Same shape as `dtcgTokens()` in apps/web/src/studio/workspace/export-files.ts (the file the studio
// downloads as `<brand>-tokens.json`). If that function changes, this fixture must follow.
export const STUDIO_TOKENS = {
  $description: 'Maison Ébène — design tokens (Charta)',
  color: {
    primary: { $type: 'color', $value: '#336699' },
    accent: { $type: 'color', $value: '#ff0000' },
    'neutral-light': { $type: 'color', $value: '#f5f5f0' },
    'neutral-dark': { $type: 'color', $value: '#1a1a1a' },
    'primary-scale': {
      '50': { $type: 'color', $value: '#eef3f8' },
      '500': { $type: 'color', $value: '#336699' },
      '900': { $type: 'color', $value: '#0a1420' },
    },
  },
  font: {
    display: { $type: 'fontFamily', $value: 'Fraunces' },
    text: { $type: 'fontFamily', $value: 'Inter' },
  },
  logo: {
    'clear-space': { $type: 'number', $value: 0.25 },
    'min-size': { $type: 'dimension', $value: '24px' },
  },
};

export const studioTokensText = (): string => `${JSON.stringify(STUDIO_TOKENS, null, 2)}\n`;

export const LOGO_SVG =
  '<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>';
