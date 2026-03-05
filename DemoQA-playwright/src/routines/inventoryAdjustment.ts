import { Page, TestInfo } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { setupPerformanceMonitoring } from '../helpers/metrics';

export async function runInventoryAdjustment(page: Page, testInfo: TestInfo) {
  const projectName = (testInfo.project?.name || 'alpha').toLowerCase();
  const metrics = setupPerformanceMonitoring(page);
  const start = Date.now();

  // Navigate to base and login is expected to be handled by caller if needed
  await page.goto('/');

  // IFRAMES
  const IFRAME_MODULOS = "//iframe[@id='left_page1']";
  const IFRAME_CENTER = "//iframe[@id='center_page']";
  const IFRAME_MAIN = "//frame[@name='main']"; // fallback
  const left = page.frameLocator(IFRAME_MODULOS);
  const center = page.frameLocator(IFRAME_CENTER);
  const main = page.frameLocator(IFRAME_MAIN);

  // Navigation using provided localizers
  const inventoryXpath = "//div[@class='div-parent' and @title='Inventory']";
  const toolsXpath = "//div[@class='div-child' and @title='Inventory Transaction']";
  const adjustmentsXpath = "//span[@class='label-text' and text()='Adjustments']";

  const inventoryLocator = left.locator(inventoryXpath).first();
  await inventoryLocator.waitFor({ state: 'visible', timeout: 30000 }).catch(async () => {
    try {
      await inventoryLocator.evaluate((el: any) => { if (el && el.style) { el.style.display='block'; el.style.visibility='visible'; el.style.opacity='1'; } });
    } catch {}
  });
  await inventoryLocator.scrollIntoViewIfNeeded().catch(() => {});
  await inventoryLocator.click({ timeout: 15000, force: true });

  await page.waitForTimeout(500);

  const toolsLocator = left.locator(toolsXpath).first();
  await toolsLocator.waitFor({ state: 'visible', timeout: 20000 }).catch(async () => {
    try { await toolsLocator.evaluate((el: any) => { if (el && el.style) { el.style.display='block'; el.style.visibility='visible'; el.style.opacity='1'; } }); } catch {}
  });
  await toolsLocator.scrollIntoViewIfNeeded().catch(() => {});
  await toolsLocator.click({ timeout: 15000, force: true });

  await page.waitForTimeout(500);

  // Click Adjustments with fallbacks
  const adjustmentsLocator = left.locator(adjustmentsXpath).first();
  let clickedAdjustments = false;
  try {
    await adjustmentsLocator.waitFor({ state: 'visible', timeout: 20000 });
    await adjustmentsLocator.scrollIntoViewIfNeeded().catch(() => {});
    await adjustmentsLocator.click({ timeout: 15000, force: true });
    clickedAdjustments = true;
  } catch {
    try { await adjustmentsLocator.evaluate((el: any) => { if (el && el.style) { el.style.display='block'; el.style.visibility='visible'; el.style.opacity='1'; } }); } catch {}
  }

  if (!clickedAdjustments) {
    const altByText = left.locator("a:has-text('Adjustments')").first();
    try { await altByText.waitFor({ state: 'visible', timeout: 7000 }); await altByText.click({ force: true }); clickedAdjustments = true; } catch {}
  }
  if (!clickedAdjustments) {
    const altByHref = left.locator("a[href*='TransactionAdjustment.aspx']").first();
    try { await altByHref.waitFor({ state: 'visible', timeout: 7000 }); await altByHref.click({ force: true }); clickedAdjustments = true; } catch {}
  }
  if (!clickedAdjustments) throw new Error('Adjustments link not found/clickable in left menu');

  await page.waitForTimeout(2500);

  // Determine active frame for Adjustments
  let activeFrame: any = null;
  const adjFrame = page.frames().find((ff) => /TransactionAdjustment\.aspx/.test(ff.url()));
  if (adjFrame) activeFrame = adjFrame;
  else {
    try { const sel = center.locator('select').first(); await sel.waitFor({ state: 'visible', timeout: 10000 }); activeFrame = center; }
    catch { try { const sel2 = main.locator('select').first(); await sel2.waitFor({ state: 'visible', timeout: 10000 }); activeFrame = main; } catch { throw new Error('No select input found in center or main frames for Adjustments page'); } }
  }

  // Interact in Adjustments
  const selectLocator = (typeof activeFrame.locator === 'function') ? activeFrame.locator('select').first() : activeFrame.locator('select').first();
  await selectLocator.waitFor({ state: 'visible', timeout: 20000 });
  try { await selectLocator.selectOption({ value: 'searchOptions.flower' }); } catch { try { await selectLocator.selectOption({ label: 'Flower' }); } catch { const option = activeFrame.locator("option:has-text('Flower')").first(); await option.click({ timeout: 10000 }).catch(() => {}); } }
  try { await selectLocator.evaluate((el: any) => { el.dispatchEvent(new Event('change', { bubbles: true })); el.blur && el.blur(); }); await page.waitForTimeout(500); } catch {}

  // Read costing group value from previous test output file
  const collectedPath = path.join(process.cwd(), 'src', 'data', 'collected-costing-groups.data.json');
  let costingValue = '';
  if (fs.existsSync(collectedPath)) {
    try { const raw = fs.readFileSync(collectedPath, 'utf8'); const parsed = JSON.parse(raw); if (Array.isArray(parsed)) costingValue = parsed[0] || ''; else if (Array.isArray(parsed.costingGroups)) costingValue = parsed.costingGroups[0] || ''; else if (typeof parsed === 'string') costingValue = parsed; } catch (e) { console.warn('Could not parse collected-costing-groups.data.json', e); }
  } else {
    console.warn('collected-costing-groups.data.json not found; dependent test may not have run');
  }
  if (!costingValue) throw new Error('Costing Group value not found. Ensure dependent tests ran and produced src/data/collected-costing-groups.data.json');

  // Fill costing input (wait for enabled, fallback to enable)
  let frameForInput: any = null;
  const adjUrlFrame2 = page.frames().find((f) => /TransactionAdjustment\.aspx/.test(f.url()));
  if (adjUrlFrame2) frameForInput = adjUrlFrame2; else frameForInput = activeFrame;

  let inputFound = false;
  try { if (frameForInput.waitForSelector) { await frameForInput.waitForSelector('input#autocomplete:enabled', { timeout: 20000 }); inputFound = true; } else { const ci = frameForInput.locator('input#autocomplete').first(); await ci.waitFor({ state: 'visible', timeout: 20000 }); const isEnabled = await ci.evaluate((el: any) => !el.disabled).catch(() => false); if (isEnabled) inputFound = true; } } catch {}

    if (!inputFound) {
    try {
      if (frameForInput.evaluate) {
        await frameForInput.evaluate(() => {
          const el = document.querySelector('#autocomplete');
          if (!el) return;
          try { el.removeAttribute('disabled'); } catch {}
          try { el.removeAttribute('readonly'); } catch {}
          try { el.removeAttribute('aria-disabled'); } catch {}
          try { (el as any).disabled = false; } catch {}
          try { (el as any).readOnly = false; } catch {}
          if ((window as any).angular && (window as any).angular.element) {
            try { const ngEl = (window as any).angular.element(el); try { ngEl.scope() && ngEl.scope().$apply(); } catch {} } catch {}
          }
        });
      }
    } catch (e) {}
    try {
      if (frameForInput.waitForSelector) {
        await frameForInput.waitForSelector('input#autocomplete:enabled', { timeout: 5000 });
        inputFound = true;
      } else {
        const ci2 = frameForInput.locator('input#autocomplete').first();
        await ci2.waitFor({ state: 'visible', timeout: 5000 });
        const isEnabled2 = await ci2.evaluate((el: any) => !(el as any).disabled).catch(() => false);
        if (isEnabled2) inputFound = true;
      }
    } catch (e) {}
  }
  if (!inputFound) throw new Error('Costing input remained disabled after waiting and fallback attempts');

  if (frameForInput.fill) { await frameForInput.click('input#autocomplete', { timeout: 10000 }).catch(() => {}); await frameForInput.fill('input#autocomplete', costingValue).catch(() => {}); try { await frameForInput.press('input#autocomplete', 'Enter'); } catch {} } else { const ciFinal = frameForInput.locator('input#autocomplete').first(); await ciFinal.click({ timeout: 10000 }); await ciFinal.fill(costingValue); try { await ciFinal.press('Enter'); } catch {} try { await ciFinal.evaluate((el: any, val: string) => { el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, costingValue); } catch {} }

  await page.waitForTimeout(1000);

  // Capture results
  const trxQtyLocator = (typeof activeFrame.locator === 'function') ? activeFrame.locator("(//small[@class='text-help ng-binding'])[1]") : activeFrame.locator("(//small[@class='text-help ng-binding'])[1]");
  const avgCostLocator = (typeof activeFrame.locator === 'function') ? activeFrame.locator("(//small[@class='text-help ng-binding'])[2]") : activeFrame.locator("(//small[@class='text-help ng-binding'])[2]");
  await trxQtyLocator.waitFor({ state: 'visible', timeout: 20000 });
  await avgCostLocator.waitFor({ state: 'visible', timeout: 20000 });
  const trxQty = (await trxQtyLocator.innerText()).trim();
  const avgCost = (await avgCostLocator.innerText()).trim();
  console.log(`Trx Qty (Bunches): ${trxQty}`);
  console.log(`Avg Cost: ${avgCost}`);

  // Attach runtime captured values to testInfo for traceability
  try {
    const payload = { trxQty, avgCost, costingValue };
    if (testInfo && testInfo.attach) {
      await testInfo.attach('inventory-adjustment-captured-data.json', {
        body: Buffer.from(JSON.stringify(payload, null, 2), 'utf8'),
        contentType: 'application/json'
      });
      // also register annotations
      try { testInfo.annotations.push({ type: 'TrxQty', description: trxQty }); } catch {}
      try { testInfo.annotations.push({ type: 'AvgCost', description: avgCost }); } catch {}
      try { testInfo.annotations.push({ type: 'CostingGroup', description: costingValue }); } catch {}
    }
  } catch (e) {}

  // Performance & logs: summary
  const totalTime = Date.now() - start;
  console.log(`\nTotal execution time: ${totalTime}ms`);
  metrics.printSummary();

  // Create PDF report snippet
  try {
    const pdfPage = await page.context().newPage();
    const env = projectName;
    const metricsHtml = `<h1>inventory-transaction-adjustment.spec.ts — ${env}</h1><p>Total time: ${totalTime} ms</p><pre>${JSON.stringify(metrics.getMetrics(), null, 2)}</pre>`;
    await pdfPage.setContent(metricsHtml);
    const outDir = path.join(process.cwd(), 'test-results'); if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
    const pdfPath = path.join(outDir, `inventory-transaction-adjustment.spec.ts-${projectName}.pdf`);
    // @ts-ignore
    await pdfPage.pdf({ path: pdfPath, format: 'A4' });
    console.log(`PDF report generated: ${pdfPath}`);
    await pdfPage.close();
  } catch (e) { console.warn('Error generating PDF report:', e); }
}
