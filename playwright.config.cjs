const { defineConfig, devices } = require('@playwright/test');

const { origin } = require('./e2e/origin.cjs');
const baseURL = origin + '/';
const executablePath = process.env.PW_CHROMIUM_EXECUTABLE_PATH;

module.exports = defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  failOnFlakyTests: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : 2,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never' }]
  ],
  use: {
    baseURL,
    ignoreHTTPSErrors: true,
    locale: 'fr-FR',
    timezoneId: 'Europe/Paris',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...(executablePath ? { launchOptions: { executablePath } } : {})
  },
  // Le sous-chemin reproduit la structure d'un projet GitHub Pages.
  webServer: {
    command: 'npm run serve:test',
    url: baseURL + 'dist/',
    ignoreHTTPSErrors: true,
    reuseExistingServer: false,
    timeout: 30_000
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chromium', use: { ...devices['Pixel 5'] } }
  ]
});
