'use client';

import { useEffect, useState } from 'react';
import { inkSvg, svgDataUrl, tintSvg } from '../../brand/logo-tint';
import { fallbackOn } from '../soft-failure';

/**
 * The black monochrome variant repainted in a brand colour (a data: URL), or null while it loads, when
 * the project has no monochrome variant or when the file does not load.
 */
export function useTintedLogo(mono: string | null, hex: string): string | null {
  const [tinted, setTinted] = useState<{ readonly key: string; readonly url: string } | null>(null);
  const key = `${mono ?? ''}|${hex}`;
  useEffect(() => {
    if (mono === null) return;
    let alive = true;
    void fetch(mono)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${String(response.status)} for ${mono}`);
        return response.text();
      })
      .then((svg) => {
        const painted = tintSvg(svg, hex);
        if (alive && painted !== null) setTinted({ key, url: svgDataUrl(painted) });
      })
      .catch(fallbackOn('tinted logo load (the untinted logo is kept)', undefined));
    return () => {
      alive = false;
    };
  }, [mono, hex, key]);
  return tinted?.key === key ? tinted.url : null;
}

// A pattern repeats one logo dozens of times over several pages: each file is read once.
const drawings = new Map<string, Promise<string>>();

function readDrawing(src: string): Promise<string> {
  const known = drawings.get(src);
  if (known !== undefined) return known;
  const loading = fetch(src).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${String(response.status)} for ${src}`);
    return response.text();
  });
  drawings.set(src, loading);
  loading.catch(() => drawings.delete(src)); // a failed read may be tried again
  return loading;
}

/** A logo file redrawn in one colour (a data: URL); null while it loads, or when it is a picture. */
export function useInkedLogo(src: string, hex: string): string | null {
  const [inked, setInked] = useState<{ readonly key: string; readonly url: string } | null>(null);
  const key = `${src}|${hex}`;
  useEffect(() => {
    let alive = true;
    void readDrawing(src)
      .then((svg) => {
        const painted = inkSvg(svg, hex);
        if (alive && painted !== null) setInked({ key, url: svgDataUrl(painted) });
      })
      .catch(fallbackOn('one-colour logo load (its silhouette is kept)', undefined));
    return () => {
      alive = false;
    };
  }, [src, hex, key]);
  return inked?.key === key ? inked.url : null;
}

/**
 * Width / height of an image once loaded (the clear-space drawing and the mockups need the logo's real
 * proportions); 'failed' when the file does not load, so callers can say so instead of drawing nothing.
 */
export function useImageAspect(src: string): number | 'failed' | null {
  const [aspect, setAspect] = useState<{
    readonly src: string;
    readonly value: number | 'failed';
  } | null>(null);
  useEffect(() => {
    let alive = true;
    const image = new Image();
    image.onload = () => {
      if (!alive) return;
      setAspect({
        src,
        value:
          image.naturalWidth > 0 && image.naturalHeight > 0
            ? image.naturalWidth / image.naturalHeight
            : 'failed',
      });
    };
    image.onerror = () => {
      if (alive) setAspect({ src, value: 'failed' });
    };
    image.src = src;
    return () => {
      alive = false;
      image.onload = null;
      image.onerror = null;
    };
  }, [src]);
  return aspect !== null && aspect.src === src ? aspect.value : null;
}
