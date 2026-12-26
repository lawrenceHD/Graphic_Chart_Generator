import type { PageKind, PageType } from '@app/contracts';
import type { Renderer } from '../common';
import { RENDERERS } from '../pages';
import { AppIcon } from './app-icon';
import { BrandInAction } from './brand-in-action';
import { Closing } from './closing';
import { ColorPairs } from './color-pairs';
import { ColorProportions } from './color-proportions';
import { Divider } from './divider';
import { Governance } from './governance';
import { Iconography } from './iconography';
import { LogoOnPhoto } from './logo-on-photo';
import { ObjectPage } from './object-page';
import { Pattern } from './pattern';
import { Photography } from './photography';

// The twelve page kinds of the signature charter (ADR-049), one renderer each. A page without a kind is
// drawn by its type (pages.tsx).
export const KIND_RENDERERS: Readonly<Record<PageKind, Renderer>> = {
  divider: Divider,
  'logo-on-photo': LogoOnPhoto,
  'app-icon': AppIcon,
  'color-proportions': ColorProportions,
  'forbidden-combinations': ColorPairs,
  pattern: Pattern,
  iconography: Iconography,
  photography: Photography,
  object: ObjectPage,
  'brand-in-action': BrandInAction,
  governance: Governance,
  closing: Closing,
};

export const rendererOf = (page: {
  readonly type: PageType;
  readonly kind?: PageKind | undefined;
}): Renderer => (page.kind === undefined ? RENDERERS[page.type] : KIND_RENDERERS[page.kind]);
