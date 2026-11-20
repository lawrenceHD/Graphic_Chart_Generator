'use client';

import type { BrandDocument, Command } from '@app/document';
import type { BrandPalette } from '@app/mockup-engine';
import { useTranslations } from 'next-intl';
import { availableLogos } from '../../mockups/objects';
import { MockupObjectPanel, type Directing } from '../mockup-inspector';
import type { Selection } from '../page-canvas';
import { BrandTexts } from './brand-texts';
import { Heading } from './fields';
import { LogoRules } from './logo-rules';
import { PageSettings } from './page-settings';
import { PaletteEditor } from './palette-editor';
import { SECTIONS_BY_TYPE, type Section } from './sections';
import { TypographyPicker } from './typography-picker';

export function Inspector({
  document,
  selection,
  onPreview,
  onRun,
  brand,
  colors,
  directing,
}: {
  readonly brand: string;
  readonly colors: BrandPalette;
  readonly directing: Directing;
  readonly document: BrandDocument | null;
  readonly selection: Selection | null;
  readonly onPreview: (command: Command | null) => void;
  readonly onRun: (command: Command) => void;
}) {
  const t = useTranslations('workspace');
  if (document === null)
    return (
      <div className="p-4">
        <Heading>{t('inspector.label')}</Heading>
        <p className="m-0 text-sm text-ink-3">{t('inspector.empty')}</p>
      </div>
    );
  const page =
    selection?.kind === 'page'
      ? document.pages.find((entry) => entry.id === selection.id)
      : undefined;
  const sections: readonly Section[] =
    page !== undefined ? SECTIONS_BY_TYPE[page.type] : ['palette', 'typography', 'logo'];
  const hasVariant = (kind: 'mono-black' | 'mono-white'): string | null =>
    document.assets.variants.some((variant) => variant.kind === kind) ? kind : null;
  return (
    <div className="flex flex-col gap-6 p-4">
      {page !== undefined ? (
        <section aria-label={t('inspector.page')}>
          <Heading>{t('inspector.page')}</Heading>
          <PageSettings key={page.id} page={page} document={document} onRun={onRun} />
        </section>
      ) : selection?.kind === 'mockup' ? (
        <section aria-label={t('mockups')}>
          <Heading>{t(`scenes.${selection.id}`)}</Heading>
          <p className="m-0 mb-3 text-sm leading-relaxed text-ink-2">{t('inspector.mockup')}</p>
          <MockupObjectPanel
            scene={selection.id}
            objectId={selection.object}
            brand={brand}
            colors={colors}
            logos={availableLogos({
              'mono-black': hasVariant('mono-black'),
              'mono-white': hasVariant('mono-white'),
            })}
            directing={directing}
          />
        </section>
      ) : null}
      {sections.map((section) => (
        <section key={section} aria-label={t(`inspector.${section}`)}>
          <Heading>{t(`inspector.${section}`)}</Heading>
          {section === 'palette' ? (
            <PaletteEditor document={document} onPreview={onPreview} onRun={onRun} />
          ) : section === 'typography' ? (
            <TypographyPicker document={document} onRun={onRun} />
          ) : section === 'logo' ? (
            <LogoRules document={document} onPreview={onPreview} onRun={onRun} />
          ) : (
            <BrandTexts document={document} onRun={onRun} />
          )}
        </section>
      ))}
      <p className="m-0 text-xs leading-relaxed text-ink-3">{t('inspector.note')}</p>
    </div>
  );
}
