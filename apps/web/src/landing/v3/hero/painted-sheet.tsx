'use client';

import { inkOn } from '../../../brand/color';
import { MotifGrid } from '../../../studio/pages/art/mark';
import { M, T, caps } from '../../../studio/pages/art/chrome';
import { formatAspect, formatUnit } from '../../../studio/pages/page-format';
import { LogoImage, logoOn, u } from '../../../studio/pages/sheet';
import type { BrandView } from '../../../studio/workspace/brand-view';

// The pages of a guideline printed in full colour, A4 landscape edge to edge and without a plate: a chapter
// divider on a flat of the brand, a page of the logo reversed on a deep field, a page of the mark as a
// pattern. They are drawn from the brand's view with the studio's own helpers (the mark's version for the
// ground, the motif grid, the sheet unit), so they are the pages the product prints, not stand-ins.

export type PaintedKind = 'divider' | 'negative' | 'motif';

type SheetStyle = React.CSSProperties & Record<'--u' | '--u-page', string>;

export function PaintedSheet({
  view,
  kind,
  ground,
  title,
}: {
  readonly view: BrandView;
  readonly kind: PaintedKind;
  /** The flat the page is printed on (a hex value). */
  readonly ground: string;
  /** The chapter the divider opens: the title of a real page of the guideline. */
  readonly title: string;
}) {
  const unit = formatUnit('landscape');
  const ink = inkOn(ground);
  const style: SheetStyle = {
    '--u': unit,
    '--u-page': unit,
    aspectRatio: formatAspect('landscape'),
    background: ground,
    color: ink,
    fontFamily: view.pairing.text.css,
  };
  const rule = `1px solid color-mix(in oklch, ${ink} 38%, transparent)`;
  return (
    <article
      className="@container relative w-full overflow-hidden"
      data-painted={kind}
      style={style}
    >
      {kind === 'motif' ? (
        <MotifGrid view={view} kind="repeat" cols={6} rows={4} />
      ) : (
        <>
          <p
            className="absolute m-0 flex justify-between"
            style={{
              ...caps(),
              left: u(M.side),
              right: u(M.side),
              top: u(M.top),
              borderTop: rule,
              paddingTop: u(0.9),
            }}
          >
            <span>{view.name}</span>
          </p>
          {kind === 'divider' ? (
            <>
              <p
                className="absolute m-0"
                style={{
                  left: u(M.side),
                  right: u(M.side + 14),
                  bottom: u(M.foot + 1.5),
                  fontFamily: view.pairing.display.css,
                  fontSize: u(T.title),
                  fontWeight: 700,
                  lineHeight: 1.02,
                  letterSpacing: '-0.025em',
                }}
              >
                {title}
              </p>
              <LogoImage
                src={logoOn(view, ground)}
                className="absolute"
                style={{ right: u(M.side), bottom: u(M.foot + 1.5), width: u(9), height: u(5) }}
              />
            </>
          ) : (
            <div
              className="absolute grid place-items-center"
              style={{ left: u(M.side), right: u(M.side), top: u(10), bottom: u(10) }}
            >
              <LogoImage
                src={logoOn(view, ground)}
                alt=""
                className="max-h-full max-w-full"
                style={{ width: u(34), height: u(22), objectFit: 'contain' }}
              />
            </div>
          )}
        </>
      )}
    </article>
  );
}
