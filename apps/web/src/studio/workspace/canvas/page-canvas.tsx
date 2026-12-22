'use client';

import { pageFormat, type BrandDocument } from '@app/document';
import type { SurfaceDirection } from '@app/mockup-engine';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EMPTY_INPUTS, type BrandInputs } from '../../brand-inputs-model';
import type { SceneId } from '../../mockups/mockup-stage';
import { sectionScenes } from '../../pages/mockup-plan';
import { occurrencesOf } from '../../pages/variant';
import type { Timeline } from '../../timeline';
import type { Notice } from '../../upload-batch';
import { brandView, orderedPages } from '../brand-view';
import type { ProjectSummary } from '../document-client';
import { InspirationsPanel } from '../inspirations-panel';
import type { Directing } from '../mockup-inspector';
import type { Phase } from '../use-studio';
import { Intake, LoadFailed } from './empty-state';
import { FloatingBar } from './floating-bar';
import { MockupSection } from './mockup-section';
import { INITIAL_PAGES, PendingSheet, stepState } from './pending-sheet';
import type { Selection } from './selection';
import { SheetLabel } from './sheet-label';
import { SheetSlot } from './sheet-slot';
import { useSheetFollow } from './use-sheet-follow';
import { useSheetJump } from './use-sheet-jump';
import { useTableView } from './use-table-view';

// The drafting table (DESIGN.md): guideline sheets laid out in reading order, then the computed mockups.
// While the analysis runs, each page waits for its step, then is "composed" (sweep) and laid down.
export function PageCanvas({
  phase,
  timeline,
  document,
  project,
  selection,
  onSelect,
  onSend,
  onReload,
  notices,
  partial,
  sending,
  directing,
  onDirected,
}: {
  readonly directing: Directing;
  readonly onDirected: (scene: SceneId, directions: readonly SurfaceDirection[]) => void;
  readonly phase: Phase;
  readonly timeline: Timeline;
  readonly document: BrandDocument | null;
  readonly project: ProjectSummary | null;
  readonly selection: Selection | null;
  readonly onSelect: (selection: Selection) => void;
  readonly onSend: (inputs: BrandInputs) => void;
  readonly onReload: () => void;
  readonly notices: readonly Notice[];
  readonly partial: boolean;
  readonly sending: boolean;
}) {
  const t = useTranslations('workspace');
  const [inputs, setInputs] = useState<BrandInputs>(EMPTY_INPUTS);
  const [year] = useState(() => new Date().getFullYear());
  const { area, zoom, cols, gridWidth, nudge, fitTo, setColumns } = useTableView();
  const { goTo, goToMockups } = useSheetJump(area, onSelect);
  const view = document !== null && project !== null ? brandView(document, project) : null;
  const scenes = view === null ? [] : sectionScenes(view);
  useSheetFollow(
    area,
    [...(document === null ? [] : orderedPages(document).map((page) => page.id)), ...scenes],
    (followed) => {
      if (followed.kind === 'page') {
        onSelect({ kind: 'page', id: followed.id });
        return;
      }
      const scene = scenes.find((candidate) => candidate === followed.id);
      if (scene !== undefined) onSelect({ kind: 'mockup', id: scene });
    },
  );

  const pages = document === null ? [] : orderedPages(document);
  const occurrences = occurrencesOf(pages);
  const empty = phase === 'empty' || (phase === 'sending' && document === null);

  return (
    <div className="relative flex min-w-0 flex-1 flex-col bg-canvas">
      <div
        ref={area}
        className="drafting relative min-h-0 flex-1 overflow-auto"
        tabIndex={0}
        aria-label={t('canvas')}
      >
        {phase === 'failed' && document === null ? (
          <LoadFailed onReload={onReload} />
        ) : empty ? (
          <Intake
            inputs={inputs}
            onInputs={setInputs}
            onSend={onSend}
            notices={notices}
            partial={partial}
            sending={sending}
          />
        ) : (
          <div className="w-max p-14 pb-10" style={{ zoom }}>
            <div
              className={`grid gap-x-14 gap-y-12 ${cols === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}
              style={{ width: gridWidth }}
            >
              {view !== null && document !== null
                ? pages.map((page, index) => (
                    <SheetSlot
                      key={page.id}
                      page={page}
                      index={index}
                      total={pages.length}
                      occurrence={occurrences[index] ?? { index: 0, count: 1 }}
                      format={pageFormat(document, page)}
                      view={view}
                      year={year}
                      selected={selection?.kind === 'page' && selection.id === page.id}
                      onSelect={() => {
                        onSelect({ kind: 'page', id: page.id });
                      }}
                    />
                  ))
                : INITIAL_PAGES.map((type, index) => (
                    <div key={type}>
                      <SheetLabel
                        number={index + 1}
                        title={t(`pageTypes.${type}`)}
                        selected={false}
                        portrait={false}
                      />
                      <PendingSheet type={type} state={stepState(timeline, type)} />
                    </div>
                  ))}
            </div>
            {view !== null ? (
              <MockupSection
                view={view}
                pageCount={pages.length}
                cols={cols}
                gridWidth={gridWidth}
                selection={selection}
                onSelect={onSelect}
                directing={directing}
                onDirected={onDirected}
              />
            ) : null}
            {view !== null && project !== null ? (
              <div style={{ width: gridWidth }}>
                <InspirationsPanel projectId={project.id} />
              </div>
            ) : null}
          </div>
        )}
      </div>
      {empty ? null : (
        <FloatingBar
          entries={view === null ? [] : pages.map((page) => ({ id: page.id, title: page.title }))}
          current={selection?.kind === 'page' ? selection.id : null}
          onGo={goTo}
          onMockups={goToMockups}
          zoom={zoom}
          cols={cols}
          onNudge={nudge}
          onFit={() => {
            fitTo(cols);
          }}
          onColumns={(next) => {
            setColumns(next);
            fitTo(next);
          }}
        />
      )}
    </div>
  );
}
