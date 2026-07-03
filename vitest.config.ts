import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // Task 1.1 has no tests yet; the runner must not fail on an empty suite.
    passWithNoTests: true,
  },
});
