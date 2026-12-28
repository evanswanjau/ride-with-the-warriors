import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // Phase 3b: src/ has no `any`; keep it that way.
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    // Browser tests must not reach the real Google Analytics (e2e/noAnalytics.ts).
    files: ['e2e/**/*.ts', 'e2e-perf/**/*.ts'],
    ignores: ['e2e/noAnalytics.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{ name: '@playwright/test', importNames: ['test'], message: 'Take `test` from e2e/fixtures.ts, or e2e/noAnalytics.ts: it checks that Google Analytics stays off.' }],
      }],
    },
  },
])
