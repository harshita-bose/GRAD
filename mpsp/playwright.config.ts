import { defineConfig } from '@playwright/test';
const chromium = process.env.CHROMIUM_PATH; // a Chromium that is already installed
export default defineConfig({
  testDir: 'e2e', fullyParallel: true, workers: 4, reporter: 'list', forbidOnly: !!process.env.CI,
  use: { baseURL: 'http://localhost:4321/GRAD/mpsp/', trace: 'retain-on-failure', ...(chromium && { launchOptions: { executablePath: chromium } }) },
  webServer: { command: 'npx astro preview --port 4321 --ignore-lock', url: 'http://localhost:4321/GRAD/mpsp/', reuseExistingServer: !process.env.CI },
});
