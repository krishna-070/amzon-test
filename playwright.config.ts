import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';

const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  // One worker: Amazon is a live third-party site; parallel traffic raises the
  // chance of captcha pages and rate limiting.
  workers: 1,
  // Live data (ads, stock, prices) makes the odd run flaky; retry once on CI only.
  retries: isCI ? 1 : 0,
  forbidOnly: isCI,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['junit', { outputFile: 'reports/junit/results.xml' }],
  ],
  use: {
    baseURL: env.baseUrl,
    headless: env.headless,
    channel: env.browserChannel || undefined,
    locale: 'en-IN',
    timezoneId: 'Asia/Kolkata',
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
    // Maximized window by default; START_MAXIMIZED=false uses a fixed window
    // of VIEWPORT_WIDTH x VIEWPORT_HEIGHT (keep it smaller than the screen).
    viewport: env.startMaximized ? null : env.viewport,
    launchOptions: {
      args: env.startMaximized
        ? ['--start-maximized']
        : [`--window-size=${env.viewport.width},${env.viewport.height + 100}`],
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: devices['Desktop Chrome'].defaultBrowserType },
    },
  ],
});
