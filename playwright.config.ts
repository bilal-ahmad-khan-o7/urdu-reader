import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: 'tests/browser', fullyParallel: true, workers: 3, timeout: 20_000, expect: { timeout: 4_000 }, reporter: 'list', outputDir: 'test-results' });
