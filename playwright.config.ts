import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: 'e2e', fullyParallel: true, workers: 3, use: { baseURL: 'http://127.0.0.1:4317', viewport: { width: 1280, height: 860 } }, webServer: { command: 'npm run build && npx vite preview --host 127.0.0.1 --port 4317 --strictPort', url: 'http://127.0.0.1:4317', reuseExistingServer: false } });
