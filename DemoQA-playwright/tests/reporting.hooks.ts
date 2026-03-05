/**
 * Global reporting hooks
 * This file is automatically imported via playwright.config.ts setupFiles
 */
import { test } from '@playwright/test';
import ReportGenerator from '../src/helpers/ReportGenerator';
import path from 'path';
import fs from 'fs';

console.log('🟢 reporting.hooks.ts LOADED - Global afterEach registered');

test.afterEach(async ({ page }, testInfo) => {
  console.log(`🔵 afterEach hook executing for: ${testInfo.title}`);
  
  // Only generate report for non-skipped tests
  if (testInfo.status === 'skipped') return;

  const testName = testInfo.title.replace(/[\\/:*?"<>|]/g, '-');
  const env = process.env.PROJECT_NAME || 'local';

  // Try to load data context from test data files
  let dataContext: any = {};
  try {
    const dataDir = path.join(process.cwd(), 'src', 'data');
    const testFileName = path.basename(testInfo.file, '.spec.ts');
    const possibleDataFile = path.join(dataDir, `${testFileName}.data.json`);
    
    if (fs.existsSync(possibleDataFile)) {
      const raw = fs.readFileSync(possibleDataFile, 'utf8');
      dataContext = JSON.parse(raw);
    }
  } catch (e) {
    // Ignore data context loading errors
  }

  try {
    await ReportGenerator.generateCustomReport(page, {
      testName,
      dataContext,
      testInfo,
      excludeUrls: ['dc.services.visualstudio.com', 'azure', 'telemetry'],
      format: ['html', 'pdf']
    });
  } catch (error) {
    console.warn(`⚠️ Could not generate custom report for "${testName}":`, (error as any)?.message || error);
  }
});
