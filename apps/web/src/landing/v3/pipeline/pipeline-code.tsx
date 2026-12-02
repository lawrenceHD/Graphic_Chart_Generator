'use client';

import { motion } from 'motion/react';
import { Braces, Maximize2, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { cssTokens, dtcgTokens } from '../../../studio/workspace/export-files';
import type { BrandView } from '../../../studio/workspace/brand-view';
import { highlight, segmentColour, type TokenFormat, type TokenKind } from './model';

// The token file under the canvas: the very CSS or DTCG file the export dialog writes for this brand. Its
// lines type in once the editor is in view (clip-path in steps, from the visible state: nothing is hidden
// before hydration).

const KIND_CLASS: Readonly<Record<TokenKind, string>> = {
  comment: 'text-ink-3 italic',
  name: 'text-[var(--pipe-cyan)]',
  value: 'text-[var(--pipe-amber)]',
  colour: 'text-[var(--pipe-amber)]',
  punct: 'text-ink-3',
  plain: '',
};

function typewriter(characters: number): (progress: number) => number {
  const stepsCount = Math.max(1, characters);
  return (progress) => Math.floor(progress * stepsCount) / stepsCount;
}

export function PipelineCode({ view, live }: { readonly view: BrandView; readonly live: boolean }) {
  const t = useTranslations('homeClose.pipeline');
  const [format, setFormat] = useState<TokenFormat>('css');
  const lines = (format === 'css' ? cssTokens(view) : dtcgTokens(view)).trimEnd().split('\n');
  let delay = 0;
  return (
    <div className="pipe-code flex min-w-0 flex-col rounded-[10px] bg-[var(--pipe-pane)] ring-1 ring-[var(--pipe-edge)] ring-inset">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 pt-2.5 pb-2">
        <Braces aria-hidden="true" className="size-4 text-[var(--pipe-violet)]" />
        <span className="text-[13px] text-ink">{t('code', { brand: view.name })}</span>
        <span className="flex gap-1" role="group" aria-label={t('codeHint')}>
          {(['css', 'dtcg'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={format === value}
              onClick={() => {
                setFormat(value);
              }}
              className="min-h-7 cursor-pointer rounded-full px-2.5 font-mono text-[11px] text-ink-2 ring-1 ring-[var(--pipe-edge)] transition-colors hover:text-ink aria-pressed:bg-[var(--pipe-row)] aria-pressed:text-ink"
            >
              {value === 'css' ? t('codeCss') : t('codeDtcg')}
            </button>
          ))}
        </span>
        <span aria-hidden="true" className="ml-auto hidden gap-3 text-ink-3 sm:flex">
          <Undo2 className="size-4" />
          <Maximize2 className="size-4" />
        </span>
      </div>
      <pre
        tabIndex={0}
        aria-label={t('code', { brand: view.name })}
        className="pipe-codebox m-0 max-h-44 overflow-auto px-3 pb-4 font-mono text-[12px] leading-[1.7] text-ink lg:max-h-36"
      >
        <code className="grid">
          {lines.map((line, position) => {
            const start = delay;
            delay += Math.min(0.5, 0.04 + line.length * 0.012);
            return (
              <span key={`${format}-${String(position)}`} className="flex min-w-max gap-4">
                <span aria-hidden="true" className="w-5 shrink-0 text-right text-ink-3 select-none">
                  {position + 1}
                </span>
                <motion.span
                  className="whitespace-pre"
                  initial={false}
                  animate={
                    live
                      ? { clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }
                      : { clipPath: 'inset(0 0% 0 0)' }
                  }
                  transition={
                    live
                      ? {
                          duration: Math.min(0.5, 0.04 + line.length * 0.012),
                          delay: start,
                          ease: typewriter(line.length),
                        }
                      : { duration: 0 }
                  }
                >
                  {highlight(line, format).map((segment, part) => {
                    const colour = segmentColour(segment);
                    return (
                      <span key={part} className={KIND_CLASS[segment.kind]}>
                        {colour === null ? null : (
                          <span
                            aria-hidden="true"
                            className="mr-1 inline-block size-2.5 rounded-[2px] align-[-1px] ring-1 ring-white/25"
                            style={{ backgroundColor: colour }}
                          />
                        )}
                        {segment.text}
                      </span>
                    );
                  })}
                </motion.span>
              </span>
            );
          })}
        </code>
      </pre>
    </div>
  );
}
