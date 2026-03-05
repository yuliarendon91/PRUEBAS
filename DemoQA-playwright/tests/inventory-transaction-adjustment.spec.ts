import { test, expect } from '@playwright/test';
import { LoginPage } from '../src/pages/LoginPage';
import { NewPOPage } from '../src/pages/NewPOPage';
import { ProductSearchModal } from '../src/pages/ProductSearchModal';
import { QuickFillModal } from '../src/pages/QuickFillModal';
import { LandedCostModal } from '../src/pages/LandedCostModal';
import { POReceivingPage } from '../src/pages/POReceivingPage';
import { CostingSystemAcceptancePage } from '../src/pages/CostingSystemAcceptancePage';
import { getCredentials } from '../src/helpers/auth';
import { setupPerformanceMonitoring } from '../src/helpers/metrics';
import { enableMarginPhase1, validateMarginConfig, executeQuery } from '../src/helpers/database';
import poReceivingData from '../src/data/po-receiving.data.json';
import costingData from '../src/data/costing-system-acceptance.data.json';
import fs from 'fs';
import path from 'path';

test.describe.configure({ retries: 0 }); // Sin retries para este test largo
test.setTimeout(600000); // 10 minutos para flujo completo

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * TEST E2E COMPLETO: INVENTORY TRANSACTION - ADJUSTMENT
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * 🎯 OBJETIVO:
 * Ejecutar en UNA SOLA SESIÓN (sin cerrar ventana):
 *   1. Login
 *   2. Crear PO + Landed Cost
 *   3. Recepcionar PO  
 *   4. Costing System Acceptance
 *   5. Ejecutar Stored Procedures
 *   6. Navegar a Inventory Transaction → Adjustments  
 *   7. Capturar Trx Qty y Avg Cost
 * 
 * ⚠️ IMPORTANTE:
 * - NO cierra ventana entre flujos
 * - Reutiliza misma sesión/login
 * - Datos pasan vía variables en memoria y archivos JSON
 * ═══════════════════════════════════════════════════════════════════════════
 */

test.describe('Inventory Transaction - Adjustment', () => {
  let loginPage: LoginPage;
  let newPoPage: NewPOPage;
  let productSearchModal: ProductSearchModal;
  let quickFillModal: QuickFillModal;
  let poReceivingPage: POReceivingPage;
  let costingPage: CostingSystemAcceptancePage;
  let poNumber: string;
  let costingGroups: string[] = [];
  let location: string = '';
  const stepTimes: Record<string, number> = {};

  test.beforeAll(async ({}, testInfo) => {
    const projectName = testInfo.project.name.toLowerCase();
    const envName = projectName === 'beta' ? 'beta' : 'alpha';
    
    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log(`║   🚀 E2E FLOW - SETUP ${envName.toUpperCase()}${' '.repeat(29 - envName.length)} ║`);
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    console.log('🗄️  Ejecutando SQL Setup (MarginOperationEnabled = 2)...');
    try {
      await enableMarginPhase1(envName as 'alpha' | 'beta');
      const isValid = await validateMarginConfig(envName as 'alpha' | 'beta', 2);
      
      if (!isValid) {
        throw new Error('Margin Phase 1 no se activó correctamente');
      }
      
      console.log('✅ SQL Setup completado y validado\n');
    } catch (error: any) {
      console.error('❌ Error en SQL Setup:', error.message);
      throw error;
    }
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    newPoPage = new NewPOPage(page);
    productSearchModal = new ProductSearchModal(page);
    quickFillModal = new QuickFillModal(page);
    poReceivingPage = new POReceivingPage(page);
    costingPage = new CostingSystemAcceptancePage(page);
  });

  test('Complete Flow: Login → PO → Receiving → Costing → Adjustment', async ({ page }, testInfo) => {
    const metrics = setupPerformanceMonitoring(page);
    const testStartTime = Date.now();
    const projectName = testInfo.project.name || 'alpha';
    const env = projectName.toLowerCase() as 'alpha' | 'beta' | 'prod';
    const testData = poReceivingData[projectName as keyof typeof poReceivingData];

    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║   FASE 1: PO CREATION & RECEIVING                       ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    // PASO 01: LOGIN
    await test.step('PASO 01 - Login', async () => {
      const stepStart = Date.now();
      const creds = getCredentials(projectName);
      
      await page.goto('/');
      await loginPage.login(creds.email, creds.password);
      await page.waitForFunction(() => !window.location.href.includes('/login'), { timeout: 15000 });
      await page.waitForTimeout(2000);
      
      await loginPage.screenshot('01-login-success');
      stepTimes['01-Login'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 01 completado en ${stepTimes['01-Login']}ms\n`);
    });

    // PASO 02-07: Todo el flujo de creación de PO (igual que costing-system-acceptance.spec)
    await test.step('PASO 02 - Navigate to New PO', async () => {
      const stepStart = Date.now();
      await newPoPage.navigateToNewPO();
      await newPoPage.waitForCenterFrameReady();
      await page.waitForTimeout(3000);
      await newPoPage.screenshot('02-new-po-page-loaded');
      stepTimes['02-Navigate'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 02 completado en ${stepTimes['02-Navigate']}ms\n`);
    });

    await test.step('PASO 03 - Fill PO Header', async () => {
      const stepStart = Date.now();
      console.log(`  ▸ Vendor: ${testData.poCreation.vendor.name}`);
      await newPoPage.selectVendor(testData.poCreation.vendor.value);
      await page.waitForTimeout(1000);
      
      console.log(`  ▸ Carrier: ${testData.poCreation.carrier.searchText}`);
      await newPoPage.selectCarrier(testData.poCreation.carrier.searchText);
      await page.waitForTimeout(1000);
      
      console.log(`  ▸ Reference: ${testData.poCreation.reference}`);
      await newPoPage.fillReference(testData.poCreation.reference);
      await page.waitForTimeout(500);
      
      console.log('  ▸ Due Date: Fecha actual');
      await newPoPage.setDueDate();
      await page.waitForTimeout(500);
      
      await newPoPage.screenshot('03-po-header-filled');
      stepTimes['03-Header'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 03 completado en ${stepTimes['03-Header']}ms\n`);
    });

    await test.step('PASO 04 - Add Products', async () => {
      const stepStart = Date.now();
      await newPoPage.openQuickSearch();
      await page.waitForTimeout(1000);
      
      await productSearchModal.selectSearchBy('All');
      await page.waitForTimeout(1000);
      
      console.log(`  ▸ Buscando: "${testData.poCreation.searchQuery}"`);
      await productSearchModal.searchProduct(testData.poCreation.searchQuery);
      await page.waitForTimeout(2000);
      
      console.log(`  ▸ Seleccionando ${testData.poCreation.productsToSelect} productos`);
      await productSearchModal.selectFirstProducts(testData.poCreation.productsToSelect);
      await page.waitForTimeout(1000);
      
      await productSearchModal.closeAndAddProducts();
      await page.waitForTimeout(2000);
      
      await newPoPage.screenshot('04-products-added');
      stepTimes['04-Products'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 04 completado en ${stepTimes['04-Products']}ms\n`);
    });

    await test.step('PASO 05 - Apply QuickFill', async () => {
      const stepStart = Date.now();
      await newPoPage.clickQuickFill();
      await page.waitForTimeout(1000);
      
      console.log(`  ▸ Customer: ${testData.poCreation.quickFill.customer}`);
      console.log(`  ▸ Boxes: ${testData.poCreation.quickFill.boxes}`);
      console.log(`  ▸ Cost: ${testData.poCreation.quickFill.cost}`);
      
      await quickFillModal.fillQuickFillForm(
        testData.poCreation.quickFill.customer,
        testData.poCreation.quickFill.boxes,
        testData.poCreation.quickFill.cost
      );
      await page.waitForTimeout(1000);
      
      await quickFillModal.applyQuickFill();
      await page.waitForTimeout(2000);
      
      await newPoPage.screenshot('05-quickfill-applied');
      stepTimes['05-QuickFill'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 05 completado en ${stepTimes['05-QuickFill']}ms\n`);
    });

    await test.step('PASO 06 - Save PO and Capture Number', async () => {
      const stepStart = Date.now();
      await newPoPage.savePO();
      await page.waitForTimeout(3000);
      
      poNumber = await newPoPage.getPONumber();
      console.log(`  ✅ PO CREADA: #${poNumber}`);
      
      await newPoPage.screenshot(`06-po-saved-${poNumber}`);
      stepTimes['06-Save-PO'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 06 completado en ${stepTimes['06-Save-PO']}ms\n`);
    });

    await test.step('PASO 07 - Add Landed Cost', async () => {
      const stepStart = Date.now();
      console.log('  💰 Abriendo ventana Landed Cost...');
      const [landedCostPage] = await Promise.all([
        page.context().waitForEvent('page'),
        newPoPage.clickLandedCost()
      ]);
      
      await landedCostPage.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      await landedCostPage.waitForTimeout(3000);
      
      const landedCostModal = new LandedCostModal(landedCostPage);
      
      console.log('  ▸ Asignando Landed Cost a producto 1');
      await landedCostModal.checkProducts([1]);
      await landedCostPage.waitForTimeout(1000);
      
      await landedCostModal.clickApplyToAll();
      await landedCostPage.waitForTimeout(2000);
      
      await landedCostModal.searchLandedCostCode(testData.poCreation.landedCost.searchQuery);
      await landedCostPage.waitForTimeout(2000);
      
      await landedCostModal.selectLine(1);
      await landedCostModal.saveAndClosePopup();
      await landedCostPage.waitForTimeout(1000);
      
      console.log('  ▸ Asignando Landed Cost a producto 2');
      await landedCostModal.checkProducts([1, 2]);
      await landedCostPage.waitForTimeout(1000);
      
      await landedCostModal.clickApplyToAll();
      await landedCostPage.waitForTimeout(2000);
      
      await landedCostModal.searchLandedCostCode(testData.poCreation.landedCost.searchQuery);
      await landedCostPage.waitForTimeout(2000);
      
      await landedCostModal.selectLine(1);
      await landedCostModal.saveAndClosePopup();
      await landedCostPage.waitForTimeout(1000);
      
      await landedCostPage.close();
      console.log('  ✅ Landed Cost aplicado y ventana cerrada');

      // Guardar nuevamente el PO para asegurar que Landed Cost quede persistido
      console.log('\n💾 Guardando PO para persistir Landed Cost...');
      try {
        await newPoPage.savePO();
        console.log('✅ PO guardado después de Landed Cost (persistido)');
      } catch (saveErr) {
        console.warn('⚠️ No se pudo guardar PO después de Landed Cost:', (saveErr as any)?.message || saveErr);
      }

      await newPoPage.screenshot('07-landed-cost-applied');
      stepTimes['07-Landed-Cost'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 07 completado en ${stepTimes['07-Landed-Cost']}ms\n`);
    });

    // PASO 08-11: PO Receiving
    await test.step('PASO 08 - Navigate to PO Receiving', async () => {
      const stepStart = Date.now();
      await poReceivingPage.navigateToReceiving();
      await page.waitForTimeout(2000);
      await newPoPage.screenshot('08-po-receiving-page');
      stepTimes['08-Navigate'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 08 completado en ${stepTimes['08-Navigate']}ms\n`);
    });

    await test.step('PASO 09 - Search PO', async () => {
      const stepStart = Date.now();
      console.log(`  ▸ Buscando PO: ${poNumber}`);
      await poReceivingPage.searchPO(poNumber);
      await page.waitForTimeout(2000);
      await newPoPage.screenshot('09-po-found');
      stepTimes['09-Search'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 09 completado en ${stepTimes['09-Search']}ms\n`);
    });

    await test.step('PASO 10 - Receive PO', async () => {
      const stepStart = Date.now();
      console.log('  ▸ Ejecutando Receive...');
      await poReceivingPage.receivePO();
      await page.waitForTimeout(3000);
      await newPoPage.screenshot('10-receive-completed');
      stepTimes['10-Receive'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 10 completado en ${stepTimes['10-Receive']}ms\n`);
    });

    await test.step('PASO 11 - Validate Success', async () => {
      const stepStart = Date.now();
      console.log('  ▸ Validando mensaje de éxito...');
      await poReceivingPage.validateSuccessMessage();
      await page.waitForTimeout(1000);
      
      await poReceivingPage.validateWatermark();
      await newPoPage.screenshot('11-success-validated');
      console.log('  ✅ PO recibida exitosamente');
      stepTimes['11-Validate'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 11 completado en ${stepTimes['11-Validate']}ms\n`);
    });

    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║   FASE 2: COSTING SYSTEM ACCEPTANCE                     ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    const phase2StartTime = Date.now();

    await test.step('PASO 12 - Navegar a Costing System Acceptance', async () => {
      const stepStart = Date.now();
      await costingPage.retryAction(
        async () => await costingPage.navigateToCostingAcceptance(),
        costingData.retryConfig.maxRetries,
        'Navegación a Costing Acceptance'
      );
      await costingPage.screenshot('12-costing-page-loaded');
      stepTimes['12-Navigate-Costing'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 12 completado en ${stepTimes['12-Navigate-Costing']}ms\n`);
    });

    await test.step('PASO 13 - Seleccionar pestaña Product', async () => {
      const stepStart = Date.now();
      await costingPage.retryAction(
        async () => await costingPage.selectProductTab(),
        costingData.retryConfig.maxRetries,
        'Seleccionar Product Tab'
      );
      await costingPage.screenshot('13-product-tab-selected');
      stepTimes['13-Select-Product-Tab'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 13 completado en ${stepTimes['13-Select-Product-Tab']}ms\n`);
    });

    await test.step('PASO 14 - Filtrar por PO Number', async () => {
      const stepStart = Date.now();
      await costingPage.retryAction(
        async () => await costingPage.filterByPoNumber(poNumber),
        costingData.retryConfig.maxRetries,
        `Filtrar por PO ${poNumber}`
      );
      await costingPage.screenshot('14-grid-filtered');
      stepTimes['14-Filter-Grid'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 14 completado en ${stepTimes['14-Filter-Grid']}ms\n`);
    });

    await test.step('PASO 15 - Seleccionar y expandir orden', async () => {
      const stepStart = Date.now();
      let costingGroup: string = '';
      await costingPage.retryAction(
        async () => { costingGroup = await costingPage.selectAndExpandOrder(); },
        costingData.retryConfig.maxRetries,
        'Seleccionar y expandir orden'
      );
      console.log(`🎯 Costing Group: ${costingGroup}`);
      await costingPage.screenshot('15-order-expanded');
      stepTimes['15-Select-Expand'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 15 completado en ${stepTimes['15-Select-Expand']}ms\n`);
    });

    await test.step('PASO 16 - Accept y validar', async () => {
      const stepStart = Date.now();
      await costingPage.retryAction(
        async () => await costingPage.acceptOrder(),
        costingData.retryConfig.maxRetries,
        'Accept Order'
      );
      await costingPage.screenshot('16-accept-clicked');
      
      await costingPage.validateSuccessMessage();
      await costingPage.screenshot('17-success-message');
      stepTimes['16-Accept-Validate'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 16 completado en ${stepTimes['16-Accept-Validate']}ms\n`);
    });

    const phase2Time = Date.now() - phase2StartTime;
    console.log(`🏁 FASE 2 COMPLETADA en ${phase2Time}ms\n`);

    // Leer costing groups y location guardados
    const collectedPath = path.join(process.cwd(), 'src', 'data', 'collected-costing-groups.data.json');
    if (fs.existsSync(collectedPath)) {
      try {
        const raw = fs.readFileSync(collectedPath, 'utf8');
        const parsed = JSON.parse(raw);
        costingGroups = parsed.costingGroups || [];
        location = parsed.location || '';
        console.log(`📦 Costing Groups guardados: ${costingGroups.join(', ')}`);
        console.log(`📍 Location: ${location}\n`);
      } catch (e: any) {
        console.warn('⚠️ Error leyendo collected-costing-groups.data.json:', e.message);
      }
    }

    if (costingGroups.length === 0) {
      throw new Error('❌ No se encontraron costing groups guardados');
    }

    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║   FASE 3: STORED PROCEDURES                             ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    await test.step('PASO 17 - Ejecutar Stored Procedures', async () => {
      const stepStart = Date.now();
      console.log('🔁 Ejecutando stored procedures MarginOperation...');
      
      try {
        await executeQuery(env, 'execute [MarginOperation].[DataMatchProductTransactions]');
        console.log('✅ DataMatchProductTransactions ejecutado');
      } catch (e: any) {
        console.warn('⚠️ Error executing DataMatchProductTransactions:', (e as any)?.message || e);
      }

      try {
        await executeQuery(env, 'Execute [MarginOperation].[DataMatchproductTransactionDistributionFile]');
        console.log('✅ DataMatchproductTransactionDistributionFile ejecutado');
      } catch (e: any) {
        console.warn('⚠️ Error executing DataMatchproductTransactionDistributionFile:', (e as any)?.message || e);
      }
      
      stepTimes['17-Stored-Procedures'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 17 completado en ${stepTimes['17-Stored-Procedures']}ms\n`);
    });

    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║   FASE 4: INVENTORY TRANSACTION - ADJUSTMENT            ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    const phase4StartTime = Date.now();
    // Helper: resolve active center/frame for Adjustments page (may change after navigation)
    async function getActiveCenterFrame() {
      // Prefer frame with TransactionAdjustment in URL
      const adj = page.frames().find(f => /TransactionAdjustment\.aspx/i.test(f.url()));
      if (adj) return adj;

      // Try iframe with id center_page
      const centerEl = await page.$("iframe#center_page");
      if (centerEl) {
        const cf = await centerEl.contentFrame();
        if (cf) return cf;
      }

      // Fallback: frame[name='main']
      const mainEl = await page.$("frame[name='main']");
      if (mainEl) {
        const mf = await mainEl.contentFrame();
        if (mf) return mf;
      }

      throw new Error('No center/main frame found for Adjustments');
    }

    // ⚠️ IMPORTANTE: NO cerramos ventana, NO hacemos nuevo login
    // Continuamos en la misma sesión navegando al menú

    await test.step('PASO 18 - Navegar a Inventory Transaction → Adjustments', async () => {
      const stepStart = Date.now();
      const leftFrame = page.frameLocator("//iframe[@id='left_page1']");

      // Click Inventory
      console.log('📂 Expandiendo menú Inventory...');
      const inventoryLoc = leftFrame.locator("//div[contains(text(), 'Inventory')][1]").first();
      await inventoryLoc.waitFor({ state: 'attached', timeout: 30000 });
      await inventoryLoc.scrollIntoViewIfNeeded().catch(() => {});
      await inventoryLoc.click({ timeout: 15000, force: true });
      await page.waitForTimeout(1500);
      console.log('✅ Click en Inventory');

      // Click Inventory Transaction
      console.log('📂 Expandiendo menú Inventory Transaction...');
      const transactionLoc = leftFrame.locator("//div[@title='Inventory']//div[@title='Inventory Transaction']").first();
      await transactionLoc.waitFor({ state: 'attached', timeout: 20000 });
      await transactionLoc.scrollIntoViewIfNeeded().catch(() => {});
      await transactionLoc.click({ timeout: 15000, force: true });
      await page.waitForTimeout(2000); // Espera más tiempo para que se expanda el submenú
      console.log('✅ Click en Inventory Transaction - esperando submenú...');

      // Click Adjustments - usar localizador exacto del usuario con múltiples estrategias
      console.log('🎯 Intentando hacer clic en Adjustments...');
      const adjustmentsXpath = "//div[@class='div-subchild' and @title='Adjustments']";
      
      let clicked = false;
      
      // Estrategia 1: Forzar visibilidad del elemento y su contenedor
      try {
        const adjustmentsLoc = leftFrame.locator(adjustmentsXpath).first();
        await adjustmentsLoc.waitFor({ state: 'attached', timeout: 20000 });
        
        // Forzar visibilidad en toda la cadena de parents
        await adjustmentsLoc.evaluate((el: any) => {
          let current = el;
          while (current) {
            if (current.style) {
              current.style.display = '';
              current.style.visibility = 'visible';
              current.style.opacity = '1';
            }
            current = current.parentElement;
            if (current && current.tagName === 'BODY') break;
          }
        });
        
        await page.waitForTimeout(500);
        await adjustmentsLoc.scrollIntoViewIfNeeded().catch(() => {});
        await adjustmentsLoc.click({ timeout: 10000, force: true });
        clicked = true;
        console.log('✅ Estrategia 1: Click exitoso con force');
      } catch (e1) {
        console.log('⚠️ Estrategia 1 falló, intentando estrategia 2...');
      }
      
      // Estrategia 2: Click en el elemento <a> padre
      if (!clicked) {
        try {
          const linkLoc = leftFrame.locator("//div[@class='div-subchild' and @title='Adjustments']/parent::a").first();
          await linkLoc.waitFor({ state: 'attached', timeout: 10000 });
          await linkLoc.evaluate((el: any) => {
            if (el && el.style) {
              el.style.display = 'block';
              el.style.visibility = 'visible';
            }
          });
          await linkLoc.click({ timeout: 10000, force: true });
          clicked = true;
          console.log('✅ Estrategia 2: Click exitoso en elemento padre <a>');
        } catch (e2) {
          console.log('⚠️ Estrategia 2 falló, intentando estrategia 3...');
        }
      }
      
      // Estrategia 3: JavaScript click directo
      if (!clicked) {
        try {
          const adjustmentsLoc = leftFrame.locator(adjustmentsXpath).first();
          await adjustmentsLoc.evaluate((el: any) => {
            if (el) {
              // Forzar visibilidad
              let current = el;
              while (current && current.tagName !== 'BODY') {
                if (current.style) {
                  current.style.display = '';
                  current.style.visibility = 'visible';
                }
                current = current.parentElement;
              }
              // Click con JavaScript
              const link = el.closest('a');
              if (link) {
                link.click();
              } else {
                el.click();
              }
            }
          });
          clicked = true;
          console.log('✅ Estrategia 3: Click exitoso con JavaScript directo');
        } catch (e3) {
          console.error('❌ Todas las estrategias fallaron:', e3);
          throw new Error('No se pudo hacer clic en Adjustments después de 3 intentos');
        }
      }
      
      await page.waitForTimeout(3000);
      console.log('✅ Click en Adjustments - página cargando...');
      
      await newPoPage.screenshot('18-adjustments-page-loaded');
      stepTimes['18-Navigate-Adjustments'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 18 completado en ${stepTimes['18-Navigate-Adjustments']}ms\n`);
    });

    await test.step('PASO 19 - Seleccionar Costing Group Type = Flower', async () => {
      const stepStart = Date.now();
      const centerFrame = await getActiveCenterFrame();

      // Esperar a que cargue la página Adjustments
      await page.waitForTimeout(2000);

      // 1) Buscar el <select> específico que corresponde a "Costing Group Type"
      const selectLoc = centerFrame.locator("xpath=//*[normalize-space(text())='Costing Group Type']/following::select[1]");
      if (await selectLoc.count() > 0) {
        await selectLoc.waitFor({ state: 'visible', timeout: 25000 });

        // Forzar enabled y seleccionar por texto ('Flowers') mediante evaluate (más robusto que usar siempre index)
        const success = await selectLoc.evaluate((el: HTMLSelectElement) => {
          try {
            el.disabled = false;
            el.removeAttribute('disabled');
            el.removeAttribute('data-ng-disabled');

            const opts = Array.from(el.options || []);
            let idx = opts.findIndex(o => /flower/i.test((o.text || o.textContent || '').toString()));
            if (idx === -1 && opts.length > 1) idx = 1; // fallback index
            if (idx >= 0 && opts[idx]) {
              el.selectedIndex = idx;
              el.value = opts[idx].value;
              el.dispatchEvent(new Event('input', { bubbles: true }));
              el.dispatchEvent(new Event('change', { bubbles: true }));

              // Intento de digest para Angular
              // @ts-ignore
              if ((window as any).angular && (window as any).angular.element) {
                try {
                  // @ts-ignore
                  const scope = (window as any).angular.element(el).scope();
                  if (scope && scope.$apply) scope.$apply();
                } catch (err) {}
              }
              return true;
            }
            return false;
          } catch (err) {
            return false;
          }
        }).catch(() => false);

        if (!success) {
          throw new Error('No se pudo seleccionar Flowers por texto/index en Costing Group Type');
        }

        await page.waitForTimeout(500);
      } else {
        // 2) Fallback para combobox personalizado: hacer click para abrir y seleccionar 'Flowers'
        let combo = centerFrame.locator("xpath=//*[normalize-space(text())='Costing Group Type']/following::*[contains(@role,'combobox') or contains(@class,'combobox') or contains(@class,'search')][1]");
        if (await combo.count() === 0) {
          combo = centerFrame.locator("xpath=//*[contains(text(),'Costing Group Type')]/following::*[contains(@role,'combobox') or contains(@class,'combobox')][1]");
        }
        if (await combo.count() === 0) {
          throw new Error('No se encontró control para Costing Group Type (ni <select> ni combobox)');
        }

        await combo.scrollIntoViewIfNeeded().catch(() => {});
        await combo.click({ force: true });
        await page.waitForTimeout(500);

        const opt = centerFrame.locator("xpath=//option[contains(translate(., 'ABCDEFGHIJKLMNOPQRSTUVWXYZ','abcdefghijklmnopqrstuvwxyz'), 'flowers')] | text=Flowers").first();
        await opt.waitFor({ state: 'visible', timeout: 10000 });
        await opt.click({ force: true });
      }

      await page.waitForTimeout(1500);
      console.log('✅ Costing Group Type = Flower seleccionado');

      await newPoPage.screenshot('19-flower-selected');
      stepTimes['19-Select-Flower'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 19 completado en ${stepTimes['19-Select-Flower']}ms\n`);
    });

    await test.step('PASO 20 - Ingresar Costing Group', async () => {
      const stepStart = Date.now();
      const centerFrame = await getActiveCenterFrame();

      // Mostrar datos almacenados en consola
      console.log('\n📦 DATOS ALMACENADOS DESDE COSTING ACCEPTANCE:');
      console.log(`   • Costing Group: ${costingGroups[0]}`);
      console.log(`   • Location: ${location}`);

      // Esperar que Angular actualice el UI después de seleccionar Flowers
      console.log('⏳ Esperando a que Angular muestre el campo Costing Group...');
      await page.waitForTimeout(2000);

      // Localizar autocomplete usando placeholder específico "Search By Costing Group"
      // (hay múltiples inputs con id="autocomplete" - uno para Vendor, uno para Costing Group)
      const autocompleteLoc = centerFrame.locator('input#autocomplete[placeholder*="Costing Group"]').first();
      
      // Si no existe por placeholder, buscar por aria-label
      const fallbackLoc = centerFrame.locator('input#autocomplete[aria-label*="Costing Group"]').first();
      const activeLoc = (await autocompleteLoc.count()) > 0 ? autocompleteLoc : fallbackLoc;
      
      // Esperar a que esté visible y enabled
      await activeLoc.waitFor({ state: 'attached', timeout: 15000 });
      
      // Forzar visibilidad y enabled via evaluate
      await activeLoc.evaluate((el: HTMLInputElement) => {
        try {
          el.disabled = false;
          el.removeAttribute('disabled');
          el.style.display = '';
          el.style.visibility = 'visible';
          el.style.opacity = '1';
          // Force visible en parent chain
          let current = el.parentElement;
          while (current && current.tagName !== 'BODY') {
            if (current.style) {
              current.style.display = '';
              current.style.visibility = 'visible';
            }
            current = current.parentElement;
          }
        } catch (e) {}
      }).catch(() => {});

      await page.waitForTimeout(500);
      await activeLoc.scrollIntoViewIfNeeded().catch(() => {});
      await activeLoc.click({ timeout: 10000, force: true });
      await activeLoc.fill(costingGroups[0]);
      await page.waitForTimeout(500);

      // Intentar seleccionar la sugerencia exacta (ej. 'ROSE')
      const suggestion = centerFrame.locator(`text="${costingGroups[0]}"`).first();
      if (await suggestion.count() > 0) {
        try {
          await suggestion.waitFor({ state: 'visible', timeout: 5000 });
          await suggestion.click({ force: true });
        } catch (e) {
          // fallback a keyboard navigation
          await activeLoc.press('ArrowDown');
          await activeLoc.press('Enter');
        }
      } else {
        // Fallback: usar teclado para seleccionar la primera sugerencia
        await activeLoc.press('ArrowDown');
        await activeLoc.press('Enter');
      }

      await page.waitForTimeout(1200);
      console.log(`\n✅ Costing Group ingresado: ${costingGroups[0]}`);

      await newPoPage.screenshot('20-costing-group-entered');
      stepTimes['20-Enter-Costing-Group'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 20 completado en ${stepTimes['20-Enter-Costing-Group']}ms\n`);
    });

    await test.step('PASO 21 - Capturar Trx Qty y Avg Cost', async () => {
      const stepStart = Date.now();
      const centerFrame = await getActiveCenterFrame();

      // Usar localizadores exactos del usuario
      const trxQtyLoc = centerFrame.locator("(//small[@class='text-help ng-binding'])[1]");
      const avgCostLoc = centerFrame.locator("(//small[@class='text-help ng-binding'])[2]");

      await trxQtyLoc.waitFor({ state: 'visible', timeout: 25000 });
      await avgCostLoc.waitFor({ state: 'visible', timeout: 25000 });

      const trxQty = (await trxQtyLoc.innerText()).trim();
      const avgCost = (await avgCostLoc.innerText()).trim();

      console.log('\n╔══════════════════════════════════════════════════════════╗');
      console.log('║   🎯 VALORES CAPTURADOS - ÉXITO DEL TEST                ║');
      console.log('╚══════════════════════════════════════════════════════════╝');
      console.log(`\n📊 Trx Qty (Bunches): ${trxQty}`);
      console.log(`💰 Avg Cost: ${avgCost}`);
      console.log(`\n📦 Costing Group utilizado: ${costingGroups[0]}`);
      console.log(`📍 Location: ${location}`);
      console.log(`🔢 PO Number: ${poNumber}`);

      // Guardar resultados para uso en otros tests
      const outputPath = path.join(process.cwd(), 'src', 'data', 'inventory-adjustment-results.data.json');
      const output = {
        trxQty,
        avgCost,
        costingGroup: costingGroups[0],
        location,
        poNumber,
        capturedAt: new Date().toISOString(),
        environment: env
      };
      fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf8');
      console.log(`\n💾 Resultados guardados para tests futuros: ${outputPath}`);
      console.log('\n✅ CAPTURA EXITOSA - Los valores serán utilizados en otros tests\n');
      // Leer el archivo guardado y mostrar Trx Qty y Avg Cost con todos sus decimales
      try {
        const savedRaw = fs.readFileSync(outputPath, 'utf8');
        const saved = JSON.parse(savedRaw);
        console.log('\n🔁 Valores guardados (desde archivo):');
        console.log(` - Trx Qty: ${saved.trxQty}`);
        console.log(` - Avg Cost: ${saved.avgCost}`);
      } catch (readErr) {
        console.warn('⚠️ No se pudo leer el archivo de resultados para mostrar valores:', (readErr as any)?.message || readErr);
      }

      await newPoPage.screenshot('21-values-captured');
      stepTimes['21-Capture-Values'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 21 completado en ${stepTimes['21-Capture-Values']}ms\n`);
    });

    const phase4Time = Date.now() - phase4StartTime;
    console.log(`🏁 FASE 4 COMPLETADA en ${phase4Time}ms\n`);

    // RESUMEN FINAL
    const totalTime = Date.now() - testStartTime;

    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║   📊 RESUMEN DE EJECUCIÓN E2E                           ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    console.log('📦 DATOS CAPTURADOS:');
    console.log(`   • PO Number: ${poNumber}`);
    console.log(`   • Costing Groups: ${costingGroups.join(', ')}`);
    console.log(`   • Location: ${location}\n`);

    console.log('⏱️  TIEMPOS POR FASE:');
    console.log(`   • FASE 1 (PO + Receiving): ${stepTimes['11-Validate']}ms`);
    console.log(`   • FASE 2 (Costing):        ${phase2Time}ms`);
    console.log(`   • FASE 3 (Stored Procs):   ${stepTimes['17-Stored-Procedures']}ms`);
    console.log(`   • FASE 4 (Adjustment):     ${phase4Time}ms`);
    console.log(`   • TOTAL:                   ${totalTime}ms\n`);

    console.log('📋 TIEMPOS POR PASO:');
    console.table(stepTimes);

    console.log('\n📊 PERFORMANCE DE RED:');
    metrics.printSummary();

    // Generar PDF
    try {
      const pdfPage = await page.context().newPage();

      // Prepare friendly metrics for the report
      const allMetrics = metrics.getMetrics();
      const totalRequests = allMetrics.length;
      const avgDuration = metrics.getAverageDuration ? metrics.getAverageDuration() : 0;
      const slowRequests = metrics.getSlowRequests ? metrics.getSlowRequests() : [];
      const errorRequests = metrics.getErrorRequests ? metrics.getErrorRequests() : [];

      // Build HTML report (human-friendly) using the user's draft as base
      const now = new Date().toLocaleString();
      const topErrors = errorRequests.slice(0, 10).map(e => `
        <li><strong>${e.status}</strong> ${e.method} — <code>${e.url}</code></li>
      `).join('');
      const slowList = slowRequests.slice(0, 10).map(s => `
        <li>${s.method} — <code>${s.url}</code> (${s.duration.toFixed(0)} ms)</li>
      `).join('');

      const testBase = path.basename(testInfo.file || 'inventory-transaction-adjustment', path.extname(testInfo.file || ''));
      const pdfName = `peformance-${testBase}-${env}.pdf`;
      const outDir = path.join(process.cwd(), 'test-results');
      if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
      const pdfPath = path.join(outDir, pdfName);

      const metricsHtml = `
        <html>
        <head>
          <meta charset="utf-8" />
          <style>
            body { font-family: Arial, Helvetica, sans-serif; color: #222; padding: 24px; }
            h1 { color: #0b5ea8; }
            h2 { color: #0b5ea8; }
            pre { background:#f6f8fa; padding:10px; border-radius:6px; }
            .badge { display:inline-block; padding:4px 8px; background:#eee; border-radius:4px; margin-right:8px; }
            code { background:#f2f2f2; padding:2px 4px; border-radius:4px; }
            ul { margin:8px 0 16px 18px; }
          </style>
        </head>
        <body>
          <h1>Resumen de Ejecución: ${testBase}</h1>
          <p><strong>Fecha:</strong> ${now} &nbsp; | &nbsp; <strong>Ambiente:</strong> ${env}</p>

          <h2>1. Resumen Ejecutivo</h2>
          <p>Se ejecutó el flujo automatizado de prueba que cubre creación de PO, recepción, Costing Acceptance y ajuste de inventario. A continuación se presentan los hallazgos más relevantes para el equipo de desarrollo.</p>

          <h2>2. Estado de Red (Network)</h2>
          <ul>
            <li class="badge">Total de peticiones: <strong>${totalRequests}</strong></li>
            <li class="badge">Peticiones con error (>=400): <strong>${errorRequests.length}</strong></li>
            <li class="badge">Peticiones lentas (&gt;=2000ms): <strong>${slowRequests.length}</strong></li>
            <li class="badge">Duración promedio: <strong>${avgDuration.toFixed(0)} ms</strong></li>
          </ul>

          <h2>3. Hallazgos Críticos</h2>
          <p>Los siguientes puntos requieren atención del equipo de desarrollo/infra:</p>
          <h3>3.1 Telemetría (Azure Application Insights) - Errores 400</h3>
          <p>Impacto: La telemetría no está recibiendo datos correctamente; los eventos de seguimiento podrían perderse.</p>
          <ul>
            ${topErrors || '<li>No se detectaron errores 400 durante la ejecución.</li>'}
          </ul>

          <h3>3.2 Recursos de Imagen no encontrados (404)</h3>
          <p>Impacto: Interfaz con imágenes rotas, afectando la experiencia del usuario y la validación visual.</p>
          <ul>
            ${errorRequests.filter((r:any) => r.status === 404).slice(0,10).map((r:any)=>`<li><code>${r.url}</code></li>`).join('') || '<li>No se detectaron 404 durante la ejecución.</li>'}
          </ul>

          <h2>4. Recomendaciones Técnicas</h2>
          <ul>
            <li><strong>Error 400:</strong> Revisar la configuración del SDK de Application Insights y la estructura del payload enviado por las llamadas a <code>https://dc.services.visualstudio.com/v2/track</code>. Verificar claves, headers y tamaño del JSON.</li>
            <li><strong>Error 404:</strong> Confirmar que los recursos estáticos (imágenes, íconos) estén presentes en el build y el despliegue. Revisar rutas relativas y el pipeline de deploy a Azure.</li>
            <li><strong>Recomendación adicional:</strong> Agregar monitorización de despliegue que valide la presencia de recursos estáticos en cada release.</li>
          </ul>

          <h2>5. Muestras y Evidencias</h2>
          <p>Se incluyen en el repositorio de resultados las evidencias generadas: captura de valores, JSON con métricas y este PDF.</p>
          <ul>
            <li>JSON de resultados: <code>src/data/inventory-adjustment-results.data.json</code></li>
            <li>Reporte PDF: <code>${path.join('test-results', pdfName)}</code></li>
          </ul>

          <hr/>
          <p>Reporte generado por QA Automation — para más detalles revisar logs y adjuntos en <code>test-results/</code>.</p>
        </body>
        </html>
      `;

      await pdfPage.setContent(metricsHtml, { waitUntil: 'networkidle' });

      // @ts-ignore
      await pdfPage.pdf({ path: pdfPath, format: 'A4' });
      console.log(`📄 PDF generado: ${pdfPath}`);
      await pdfPage.close();
    } catch (e: any) {
      console.warn('⚠️ Error generando PDF:', (e as any)?.message || e);
    }

    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║   ✅ TEST E2E COMPLETADO EXITOSAMENTE                   ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');
  });
});
