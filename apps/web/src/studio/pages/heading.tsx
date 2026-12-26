'use client';

import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';

/**
 * Whether the titles of a charter page are document headings. The studio keeps them ("h1": the cover
 * title is the h1, section titles are h2); the landing renders its demo sheets inside a "none" scope, so
 * the page keeps a single h1 of its own (02-seo §3, 00-arbitrage §4). The tag changes, never the look:
 * every heading carries its own class and style.
 */
export type HeadingScopeValue = 'h1' | 'none';

const HEADINGS = { 1: 'h1', 2: 'h2', 3: 'h3' } as const;

const Scope = createContext<HeadingScopeValue>('h1');

export function HeadingScope({
  value,
  children,
}: {
  readonly value: HeadingScopeValue;
  readonly children: ReactNode;
}) {
  return <Scope.Provider value={value}>{children}</Scope.Provider>;
}

export function PageHeading({
  level,
  className,
  style,
  children,
}: {
  readonly level: 1 | 2 | 3;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly children: ReactNode;
}) {
  const scope = useContext(Scope);
  const Tag = scope === 'none' ? 'p' : HEADINGS[level];
  return (
    <Tag className={className} style={style}>
      {children}
    </Tag>
  );
}
