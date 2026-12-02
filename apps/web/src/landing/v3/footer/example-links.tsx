'use client';

import { useTranslations } from 'next-intl';
import { useOptionalBrand } from '../../home/brand-context';

// Footer column of the example brands: each one repaints the page with that brand (the brand context), then
// brings the visitor back to the pipeline, where the change is the most visible.

const LINK =
  'inline-flex min-h-8 cursor-pointer items-center text-left text-sm text-ink-2 no-underline transition-colors hover:text-white aria-pressed:text-white';

export function ExampleLinks() {
  const t = useTranslations('homeClose.footer');
  const brand = useOptionalBrand();
  if (brand === null) return null;
  return (
    <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
      {brand.examples.map((entry) => (
        <li key={entry.id}>
          <button
            type="button"
            aria-pressed={entry.id === brand.example.id}
            aria-label={t('exampleShow', { brand: entry.name })}
            onClick={() => {
              brand.select(entry.id);
              document.getElementById('pipeline')?.scrollIntoView({ block: 'start' });
            }}
            className={LINK}
          >
            {entry.name}
          </button>
        </li>
      ))}
    </ul>
  );
}
