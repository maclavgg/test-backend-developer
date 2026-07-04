// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: ['dist/**', 'node_modules/**', 'coverage/**'],
  },
  {
    // Convention: an underscore-prefixed parameter signals "intentionally
    // unused" (e.g. a handler that ignores its query/command payload).
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    // The hand-rolled CQRS bus is keyed by class constructor and stores
    // heterogeneous handlers; `any`/`Function` here are the deliberate
    // erasure point documented in design §3.2 (ADR 0004), not sloppiness.
    files: ['src/shared/domain/bus/**/*.ts', 'src/shared/infrastructure/bus/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unsafe-function-type': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
    },
  },
);
