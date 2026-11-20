'use client';

import type { BrandDocument, Command, Page } from '@app/document';
import { Check, RectangleHorizontal, RectangleVertical, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { inkOn } from '../../../brand/color';
import { COLOR_ROLES } from '../brand-view';

export function PageSettings({
  page,
  document,
  onRun,
}: {
  readonly page: Page;
  readonly document: BrandDocument;
  readonly onRun: (command: Command) => void;
}) {
  const t = useTranslations('workspace');
  const [title, setTitle] = useState(page.title);
  useEffect(() => {
    setTitle(page.title);
  }, [page.title]);
  const portrait = page.overrides.format === 'portrait';
  const background = page.overrides.background;
  const swatches = COLOR_ROLES.map((role) => document.tokens.colors[role].hex);
  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <label htmlFor="page-title" className="text-xs text-ink-2">
          {t('inspector.title')}
        </label>
        <input
          id="page-title"
          value={title}
          maxLength={80}
          onChange={(event) => {
            setTitle(event.target.value);
          }}
          onBlur={() => {
            const next = title.trim();
            if (next !== '' && next !== page.title)
              onRun({
                type: 'SetPageField',
                pageId: page.id,
                field: 'title',
                value: next,
                expect: page.title,
              });
            else setTitle(page.title);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
          className="mt-1 h-10 w-full rounded-md border border-line-strong bg-canvas px-3 text-sm text-ink"
        />
      </div>
      <fieldset className="m-0 border-0 p-0">
        <legend className="mb-1 p-0 text-xs text-ink-2">{t('inspector.format')}</legend>
        <div className="grid grid-cols-2 gap-1 rounded-full border border-line bg-canvas p-1">
          {(['landscape', 'portrait'] as const).map((format) => {
            const active = (format === 'portrait') === portrait;
            const Icon = format === 'portrait' ? RectangleVertical : RectangleHorizontal;
            return (
              <button
                key={format}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (active) return;
                  onRun(
                    format === 'portrait'
                      ? {
                          type: 'SetPageOverride',
                          pageId: page.id,
                          key: 'format',
                          value: 'portrait',
                        }
                      : { type: 'ClearPageOverride', pageId: page.id, key: 'format' },
                  );
                }}
                className="relative flex h-9 items-center justify-center gap-1.5 rounded-full text-xs text-ink-2 aria-pressed:text-ink"
              >
                {active ? (
                  <motion.span
                    layoutId="format-pill"
                    className="absolute inset-0 rounded-full bg-elevated"
                    transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                  />
                ) : null}
                <Icon aria-hidden="true" className="relative size-4" />
                <span className="relative">{t(`format.${format}`)}</span>
              </button>
            );
          })}
        </div>
      </fieldset>
      <div>
        <p className="m-0 mb-1.5 flex items-center justify-between text-xs text-ink-2">
          {t('inspector.background')}
          {background === undefined ? null : (
            <button
              type="button"
              onClick={() => {
                onRun({ type: 'ClearPageOverride', pageId: page.id, key: 'background' });
              }}
              className="inline-flex h-7 items-center gap-1 rounded-full px-2 text-xs text-ink-3 hover:bg-elevated hover:text-ink"
            >
              <RotateCcw aria-hidden="true" className="size-3" />
              {t('inspector.reset')}
            </button>
          )}
        </p>
        <div className="flex gap-1.5">
          {swatches.map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={t('inspector.useBackground', { hex })}
              aria-pressed={background === hex}
              onClick={() => {
                onRun({ type: 'SetPageOverride', pageId: page.id, key: 'background', value: hex });
              }}
              className="grid size-8 place-items-center rounded-md border border-line"
              style={{ background: hex }}
            >
              {background === hex ? (
                <Check aria-hidden="true" className="size-4" style={{ color: inkOn(hex) }} />
              ) : null}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
