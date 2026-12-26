'use client';

import type { ChapterId } from '@app/contracts';
import { hairline } from './common';
import { PageHeading } from './heading';
import { SheetFrame, TEXT_FLOOR, inkOf, u, type SheetContext } from './sheet';
import { SECTION_WORDS } from './section-words';
import { chapterFolio, chapterRank } from './layout';
import { pageTitle } from './kinds/kind-scenes';
import type { OutlineEntry } from './section';

// A real contents page: the pages of the guideline by chapter, with the folio printed at their foot. A
// charter without chapters (an older document) lists its pages in two columns.

interface Line {
  readonly folio: string;
  readonly title: string;
}
interface Chapter {
  readonly id: ChapterId;
  readonly title: string;
  readonly lines: readonly Line[];
}

function chaptersOf(context: SheetContext, outline: readonly OutlineEntry[]): readonly Chapter[] {
  const names = SECTION_WORDS[context.view.language].contents.chapters;
  const chapters = new Map<ChapterId, Line[]>();
  outline.forEach((entry, index) => {
    const id = entry.layout?.chapter;
    if (id === undefined) return;
    const lines = chapters.get(id) ?? [];
    chapters.set(id, lines);
    if (entry.layout?.kind === 'divider') return;
    lines.push({
      folio: chapterFolio(outline, index + 1) ?? '',
      title: pageTitle(context.view, index + 1, entry.title),
    });
  });
  return [...chapters].map(([id, lines]) => ({
    id,
    lines,
    title:
      outline.find((entry) => entry.layout?.kind === 'divider' && entry.layout.chapter === id)
        ?.title ?? names[id],
  }));
}

function Lines({ lines, ink }: { readonly lines: readonly Line[]; readonly ink: string }) {
  return (
    <ol className="m-0 list-none p-0">
      {lines.map((line) => (
        <li
          key={`${line.folio}-${line.title}`}
          className="flex break-inside-avoid items-baseline border-t"
          style={{
            ...hairline(ink),
            gap: u(1),
            padding: `${u(0.45)} 0`,
            fontSize: u(TEXT_FLOOR.body),
            lineHeight: 1.3,
          }}
        >
          <span className="tabular shrink-0" style={{ width: u(3) }}>
            {line.folio}
          </span>
          <span className="min-w-0">{line.title}</span>
        </li>
      ))}
    </ol>
  );
}

export function Contents({ context }: { readonly context: SheetContext }) {
  const { view } = context;
  const words = SECTION_WORDS[view.language].contents;
  const ink = inkOf(context);
  const outline = view.outline ?? [];
  const chapters = chaptersOf(context, outline);
  const plain = outline.map((entry, index) => ({
    folio: String(index + 1).padStart(2, '0'),
    title: entry.title,
  }));
  return (
    <SheetFrame
      context={context}
      lead={words.audience(view.name)}
      aside={
        <p
          className="m-0 text-pretty"
          style={{ fontSize: u(TEXT_FLOOR.body), lineHeight: 1.45, maxWidth: '32ch' }}
        >
          {words.filesText}
        </p>
      }
    >
      {chapters.length === 0 ? (
        <div style={{ columns: 2, columnGap: u(3) }}>
          <Lines lines={plain} ink={ink} />
        </div>
      ) : (
        <div className="h-full" style={{ columns: 2, columnGap: u(4) }}>
          {chapters.map((chapter) => (
            <section
              key={chapter.id}
              className="break-inside-avoid"
              style={{ paddingBottom: u(2.2) }}
            >
              <PageHeading
                level={3}
                className="m-0 flex items-baseline"
                style={{
                  fontFamily: view.pairing.display.css,
                  fontSize: u(1.9),
                  fontWeight: 600,
                  gap: u(1),
                  lineHeight: 1.2,
                  marginBottom: u(0.6),
                }}
              >
                <span className="tabular shrink-0" style={{ width: u(3) }}>
                  {String(chapterRank(chapter.id)).padStart(2, '0')}
                </span>
                {chapter.title}
              </PageHeading>
              <Lines lines={chapter.lines} ink={ink} />
            </section>
          ))}
        </div>
      )}
    </SheetFrame>
  );
}
