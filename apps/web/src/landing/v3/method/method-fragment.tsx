'use client';

import { useTranslations } from 'next-intl';
import { fileStem } from '../../../studio/workspace/export-files';
import { demoFor } from '../../demo';
import { useBrand } from '../../home/brand-context';
import type { StepKey } from './pinned-method';

// One real fragment per method card: what the step produces for the active example, read from the example's
// own view (logo files, colours, fonts, file names). Decorative (the card's text says the same in words).

export function MethodFragment({ step }: { readonly step: StepKey }) {
  const t = useTranslations('homeStory.method.fragment');
  const { example } = useBrand();
  const { view } = demoFor(example.id);
  const stem = fileStem(example.name);

  const tiles = variantTiles(view.logo, view.colors);

  switch (step) {
    case 'drop':
      return (
        <div className="pm-frag pm-frag-drop" aria-hidden="true">
          <span className="pm-frag-logo" style={{ background: view.colors.neutralLight }}>
            <img src={view.logo.color} alt="" decoding="async" />
          </span>
          <span className="pm-frag-file">{`${stem}.svg`}</span>
        </div>
      );
    case 'analyse':
      return (
        <div className="pm-frag pm-frag-variants" aria-hidden="true">
          {tiles.map((tile) => (
            <span key={tile.key} className="pm-frag-tile">
              <span className="pm-frag-logo" style={{ background: tile.ground }}>
                {tile.src === null ? null : <img src={tile.src} alt="" decoding="async" />}
              </span>
              <span className="pm-frag-cap">{t(tile.key)}</span>
            </span>
          ))}
        </div>
      );
    case 'colors':
      return (
        <div className="pm-frag pm-frag-swatches" aria-hidden="true">
          {example.colors.map((color) => (
            <span key={color.role} className="pm-frag-swatch">
              <span className="pm-frag-chip" style={{ background: color.hex }} />
              <span className="pm-frag-hex">{color.hex.toUpperCase()}</span>
            </span>
          ))}
        </div>
      );
    case 'type':
      return (
        <div className="pm-frag pm-frag-type" aria-hidden="true">
          <span className="pm-frag-aa">Aa</span>
          <span className="pm-frag-fonts">
            <span>{example.fonts.display}</span>
            <span>{example.fonts.text}</span>
          </span>
        </div>
      );
    case 'export':
      return (
        <div className="pm-frag pm-frag-files" aria-hidden="true">
          {['pdf', 'css', 'svg'].map((ext) => (
            <span key={ext} className="pm-frag-doc">
              <span className="pm-frag-ext">{ext.toUpperCase()}</span>
              <span className="pm-frag-file">{`${stem}.${ext}`}</span>
            </span>
          ))}
        </div>
      );
  }
}

interface Tile {
  readonly key: 'color' | 'black' | 'white';
  readonly src: string | null;
  readonly ground: string;
}

interface Grounds {
  readonly primary: string;
  readonly neutralLight: string;
  readonly neutralDark: string;
}

function variantTiles(
  logo: {
    readonly color: string;
    readonly 'mono-black': string | null;
    readonly 'mono-white': string | null;
  },
  colors: Grounds,
): readonly Tile[] {
  return [
    { key: 'color', src: logo.color, ground: colors.neutralLight },
    { key: 'black', src: logo['mono-black'], ground: colors.neutralLight },
    { key: 'white', src: logo['mono-white'], ground: colors.neutralDark },
  ];
}
