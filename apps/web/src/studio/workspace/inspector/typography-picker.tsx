'use client';

import { PAIRING_IDS, type FontRole } from '@app/contracts';
import { resolveTypography, type BrandDocument, type Command } from '@app/document';
import { ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useRef, useState } from 'react';
import { PAIRINGS } from '../../../brand/pairings';
import { FamilyCombobox } from './family-combobox';
import { previewOf } from './font-preview';

type RoleName = 'heading' | 'body';

// One role of the typography: the family, where it comes from (detected in the logo, or chosen in the
// catalogue), a preview, and a filterable list to choose any family of the open list.
function FontRow({
  name,
  font,
  onPick,
}: {
  readonly name: RoleName;
  readonly font: FontRole;
  readonly onPick: (family: FontRole['family']) => void;
}) {
  const t = useTranslations('workspace.fonts');
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const preview = previewOf(font.family);
  const label = t(name);
  return (
    <div role="group" aria-label={label} className="rounded-lg border border-line bg-canvas p-2.5">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="w-10 shrink-0 text-3xl leading-none text-ink"
          style={{ fontFamily: preview.css, fontWeight: font.weights[font.weights.length - 1] }}
        >
          Aa
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] tracking-[0.08em] text-ink-3 uppercase">{label}</span>
          <span className="block truncate text-sm font-medium text-ink">{font.family}</span>
          <span className="mt-1 inline-block rounded-full border border-line px-2 py-px text-[11px] leading-4 text-ink-2">
            {t(`origin.${font.origin}`)}
          </span>
        </span>
      </div>
      {preview.approximate ? (
        <p className="m-0 mt-2 text-xs leading-relaxed text-ink-2">{t('approx')}</p>
      ) : null}
      <button
        ref={opener}
        type="button"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={t(name === 'heading' ? 'changeHeading' : 'changeBody')}
        onClick={() => {
          setOpen(!open);
        }}
        className="mt-2 flex h-8 w-full items-center justify-between rounded-md border border-line-strong px-2.5 text-xs font-medium text-ink hover:bg-elevated"
      >
        {t(name === 'heading' ? 'changeHeading' : 'changeBody')}
        <ChevronDown
          aria-hidden="true"
          className={`size-4 text-ink-3 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open ? (
        <div id={listId}>
          <FamilyCombobox
            current={font.family}
            onPick={onPick}
            onClose={(restoreFocus) => {
              setOpen(false);
              if (restoreFocus) opener.current?.focus();
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

export function TypographyPicker({
  document,
  onRun,
}: {
  readonly document: BrandDocument;
  readonly onRun: (command: Command) => void;
}) {
  const t = useTranslations('workspace');
  const typography = document.tokens.typography;
  const { heading, body } = resolveTypography(typography);
  // A preset is current only while the document still holds the closed pairing (not two open families).
  const current = 'heading' in typography ? null : typography.pairingId;

  // The whole typography is written, so that one command (and its undo) covers heading and body.
  const pick = (name: RoleName, family: FontRole['family']): void => {
    const source = name === 'heading' ? heading : body;
    if (family === source.family) return;
    const chosen: FontRole = { family, weights: source.weights, origin: 'catalogue' };
    onRun({
      type: 'SetTypography',
      typography: {
        pairingId: typography.pairingId,
        heading: name === 'heading' ? chosen : heading,
        body: name === 'body' ? chosen : body,
      },
      expect: typography,
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <FontRow
        name="heading"
        font={heading}
        onPick={(family) => {
          pick('heading', family);
        }}
      />
      <FontRow
        name="body"
        font={body}
        onPick={(family) => {
          pick('body', family);
        }}
      />
      <p className="m-0 mt-1 text-xs font-medium text-ink-2">{t('fonts.presets')}</p>
      <div
        role="radiogroup"
        aria-label={t('inspector.typography')}
        className="grid grid-cols-2 gap-2"
      >
        {PAIRING_IDS.map((id) => {
          const pairing = PAIRINGS[id];
          const checked = id === current;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={checked}
              onClick={() => {
                if (!checked)
                  onRun({
                    type: 'SetTypographyPairing',
                    pairingId: id,
                    expect: typography.pairingId,
                  });
              }}
              className={`flex flex-col items-start rounded-lg border p-2.5 text-left transition-colors ${checked ? 'border-ink bg-elevated' : 'border-line bg-canvas hover:border-line-strong'}`}
            >
              <span
                className="text-2xl leading-none text-ink"
                style={{ fontFamily: pairing.display.css }}
              >
                Aa
              </span>
              <span className="mt-1.5 block w-full truncate text-[11px] text-ink-2">
                {pairing.display.name}
              </span>
              <span
                className="block w-full truncate text-[11px] text-ink-3"
                style={{ fontFamily: pairing.text.css }}
              >
                {pairing.text.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
