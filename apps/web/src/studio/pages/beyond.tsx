'use client';

import { groundFor, markOn } from './art/mark';
import { LogoImage, SheetFrame, paperOf, type SheetContext } from './sheet';

// A page of a type the guideline has no further content for. It is a client's document: the page carries the
// logo, never a message about the plan.
export function BeyondPage({ context: given }: { readonly context: SheetContext }) {
  const paper = paperOf(given);
  const ground = groundFor(given.view, paper);
  const context = ground === paper ? given : { ...given, background: ground };
  return (
    <SheetFrame context={context}>
      <div className="grid h-full place-items-center">
        <LogoImage
          src={markOn(context.view, ground)}
          alt={context.view.name}
          className="h-[36%] w-[48%]"
        />
      </div>
    </SheetFrame>
  );
}
