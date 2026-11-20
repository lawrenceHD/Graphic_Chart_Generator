'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { parseHexInput } from '../../../brand/color';

// Controls shared by every inspector section.
export function Heading({ children }: { readonly children: ReactNode }) {
  return (
    <h3 className="m-0 mb-2.5 text-xs font-semibold tracking-[0.08em] text-ink-3 uppercase">
      {children}
    </h3>
  );
}

/** A range input that draws while dragged (preview) and records one command when released. */
export function CommitRange({
  label,
  value,
  min,
  max,
  step = 1,
  format,
  disabled = false,
  onPreview,
  onCommit,
  onCancel,
}: {
  readonly label: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly format: (value: number) => string;
  readonly disabled?: boolean;
  readonly onPreview: (value: number) => void;
  readonly onCommit: (value: number) => void;
  readonly onCancel: () => void;
}) {
  const [local, setLocal] = useState(value);
  // Value when the gesture started: the shown document follows the preview, so the prop does too.
  const start = useRef<number | null>(null);
  // Latest value moved to: a key-up can arrive before React re-renders with it.
  const moved = useRef(value);
  useEffect(() => {
    if (start.current === null) setLocal(value);
  }, [value]);
  const end = (): void => {
    const from = start.current;
    start.current = null;
    if (from === null) return;
    if (moved.current !== from) onCommit(moved.current);
    else onCancel();
  };
  return (
    <label className="block text-xs text-ink-2">
      <span className="flex justify-between">
        <span>{label}</span>
        <span className="tabular font-mono text-ink-3">{format(local)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={local}
        disabled={disabled}
        onChange={(event) => {
          const next = Number(event.target.value);
          start.current ??= local;
          moved.current = next;
          setLocal(next);
          onPreview(next);
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onLostPointerCapture={end}
        onKeyUp={end}
        onBlur={end}
        className="mt-1.5 h-6 w-full cursor-pointer disabled:cursor-not-allowed"
      />
    </label>
  );
}

export function HexField({
  value,
  label,
  onCommit,
}: {
  readonly value: string;
  readonly label: string;
  readonly onCommit: (hex: string) => void;
}) {
  const t = useTranslations('workspace.inspector');
  const [text, setText] = useState(value);
  const [invalid, setInvalid] = useState(false);
  useEffect(() => {
    setText(value);
    setInvalid(false);
  }, [value]);
  const commit = (): void => {
    const parsed = parseHexInput(text);
    if (parsed === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (parsed !== value) onCommit(parsed);
    else setText(parsed);
  };
  const id = `hex-${label}`;
  return (
    <div>
      <label htmlFor={id} className="text-xs text-ink-2">
        {t('hex')}
      </label>
      <input
        id={id}
        value={text}
        spellCheck={false}
        autoComplete="off"
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') commit();
          if (event.key === 'Escape') setText(value);
        }}
        className="tabular mt-1 h-10 w-full rounded-md border border-line-strong bg-canvas px-3 font-mono text-sm text-ink uppercase aria-invalid:border-danger"
      />
      {invalid ? (
        <p id={`${id}-error`} role="alert" className="m-0 mt-1 text-xs text-danger">
          {t('hexInvalid')}
        </p>
      ) : null}
    </div>
  );
}

export function TextField({
  id,
  label,
  value,
  onCommit,
}: {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly onCommit: (value: string) => void;
}) {
  const [text, setText] = useState(value);
  useEffect(() => {
    setText(value);
  }, [value]);
  return (
    <div>
      <label htmlFor={id} className="text-xs text-ink-2">
        {label}
      </label>
      <textarea
        id={id}
        value={text}
        rows={3}
        maxLength={600}
        onChange={(event) => {
          setText(event.target.value);
        }}
        onBlur={() => {
          if (text.trim() !== value.trim()) onCommit(text.trim());
        }}
        className="mt-1 w-full resize-y rounded-md border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
      />
    </div>
  );
}
