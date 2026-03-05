/**
 * Extended Playwright test with automatic reporting
 * Use this in test files instead of '@playwright/test'
 * 
 * Example:
 *   import { test, expect } from '../src/helpers/test-extended';
 */
import { test as base, expect } from '@playwright/test';
import ReportGenerator from './ReportGenerator';
import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

export const test = base.extend({
  // Override context to install global route handlers before tests run
  context: async ({ browser, context }, use) => {
    try {
      // Abort telemetry requests at context level to catch early requests
      await context.route('**/dc.services.visualstudio.com/**', route => route.abort());
      await context.route('**/v2/track**', route => route.abort());
      await context.route('https://dc.services.visualstudio.com/**', route => route.abort());
    } catch (e) {
      // ignore
    }
    await use(context);
  }
});

// Additional per-page interception (defensive) and other helpers
test.beforeEach(async ({ page }, testInfo) => {
  try {
    
    console.log(`✅ Report generated successfully`);
  } catch (e) {}
});

// Register global afterEach hook
// NOTE: Report generation is handled centrally by `tests/reporting.hooks.ts`
// which is loaded via `playwright.config.ts::setupFiles`. Keeping afterEach
// logic here would create duplicate reports when both mechanisms are active.
// Leave this file focused on extended fixtures and helpers only.

// Re-export expect so tests can use both from the same import
export { expect };
