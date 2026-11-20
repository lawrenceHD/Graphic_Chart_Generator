'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

const SHEET_WIDTH = 620;
const GAP = 56;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 1.6;
export const clampZoom = (value: number): number => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));

export interface TableView {
  readonly area: RefObject<HTMLDivElement | null>;
  readonly zoom: number;
  readonly cols: 1 | 2;
  readonly gridWidth: number;
  /** Moves the zoom by a delta (clamped). */
  readonly nudge: (delta: number) => void;
  readonly fitTo: (count: 1 | 2) => void;
  readonly setColumns: (count: 1 | 2) => void;
}

/** Zoom, column count and fit of the drafting table; ctrl/cmd + wheel zooms it. */
export function useTableView(): TableView {
  const area = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(0.62);
  const [columns, setColumns] = useState<1 | 2 | null>(null);
  const cols = columns ?? 1;
  const gridWidth = SHEET_WIDTH * cols + GAP * (cols - 1);

  const fitTo = (count: 1 | 2): void => {
    const node = area.current;
    if (node === null || node.clientWidth === 0) return;
    setZoom(clampZoom((node.clientWidth - 112) / (SHEET_WIDTH * count + GAP * (count - 1))));
  };

  // First view: one sheet large enough to read on a laptop, two side by side on a wide table.
  useEffect(() => {
    const node = area.current;
    if (node === null || columns !== null || node.clientWidth === 0) return;
    const count = node.clientWidth >= 1100 ? 2 : 1;
    setColumns(count);
    fitTo(count);
  });

  useEffect(() => {
    const node = area.current;
    if (node === null) return;
    const onWheel = (event: WheelEvent): void => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setZoom((value) => clampZoom(value * (event.deltaY > 0 ? 0.92 : 1.08)));
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      node.removeEventListener('wheel', onWheel);
    };
  }, []);

  return {
    area,
    zoom,
    cols,
    gridWidth,
    nudge: (delta) => {
      setZoom((value) => clampZoom(value + delta));
    },
    fitTo,
    setColumns,
  };
}
