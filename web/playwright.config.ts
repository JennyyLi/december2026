import { defineConfig } from '@playwright/test';

// End-to-end checks of the quickstart scenarios.
// - "preview" runs the site with no Supabase project (data in the browser).
// - "supabase" runs against the local stack (`npx supabase start`); set SUPABASE_ANON_KEY to enable.
const anonKey = process.env.SUPABASE_ANON_KEY;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  use: { trace: 'off', baseURL: 'http://localhost:4173' },
  projects: [
    { name: 'preview', testMatch: /preview\.spec\.ts/, use: { baseURL: 'http://localhost:4173' } },
    ...(anonKey
      ? [
          {
            name: 'supabase',
            testMatch: /supabase\.spec\.ts/,
            use: { baseURL: 'http://localhost:5173' },
          },
        ]
      : []),
  ],
  webServer: [
    {
      command: 'npx vite build --mode e2e-preview && npx vite preview --port 4173 --strictPort',
      port: 4173,
      reuseExistingServer: true,
      env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' },
    },
    ...(anonKey
      ? [
          {
            command: 'npx vite --port 5173 --strictPort',
            port: 5173,
            reuseExistingServer: true,
            env: { VITE_SUPABASE_URL: 'http://127.0.0.1:54321', VITE_SUPABASE_ANON_KEY: anonKey },
          },
        ]
      : []),
  ],
});
