'use client';

import { FONT_FAMILIES, type FontFamily } from '@app/contracts';
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';

// Filterable list of the open font families (ADR-047), as an ARIA combobox with a listbox: the input keeps
// the focus, the arrows move the highlighted option (aria-activedescendant), Enter picks, Escape closes.
export function FamilyCombobox({
  current,
  onPick,
  onClose,
}: {
  readonly current: FontFamily;
  readonly onPick: (family: FontFamily) => void;
  /** Called when the list is dismissed; `restoreFocus` is true for Escape and after a pick. */
  readonly onClose: (restoreFocus: boolean) => void;
}) {
  const t = useTranslations('workspace.fonts');
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();
  const needle = query.trim().toLowerCase();
  const families = FONT_FAMILIES.filter((family) => family.toLowerCase().includes(needle));
  const at = Math.min(active, Math.max(families.length - 1, 0));
  const optionId = (index: number): string => `${id}-${String(index)}`;

  useEffect(() => {
    input.current?.focus();
  }, []);

  // Keeps the highlighted option inside the scrolled list (only the list scrolls, never the page).
  useEffect(() => {
    const box = list.current;
    const row = box?.children.item(at);
    if (box === null || !(row instanceof HTMLElement)) return;
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight)
      box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight;
  }, [at]);

  const pick = (family: FontFamily): void => {
    onPick(family);
    onClose(true);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    const count = families.length;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (count > 0) setActive((at + 1) % count);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (count > 0) setActive((at - 1 + count) % count);
        break;
      case 'Home':
        event.preventDefault();
        setActive(0);
        break;
      case 'End':
        event.preventDefault();
        setActive(Math.max(count - 1, 0));
        break;
      case 'Enter': {
        event.preventDefault();
        const family = families[at];
        if (family !== undefined) pick(family);
        break;
      }
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        onClose(true);
        break;
      default:
    }
  };

  return (
    <div className="mt-2 rounded-lg border border-line bg-canvas p-2">
      <input
        ref={input}
        type="text"
        role="combobox"
        aria-label={t('search')}
        aria-expanded="true"
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={families.length > 0 ? optionId(at) : undefined}
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
        className="h-9 w-full rounded-md border border-line bg-surface px-2.5 text-sm text-ink"
      />
      <p
        role="status"
        className={families.length === 0 ? 'm-0 px-1 pt-2 text-xs text-ink-2' : 'sr-only'}
      >
        {families.length === 0 ? t('none') : t('count', { count: families.length })}
      </p>
      {families.length === 0 ? null : (
        <ul
          id={`${id}-list`}
          ref={list}
          role="listbox"
          aria-label={t('listLabel')}
          className="m-0 mt-1.5 max-h-48 list-none overflow-y-auto p-0"
          onMouseDown={(event) => {
            event.preventDefault();
          }}
        >
          {families.map((family, index) => (
            <li
              key={family}
              id={optionId(index)}
              role="option"
              aria-selected={family === current}
              data-active={index === at ? '' : undefined}
              onClick={() => {
                pick(family);
              }}
              className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-sm text-ink hover:bg-elevated data-[active]:bg-elevated data-[active]:outline data-[active]:outline-1 data-[active]:outline-line-strong aria-selected:font-semibold"
            >
              {family}
              {family === current ? <Check aria-hidden="true" className="size-4" /> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
