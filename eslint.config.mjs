// Configuration ESLint partagée par tout le monorepo.
import js from '@eslint/js';
import nextVitals from 'eslint-config-next/core-web-vitals';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    '**/node_modules/**',
    '**/.next/**',
    '**/dist/**',
    '**/next-env.d.ts',
    'services/**',
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      // Permet de retirer un champ par déstructuration : const { secret, ...reste } = objet;
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
  {
    files: ['**/*.{js,mjs,cjs,ts}'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['apps/web/**/*.{js,mjs,ts,tsx}'],
    extends: [nextVitals],
    settings: { next: { rootDir: 'apps/web/' } },
  },
  // Toujours en dernier : désactive les règles qui entrent en conflit avec Prettier.
  prettier,
);
