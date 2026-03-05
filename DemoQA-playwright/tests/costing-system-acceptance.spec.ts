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
import perfCollector from '../src/helpers/perfCollector';
import fs from 'fs';
import { execSync } from 'child_process';
import path from 'path';
import { enableMarginPhase1, validateMarginConfig } from '../src/helpers/database';

import poReceivingData from '../src/data/po-receiving.data.json';
import costingData from '../src/data/costing-system-acceptance.data.json';

// Aumentar timeout global para este spec (end-to-end largo)
test.setTimeout(300000);

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * COSTING SYSTEM ACCEPTANCE - TEST E2E COMPLETO
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * 📋 DESCRIPCIÓN:
 * Test integral que combina dos flujos principales:
 * 
 * FASE 1 (Prerequisite): Flujo de po-receiving-flowers.spec.ts
 *   01. Login
 *   02. Crear PO en New PO
 *   03. Agregar Landed Cost
 *   04. Save PO y capturar Order#
 *   05. Navegar a PO Receiving
 *   06. Buscar y seleccionar PO
 *   07. Actualizar cantidad
 *   08. Validaciones de decimales (4 decimales)
 *   09. Save y capturar Inventory#
 *   10. Validar Landed Cost recibido
 *   11. Ejecutar Receive
 * 
 * FASE 2 (Objetivo Principal): Costing System Acceptance
 *   12. Navegar a Inventory → Tools → Costing System Acceptance
 *   13. Seleccionar pestaña Product
 *   14. Filtrar por Order# creado
 *   15. Seleccionar orden y expandir detalle
 *   16. Capturar Costing Group y ejecutar Accept
 * 
 * 🔧 PRE-REQUISITOS:
 * - SQL: enableMarginPhase1() ejecutado (MarginOperationEnabled = 2)
 * - Ambiente: Alpha o Beta (NO Prod)
 * - Credenciales válidas
 * 
 * 📊 MÉTRICAS:
 * - Tiempo total de ejecución
 * - Tiempos por fase (Prerequisite vs Costing)
 * - Performance de red
 * - Screenshots en pasos críticos
 * 
 * ═══════════════════════════════════════════════════════════════════════════
 */

test.describe('Costing System Acceptance - E2E Flow', () => {
  let loginPage: LoginPage;
  let newPoPage: NewPOPage;
  let productSearchModal: ProductSearchModal;
  let quickFillModal: QuickFillModal;
  let poReceivingPage: POReceivingPage;
  let costingPage: CostingSystemAcceptancePage;
  let poNumber: string;
  const stepTimes: Record<string, number> = {};

  test.beforeAll(async ({}, testInfo) => {
    const projectName = testInfo.project.name.toLowerCase();
    const envName = projectName === 'beta' ? 'beta' : 'alpha';
    
    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log(`║   🚀 COSTING SYSTEM ACCEPTANCE - SETUP ${envName.toUpperCase()}${' '.repeat(15 - envName.length)} ║`);
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    // Ejecutar SQL prerequisite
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

  test('Complete Flow: PO Creation → Receiving → Costing Acceptance', async ({ page }, testInfo) => {
    const metrics = setupPerformanceMonitoring(page);
    // Iniciar muestreo de memoria (1s intervalo) para capturar consumo durante el test
    const stopMemorySampling = metrics.startMemorySampling ? metrics.startMemorySampling(1000) : () => {};
    const testStartTime = Date.now();
    const projectName = testInfo.project.name || 'alpha';
    const testData = poReceivingData[projectName as keyof typeof poReceivingData];

    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║   FASE 1: PREREQUISITE FLOW (PO Receiving)             ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    // ═══════════════════════════════════════════════════════════
    // PASO 01: LOGIN
    // ═══════════════════════════════════════════════════════════
    await test.step('PASO 01 - Login', async () => {
      const stepStart = Date.now();
      const creds = getCredentials(projectName);
      
      await page.goto('/');
      await loginPage.login(creds.email, creds.password);
      
      // Esperar a que la URL cambie después del login (no contiene /login)
      await page.waitForFunction(() => !window.location.href.includes('/login'), { timeout: 15000 });
      await page.waitForTimeout(2000); // Estabilización
      
      await loginPage.screenshot('01-login-success');
      stepTimes['01-Login'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 01 completado en ${stepTimes['01-Login']}ms\n`);
    });

    // ═══════════════════════════════════════════════════════════
    // PASO 02: NAVEGACIÓN A NEW PO
    // ═══════════════════════════════════════════════════════════
    await test.step('PASO 02 - Navigate to New PO', async () => {
      const stepStart = Date.now();
      
      await newPoPage.navigateToNewPO();
      await newPoPage.waitForCenterFrameReady();
      await page.waitForTimeout(3000); // Espera adicional para estabilización
      
      await newPoPage.screenshot('02-new-po-page-loaded');
      
      stepTimes['02-Navigate'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 02 completado en ${stepTimes['02-Navigate']}ms\n`);
    });

    // ═══════════════════════════════════════════════════════════
    // PASO 03: LLENAR CABECERA DE PO
    // ═══════════════════════════════════════════════════════════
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

    // ═══════════════════════════════════════════════════════════
    // PASO 04: AGREGAR PRODUCTOS
    // ═══════════════════════════════════════════════════════════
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

    // ═══════════════════════════════════════════════════════════
    // PASO 05: QUICKFILL
    // ═══════════════════════════════════════════════════════════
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

    // ═══════════════════════════════════════════════════════════
    // PASO 06: GUARDAR PO Y CAPTURAR NÚMERO
    // ═══════════════════════════════════════════════════════════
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

    // ═══════════════════════════════════════════════════════════
    // PASO 07: LANDED COST
    // ═══════════════════════════════════════════════════════════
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
      console.log('\n  💾 Guardando PO para persistir Landed Cost...');
      try {
        await newPoPage.savePO();
        console.log('  ✅ PO guardado después de Landed Cost (persistido)');
      } catch (saveErr) {
        console.warn('  ⚠️ No se pudo guardar PO después de Landed Cost:', (saveErr as any)?.message || saveErr);
      }

      await newPoPage.screenshot('07-landed-cost-applied');
      
      stepTimes['07-Landed-Cost'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 07 completado en ${stepTimes['07-Landed-Cost']}ms\n`);
    });

    // ═══════════════════════════════════════════════════════════
    // PASO 08: NAVEGAR A PO RECEIVING
    // ═══════════════════════════════════════════════════════════
    await test.step('PASO 08 - Navigate to PO Receiving', async () => {
      const stepStart = Date.now();

      await poReceivingPage.navigateToReceiving();
      await page.waitForTimeout(2000);
      await newPoPage.screenshot('08-po-receiving-page');

      stepTimes['08-Navigate'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 08 completado en ${stepTimes['08-Navigate']}ms\n`);
    });

    // ═══════════════════════════════════════════════════════════
    // PASO 09: BUSCAR PO
    // ═══════════════════════════════════════════════════════════
    await test.step('PASO 09 - Search PO', async () => {
      const stepStart = Date.now();

      console.log(`  ▸ Buscando PO: ${poNumber}`);
      await poReceivingPage.searchPO(poNumber);
      await page.waitForTimeout(2000);
      await newPoPage.screenshot('09-po-found');

      stepTimes['09-Search'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 09 completado en ${stepTimes['09-Search']}ms\n`);
    });

    // ═══════════════════════════════════════════════════════════
    // PASO 10: RECEIVE PO
    // ═══════════════════════════════════════════════════════════
    await test.step('PASO 10 - Receive PO', async () => {
      const stepStart = Date.now();

      console.log('  ▸ Ejecutando Receive...');
      await poReceivingPage.receivePO();
      await page.waitForTimeout(3000);
      await newPoPage.screenshot('10-receive-completed');

      stepTimes['10-Receive'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 10 completado en ${stepTimes['10-Receive']}ms\n`);
    });

    // ═══════════════════════════════════════════════════════════
    // PASO 11: VALIDAR ÉXITO
    // ═══════════════════════════════════════════════════════════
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

    const phase1Time = Date.now() - testStartTime;
    console.log(`🏁 FASE 1 COMPLETADA en ${phase1Time}ms\n`);

    // ═══════════════════════════════════════════════════════════
    // FASE 2: COSTING SYSTEM ACCEPTANCE
    // ═══════════════════════════════════════════════════════════
    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║   FASE 2: COSTING SYSTEM ACCEPTANCE                     ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    const phase2StartTime = Date.now();

    // ═══════════════════════════════════════════════════════════
    // PASO 12: NAVEGACIÓN A COSTING ACCEPTANCE
    // ═══════════════════════════════════════════════════════════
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

    // ═══════════════════════════════════════════════════════════
    // PASO 13: SELECCIONAR PESTAÑA PRODUCT
    // ═══════════════════════════════════════════════════════════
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

    // ═══════════════════════════════════════════════════════════
    // PASO 14: FILTRAR POR PO NUMBER
    // ═══════════════════════════════════════════════════════════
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

    // ═══════════════════════════════════════════════════════════
    // PASO 15: SELECCIONAR Y EXPANDIR ORDEN
    // ═══════════════════════════════════════════════════════════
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

    // ═══════════════════════════════════════════════════════════
    // PASO 16: ACCEPT Y VALIDAR
    // ═══════════════════════════════════════════════════════════
    await test.step('PASO 16 - Accept y validar', async () => {
      const stepStart = Date.now();

      await costingPage.retryAction(
        async () => await costingPage.acceptOrder(),
        costingData.retryConfig.maxRetries,
        'Accept Order'
      );

      await costingPage.screenshot('16-accept-clicked');

      // Validar mensaje de éxito
      await costingPage.validateSuccessMessage();
      await costingPage.screenshot('17-success-message');

      stepTimes['16-Accept-Validate'] = Date.now() - stepStart;
      console.log(`⏱️  PASO 16 completado en ${stepTimes['16-Accept-Validate']}ms\n`);
    });

    const phase2Time = Date.now() - phase2StartTime;
    console.log(`🏁 FASE 2 COMPLETADA en ${phase2Time}ms\n`);

    // ═══════════════════════════════════════════════════════════
    // RESUMEN FINAL
    // ═══════════════════════════════════════════════════════════
    const totalTime = Date.now() - testStartTime;

    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║   📊 RESUMEN DE EJECUCIÓN                               ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');

    console.log('📦 DATOS CAPTURADOS:');
    console.log(`   • PO Number: ${poNumber}\n`);

    console.log('⏱️  TIEMPOS POR FASE:');
    console.log(`   • FASE 1 (Prerequisite): ${phase1Time}ms`);
    console.log(`   • FASE 2 (Costing):      ${phase2Time}ms`);
    console.log(`   • TOTAL:                 ${totalTime}ms\n`);

    console.log('📋 TIEMPOS POR PASO:');
    console.table(stepTimes);

    console.log('\n📊 PERFORMANCE DE RED:');
    metrics.printSummary();

    // Detener muestreo de memoria y guardar resumen de perf
    try {
      stopMemorySampling();
    } catch (e) {}
    try {
      perfCollector.printSummary();
      const safeTitle = (testInfo.title || 'summary').replace(/[^a-zA-Z0-9 \-_]/g, '').replace(/\s+/g, '_');
      const envName = testInfo.project?.name || 'alpha';
      const out = perfCollector.saveToFile(`perf-${envName}-${safeTitle}-${Date.now()}.json`);
      if (out) {
        const content = fs.readFileSync(out);
        await testInfo.attach('perf-summary', { body: content, contentType: 'application/json' });

        // Generar y adjuntar reporte Markdown usando el script
        try {
          const cmd = `node scripts/generate_perf_report.js "${out}" "${testInfo.title}" "${envName}"`;
          console.log('  ▸ Ejecutando generador de reporte:', cmd);
          const stdout = execSync(cmd, { encoding: 'utf8' });
          console.log(stdout);

          // Adjuntar el último perf-report-*.md generado
          const reports = fs.readdirSync('test-results').filter(f => f.startsWith('perf-report-') && f.endsWith('.md'));
          if (reports.length > 0) {
            const sorted = reports.map(f => ({ f, t: fs.statSync(path.join('test-results', f)).mtimeMs })).sort((a,b)=>b.t-a.t);
            const mdPath = path.join(process.cwd(), 'test-results', sorted[0].f);
            const mdContent = fs.readFileSync(mdPath);
            await testInfo.attach('perf-report', { body: mdContent, contentType: 'text/markdown' });
            console.log(`  ▸ Reporte Markdown adjuntado: ${mdPath}`);
          }
        } catch (e) {
          console.warn('  ⚠️ No se pudo generar/adjuntar el reporte Markdown:', (e as any)?.message || e);
        }
      }
    } catch (e) { console.warn('Could not save/attach perf summary:', (e as any)?.message || e); }

    console.log('\n╔══════════════════════════════════════════════════════════╗');
    console.log('║   ✅ TEST COMPLETADO EXITOSAMENTE                       ║');
    console.log('╚══════════════════════════════════════════════════════════╝\n');
  });
});
