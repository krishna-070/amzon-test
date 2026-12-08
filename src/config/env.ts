import 'dotenv/config';

/** Reads an env variable, falling back when it is missing or blank. */
function read(key: string, fallback: string): string {
  const value = process.env[key]?.trim();
  return value ? value : fallback;
}

/**
 * Single place for environment settings. Everything has a safe default, so the
 * suite runs without a .env file. See .env.example for what each one does.
 */
export const env = {
  baseUrl: read('BASE_URL', 'https://www.amazon.in'),
  headless: read('HEADLESS', 'false') === 'true',
  /** '' = Playwright's bundled Chromium; 'msedge' or 'chrome' = installed browser. */
  browserChannel: read('BROWSER_CHANNEL', ''),
  startMaximized: read('START_MAXIMIZED', 'true') !== 'false',
  viewport: {
    width: Number(read('VIEWPORT_WIDTH', '1366')),
    height: Number(read('VIEWPORT_HEIGHT', '768')),
  },
};
