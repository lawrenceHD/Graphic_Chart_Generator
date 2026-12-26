'use client';

import type { CSSProperties } from 'react';
import { FullPage, M, T, caps } from './art/chrome';
import { markOn } from './art/mark';
import { percent } from './common';
import { hexToOklch, inkOn, withLightness } from '../../brand/color';
import {
  TEXT_FLOOR,
  LogoImage,
  Measure,
  SheetFrame,
  inkOf,
  occurrenceOf,
  paperOf,
  u,
  useImageAspect,
  type SheetContext,
} from './sheet';
import { BeyondPage } from './beyond';
import { isPortrait } from './kinds/shell';
import { clearSpaceView } from './variant';
import { SECTION_WORDS } from './section-words';
import type { BrandView } from '../workspace/brand-view';

// What x is, said on the page: measured on an element or the 0.25 × H convention; nothing for a default.
function originOf(view: BrandView): string | null {
  const words = SECTION_WORDS[view.language].clearSpace;
  if (view.rules.origin === 'default') return null;
  if (view.rules.clearSpaceSource === 'element') return words.element;
  return view.rules.clearSpaceSource === 'convention' ? words.convention : null;
}

// The minimum of each version (BBC p10, UNV p22, POR): the full logo, then its symbol alone.
function Versions({ view, mark }: { readonly view: BrandView; readonly mark: string }) {
  const versions = view.rules.versions;
  if (versions === undefined) return null;
  const words = SECTION_WORDS[view.language].clearSpace;
  const mm = (value: number) =>
    `${new Intl.NumberFormat(view.language === 'fr' ? 'fr-FR' : 'en-GB').format(value)} mm`;
  const rows = [
    { key: 'full', label: words.full, size: versions.full, src: mark },
    ...(versions.symbol === undefined
      ? []
      : [{ key: 'symbol', label: words.symbol, size: versions.symbol, src: view.logo.favicon }]),
  ];
  return (
    <div className="grid" style={{ gap: u(1), marginTop: u(1.2) }}>
      {rows.map((row) => (
        <div key={row.key} className="grid grid-cols-[auto_1fr] items-end" style={{ gap: u(1.4) }}>
          <div style={{ width: u(9), height: u(2.6) }} className="flex items-end">
            {row.src === null ? null : (
              <LogoImage src={row.src} style={{ height: u(2.4), width: 'auto', maxWidth: u(9) }} />
            )}
          </div>
          <div className="grid" style={{ gap: u(0.15) }}>
            <Measure style={{ fontWeight: 600 }}>{row.label}</Measure>
            <Measure style={{ opacity: 0.75 }}>
              {words.size(`${String(row.size.widthPx)} px`, `${String(row.size.heightPx)} px`)}
            </Measure>
            <Measure style={{ opacity: 0.75 }}>
              {words.size(mm(row.size.widthMm), mm(row.size.heightMm))}
            </Measure>
          </div>
        </div>
      ))}
      {versions.symbol === undefined ? (
        <p
          className="m-0"
          style={{ fontSize: u(TEXT_FLOOR.caption), opacity: 0.65, maxWidth: '40ch' }}
        >
          {words.symbolNone}
        </p>
      ) : null}
    </div>
  );
}

function Drawing({
  context,
  withMinimum,
}: {
  readonly context: SheetContext;
  /** The overview carries the minimum sizes under the zone note; the zone page leaves them to their own page. */
  readonly withMinimum: boolean;
}) {
  const { view, words } = context;
  const measured = useImageAspect(view.logo.color);
  const aspect = typeof measured === 'number' ? measured : 2;
  const ratio = view.rules.clearSpaceRatio;
  // Logo box in units of the logo's height: height 1, width = aspect, margin = ratio on every side.
  const totalWidth = aspect + 2 * ratio;
  const totalHeight = 1 + 2 * ratio;
  // The page's paper is the light neutral: the drawing's panel sits one step darker so it still reads.
  const paper = paperOf(context);
  const panel = withLightness(paper, hexToOklch(paper).L - 0.045);
  const mark = markOn(view, panel);
  const guide = `color-mix(in oklch, ${view.colors.accent} 55%, ${inkOn(panel)})`;
  // On a portrait page the drawing goes under its measure: a side panel would leave the title no room.
  const stacked = isPortrait(context);
  const pctX = (ratio / totalWidth) * 100;
  const pctY = (ratio / totalHeight) * 100;
  const ghost = (style: CSSProperties) => (
    <span
      className="absolute grid place-items-center"
      style={{
        ...style,
        width: `${String(pctX)}%`,
        height: `${String(pctY)}%`,
        background: `color-mix(in oklch, ${view.colors.accent} 30%, transparent)`,
        color: guide,
        fontSize: u(1.3),
        fontFamily: view.pairing.display.css,
        fontStyle: 'italic',
      }}
    >
      x
    </span>
  );
  return (
    <FullPage
      context={context}
      field={paperOf(context)}
      box={{ left: M.side, right: stacked ? M.side : 64 }}
    >
      <div
        className="absolute right-0"
        {...(stacked ? { 'data-stacked': true } : {})}
        style={{
          ...(stacked
            ? { left: 0, top: u(33), bottom: u(25) }
            : { top: 0, bottom: 0, width: '62%' }),
          background: panel,
          containerType: 'size',
        }}
      >
        <div
          className="absolute"
          style={{
            // The drawing keeps its proportions inside both limits of the panel (no overflow).
            aspectRatio: `${String(totalWidth)} / ${String(totalHeight)}`,
            width: `min(76cqw, ${String((70 * totalWidth) / totalHeight)}cqh)`,
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              border: `1px solid ${guide}`,
              background: `color-mix(in oklch, ${view.colors.accent} 8%, transparent)`,
            }}
          />
          {ghost({ top: 0, left: '50%', transform: 'translateX(-50%)' })}
          {ghost({ bottom: 0, left: '50%', transform: 'translateX(-50%)' })}
          {ghost({ left: 0, top: '50%', transform: 'translateY(-50%)' })}
          {ghost({ right: 0, top: '50%', transform: 'translateY(-50%)' })}
          <div
            className="absolute"
            style={{
              left: `${String(pctX)}%`,
              right: `${String(pctX)}%`,
              top: `${String(pctY)}%`,
              bottom: `${String(pctY)}%`,
              outline: `1px dashed ${guide}`,
            }}
          >
            <LogoImage src={mark} alt={view.name} className="size-full" />
          </div>
        </div>
      </div>
      <div className="absolute" style={{ left: u(M.side), top: u(14), width: u(32) }}>
        <p
          className="tabular m-0"
          style={{
            fontFamily: view.pairing.display.css,
            fontSize: u(T.title + 1.6),
            lineHeight: 0.95,
            letterSpacing: '-0.03em',
            fontWeight: 700,
          }}
        >
          x = {percent(Math.round(ratio * 100), view.language)}
        </p>
        <p
          className="m-0 text-pretty"
          style={{
            fontSize: u(T.body),
            lineHeight: 1.5,
            opacity: 0.78,
            marginTop: u(1.6),
            maxWidth: '34ch',
          }}
        >
          {words.clearSpace.zone(Math.round(ratio * 100))}
        </p>
        {originOf(view) === null ? null : (
          <p
            className="m-0"
            style={{ fontSize: u(0.9), opacity: 0.65, marginTop: u(0.8), maxWidth: '38ch' }}
          >
            {originOf(view)}
          </p>
        )}
      </div>
      {withMinimum ? (
        <div className="absolute" style={{ left: u(M.side), bottom: u(8), width: u(32) }}>
          <p
            className="m-0"
            style={{
              ...caps(),
              borderTop: `1px solid color-mix(in oklch, ${inkOf(context)} 30%, transparent)`,
              paddingTop: u(0.9),
            }}
          >
            {words.clearSpace.minimum}
          </p>
          {view.rules.versions === undefined ? (
            <div className="flex items-end" style={{ gap: u(3), marginTop: u(1.2) }}>
              <MinSize
                label={words.clearSpace.screen}
                value={`${String(view.rules.minSizePx)} px`}
                src={markOn(view, paper)}
                height={2.8}
              />
              <MinSize
                label={words.clearSpace.print}
                value={`${String(view.rules.minSizeMm)} mm`}
                src={markOn(view, paper)}
                height={1.8}
              />
            </div>
          ) : (
            <Versions view={view} mark={markOn(view, paper)} />
          )}
        </div>
      ) : null}
    </FullPage>
  );
}

function MinSize({
  label,
  value,
  src,
  height,
}: {
  readonly label: string;
  readonly value: string;
  readonly src: string;
  readonly height: number;
}) {
  return (
    <div className="flex flex-col" style={{ gap: u(0.6) }}>
      <LogoImage src={src} style={{ height: u(height), width: 'auto', maxWidth: u(12) }} />
      <Measure style={{ opacity: 0.75 }}>
        {label} · {value}
      </Measure>
    </div>
  );
}

// The minimum sizes alone: the logo at the smallest size allowed, then at twice and four times that size.
function Minimum({ context }: { readonly context: SheetContext }) {
  const { view, words } = context;
  const rows = [
    { label: words.clearSpace.screen, unit: 'px', base: view.rules.minSizePx, height: 2.4 },
    { label: words.clearSpace.print, unit: 'mm', base: view.rules.minSizeMm, height: 1.6 },
  ];
  return (
    <SheetFrame context={context} lead={words.lead.clearSpace}>
      <div className="grid h-full grid-rows-2" style={{ gap: u(2.4) }}>
        {rows.map((row) => (
          <div key={row.unit} className="flex min-h-0 flex-col" style={{ gap: u(1) }}>
            <p
              className="m-0 uppercase"
              style={{ fontSize: u(0.9), letterSpacing: '0.14em', opacity: 0.6 }}
            >
              {words.clearSpace.minimum} · {row.label}
            </p>
            <div className="flex min-h-0 flex-1 items-end" style={{ gap: u(5) }}>
              {[1, 2, 4].map((factor) => (
                <MinSize
                  key={factor}
                  label={factor === 1 ? words.clearSpace.minimum : `× ${String(factor)}`}
                  value={`${String(row.base * factor)} ${row.unit}`}
                  src={markOn(view, paperOf(context))}
                  height={row.height * factor}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </SheetFrame>
  );
}

export function ClearSpace({ context }: { readonly context: SheetContext }) {
  const shown = clearSpaceView(occurrenceOf(context));
  if (shown.kind === 'beyond') return <BeyondPage context={context} />;
  if (shown.kind === 'minimum') return <Minimum context={context} />;
  return <Drawing context={context} withMinimum={shown.kind === 'overview'} />;
}
