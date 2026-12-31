import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: './tests/global-setup.ts',
    setupFiles: './tests/env-setup.ts',
    // Les fichiers partagent la même base : pas d'exécution en parallèle.
    fileParallelism: false,
    // Une base hébergée peut mettre quelques secondes à répondre.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
