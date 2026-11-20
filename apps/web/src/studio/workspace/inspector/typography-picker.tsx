'use client';

import { PAIRING_IDS } from '@app/contracts';
import type { BrandDocument, Command } from '@app/document';
import { useTranslations } from 'next-intl';
import { PAIRINGS } from '../../../brand/pairings';

export function TypographyPicker({
  document,
  onRun,
}: {
  readonly document: BrandDocument;
  readonly onRun: (command: Command) => void;
}) {
  const t = useTranslations('workspace');
  const current = document.tokens.typography.pairingId;
  return (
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
              if (!checked) onRun({ type: 'SetTypographyPairing', pairingId: id, expect: current });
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
  );
}
