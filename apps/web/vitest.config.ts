import { defineConfig } from 'vitest/config';

export default defineConfig({
  // tsconfig keeps JSX for Next.js ("preserve"); component tests need it compiled.
  oxc: { jsx: { runtime: 'automatic' } },
  test: {
    environment: 'node',
    // Component tests render whole panels in jsdom: 5 s was not enough on a machine busy with the full verify.
    testTimeout: 20_000,
    exclude: ['**/node_modules/**', '**/dist/**', 'e2e/**'],
  },
});
