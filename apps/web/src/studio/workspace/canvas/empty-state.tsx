'use client';

import { useTranslations } from 'next-intl';
import type { BrandInputs } from '../../brand-inputs-model';
import { BrandInputsPanel } from '../../brand-inputs-panel';
import type { Notice } from '../../upload-batch';

/** Loading failed and there is nothing to show: say so and offer to retry. */
export function LoadFailed({ onReload }: { readonly onReload: () => void }) {
  const t = useTranslations('workspace');
  return (
    <div className="grid min-h-full place-items-center p-6">
      <div
        role="alert"
        className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 text-center"
      >
        <h2 className="m-0 font-display text-2xl font-bold tracking-tight">
          {t('loadFailedTitle')}
        </h2>
        <p className="m-0 mt-2 mb-5 text-sm text-ink-2">{t('loadFailedLead')}</p>
        <button
          type="button"
          onClick={onReload}
          className="inline-flex h-11 items-center rounded-full bg-accent px-6 text-sm font-semibold text-on-accent"
        >
          {t('retry')}
        </button>
      </div>
    </div>
  );
}

/** First visit: drop the logo and brand inputs, then send them for analysis. */
export function Intake({
  inputs,
  onInputs,
  onSend,
  notices,
  partial,
  sending,
}: {
  readonly inputs: BrandInputs;
  readonly onInputs: (inputs: BrandInputs) => void;
  readonly onSend: (inputs: BrandInputs) => void;
  readonly notices: readonly Notice[];
  readonly partial: boolean;
  readonly sending: boolean;
}) {
  const t = useTranslations('workspace');
  const tStudio = useTranslations('studio');
  const tDrop = useTranslations('dropzone');
  return (
    <div className="grid min-h-full place-items-center p-6">
      <div className="w-full max-w-xl rounded-2xl border border-line bg-surface p-6 shadow-[0_8px_24px_-8px_oklch(0.2_0.01_60/0.2)]">
        <h2 className="m-0 font-display text-2xl font-bold tracking-tight">{t('dropTitle')}</h2>
        <p className="m-0 mt-1 mb-5 text-sm text-ink-2">{t('dropLead')}</p>
        <BrandInputsPanel value={inputs} onChange={onInputs} disabled={sending} />
        <div className="mt-4 flex flex-col items-start gap-2">
          <button
            type="button"
            disabled={sending || inputs.logos.length === 0}
            onClick={() => {
              onSend(inputs);
            }}
            className="inline-flex h-11 items-center rounded-full bg-accent px-6 text-sm font-semibold text-on-accent disabled:opacity-50"
          >
            {tStudio('analyze')}
          </button>
          {inputs.logos.length === 0 ? (
            <p className="m-0 text-sm text-ink-2">{tStudio('needLogo')}</p>
          ) : null}
        </div>
        {notices.length === 0 ? null : (
          <div role="alert" className="mt-4 flex flex-col gap-1 text-sm text-danger">
            {partial ? <p className="m-0">{tStudio('partial')}</p> : null}
            <ul className="m-0 list-none p-0">
              {notices.map((notice) => (
                <li key={notice.name}>
                  {notice.name} : {tDrop(`errors.${notice.code}`)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
