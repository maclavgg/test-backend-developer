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
  // --- Hexagonal boundaries (no-restricted-imports) ---------------------
  //
  // Regex (not `group` globs) for the cross-context checks on purpose:
  // imports here are relative ('../../attendance/...'), and gitignore-style
  // glob matching excludes dot-segments like '..' by default, so a pattern
  // like `**/contexts/attendance/**` silently never matches a real relative
  // specifier. A plain regex against the specifier text has no such blind
  // spot.
  //
  // Each block below targets a file set disjoint from the others (domain vs
  // application/infrastructure), because flat config fully replaces (does
  // not merge) a same-named rule's options across matching configs — two
  // overlapping blocks both setting `no-restricted-imports` would silently
  // let the later one win and drop the earlier one's patterns.
  {
    // events/domain: no attendance context, no fastify/better-sqlite3.
    files: ['src/contexts/events/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '(^|/)contexts/attendance(/|$)|(^|/)attendance/(domain|application|infrastructure)(/|$)',
              message: 'The events context must not import from the attendance context (hexagonal boundary, design §6).',
            },
          ],
          paths: [
            { name: 'fastify', message: 'Domain code must not depend on fastify (infrastructure concern).' },
            { name: 'better-sqlite3', message: 'Domain code must not depend on better-sqlite3 (infrastructure concern).' },
          ],
        },
      ],
    },
  },
  {
    // events/application: no attendance context, no fastify/better-sqlite3
    // (application layer orchestrates use cases, it is not the adapter layer).
    files: ['src/contexts/events/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '(^|/)contexts/attendance(/|$)|(^|/)attendance/(domain|application|infrastructure)(/|$)',
              message: 'The events context must not import from the attendance context (hexagonal boundary, design §6).',
            },
          ],
          paths: [
            { name: 'fastify', message: 'Application code must not depend on fastify (infrastructure concern).' },
            { name: 'better-sqlite3', message: 'Application code must not depend on better-sqlite3 (infrastructure concern).' },
          ],
        },
      ],
    },
  },
  {
    // events/infrastructure: no attendance context (fastify/better-sqlite3
    // are fine here, that's the adapter layer).
    files: ['src/contexts/events/infrastructure/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '(^|/)contexts/attendance(/|$)|(^|/)attendance/(domain|application|infrastructure)(/|$)',
              message: 'The events context must not import from the attendance context (hexagonal boundary, design §6).',
            },
          ],
        },
      ],
    },
  },
  {
    // attendance/domain: no events context, no fastify/better-sqlite3.
    // Use the EventExistenceChecker port instead of events' EventRepository.
    files: ['src/contexts/attendance/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '(^|/)contexts/events(/|$)|(^|/)events/(domain|application|infrastructure)(/|$)',
              message: 'The attendance context must not import from the events context (hexagonal boundary, design §6).',
            },
          ],
          paths: [
            { name: 'fastify', message: 'Domain code must not depend on fastify (infrastructure concern).' },
            { name: 'better-sqlite3', message: 'Domain code must not depend on better-sqlite3 (infrastructure concern).' },
          ],
        },
      ],
    },
  },
  {
    // attendance/application: no events context, no fastify/better-sqlite3
    // (application layer orchestrates use cases, it is not the adapter layer).
    files: ['src/contexts/attendance/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '(^|/)contexts/events(/|$)|(^|/)events/(domain|application|infrastructure)(/|$)',
              message: 'The attendance context must not import from the events context (hexagonal boundary, design §6).',
            },
          ],
          paths: [
            { name: 'fastify', message: 'Application code must not depend on fastify (infrastructure concern).' },
            { name: 'better-sqlite3', message: 'Application code must not depend on better-sqlite3 (infrastructure concern).' },
          ],
        },
      ],
    },
  },
  {
    // attendance/infrastructure: no events context (fastify/better-sqlite3
    // are fine here, that's the adapter layer).
    files: ['src/contexts/attendance/infrastructure/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '(^|/)contexts/events(/|$)|(^|/)events/(domain|application|infrastructure)(/|$)',
              message: 'The attendance context must not import from the events context (hexagonal boundary, design §6).',
            },
          ],
        },
      ],
    },
  },
  {
    // shared/domain: no context lives here, but it must stay just as pure.
    files: ['src/shared/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            { name: 'fastify', message: 'Domain code must not depend on fastify (infrastructure concern).' },
            { name: 'better-sqlite3', message: 'Domain code must not depend on better-sqlite3 (infrastructure concern).' },
          ],
        },
      ],
    },
  },
);
