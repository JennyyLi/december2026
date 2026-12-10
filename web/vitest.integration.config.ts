import { defineConfig } from 'vitest/config';

// Runs against the local Supabase stack (`npx supabase start`).
export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/integration/**/*.test.ts'],
    testTimeout: 20000,
    fileParallelism: false,
  },
});
