import type { Action } from '@app/contracts';

// SEC-08 / ADR-014: every API route is declared here with the can() action it requires. A route file
// missing from this table fails CI (routes.test.ts), and each entry gets the generated access tests.
export interface RouteEntry {
  readonly method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** Path under /api/v1, Next.js dynamic segments in brackets. */
  readonly path: string;
  /** 'public' only for identity bootstrap (guest session creation), guarded by Origin and Turnstile. */
  readonly action: Action | 'public';
}

export const ROUTES: readonly RouteEntry[] = [
  { method: 'POST', path: '/guest-sessions', action: 'public' },
  { method: 'POST', path: '/guest-sessions/claim', action: 'guest:claim' },
  { method: 'DELETE', path: '/account', action: 'account:delete' },
  { method: 'GET', path: '/projects', action: 'project:read' },
  { method: 'POST', path: '/projects', action: 'project:create' },
  { method: 'GET', path: '/projects/[id]', action: 'project:read' },
  { method: 'PATCH', path: '/projects/[id]', action: 'project:write' },
  { method: 'DELETE', path: '/projects/[id]', action: 'project:delete' },
  { method: 'GET', path: '/projects/[id]/revisions', action: 'project:read' },
  { method: 'GET', path: '/projects/[id]/events', action: 'project:read' },
  { method: 'GET', path: '/projects/[id]/inspirations', action: 'project:read' },
  { method: 'GET', path: '/projects/[id]/photos', action: 'project:read' },
  { method: 'POST', path: '/projects/[id]/photos/chosen', action: 'project:write' },
  { method: 'POST', path: '/projects/[id]/analyze', action: 'project:write' },
  { method: 'POST', path: '/projects/[id]/commands', action: 'document:command' },
  { method: 'POST', path: '/projects/[id]/copilot', action: 'copilot:use' },
  { method: 'POST', path: '/projects/[id]/undo', action: 'document:command' },
  { method: 'POST', path: '/projects/[id]/redo', action: 'document:command' },
  { method: 'POST', path: '/projects/[id]/revisions/[seq]/undo', action: 'document:command' },
  { method: 'POST', path: '/projects/[id]/assets/uploads', action: 'asset:create' },
  { method: 'POST', path: '/assets/[id]/complete', action: 'asset:create' },
  { method: 'GET', path: '/assets/[id]', action: 'asset:read' },
  { method: 'GET', path: '/assets/[id]/content', action: 'asset:read' },
];
