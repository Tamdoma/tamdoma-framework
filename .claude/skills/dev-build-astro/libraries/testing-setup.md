# Testing Setup Guide

## Purpose

Configure Vitest for unit/integration tests and Playwright for end-to-end tests in Astro projects.

## Vitest Setup

### Install Dependencies

```bash
npm install -D vitest @vitest/ui happy-dom
```

### Configure Vitest

**vitest.config.ts:**
```typescript
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    globals: true,
    environment: 'happy-dom',
    include: ['src/**/*.{test,spec}.{js,ts}'],
    exclude: ['node_modules', 'dist', '.astro'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      exclude: ['**/*.d.ts', '**/*.test.ts'],
    },
  },
});
```

### Add Test Scripts

**package.json:**
```json
{
  "scripts": {
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest run --coverage"
  }
}
```

## Unit Testing

### Test Utility Functions

**src/utils/format.ts:**
```typescript
export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
```

**src/utils/format.test.ts:**
```typescript
import { describe, it, expect } from 'vitest';
import { formatDate, slugify } from './format';

describe('formatDate', () => {
  it('formats date correctly', () => {
    const date = new Date('2025-01-15');
    expect(formatDate(date)).toBe('January 15, 2025');
  });
});

describe('slugify', () => {
  it('converts text to slug', () => {
    expect(slugify('Hello World')).toBe('hello-world');
    expect(slugify('Test 123!')).toBe('test-123');
  });

  it('removes leading/trailing dashes', () => {
    expect(slugify('--Hello--')).toBe('hello');
  });
});
```

### Test Data Transformations

**src/utils/content.test.ts:**
```typescript
import { describe, it, expect } from 'vitest';
import homeData from '../data/home.json';

describe('home.json structure', () => {
  it('has required hero fields', () => {
    expect(homeData.hero).toHaveProperty('headline');
    expect(homeData.hero).toHaveProperty('subheadline');
  });

  it('has features array', () => {
    expect(Array.isArray(homeData.features)).toBe(true);
    expect(homeData.features.length).toBeGreaterThan(0);
  });

  it('features have required fields', () => {
    homeData.features.forEach((feature) => {
      expect(feature).toHaveProperty('title');
      expect(feature).toHaveProperty('description');
    });
  });
});
```

## Playwright Setup

### Install Playwright

```bash
npm install -D @playwright/test
npx playwright install
```

### Configure Playwright

**playwright.config.ts:**
```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',

  use: {
    baseURL: 'http://localhost:4321',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],

  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4321',
    reuseExistingServer: !process.env.CI,
  },
});
```

### Add E2E Scripts

**package.json:**
```json
{
  "scripts": {
    "test:e2e": "playwright test",
    "test:e2e:ui": "playwright test --ui",
    "test:e2e:headed": "playwright test --headed"
  }
}
```

## E2E Tests

### Basic Navigation Test

**e2e/navigation.spec.ts:**
```typescript
import { test, expect } from '@playwright/test';

test.describe('Navigation', () => {
  test('homepage loads correctly', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Home/);
    await expect(page.locator('h1')).toBeVisible();
  });

  test('navigation links work', async ({ page }) => {
    await page.goto('/');

    // Click About link
    await page.click('nav a[href="/about"]');
    await expect(page).toHaveURL('/about');
    await expect(page.locator('h1')).toContainText('About');

    // Click back to Home
    await page.click('nav a[href="/"]');
    await expect(page).toHaveURL('/');
  });

  test('mobile menu opens', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    // Click hamburger menu
    await page.click('[data-testid="mobile-menu-button"]');
    await expect(page.locator('[data-testid="mobile-menu"]')).toBeVisible();
  });
});
```

### Form Submission Test

**e2e/contact.spec.ts:**
```typescript
import { test, expect } from '@playwright/test';

test.describe('Contact Form', () => {
  test('submits form successfully', async ({ page }) => {
    await page.goto('/contact');

    // Fill form
    await page.fill('input[name="name"]', 'John Doe');
    await page.fill('input[name="email"]', 'john@example.com');
    await page.fill('textarea[name="message"]', 'Hello!');

    // Submit
    await page.click('button[type="submit"]');

    // Expect success message
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
  });

  test('shows validation errors', async ({ page }) => {
    await page.goto('/contact');

    // Submit empty form
    await page.click('button[type="submit"]');

    // Expect error messages
    await expect(page.locator('[data-testid="name-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="email-error"]')).toBeVisible();
  });
});
```

### Visual Regression Test

**e2e/visual.spec.ts:**
```typescript
import { test, expect } from '@playwright/test';

test.describe('Visual Regression', () => {
  test('homepage matches snapshot', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveScreenshot('homepage.png', {
      fullPage: true,
    });
  });

  test('hero section matches snapshot', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('[data-testid="hero"]');
    await expect(hero).toHaveScreenshot('hero-section.png');
  });
});
```

## CI Integration

### GitHub Actions

**.github/workflows/test.yml:**
```yaml
name: Tests

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  unit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm test

  e2e:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run build
      - run: npx playwright install --with-deps
      - run: npm run test:e2e
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
```

## Best Practices

1. **Separate test types** - Unit tests in `src/`, E2E in `e2e/`
2. **Use data-testid** - For reliable E2E selectors
3. **Test critical paths** - Focus on user journeys
4. **Run in CI** - Automate testing on every PR
5. **Keep tests fast** - Avoid unnecessary waits
6. **Use fixtures** - Share test data and setup
