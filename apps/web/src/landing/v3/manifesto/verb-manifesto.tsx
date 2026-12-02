'use client';

import { buildScale, contrastRatio } from '@app/color-engine';
import { useTranslations } from 'next-intl';
import type { CSSProperties } from 'react';
import { useBrand } from '../../home/brand-context';
import { colorOf } from '../../home/palette-tools';
import { Shape } from './shapes';
import './verb-manifesto.css';

// 2 · Manifesto (3.jpg): bold verbs ending in a full stop, five lines, a coloured shape between some of
// them. The verbs are the product's own moves; the shapes take the active example's colours in turn, so a
// brand switch repaints the block. Each word and shape enters on its own as it scrolls into view (CSS
// scroll-driven animation, so the final state is what a reader without script or with reduced motion sees).

export type VerbKey =
  | 'read'
  | 'measure'
  | 'compose'
  | 'derive'
  | 'check'
  | 'pair'
  | 'place'
  | 'write'
  | 'export'
  | 'sign';

type Item = { readonly verb: VerbKey } | { readonly shape: number };

/** The five lines of 3.jpg, word for word in rhythm: shapes where the template puts them. */
export const LINES: readonly (readonly Item[])[] = [
  [{ verb: 'read' }, { shape: 0 }, { verb: 'measure' }],
  [{ shape: 1 }, { verb: 'compose' }, { verb: 'derive' }],
  [{ verb: 'check' }, { shape: 2 }, { verb: 'pair' }, { shape: 3 }],
  [{ shape: 3 }, { verb: 'place' }, { shape: 4 }, { verb: 'write' }],
  [{ verb: 'export' }, { shape: 5 }, { verb: 'sign' }, { shape: 6 }],
];

/** True for a hue that reads on the white page and is not a black or a near-white of the logo. */
function isTint(hex: string): boolean {
  return contrastRatio(hex, '#ffffff') >= 1.5 && contrastRatio(hex, '#000000') >= 3;
}

/**
 * The colours a shape may take: the logo's own tints only, strongest first. The light ground and the dark
 * ink are left out (a black blob on the page reads as a hole), and when the logo has fewer tints than there
 * are shapes the primary's computed scale fills in with shades of the same hue.
 */
export function shapeColors(primary: string, accent: string, extra: readonly string[]) {
  const seen = new Set<string>();
  const own = [primary, accent, ...extra].filter((hex) => {
    const key = hex.toLowerCase();
    if (hex === '' || seen.has(key) || !isTint(hex)) return false;
    seen.add(key);
    return true;
  });
  const shades = buildScale(primary)
    .map((entry) => entry.hex)
    .filter((hex) => isTint(hex) && contrastRatio(hex, '#ffffff') <= 9);
  const fill = shades.filter((_, index) => index % 2 === 1);
  return [...own, ...fill.filter((hex) => !seen.has(hex.toLowerCase()))];
}

/**
 * A line as groups that never break: a shape is glued to the word that follows it (or, ending a line, to the
 * word before), so no shape can end up alone on a wrapped line at 390 px.
 */
export function groupLine(line: readonly Item[]): readonly (readonly Item[])[] {
  const groups: Item[][] = [];
  let pending: Item[] = [];
  for (const item of line) {
    pending.push(item);
    if ('verb' in item) {
      groups.push(pending);
      pending = [];
    }
  }
  if (pending.length > 0) {
    const last = groups[groups.length - 1];
    if (last === undefined) groups.push(pending);
    else last.push(...pending);
  }
  return groups;
}

export function VerbManifesto() {
  const t = useTranslations('homeStory.manifesto');
  const { example, view } = useBrand();
  const colors = shapeColors(colorOf(example, 'primary'), colorOf(example, 'accent'), view.extra);
  let shapeCount = 0;
  let order = 0;
  return (
    <section aria-labelledby="manifesto-title" className="verb-manifesto relative overflow-x-clip">
      <h2 id="manifesto-title" className="sr-only">
        {t('title')}
      </h2>
      <div className="mx-auto max-w-[90rem] px-5 py-28 sm:px-10 md:py-40 lg:px-16">
        <p className="verb-block m-0 font-display font-extrabold text-ink">
          {LINES.map((line, row) => (
            <span key={row} className="verb-line block">
              {groupLine(line).map((group, column) => (
                <span key={column} className="verb-group">
                  {group.map((item) => {
                    order += 1;
                    const style: CSSProperties & Record<'--i', string> = { '--i': String(order) };
                    if ('verb' in item)
                      return (
                        <span key={item.verb} className="verb-word" style={style}>
                          {t(`verbs.${item.verb}`)}
                        </span>
                      );
                    const fill = colors[shapeCount % colors.length] ?? 'currentColor';
                    shapeCount += 1;
                    return (
                      <span
                        key={`shape-${String(row)}-${String(item.shape)}-${String(order)}`}
                        className="verb-shape"
                        style={style}
                        data-fill={fill}
                      >
                        <Shape index={item.shape} fill={fill} />
                      </span>
                    );
                  })}
                </span>
              ))}
            </span>
          ))}
        </p>
        <p className="mt-14 mb-0 max-w-[46ch] text-sm leading-relaxed text-ink-2 md:mt-20 md:text-base">
          {t('caption', { brand: example.name })}
        </p>
      </div>
    </section>
  );
}
