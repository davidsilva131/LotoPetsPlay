import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'on-first-retry',
  },
  projects: [
    {
      name: 'webkit-desktop-1080p',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1920, height: 1080 },
      },
    },
    {
      name: 'webkit-desktop-1440p',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 2560, height: 1440 },
      },
    },
    {
      name: 'webkit-laptop-macbook',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'webkit-laptop-hd',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 1366, height: 768 },
      },
    },
    {
      name: 'webkit-iphone-se',
      use: { ...devices['iPhone SE'] },
    },
    {
      name: 'webkit-iphone-14',
      use: { ...devices['iPhone 14'] },
    },
    {
      name: 'webkit-iphone-14-pro-max',
      use: { ...devices['iPhone 14 Pro Max'] },
    },
    {
      name: 'webkit-pixel-7',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 412, height: 915 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'webkit-galaxy-s21',
      use: {
        ...devices['Desktop Safari'],
        viewport: { width: 360, height: 800 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'webkit-ipad-mini',
      use: { ...devices['iPad Mini'] },
    },
    {
      name: 'webkit-ipad-pro-11',
      use: { ...devices['iPad Pro 11'] },
    },
  ],
  webServer: {
    command: 'pnpm dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
