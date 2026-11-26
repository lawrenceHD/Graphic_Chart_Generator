'use client';

import { useTranslations } from 'next-intl';
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

const RAIL_TABS = ['copilot', 'pages'] as const;
type RailTab = (typeof RAIL_TABS)[number];

// The left column as tabs (WAI-ARIA APG tabs, automatic activation): arrows move between the tabs,
// Home and End reach the first and the last; only the selected tab is in the tab order. Both panels
// stay mounted, so the conversation of the copilot survives a visit to the pages.
export function LeftRail({
  copilot,
  pages,
}: {
  readonly copilot: ReactNode;
  readonly pages: ReactNode;
}) {
  const t = useTranslations('workspace.rail');
  const base = useId();
  const [selected, setSelected] = useState<RailTab>('copilot');
  const buttons = useRef<Partial<Record<RailTab, HTMLButtonElement | null>>>({});

  const choose = (tab: RailTab): void => {
    setSelected(tab);
    buttons.current[tab]?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const index = RAIL_TABS.indexOf(selected);
    const last = RAIL_TABS.length - 1;
    const target =
      event.key === 'ArrowRight'
        ? index === last
          ? 0
          : index + 1
        : event.key === 'ArrowLeft'
          ? index === 0
            ? last
            : index - 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    const tab = target === null ? undefined : RAIL_TABS[target];
    if (tab === undefined) return;
    event.preventDefault();
    choose(tab);
  };

  const panel = (tab: RailTab): string => `${base}-${tab}-panel`;
  const tabId = (tab: RailTab): string => `${base}-${tab}-tab`;
  const content: Record<RailTab, ReactNode> = { copilot, pages };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        role="tablist"
        aria-label={t('label')}
        onKeyDown={onKeyDown}
        className="flex shrink-0 gap-1 border-b border-line px-3 pt-2"
      >
        {RAIL_TABS.map((tab) => {
          const active = tab === selected;
          return (
            <button
              key={tab}
              ref={(node) => {
                buttons.current[tab] = node;
              }}
              id={tabId(tab)}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={panel(tab)}
              tabIndex={active ? 0 : -1}
              onClick={() => {
                choose(tab);
              }}
              className={`-mb-px h-9 border-b-2 px-3 text-sm font-medium ${active ? 'border-ink text-ink' : 'border-transparent text-ink-2 hover:text-ink'}`}
            >
              {t(`tabs.${tab}`)}
            </button>
          );
        })}
      </div>
      {RAIL_TABS.map((tab) => (
        <div
          key={tab}
          id={panel(tab)}
          role="tabpanel"
          aria-labelledby={tabId(tab)}
          hidden={tab !== selected}
          className={tab === selected ? 'flex min-h-0 flex-1 flex-col' : undefined}
        >
          {content[tab]}
        </div>
      ))}
    </div>
  );
}
