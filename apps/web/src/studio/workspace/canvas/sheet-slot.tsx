'use client';

import type { Page } from '@app/document';
import type { CSSProperties } from 'react';
import { RENDERERS } from '../../pages/pages';
import { sectionOfData } from '../../pages/section';
import { SHEET_WORDS } from '../../pages/sheet-words';
import { evidenceOf, type Occurrence } from '../../pages/variant';
import type { BrandView } from '../brand-view';
import { SheetLabel } from './sheet-label';

export function SheetSlot({
  page,
  index,
  total,
  occurrence,
  view,
  year,
  selected,
  onSelect,
}: {
  readonly page: Page;
  readonly index: number;
  readonly total: number;
  readonly occurrence: Occurrence;
  readonly view: BrandView;
  readonly year: number;
  readonly selected: boolean;
  readonly onSelect: () => void;
}) {
  const type = page.type;
  const portrait = page.overrides.format === 'portrait';
  const words = SHEET_WORDS[view.language];
  const style: CSSProperties & Record<'--d', string> = { '--d': `${String(index * 0.07)}s` };
  const Renderer = RENDERERS[type];
  return (
    <div className="sheet-in min-w-0 scroll-mt-14" style={style} data-sheet={page.id}>
      <SheetLabel
        number={index + 1}
        title={page.title}
        selected={selected}
        portrait={portrait}
        onSelect={onSelect}
      />
      <div
        role="button"
        tabIndex={-1}
        onPointerDown={onSelect}
        className={`rounded-[16px] shadow-[0_1px_2px_oklch(0.2_0.01_60/0.06),0_18px_40px_-18px_oklch(0.2_0.01_60/0.32)] outline-2 outline-offset-[6px] transition-[outline-color] ${selected ? 'outline-ink' : 'outline-transparent'} ${portrait ? 'mx-auto w-[56%]' : ''}`}
      >
        <Renderer
          context={{
            view,
            words,
            number: index + 1,
            total,
            portrait,
            title: page.title,
            background: page.overrides.background,
            year,
            occurrence,
            evidence: evidenceOf(page.data),
            section: sectionOfData(page.data),
          }}
        />
      </div>
    </div>
  );
}
