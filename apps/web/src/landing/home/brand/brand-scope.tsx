'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useBrand } from '../brand-context';
import { colorOf } from '../palette-tools';
import { brandVars } from './brand-vars';

/**
 * Root of the home page: it carries the active example's colours as custom properties (--brand and the
 * colours derived from it), so every section, and the motion components, read the same accent. Declared with
 * @property in home.css, they interpolate when the visitor changes brand.
 */
export function BrandScope({
  children,
  className = '',
}: {
  readonly children: ReactNode;
  readonly className?: string;
}) {
  const { example } = useBrand();
  const style: CSSProperties & Record<string, string> = {
    ...brandVars({
      primary: colorOf(example, 'primary'),
      accent: colorOf(example, 'accent'),
      neutralLight: colorOf(example, 'neutralLight'),
      neutralDark: colorOf(example, 'neutralDark'),
    }),
  };
  return (
    <div className={`home ${className}`} style={style} data-brand={example.id}>
      {children}
    </div>
  );
}
