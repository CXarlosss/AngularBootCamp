import { defineConfig, devices } from '@playwright/test';
import * as path from 'path';

/**
 * Configuración oficial de Playwright para el Arnés de Auditoría UX/UI Comercial
 */
export default defineConfig({
  testDir: __dirname,
  testMatch: /(audit|stress|celebration-modal)\.spec\.ts/,
  fullyParallel: false, // Ejecución secuencial para no saturar memoria con capturas
  workers: 1,
  retries: 0,
  timeout: 45000,
  expect: {
    timeout: 5000
  },
  reporter: [
    ['list'],
    ['json', { outputFile: path.join(__dirname, '../../docs/ux-audit/last-run-report.json') }]
  ],
  use: {
    baseURL: process.env.APP_URL || 'http://localhost:4200',
    trace: 'off',
    video: 'off',
    screenshot: 'off', // Capturas gestionadas determinísticamente por captureAuditScreenshot
    ignoreHTTPSErrors: true
  },
  projects: [
    {
      name: 'ux-chromium',
      use: {
        ...devices['Desktop Chrome'],
        deviceScaleFactor: 1
      }
    }
  ],
  webServer: {
    command: 'node set-env.js && npx nx serve fitcoach --port=4200',
    url: 'http://localhost:4200',
    cwd: path.resolve(__dirname, '../../'),
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
    stdout: 'pipe',
    stderr: 'pipe'
  }
});
