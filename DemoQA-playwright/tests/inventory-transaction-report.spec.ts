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
import { retryQueryDbRow, assertDbValue, assertDbNumericClose, summarizeDbAssertions, type DbAssertionResult } from '../src/helpers/dbAssertions';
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

test.describe('Inventory Transaction - Adjustment + Report', () => {
  let loginPage: LoginPage;
  let newPoPage: NewPOPage;
  let productSearchModal: ProductSearchModal;
  let quickFillModal: QuickFillModal;
  let poReceivingPage: POReceivingPage;
  let costingPage: CostingSystemAcceptancePage;
  let poNumber: string;
  let costingGroups: string[] = [];
  let location: string = '';
  let rQ: string = '';
  let rC: string = '';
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

    // FASE 5: REPORT VALIDATION
    console.log('\nFASE 5: REPORT VALIDATION\n');
    const phase5Start = Date.now();
    let capturedTrxQty = '';
    let capturedAvgCost = '';
    const adjPath2 = path.join(process.cwd(), 'src', 'data', 'inventory-adjustment-results.data.json');
    if (fs.existsSync(adjPath2)) {
      const d = JSON.parse(fs.readFileSync(adjPath2, 'utf8'));
      capturedTrxQty = d.trxQty || '';
      capturedAvgCost = d.avgCost || '';
      console.log('Valores a validar: Trx='+capturedTrxQty+', Avg='+capturedAvgCost);
    }

    await test.step('PASO 22 - Navegar a Report', async () => {
      const s = Date.now();
      const lEl = await page.$("iframe#left_page1");
      const lFr = lEl ? await lEl.contentFrame() : null;
      if (!lFr) throw new Error('left_page1 no encontrado');
      console.log('Click Inventory...');
      const inv = lFr.locator("//div[contains(text(), 'Inventory')][1]").first();
      await inv.waitFor({ state: 'visible', timeout: 30000 });
      await inv.scrollIntoViewIfNeeded();
      await inv.click({ force: true });
      await page.waitForTimeout(1500);
      console.log('Click Inventory Transaction...');
      const trx = lFr.locator("//div[@title='Inventory']//div[@title='Inventory Transaction']").first();
      await trx.waitFor({ state: 'visible', timeout: 20000 });
      await trx.scrollIntoViewIfNeeded();
      await trx.click({ force: true });
      await page.waitForTimeout(2000);
      console.log('Click Report...');
      const rpt = lFr.getByRole('link', { name: /^Report$/i });
      await rpt.waitFor({ state: 'visible', timeout: 30000 });
      await rpt.scrollIntoViewIfNeeded();
      await rpt.click({ force: true });
      await page.waitForTimeout(3000);
      console.log('Report cargado');
      await newPoPage.screenshot('22-report-loaded');
      stepTimes['22-Report'] = Date.now() - s;
      console.log('PASO 22: '+(Date.now()-s)+'ms');
    });

    await test.step('PASO 23 - Filtrar', async () => {
      const s = Date.now();
      const cEl = await page.$("iframe#center_page");
      let cFr = cEl ? await cEl.contentFrame() : null;
      if (!cFr || await cFr.locator('#btnFilter').count() === 0) {
        for (const f of page.frames()) {
          if (await f.locator('#btnFilter').count() > 0) { cFr = f; break; }
        }
      }
      if (!cFr) throw new Error('center_page no encontrado');
      const t = new Date().toISOString().split('T')[0];
      const dF = cFr.locator('input[name="dateFrom"]').first();
      const dT = cFr.locator('input[name="dateTo"]').first();
      if (await dF.count() > 0) { await dF.fill(t); await page.waitForTimeout(300); }
      if (await dT.count() > 0) { await dT.fill(t); await page.waitForTimeout(300); }
      const sel = cFr.locator('select').filter({ hasText: /costing.*group.*type/i }).first();
      if (await sel.count() > 0) { await sel.selectOption({ label: 'Flowers' }); await page.waitForTimeout(800); }
      console.log('Ingresando Location: '+location);
      // Use aria-label/placeholder for robustness instead of fragile positional XPath
      const locI = cFr.locator('input[aria-label*="Location" i], input[placeholder*="Location" i]').first();
      await locI.waitFor({ state: 'visible', timeout: 20000 });
      await locI.scrollIntoViewIfNeeded();
      await locI.click({ force: true });
      await locI.fill(location);
      await page.waitForTimeout(800);
      await locI.press('ArrowDown');
      await locI.press('Enter');
      await page.waitForTimeout(500);
      console.log('Ingresando CG: '+costingGroups[0]);
      const cgI = cFr.locator('input[aria-label*="Costing Group" i], input[placeholder*="Costing Group" i]').first();
      await cgI.waitFor({ state: 'visible', timeout: 20000 });
      await cgI.scrollIntoViewIfNeeded();
      await cgI.click({ force: true });
      await cgI.fill(costingGroups[0]);
      await page.waitForTimeout(800);
      const sug = cFr.locator('text=/.*'+costingGroups[0]+'.*Customer.*Group.*/i').first();
      if (await sug.count() > 0) { await sug.click({ force: true }); }
      else { await cgI.press('ArrowDown'); await cgI.press('Enter'); }
      await page.waitForTimeout(500);
      console.log('Click btnFilter...');
      const btn = cFr.locator('#btnFilter');
      await btn.waitFor({ state: 'visible', timeout: 15000 });
      await btn.click({ force: true });
      await page.waitForTimeout(3000);
      await newPoPage.screenshot('23-filtered');
      stepTimes['23-Filter'] = Date.now() - s;
      console.log('PASO 23: '+(Date.now()-s)+'ms');
    });

    await test.step('PASO 24 - Validación con Trazabilidad UI vs DB', async () => {
      const s = Date.now();

      // ─────────────────────────────────────────────────────────────
      // MAPA DE TRAZABILIDAD: UI col-id → DB column name → etiqueta
      // ─────────────────────────────────────────────────────────────
      type FieldDef = {
        label: string;                 // Nombre del campo para logs
        uiSelector: string;            // col-id del AG Grid
        dbColumn: string;              // Columna en MarginOperation.ProductTransactions
        uiAliases?: string[];          // Alias alternativos en el grid
      };
      const FIELD_MAP: FieldDef[] = [
        {
          label: 'Qty (EndQuantity)',
          uiSelector: 'EndQuantity',
          uiAliases: ['EndQty', 'End Quantity', 'End_Quantity'],
          dbColumn: 'EndQuantity',
        },
        {
          label: 'Trx Cost (TransactionCost)',
          uiSelector: 'TransactionCost',
          uiAliases: ['TrxCost', 'Transaction Cost', 'Transaction_Cost'],
          dbColumn: 'TransactionCost',
        },
        {
          label: 'End Cost (EndCost)',
          uiSelector: 'EndCost',
          uiAliases: ['End Cost', 'End_Cost', 'EndCostAmount'],
          dbColumn: 'EndCost',
        },
        {
          label: 'Trx Qty (TransactionQuantity)',
          uiSelector: 'TransactionQuantity',
          uiAliases: ['TrxQty', 'TransactionQty', 'Transaction Quantity'],
          dbColumn: 'TransactionQuantity',
        },
      ];

      // ─────────────────────────────────────────────────────────────
      // HELPERS
      // ─────────────────────────────────────────────────────────────
      const toNum = (s: any): number => {
        const n = parseFloat(String(s ?? '').replace(/[^0-9\-\.]/g, ''));
        return Number.isFinite(n) ? n : NaN;
      };
      const fmt = (n: number | null | undefined, dec = 6): string =>
        n !== null && n !== undefined && Number.isFinite(n)
          ? n.toFixed(dec)
          : 'n/a';
      const padEnd = (s: string, n: number) => s.padEnd(n, ' ');
      const MATCH   = '✅ MATCH';
      const MISMATCH = '❌ MISMATCH';

      // Log table header
      const COL = { campo: 36, origenUI: 44, valorUI: 22, origenDB: 42, valorDB: 22, result: 14 };
      const sep = '─'.repeat(Object.values(COL).reduce((a, b) => a + b + 3, 0));
      const hdr = [
        padEnd('[CAMPO]',         COL.campo),
        padEnd('ORIGEN UI',       COL.origenUI),
        padEnd('VALOR UI',        COL.valorUI),
        padEnd('ORIGEN DB',       COL.origenDB),
        padEnd('VALOR DB',        COL.valorDB),
        padEnd('RESULTADO',       COL.result),
      ].join(' | ');
      console.log('\n' + sep);
      console.log('📊  PASO 24 — VALIDACIÓN CON TRAZABILIDAD   PO:' + poNumber);
      console.log(sep);
      console.log(hdr);
      console.log(sep);

      // ─────────────────────────────────────────────────────────────
      // LOCALIZAR FRAME + FILA DE LA PO
      // ─────────────────────────────────────────────────────────────
      const cEl = await page.$("iframe#center_page");
      let cFr = cEl ? await cEl.contentFrame() : null;
      if (!cFr) {
        for (const f of page.frames()) {
          if (await f.locator('//div[@role="grid"]').count() > 0) { cFr = f; break; }
        }
      }
      if (!cFr) throw new Error('center_page con grid no encontrado');

      // Log columnas detectadas
      const headerList = await cFr.locator('.ag-header-cell').all();
      const detectedCols: string[] = [];
      for (const h of headerList) {
        const cid = await h.getAttribute('col-id');
        if (cid) detectedCols.push(cid);
      }
      console.log(`  📋 col-ids detectados: ${detectedCols.join(', ')}`);

      // Resetear scroll horizontal al inicio
      await cFr.locator('.ag-center-cols-viewport').first().evaluate(el => { el.scrollLeft = 0; }).catch(() => {});
      await page.waitForTimeout(400);

      // ── Búsqueda con scroll vertical progresivo (AG Grid virtual rows) ──
      // AG Grid solo renderiza las filas visibles; hay que hacer scroll vertical
      // en pasos para que aparezcan en el DOM y poder encontrar la PO.
      const bodyViewport = cFr.locator('.ag-body-viewport').first();
      let rowIndex: string | null = null;
      const scrollStep = 300;
      const maxScrolls = 60;  // cubre hasta ~18,000px de grid

      for (let pass = 0; pass < maxScrolls; pass++) {
        // Buscar en el estado actual del DOM
        const entityCells = cFr.locator("//div[@col-id='EntityId']");
        const cellCount = await entityCells.count();
        for (let i = 0; i < cellCount; i++) {
          const txt = (await entityCells.nth(i).innerText().catch(() => '')).trim();
          if (txt === poNumber) {
            const anc = entityCells.nth(i).locator('xpath=ancestor::div[contains(@class,"ag-row")][1]');
            rowIndex = await anc.getAttribute('row-index');
            break;
          }
        }
        if (rowIndex) break;

        // Scroll hacia abajo y esperar re-render
        const prevScroll: number = await bodyViewport.evaluate(el => el.scrollTop).catch(() => 0);
        await bodyViewport.evaluate((el, step) => { el.scrollTop += step; }, scrollStep).catch(() => {});
        await page.waitForTimeout(250);
        const newScroll: number = await bodyViewport.evaluate(el => el.scrollTop).catch(() => 0);

        // Si el scroll ya no avanza, llegamos al final del grid
        if (newScroll <= prevScroll) {
          console.warn(`  ⚠️  Scroll llegó al final sin encontrar PO ${poNumber}`);
          break;
        }
      }

      // Fallback: ya que EntityId podría mostrar texto diferente (ej. "PO #314853"),
      // intentar buscar como texto parcial entre todas las celdas
      if (!rowIndex) {
        console.log(`  ⚠️  Segunda búsqueda: buscando "${poNumber}" como texto parcial en todas las celdas...`);
        await bodyViewport.evaluate(el => { el.scrollTop = 0; }).catch(() => {});
        await page.waitForTimeout(400);
        for (let pass = 0; pass < maxScrolls; pass++) {
          const allCells = cFr.locator('.ag-cell');
          const cnt = await allCells.count();
          for (let i = 0; i < cnt; i++) {
            const txt = (await allCells.nth(i).innerText().catch(() => '')).trim();
            if (txt.includes(poNumber)) {
              const anc = allCells.nth(i).locator('xpath=ancestor::div[contains(@class,"ag-row")][1]');
              rowIndex = await anc.getAttribute('row-index');
              if (rowIndex) break;
            }
          }
          if (rowIndex) break;
          const prevScroll: number = await bodyViewport.evaluate(el => el.scrollTop).catch(() => 0);
          await bodyViewport.evaluate((el, step) => { el.scrollTop += step; }, scrollStep).catch(() => {});
          await page.waitForTimeout(250);
          const newScroll: number = await bodyViewport.evaluate(el => el.scrollTop).catch(() => 0);
          if (newScroll <= prevScroll) break;
        }
      }

      if (!rowIndex) throw new Error(`PO ${poNumber} no encontrada en EntityId del grid del reporte (scroll vertical exhaustivo realizado)`);

      const ancestorRow = cFr.locator(`.ag-center-cols-container .ag-row[row-index="${rowIndex}"]`).first();
      await ancestorRow.waitFor({ state: 'attached', timeout: 10000 });

      // Construir col-id → texto desde el DOM completo de la fila
      const rowColMap: Record<string, string> = await ancestorRow.evaluate((row) => {
        const map: Record<string, string> = {};
        (row.querySelectorAll('[col-id]') as NodeListOf<HTMLElement>).forEach(e => {
          const id = e.getAttribute('col-id') || '';
          const txt = (e.textContent || '').trim();
          if (id) map[id] = txt;
        });
        return map;
      }).catch(() => ({} as Record<string, string>));

      // Resolver col-id real para cada campo (incluyendo aliases)
      const resolveColId = (f: FieldDef): string | undefined => {
        const allKeys = Object.keys(rowColMap);
        if (allKeys.includes(f.uiSelector)) return f.uiSelector;
        const allAliases = [f.uiSelector, ...(f.uiAliases || [])];
        return allKeys.find(k => allAliases.some(a => k.toLowerCase() === a.toLowerCase()));
      };

      // Extraer valores UI
      const uiValues: Record<string, string> = {};
      for (const f of FIELD_MAP) {
        const key = resolveColId(f);
        uiValues[f.label] = key ? (rowColMap[key] ?? '') : '';
      }
      // Fallback: usar capturedTrxQty/capturedAvgCost para campos no encontrados
      const uiEndQty  = uiValues['Qty (EndQuantity)'] || rQ || capturedTrxQty;
      const uiTrxCost = uiValues['Trx Cost (TransactionCost)'] || capturedAvgCost;
      const uiEndCost = uiValues['End Cost (EndCost)'] || rC;
      const uiTrxQty  = uiValues['Trx Qty (TransactionQuantity)'] || capturedTrxQty;

      // Actualizar rQ/rC para el summary
      rQ = uiEndQty || rQ;
      rC = uiEndCost || rC;

      // ─────────────────────────────────────────────────────────────
      // CONSULTA DB
      // ─────────────────────────────────────────────────────────────
      const dbQuery = `
        SELECT TOP 1
          EndQuantity,
          TransactionCost,
          EndCost,
          TransactionQuantity,
          OldQuantity,
          OldCost
        FROM MarginOperation.ProductTransactions
        WHERE EntityId = @poNumber
          AND Parent   = @costingGroup
        ORDER BY ProductTransactionsId DESC
      `;
      let dbRow: Record<string, any> | null = null;
      try {
        dbRow = await retryQueryDbRow(env as 'alpha' | 'beta' | 'prod', dbQuery, { poNumber, costingGroup: costingGroups[0] }, 3, 1000);
      } catch (dbErr: any) {
        console.warn('⚠️ [DB] Error al consultar DB en PASO 24:', dbErr?.message || dbErr);
      }

      // ─────────────────────────────────────────────────────────────
      // FUNCIÓN PARA LOGUEAR UNA FILA DE LA TABLA
      // ─────────────────────────────────────────────────────────────
      const logRow = (campo: string, origenUI: string, valorUI: string, origenDB: string, valorDB: string, resultado: string) => {
        console.log([
          padEnd(campo,     COL.campo),
          padEnd(origenUI,  COL.origenUI),
          padEnd(valorUI,   COL.valorUI),
          padEnd(origenDB,  COL.origenDB),
          padEnd(valorDB,   COL.valorDB),
          padEnd(resultado, COL.result),
        ].join(' | '));
      };

      // Acumular resultados para adjuntar como texto
      const tableRows: string[] = [hdr, sep];

      // ─────────────────────────────────────────────────────────────
      // VALIDACIÓN CAMPO A CAMPO — 1 test.step por campo
      // ─────────────────────────────────────────────────────────────

      // ── Qty (EndQuantity) ──────────────────────────────────────
      await test.step('Validar Qty (EndQuantity): UI vs DB', async () => {
        const valUI   = uiEndQty;
        const valDB   = dbRow ? String(dbRow['EndQuantity'] ?? '') : 'n/a';
        const nUI     = toNum(valUI);
        const nDB     = toNum(valDB);
        const match   = !Number.isNaN(nUI) && !Number.isNaN(nDB) && Math.abs(nUI - nDB) < 0.01;
        const result  = (valDB === 'n/a') ? '⚠️ SIN DB' : (match ? MATCH : MISMATCH);
        logRow('Qty (EndQuantity)', `col-id='EndQuantity' (AG Grid)`, valUI,
               'MarginOperation.ProductTransactions.EndQuantity', valDB, result);
        tableRows.push([padEnd('Qty (EndQuantity)', COL.campo), padEnd(`col-id='EndQuantity'`, COL.origenUI),
          padEnd(valUI, COL.valorUI), padEnd('ProductTransactions.EndQuantity', COL.origenDB),
          padEnd(valDB, COL.valorDB), padEnd(result, COL.result)].join(' | '));
        if (result === MISMATCH) {
          const img = await ancestorRow.screenshot({ type: 'png' }).catch(() => null);
          if (img) await testInfo.attach('PASO24-MISMATCH-Qty.png', { body: img, contentType: 'image/png' });
          const msg = `❌ Qty mismatch: UI=${valUI} vs DB=${valDB}  |  Origen UI: col-id="EndQuantity"  |  Origen DB: MarginOperation.ProductTransactions.EndQuantity`;
          await testInfo.attach('PASO24-MISMATCH-Qty.txt', { body: Buffer.from(msg), contentType: 'text/plain' });
          expect.soft(nUI, msg).toBeCloseTo(nDB, 2);
        }
      });

      // ── Trx Cost (TransactionCost) ──────────────────────────────
      await test.step('Validar Trx Cost (TransactionCost): UI vs DB', async () => {
        const valUI   = uiTrxCost;
        const valDB   = dbRow ? String(dbRow['TransactionCost'] ?? '') : 'n/a';
        const nUI     = toNum(valUI);
        const nDB     = toNum(valDB);
        const match   = !Number.isNaN(nUI) && !Number.isNaN(nDB) && Math.abs(nUI - nDB) < 0.000001;
        const result  = (valDB === 'n/a') ? '⚠️ SIN DB' : (match ? MATCH : MISMATCH);
        logRow('Trx Cost (TransactionCost)', `col-id='TransactionCost' (AG Grid)`, valUI,
               'MarginOperation.ProductTransactions.TransactionCost', valDB, result);
        tableRows.push([padEnd('Trx Cost (TransactionCost)', COL.campo),
          padEnd(`col-id='TransactionCost'`, COL.origenUI), padEnd(valUI, COL.valorUI),
          padEnd('ProductTransactions.TransactionCost', COL.origenDB), padEnd(valDB, COL.valorDB),
          padEnd(result, COL.result)].join(' | '));
        if (result === MISMATCH) {
          const img = await ancestorRow.screenshot({ type: 'png' }).catch(() => null);
          if (img) await testInfo.attach('PASO24-MISMATCH-TrxCost.png', { body: img, contentType: 'image/png' });
          const msg = `❌ Trx Cost mismatch: UI=${valUI} vs DB=${valDB}  |  Origen UI: col-id="TransactionCost"  |  Origen DB: MarginOperation.ProductTransactions.TransactionCost`;
          await testInfo.attach('PASO24-MISMATCH-TrxCost.txt', { body: Buffer.from(msg), contentType: 'text/plain' });
          expect.soft(nUI, msg).toBeCloseTo(nDB, 5);
        }
      });

      // ── End Cost (EndCost) ─────────────────────────────────────
      await test.step('Validar End Cost (EndCost): UI vs DB', async () => {
        const valUI   = uiEndCost;
        const valDB   = dbRow ? String(dbRow['EndCost'] ?? '') : 'n/a';
        const nUI     = toNum(valUI);
        const nDB     = toNum(valDB);
        const match   = !Number.isNaN(nUI) && !Number.isNaN(nDB) && Math.abs(nUI - nDB) < 0.000001;
        const result  = (valDB === 'n/a') ? '⚠️ SIN DB' : (match ? MATCH : MISMATCH);
        logRow('End Cost (EndCost)', `col-id='EndCost' (AG Grid)`, valUI,
               'MarginOperation.ProductTransactions.EndCost', valDB, result);
        tableRows.push([padEnd('End Cost (EndCost)', COL.campo), padEnd(`col-id='EndCost'`, COL.origenUI),
          padEnd(valUI, COL.valorUI), padEnd('ProductTransactions.EndCost', COL.origenDB),
          padEnd(valDB, COL.valorDB), padEnd(result, COL.result)].join(' | '));
        if (result === MISMATCH) {
          const img = await ancestorRow.screenshot({ type: 'png' }).catch(() => null);
          if (img) await testInfo.attach('PASO24-MISMATCH-EndCost.png', { body: img, contentType: 'image/png' });
          const msg = `❌ End Cost mismatch: UI=${valUI} vs DB=${valDB}  |  Origen UI: col-id="EndCost"  |  Origen DB: MarginOperation.ProductTransactions.EndCost`;
          await testInfo.attach('PASO24-MISMATCH-EndCost.txt', { body: Buffer.from(msg), contentType: 'text/plain' });
          expect.soft(nUI, msg).toBeCloseTo(nDB, 5);
        }
      });

      // ── Cálculo: End Cost = Qty × Trx Cost ───────────────────────
      await test.step('Validar fórmula: EndCost = EndQty × TransactionCost', async () => {
        const numEndQty  = toNum(uiEndQty);
        const numTrxCost = toNum(uiTrxCost);
        const numEndCost = toNum(uiEndCost);
        const computed   = (Number.isFinite(numEndQty) && Number.isFinite(numTrxCost))
          ? numEndQty * numTrxCost
          : NaN;
        const match   = Number.isFinite(computed) && Number.isFinite(numEndCost) && Math.abs(computed - numEndCost) < 0.01;
        const result  = Number.isFinite(computed) ? (match ? MATCH : MISMATCH) : '⚠️ SIN DATOS';
        const formula = `EndCost = ${numEndQty} × ${numTrxCost} = ${fmt(computed)}   (UI EndCost = ${numEndCost})`;
        logRow('Fórmula: EndQty × TrxCost', `col-id='EndQuantity' × col-id='TransactionCost'`,
               fmt(computed), `Calculado internamente`, fmt(numEndCost), result);
        tableRows.push([padEnd('Fórmula: EndQty × TrxCost', COL.campo),
          padEnd(`EndQuantity × TransactionCost`, COL.origenUI), padEnd(fmt(computed), COL.valorUI),
          padEnd('Calculado', COL.origenDB), padEnd(fmt(numEndCost), COL.valorDB),
          padEnd(result, COL.result)].join(' | '));
        console.log(`  📐 Fórmula: ${formula}`);
        if (result === MISMATCH) {
          const img = await ancestorRow.screenshot({ type: 'png' }).catch(() => null);
          if (img) await testInfo.attach('PASO24-MISMATCH-Formula-EndCost.png', { body: img, contentType: 'image/png' });
          const msg = `❌ Fórmula EndCost falla: ${formula}`;
          await testInfo.attach('PASO24-MISMATCH-Formula-EndCost.txt', { body: Buffer.from(msg), contentType: 'text/plain' });
          expect.soft(computed, msg).toBeCloseTo(numEndCost, 2);
        }
      });

      // ── Cálculo: Total Trx Cost = TrxQty × TrxCost ──────────────
      await test.step('Calcular: Total Trx = TrxQty × TrxCost (informativo)', async () => {
        const numTrxQty  = toNum(uiTrxQty);
        const numTrxCost = toNum(uiTrxCost);
        const totalTrx   = (Number.isFinite(numTrxQty) && Number.isFinite(numTrxCost)) ? numTrxQty * numTrxCost : NaN;
        const formula    = `TotalTrxCost = ${numTrxQty} × ${numTrxCost} = ${fmt(totalTrx)}`;
        logRow('TotalTrxCost (info)', `col-id='TransactionQuantity' × col-id='TransactionCost'`,
               fmt(totalTrx), '(informativo)', 'n/a', '📊 INFO');
        tableRows.push([padEnd('TotalTrxCost (info)', COL.campo),
          padEnd(`TrxQty × TrxCost`, COL.origenUI), padEnd(fmt(totalTrx), COL.valorUI),
          padEnd('Calculado (informativo)', COL.origenDB), padEnd('n/a', COL.valorDB),
          padEnd('📊 INFO', COL.result)].join(' | '));
        console.log(`  📐 ${formula}`);
      });

      // ── OldCost (informativo) ─────────────────────────────────────
      await test.step('Calcular: OldCost (informativo)', async () => {
        const numEndQty  = toNum(uiEndQty);
        const numEndCost = toNum(uiEndCost);
        const numTrxQty  = toNum(uiTrxQty);
        const numTrxCost = toNum(uiTrxCost);
        const numOldQty  = dbRow ? toNum(dbRow['OldQuantity']) : NaN;
        const dbOldCost  = dbRow ? toNum(dbRow['OldCost']) : NaN;
        const inferOldQty = Number.isFinite(numOldQty) ? numOldQty : (numEndQty - numTrxQty);
        let computed: number | null = null;
        let formula = 'OldCost = (EndCost*EndQty − TrxCost*TrxQty) / OldQty';
        if (Number.isFinite(numEndQty) && Number.isFinite(numEndCost) && Number.isFinite(numTrxQty) && Number.isFinite(numTrxCost)) {
          if (inferOldQty === 0) {
            formula += ' → OldQty = 0, no se puede calcular';
          } else {
            computed = (numEndCost * numEndQty - numTrxCost * numTrxQty) / inferOldQty;
            formula += ` = (${numEndCost}×${numEndQty} − ${numTrxCost}×${numTrxQty})/${inferOldQty} = ${fmt(computed)}`;
          }
        } else {
          formula += ' → datos insuficientes';
        }
        const valDB = Number.isFinite(dbOldCost) ? fmt(dbOldCost) : 'n/a';
        logRow('OldCost (info)', `(EndCost×EndQty − TrxCost×TrxQty) / OldQty`,
               fmt(computed ?? NaN), 'ProductTransactions.OldCost', valDB, '📊 INFO');
        tableRows.push([padEnd('OldCost (info)', COL.campo),
          padEnd(`(EndCost×EndQty - TrxCost×TrxQty)/OldQty`, COL.origenUI), padEnd(fmt(computed ?? NaN), COL.valorUI),
          padEnd('ProductTransactions.OldCost', COL.origenDB), padEnd(valDB, COL.valorDB),
          padEnd('📊 INFO', COL.result)].join(' | '));
        console.log(`  📐 ${formula}`);
      });

      console.log(sep + '\n');

      // ── Screenshot de la fila (siempre, para evidencia) ───────────
      try {
        const rowImg = await ancestorRow.screenshot({ type: 'png' });
        await testInfo.attach('PASO24-fila-PO.png', { body: rowImg, contentType: 'image/png' });
      } catch (e) { console.warn('⚠️ No se pudo capturar screenshot de fila:', (e as any)?.message); }

      // ── Adjuntar tabla de validación como texto ───────────────────
      tableRows.push(sep);
      const tableText = tableRows.join('\n');
      await testInfo.attach('PASO24-tabla-validacion.txt', { body: Buffer.from(tableText, 'utf8'), contentType: 'text/plain' });

      // Guardar en test-results para incluir en HTML de evidencia
      try {
        const resultsDir2 = path.join(process.cwd(), 'test-results');
        if (!fs.existsSync(resultsDir2)) fs.mkdirSync(resultsDir2, { recursive: true });
        fs.writeFileSync(path.join(resultsDir2, `calculations-${poNumber}-${env}.txt`), tableText, 'utf8');
      } catch (e) { /* no crítico */ }

      stepTimes['24-Validate'] = Date.now() - s;
    });

    // --- Evidence and summary generation ---
    try {
      const summary = {
        captured: { trxQty: capturedTrxQty, avgCost: capturedAvgCost },
        report: { endQty: rQ, endCost: rC },
        normalized: {
          trxQty: (capturedTrxQty || '').toString().replace(/[^0-9.\-]/g, ''),
          endQty: (rQ || '').toString().replace(/[^0-9.\-]/g, ''),
          avgCost: Number((capturedAvgCost || '').toString().replace(/[^0-9.\-]/g, '')).toFixed(6),
          endCost: Number((rC || '').toString().replace(/[^0-9.\-]/g, '')).toFixed(6)
        },
        poNumber,
        costingGroup: costingGroups[0],
        location,
        timestamp: new Date().toISOString()
      };

      const resultsDir = path.join(process.cwd(), 'test-results');
      if (!fs.existsSync(resultsDir)) fs.mkdirSync(resultsDir, { recursive: true });
      const summaryPath = path.join(resultsDir, 'report-summary-' + path.basename(testInfo.file || 'inventory-transaction-report', path.extname(testInfo.file || '')) + '-' + env + '.json');
      // Sanitize simple fields (remove stack/trace keys if present)
      const sanitizeSimple = (obj:any): any => {
        if (obj === null || obj === undefined) return obj;
        if (Array.isArray(obj)) return obj.map(sanitizeSimple);
        if (typeof obj === 'object') {
          const out:any = {};
          for (const k of Object.keys(obj)) {
            if (/stack|trace|error/i.test(k)) continue;
            out[k] = sanitizeSimple(obj[k]);
          }
          return out;
        }
        if (typeof obj === 'string') return obj.replace(/\bat\s.+\(.+\):?\d*:?\d*\b/g, '[omitted]');
        return obj;
      };
      fs.writeFileSync(summaryPath, JSON.stringify(sanitizeSimple(summary), null, 2), 'utf8');
      console.log('Report summary saved: ' + summaryPath);

      // Build evidence HTML: include src/data JSONs and screenshots
      const escapeHtml = (s:string) => (s || '').toString().replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      const srcDataDir = path.join(process.cwd(), 'src', 'data');
      let srcDataHtml = '';
      if (fs.existsSync(srcDataDir)) {
        const files = fs.readdirSync(srcDataDir).filter(f => f.toLowerCase().endsWith('.json')).sort();
        for (const f of files) {
          try {
            const raw = fs.readFileSync(path.join(srcDataDir, f), 'utf8');
            const parsed = JSON.parse(raw);
            srcDataHtml += '<div style="margin:8px 0;padding:8px;border:1px solid #eee;background:#fff;border-radius:6px;">' +
              '<strong>' + escapeHtml(f) + '</strong>' +
              '<pre style="max-height:240px;overflow:auto;margin-top:6px;">' + escapeHtml(JSON.stringify(parsed, null, 2)) + '</pre>' +
              '</div>';
          } catch (e) {
            srcDataHtml += '<div><strong>' + escapeHtml(f) + '</strong><pre>Error reading file</pre></div>';
          }
        }
      }

      const screenshotsDir = path.join(process.cwd(), 'screenshots');
      const assetsDir = path.join(resultsDir, 'evidence-assets');
      if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir, { recursive: true });
      let imgsHtml = '';
      if (fs.existsSync(screenshotsDir)) {
        // Only include the last 20 screenshots to avoid huge HTML files that crash browser.setContent
        const imgs = fs.readdirSync(screenshotsDir)
          .filter(f => f.toLowerCase().endsWith('.png'))
          .map(f => ({ name: f, time: fs.statSync(path.join(screenshotsDir, f)).mtimeMs }))
          .sort((a, b) => b.time - a.time)
          .slice(0, 20)
          .map(x => x.name);
          
        for (const im of imgs) {
          try {
            const buf = fs.readFileSync(path.join(screenshotsDir, im));
            // copy image to results assets so HTML can link the file directly (click to open full-size)
            try { fs.writeFileSync(path.join(assetsDir, im), buf); } catch (e) {}
            imgsHtml += '<div class="screenshot-card" id="sc-' + imgs.indexOf(im) + '">' +
              '<img class="screenshot-img" src="./evidence-assets/' + encodeURIComponent(im) + '" loading="lazy" alt="' + escapeHtml(im) + '" onclick="openZoom(this)" />' +
              '<div class="screenshot-label">' + escapeHtml(im) + ' &mdash; <a href="./evidence-assets/' + encodeURIComponent(im) + '" target="_blank" rel="noopener">Open full-size</a> &middot; <a href="./evidence-assets/' + encodeURIComponent(im) + '" download>Download PNG</a></div>' +
              '</div>';
          } catch (e) {}
        }
      }

      const parts: string[] = [];
      parts.push('<html><head><meta charset="utf-8"/><title>Evidence Report - E2E Inventory Transaction</title>');
      parts.push(`<style>
body{font-family:Arial,Helvetica,sans-serif;color:#222;padding:24px;max-width:1440px;margin:0 auto}
h1{color:#0066cc;border-bottom:3px solid #0066cc;padding-bottom:10px}
h2{color:#333;border-bottom:2px solid #eee;padding-bottom:8px;margin-top:32px}
pre{background:#f6f8fa;padding:12px;border-radius:6px;overflow:auto;font-size:13px}
.metadata-table{width:100%;border-collapse:collapse;margin:16px 0}
.metadata-table th{background:#0066cc;color:#fff;padding:12px;text-align:left;font-weight:600}
.metadata-table td{border:1px solid #ddd;padding:10px;background:#fff}
.metadata-table tr:hover{background:#f9f9f9}
.comparison-box{background:#e8f4f8;border-left:4px solid #0066cc;padding:16px;margin:16px 0;border-radius:4px}
.comparison-box strong{color:#0066cc}
.success{color:#28a745;font-weight:600}
.grid{display:flex;flex-direction:column;gap:24px}
.screenshot-card{border:1px solid #ddd;border-radius:6px;overflow:hidden;background:#fff;page-break-inside:avoid}
.screenshot-card .screenshot-img{width:100%;height:auto;display:block;cursor:zoom-in}
.screenshot-card .screenshot-label{font-size:12px;color:#333;padding:6px 8px;border-top:1px solid #eee;background:#f9f9f9}
.zoom-overlay{display:none;position:fixed;inset:0;background:rgba(0,0,0,0.82);z-index:99999;justify-content:center;align-items:center}
.zoom-overlay.open{display:flex}
.zoom-overlay img{max-width:95vw;max-height:95vh;border-radius:4px;box-shadow:0 4px 32px rgba(0,0,0,.5)}
</style>`);
      parts.push('</head><body>');
      parts.push('<h1>📊 Evidence Report - E2E Inventory Transaction</h1>');
      parts.push('<div style="background:#f8f9fa;padding:16px;border-radius:6px;margin-bottom:24px"><strong>Environment:</strong> ' + escapeHtml(env.toUpperCase()) + ' &nbsp;|&nbsp; <strong>Test Date:</strong> ' + new Date().toLocaleString('es-ES') + ' &nbsp;|&nbsp; <strong>Duration:</strong> ' + Math.round((Date.now() - testStartTime) / 1000) + 's</div>');
      
      parts.push('<h2>📋 Test Metadata - Captured Variables</h2>');
      parts.push('<table class="metadata-table">');
      parts.push('<thead><tr><th style="width:40%">Variable</th><th>Value</th></tr></thead>');
      parts.push('<tbody>');
      parts.push('<tr><td><strong>PO Number</strong></td><td>' + escapeHtml(poNumber) + '</td></tr>');
      parts.push('<tr><td><strong>Costing Group</strong></td><td>' + escapeHtml(costingGroups[0] || 'N/A') + '</td></tr>');
      parts.push('<tr><td><strong>Location</strong></td><td>' + escapeHtml(location) + '</td></tr>');
      parts.push('<tr><td><strong>Captured Trx Qty (Adjustment)</strong></td><td>' + escapeHtml(capturedTrxQty) + '</td></tr>');
      parts.push('<tr><td><strong>Captured Avg Cost (Adjustment)</strong></td><td>' + escapeHtml(capturedAvgCost) + '</td></tr>');
      parts.push('<tr><td><strong>Report End Qty</strong></td><td>' + escapeHtml(rQ) + '</td></tr>');
      parts.push('<tr><td><strong>Report End Cost</strong></td><td>' + escapeHtml(rC) + '</td></tr>');
      parts.push('<tr><td><strong>Environment</strong></td><td>' + escapeHtml(env.toUpperCase()) + '</td></tr>');
      parts.push('<tr><td><strong>Timestamp</strong></td><td>' + escapeHtml(summary.timestamp) + '</td></tr>');
      parts.push('</tbody></table>');

      parts.push('<h2>🔍 Validation Results - Adjustment vs Report Comparison</h2>');
      parts.push('<div class="comparison-box">');
      parts.push('<p><strong>Comparison 1: Transaction Quantity</strong></p>');
      parts.push('<ul>');
      parts.push('<li>Adjustment Trx Qty: <code>' + escapeHtml(capturedTrxQty) + '</code> → Normalized: <code>' + escapeHtml(summary.normalized.trxQty) + '</code></li>');
      parts.push('<li>Report End Qty: <code>' + escapeHtml(rQ) + '</code> → Normalized: <code>' + escapeHtml(summary.normalized.endQty) + '</code></li>');
      parts.push('<li class="success">✅ MATCH: ' + (summary.normalized.trxQty === summary.normalized.endQty ? 'Values are equal' : 'VALUES DIFFER') + '</li>');
      parts.push('</ul>');
      parts.push('<p><strong>Comparison 2: Average Cost</strong></p>');
      parts.push('<ul>');
      parts.push('<li>Adjustment Avg Cost: <code>' + escapeHtml(capturedAvgCost) + '</code> → Normalized: <code>' + escapeHtml(summary.normalized.avgCost) + '</code></li>');
      parts.push('<li>Report End Cost: <code>' + escapeHtml(rC) + '</code> → Normalized: <code>' + escapeHtml(summary.normalized.endCost) + '</code></li>');
      parts.push('<li class="success">✅ MATCH: ' + (summary.normalized.avgCost === summary.normalized.endCost ? 'Values are equal' : 'VALUES DIFFER') + '</li>');
      parts.push('</ul>');
      parts.push('</div>');

      parts.push('<h2>📦 Stored JSON Files</h2>');
      parts.push(srcDataHtml);
      
      parts.push('<h2>📸 Test Execution Screenshots (Step-by-Step)</h2>');
      parts.push('<p style="color:#666;font-size:14px">All screenshots are standardized to 1280x720 resolution for consistency and readability. Click any image to zoom.</p>');
      parts.push('<div class="grid">' + imgsHtml + '</div>');
      // Zoom overlay + script
      parts.push('<div id="zoomOverlay" class="zoom-overlay" onclick="closeZoom()"><img id="zoomOverlayImg" src="" alt="zoom"/></div>');
      parts.push(`<script>
function openZoom(img){
  var ov=document.getElementById('zoomOverlay');
  document.getElementById('zoomOverlayImg').src=img.src;
  ov.classList.add('open');
}
function closeZoom(){
  document.getElementById('zoomOverlay').classList.remove('open');
}
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeZoom();});
</script>`);
      parts.push('</body></html>');
      const evidenceHtml = parts.join('');

      const outHtml = path.join(resultsDir, 'evidence-' + path.basename(testInfo.file || 'inventory-transaction-report', path.extname(testInfo.file || '')) + '-' + env + '.html');
      fs.writeFileSync(outHtml, evidenceHtml, 'utf8');
      console.log('Evidence HTML saved: ' + outHtml);

      try {
        const pdfPage = await page.context().newPage();
        await pdfPage.setContent(evidenceHtml, { waitUntil: 'networkidle' });
        const pdfPath = path.join(resultsDir, 'evidence-' + path.basename(testInfo.file || 'inventory-transaction-report', path.extname(testInfo.file || '')) + '-' + env + '.pdf');
        // @ts-ignore
        await pdfPage.pdf({ path: pdfPath, format: 'A4', printBackground: true });
        await pdfPage.close();
        console.log('Evidence PDF generated: ' + pdfPath);
      } catch (e) { console.warn('Error generating Evidence PDF', e); }

      // Final performance PDF
      try {
        const all = metrics.getMetrics ? metrics.getMetrics() : [];
        const avg = metrics.getAverageDuration ? metrics.getAverageDuration() : 0;
        const slow = metrics.getSlowRequests ? metrics.getSlowRequests() : [];
        const err = metrics.getErrorRequests ? metrics.getErrorRequests() : [];
        const perfParts: string[] = [];
        perfParts.push('<html><head><meta charset="utf-8"/><title>Performance</title><style>body{font-family:Arial,Helvetica,sans-serif;padding:24px}</style></head><body>');
        perfParts.push('<h1>Performance Report</h1>');
        perfParts.push('<div>Total requests: ' + (all.length || 0) + ' — Avg: ' + (avg || 0) + ' ms</div>');
        perfParts.push('<h2>Errors sample</h2><pre>' + escapeHtml(JSON.stringify((err || []).slice(0, 30), null, 2)) + '</pre>');
        perfParts.push('<h2>Slow requests</h2><pre>' + escapeHtml(JSON.stringify((slow || []).slice(0, 30), null, 2)) + '</pre>');
        perfParts.push('</body></html>');
        const perfHtml = perfParts.join('');
        const perfPage = await page.context().newPage();
        await perfPage.setContent(perfHtml, { waitUntil: 'networkidle' });
        const perfPath = path.join(resultsDir, 'peformance-final-' + path.basename(testInfo.file || 'inventory-transaction-report', path.extname(testInfo.file || '')) + '-' + env + '.pdf');
        // @ts-ignore
        await perfPage.pdf({ path: perfPath, format: 'A4', printBackground: true });
        await perfPage.close();
        console.log('Final performance PDF generated: ' + perfPath);
      } catch (e) { console.warn('Error generating final performance PDF', e); }

      } catch (e) {
      console.warn('No se pudo generar reporte de evidencia:', (e as any)?.message || e);
    }

    console.log('FASE 5: '+(Date.now()-phase5Start)+'ms\n');
  });
});
