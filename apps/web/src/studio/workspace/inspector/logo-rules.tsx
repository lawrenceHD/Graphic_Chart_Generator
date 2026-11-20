'use client';

import type { BrandDocument, Command } from '@app/document';
import { useTranslations } from 'next-intl';
import { CommitRange } from './fields';

export function LogoRules({
  document,
  onPreview,
  onRun,
}: {
  readonly document: BrandDocument;
  readonly onPreview: (command: Command | null) => void;
  readonly onRun: (command: Command) => void;
}) {
  const t = useTranslations('workspace.inspector');
  const rules = document.tokens.logo;
  const command = (patch: Partial<typeof rules>): Command => ({
    type: 'SetLogoRules',
    ...rules,
    ...patch,
  });
  return (
    <div className="flex flex-col gap-3">
      <CommitRange
        label={t('clearSpace')}
        value={Math.round(rules.clearSpaceRatio * 100)}
        min={10}
        max={50}
        format={(value) => `${String(value)} %`}
        onPreview={(value) => {
          onPreview(command({ clearSpaceRatio: value / 100 }));
        }}
        onCancel={() => {
          onPreview(null);
        }}
        onCommit={(value) => {
          onRun(command({ clearSpaceRatio: value / 100 }));
        }}
      />
      <CommitRange
        label={t('minPx')}
        value={rules.minSizePx}
        min={8}
        max={200}
        format={(value) => `${String(value)} px`}
        onPreview={(value) => {
          onPreview(command({ minSizePx: value }));
        }}
        onCancel={() => {
          onPreview(null);
        }}
        onCommit={(value) => {
          onRun(command({ minSizePx: value }));
        }}
      />
      <CommitRange
        label={t('minMm')}
        value={rules.minSizeMm}
        min={2}
        max={60}
        format={(value) => `${String(value)} mm`}
        onPreview={(value) => {
          onPreview(command({ minSizeMm: value }));
        }}
        onCancel={() => {
          onPreview(null);
        }}
        onCommit={(value) => {
          onRun(command({ minSizeMm: value }));
        }}
      />
      <p className="m-0 text-xs leading-relaxed text-ink-3">{t('measured')}</p>
    </div>
  );
}
