// Test-only: the two Node built-ins the PNG fixture decoder needs, without pulling @types/node into a pure package.
declare module 'node:fs' {
  export function readFileSync(path: URL): Uint8Array;
}
declare module 'node:zlib' {
  export function inflateSync(buffer: Uint8Array): Uint8Array;
}
