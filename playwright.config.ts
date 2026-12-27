import { defineConfig } from '@playwright/test';
const scaled = (percent: number) => ({ name: `display scaling ${percent}%`, testMatch: /scaling\.test/, use: { scale: percent / 100 } as object });
export default defineConfig({
  testDir: 'tests/browser', fullyParallel: true, workers: 3, timeout: 20_000, expect: { timeout: 4_000 }, reporter: 'list', outputDir: 'test-results',
  projects: [{ name: 'main', testIgnore: /scaling/ }, scaled(100), scaled(125), scaled(150), scaled(200)],
});
