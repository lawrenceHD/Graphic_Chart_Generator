// Anchors every v3 section sets on its root (agreed with the lead, 2026-11-27). A plain module, so server
// and client sections read the same values (an export of a 'use client' file is a reference on the server).
export const NAV_ANCHORS = {
  hero: 'haut',
  method: 'methode',
  pipeline: 'pipeline',
  inside: 'charte',
  mockups: 'mockups',
  proof: 'preuve',
  deliverables: 'livrables',
  pricing: 'tarifs',
  faq: 'faq',
  start: 'commencer',
} as const;

export type NavLinkKey = 'method' | 'inside' | 'mockups' | 'pricing' | 'faq';

export const NAV_LINKS: readonly { readonly key: NavLinkKey; readonly anchor: string }[] = [
  { key: 'method', anchor: NAV_ANCHORS.method },
  { key: 'inside', anchor: NAV_ANCHORS.inside },
  { key: 'mockups', anchor: NAV_ANCHORS.mockups },
  { key: 'pricing', anchor: NAV_ANCHORS.pricing },
  { key: 'faq', anchor: NAV_ANCHORS.faq },
];
