'use client';

import {
  Calendar,
  Camera,
  Clock,
  Mail,
  Map,
  MessageCircle,
  Music,
  Phone,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import { contrastRatio, inkOn } from '../../../brand/color';
import type { BrandView } from '../../workspace/brand-view';
import { groundFor, markOn } from '../art/mark';
import { LogoImage, TEXT_FLOOR, inkOf, layoutOf, u, type SheetContext } from '../sheet';
import { KIND_WORDS } from './kind-words';
import { Caption, KindSheet, Lead, Slot, isPortrait, mixed } from './shell';

// Favicon and app icon (spec §5 p. 12): the logo in a square of the primary colour, or of the brand's light
// neutral when its only version would be lost on the primary, never redrawn. The
// symbol is used when the brand has one, else the whole logo, and the page says what that costs when the
// logo is wide. Sizes are drawn at 96 dpi, so 16, 32 and 180 px print at their actual size on A4.

/** One CSS pixel in sheet units: 25.4 / 96 mm over 2.97 mm. */
const PX = 25.4 / 96 / 2.97;
const SIZES = ['512', '180', '32', '16'] as const;
/** The largest icon does not fit at its actual size: it is drawn as wide as the page allows. */
const LARGEST = 23;

const isWide = (view: BrandView): boolean => {
  const full = view.rules.versions?.full;
  return view.logo.favicon === null && full !== undefined && full.widthPx / full.heightPx > 1.6;
};

/** The icon file: a square of the brand, the logo in the version that reads on it, straight corners. */
function Icon({
  view,
  size,
  radius = 0,
}: {
  readonly view: BrandView;
  readonly size: number;
  /** The corner the system cuts, as a share of the side (0: the file itself). */
  readonly radius?: number;
}) {
  const ground = groundFor(view, view.colors.primary);
  const edge = contrastRatio(ground, view.colors.neutralLight) < 1.1;
  // The share the page states (`margin`): 70 % at most.
  const side = isWide(view) ? '70%' : '62%';
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden"
      data-ground={ground}
      style={{
        width: u(size),
        height: u(size),
        background: ground,
        ...(edge ? { boxShadow: `inset 0 0 0 1px ${mixed(inkOn(ground), 22, ground)}` } : {}),
        borderRadius: `${String(radius * 100)}%`,
      }}
    >
      <LogoImage
        src={view.logo.favicon ?? markOn(view, ground)}
        style={{ width: side, height: side }}
      />
    </span>
  );
}

function Sizes({
  context,
  sizes,
}: {
  readonly context: SheetContext;
  readonly sizes: readonly (typeof SIZES)[number][];
}) {
  const words = KIND_WORDS[context.view.language].icon;
  return (
    <div className="flex items-end" style={{ gap: u(2.6) }}>
      {sizes.map((size) => (
        <div
          key={size}
          className="grid content-end"
          style={{ gap: u(1), maxWidth: u(Math.max(9, LARGEST)) }}
        >
          <Icon view={context.view} size={size === '512' ? LARGEST : Number(size) * PX} />
          <div style={{ width: size === '512' || size === '180' ? undefined : u(9) }}>
            <Caption style={{ fontSize: u(TEXT_FLOOR.body), fontWeight: 600 }}>{size} px</Caption>
            <Caption>{words.uses[size]}</Caption>
          </div>
        </div>
      ))}
    </div>
  );
}

const APPS: readonly LucideIcon[] = [
  Phone,
  Mail,
  Camera,
  Map,
  Calendar,
  Music,
  Clock,
  MessageCircle,
];

/** A home screen: the icon among the usual apps, with the corners the system cuts. */
function HomeScreen({
  context,
  height,
}: {
  readonly context: SheetContext;
  readonly height: number;
}) {
  const { view } = context;
  const wall = view.colors.neutralDark;
  const ink = inkOn(wall);
  const cell = height * 0.115;
  const tile: CSSProperties = {
    width: u(cell),
    height: u(cell),
    borderRadius: '22%',
    background: mixed(ink, 16, wall),
    color: ink,
  };
  return (
    <div
      role="img"
      aria-label={KIND_WORDS[view.language].icon.home}
      style={{
        height: u(height),
        width: u(height * 0.487),
        borderRadius: u(height * 0.075),
        padding: u(height * 0.018),
        background: mixed(inkOf(context), 88, view.colors.neutralLight),
      }}
    >
      <div
        className="grid h-full content-start justify-items-center"
        style={{
          background: wall,
          borderRadius: u(height * 0.06),
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          padding: `${u(height * 0.13)} ${u(height * 0.02)} 0`,
          rowGap: u(height * 0.05),
        }}
      >
        {APPS.slice(0, 4).map((App, index) => (
          <span key={index} className="grid place-items-center" style={tile}>
            <App aria-hidden="true" strokeWidth={1.8} style={{ width: '46%', height: '46%' }} />
          </span>
        ))}
        <Icon view={view} size={cell} radius={0.22} />
        {APPS.slice(4).map((App, index) => (
          <span key={index} className="grid place-items-center" style={tile}>
            <App aria-hidden="true" strokeWidth={1.8} style={{ width: '46%', height: '46%' }} />
          </span>
        ))}
      </div>
    </div>
  );
}

/** The top of a browser window, three times its size: the tab where the favicon lives. */
function BrowserTab({ context }: { readonly context: SheetContext }) {
  const { view } = context;
  const paper = view.colors.neutralLight;
  const ink = inkOn(paper);
  const bar = mixed(ink, 12, paper);
  return (
    <div
      role="img"
      aria-label={KIND_WORDS[view.language].icon.tab}
      className="w-full overflow-hidden"
      style={{ background: bar, color: ink, borderRadius: `${u(1.2)} ${u(1.2)} 0 0` }}
    >
      <div className="flex items-end" style={{ padding: `${u(1.2)} ${u(1.6)} 0`, gap: u(1.6) }}>
        <div className="flex shrink-0" style={{ gap: u(0.7), paddingBottom: u(2.2) }}>
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="rounded-full"
              style={{ width: u(1), height: u(1), background: mixed(ink, 30, paper) }}
            />
          ))}
        </div>
        <div
          className="flex min-w-0 items-center"
          style={{
            background: paper,
            borderRadius: `${u(1)} ${u(1)} 0 0`,
            gap: u(1.2),
            padding: `${u(1.1)} ${u(1.6)}`,
            width: u(30),
          }}
        >
          <Icon view={view} size={32 * PX} />
          <span className="min-w-0 flex-1 truncate" style={{ fontSize: u(1.5) }}>
            {view.name}
          </span>
          <X
            aria-hidden="true"
            className="shrink-0"
            style={{ width: u(1.5), height: u(1.5), opacity: 0.6 }}
          />
        </div>
      </div>
      <div style={{ background: paper, padding: `${u(1.1)} ${u(1.6)}` }}>
        <div style={{ height: u(2.8), borderRadius: u(1.4), background: mixed(ink, 7, paper) }} />
      </div>
    </div>
  );
}

export function AppIcon({ context }: { readonly context: SheetContext }) {
  const { view } = context;
  const words = KIND_WORDS[view.language].icon;
  const portrait = isPortrait(context);
  const browser = layoutOf(context).composition === 'b';
  const notes = [words.margin, ...(isWide(view) ? [words.wide] : []), words.scale];
  return (
    <KindSheet context={context} rows="auto minmax(0,1fr)" stacked="auto minmax(0,1fr) auto auto">
      <Slot context={context} name="lead" at={[1, 5]} stack={1}>
        <Lead>{words.lead}</Lead>
      </Slot>
      <Slot
        context={context}
        name="screen"
        at={browser ? [6, 7] : [9, 4]}
        row="1 / 3"
        stack={2}
        className={browser ? 'grid content-start' : 'grid items-end justify-items-end'}
        {...(portrait ? { style: { justifyItems: 'start' } } : {})}
      >
        {browser ? (
          <BrowserTab context={context} />
        ) : (
          <HomeScreen context={context} height={portrait ? 38 : 50} />
        )}
      </Slot>
      <Slot
        context={context}
        name="sizes"
        at={[1, browser ? 12 : 8]}
        row={2}
        stack={3}
        style={{ alignSelf: 'end', ...(browser ? { paddingRight: '28%' } : {}) }}
      >
        <Sizes context={context} sizes={SIZES} />
      </Slot>
      <Slot
        context={context}
        name="aside"
        at={browser ? [10, 3] : [6, 3]}
        row={browser ? 2 : '1 / 3'}
        stack={4}
        style={browser ? { alignSelf: 'end' } : {}}
      >
        {notes.map((note) => (
          <Caption key={note} style={{ marginBottom: u(0.8) }}>
            {note}
          </Caption>
        ))}
      </Slot>
    </KindSheet>
  );
}
