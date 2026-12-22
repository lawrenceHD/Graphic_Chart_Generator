'use client';

import { useEffect, useState } from 'react';
import type { LandingExample } from '../../example-source';
import { colorOf } from '../../home/palette-tools';
import { logoGround, svgInks } from './logo-ground';

// Reads the inks of the example's colour logo (an SVG under /demo/logos or a data URI) and returns the ground it
// reads on. Until the file is read, and for a raster logo, the paper.

const SVG_URI = 'data:image/svg+xml,';

async function readSvg(src: string): Promise<string | null> {
  if (src.startsWith(SVG_URI)) return decodeURIComponent(src.slice(SVG_URI.length));
  if (!src.startsWith('/') || !src.toLowerCase().endsWith('.svg')) return null;
  const response = await fetch(src);
  return response.ok ? response.text() : null;
}

export function useLogoGround(example: LandingExample): string {
  const paper = colorOf(example, 'neutralLight');
  const field = colorOf(example, 'primary');
  const ink = colorOf(example, 'neutralDark');
  const [measured, setMeasured] = useState<{ readonly logo: string; readonly ground: string }>({
    logo: '',
    ground: paper,
  });

  useEffect(() => {
    let alive = true;
    readSvg(example.logo)
      .then((svg) => {
        if (!alive) return;
        const inks = svg === null ? [] : svgInks(svg);
        setMeasured({ logo: example.logo, ground: logoGround(inks, { paper, field, ink }) });
      })
      .catch(() => {
        // An unreadable file keeps the paper ground: the logo is still shown, as uploaded.
        if (alive) setMeasured({ logo: example.logo, ground: paper });
      });
    return () => {
      alive = false;
    };
  }, [example.logo, paper, field, ink]);

  return measured.logo === example.logo ? measured.ground : paper;
}
