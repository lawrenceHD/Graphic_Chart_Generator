'use client';

import { useTranslations } from 'next-intl';

export function SheetLabel({
  number,
  title,
  selected,
  portrait,
  onSelect,
}: {
  readonly number: number;
  readonly title: string;
  readonly selected: boolean;
  readonly portrait: boolean;
  readonly onSelect?: () => void;
}) {
  const t = useTranslations('workspace');
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`mb-2.5 flex h-9 items-center gap-2 rounded-full px-2.5 text-[15px] transition-colors ${selected ? 'text-ink' : 'text-ink-3 hover:text-ink'}`}
    >
      <span className="tabular font-mono text-xs">{String(number).padStart(2, '0')}</span>
      <span>{title}</span>
      {portrait ? (
        <span className="rounded-full border border-line px-2 py-0.5 font-mono text-[10px] text-ink-3">
          {t('format.portrait')}
        </span>
      ) : null}
    </button>
  );
}
