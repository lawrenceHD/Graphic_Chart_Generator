'use client';

import type { CSSProperties, ReactNode } from 'react';
import { Folio, SheetFrame, SheetTitle, paintOf, sheetInk, u, type SheetContext } from '../sheet';

// Type scale of the sheets, in sheet units (u = one hundredth of the width). Measured on Instacart,
// Slack and BlaBlaCar (docs/team/charter/PAGE-ARCHETYPES.md): each level is about twice the one below.
export const T = {
  word: 15,
  title: 5.2,
  sub: 2.2,
  body: 1.15,
  caption: 0.9,
} as const;

/** Margins of the sheet, in u: side, top (to the rule) and foot. */
export const M = { side: 5, top: 3.4, foot: 3 } as const;

export const caps = (size: number = T.caption): CSSProperties => ({
  fontSize: u(size),
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  fontWeight: 600,
  lineHeight: 1.3,
});

/**
 * Title at the head and folio at the foot, in the ink that reads on the page's field. Laid over the page so
 * the content can bleed under it.
 */
export function Chrome({
  context,
  ink,
  box = { left: M.side, right: M.side },
}: {
  readonly context: SheetContext;
  readonly ink: string;
  /** Where head and foot run, in u from each edge (a page whose right part is a picture keeps them left). */
  readonly box?: { readonly left: number; readonly right: number };
}) {
  const place = {
    position: 'absolute',
    left: u(box.left),
    right: u(box.right),
    color: ink,
  } as const;
  return (
    <>
      <SheetTitle context={context} style={{ ...place, top: u(M.top) }} />
      <Folio
        context={context}
        paint={paintOf(context)}
        style={{ ...place, bottom: u(M.foot), paddingTop: 0 }}
      />
    </>
  );
}

/** A page drawn edge to edge on one field, with the printer's head and foot over it. */
export function FullPage({
  context,
  field,
  children,
  chrome = true,
  box,
}: {
  readonly context: SheetContext;
  readonly field: string;
  readonly children: ReactNode;
  readonly chrome?: boolean;
  readonly box?: { readonly left: number; readonly right: number };
}) {
  // The brand's ink when it reads on the field (dark neutral on the light paper), else near-black or white.
  const ink = sheetInk(context.view, field);
  return (
    <SheetFrame context={{ ...context, background: field }} bleed>
      <div className="absolute inset-0">{children}</div>
      {chrome ? (
        <Chrome context={context} ink={ink} {...(box === undefined ? {} : { box })} />
      ) : null}
    </SheetFrame>
  );
}
