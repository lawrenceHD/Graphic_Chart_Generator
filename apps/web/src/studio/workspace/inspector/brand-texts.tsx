'use client';

import type { BrandDocument, Command } from '@app/document';
import { useTranslations } from 'next-intl';
import { TextField } from './fields';

export function BrandTexts({
  document,
  onRun,
}: {
  readonly document: BrandDocument;
  readonly onRun: (command: Command) => void;
}) {
  const t = useTranslations('workspace.inspector');
  return (
    <div className="flex flex-col gap-3">
      <TextField
        id="brand-mission"
        label={t('mission')}
        value={document.brand.mission}
        onCommit={(value) => {
          onRun({ type: 'SetBrandField', field: 'mission', value });
        }}
      />
      <TextField
        id="brand-vision"
        label={t('vision')}
        value={document.brand.vision}
        onCommit={(value) => {
          onRun({ type: 'SetBrandField', field: 'vision', value });
        }}
      />
    </div>
  );
}
