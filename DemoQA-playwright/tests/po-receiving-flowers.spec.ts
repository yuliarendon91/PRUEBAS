import { test, expect } from '@playwright/test';
import { LoginPage } from '../src/pages/LoginPage';
import { NewPOPage } from '../src/pages/NewPOPage';
import { ProductSearchModal } from '../src/pages/ProductSearchModal';
import { QuickFillModal } from '../src/pages/QuickFillModal';
import { LandedCostModal } from '../src/pages/LandedCostModal';
import { POReceivingPage } from '../src/pages/POReceivingPage';
import { getCredentials } from '../src/helpers/auth';
import { setupPerformanceMonitoring } from '../src/helpers/metrics';
import { enableMarginPhase1, validateMarginConfig } from '../src/helpers/database';
import receivingData from '../src/data/po-receiving.data.json';

/**
 * ═════════════════════════════════════════════════════════════════
 * WEBFLOWERS ERP - PO RECEIVING FLOWERS (FLUJO END-TO-END COMPLETO)
 * ═════════════════════════════════════════════════════════════════
 * 
 * 🎯 OBJETIVO: Automatizar ciclo completo de compra y recepción
 * 
 * 📋 FLUJO COMPLETO:
 * 1. Login (usando LoginPage + getCredentials)
 * 2. Navegación: Procurement → Products → New PO
 * 3. Creación de PO:
 *    - Vendor: Florexpo Central
 *    - Carrier: Florexpo
 *    - Reference: QA-PO-Receiving-Test
 *    - Due Date: Fecha actual
 *    - Products: 2 productos "Rose"
 *    - QuickFill: COSTCO WHOLESALE, 10 boxes, $12
 * 4. Landed Cost:
 *    - Asignar códigos a productos
 *    - Validar totales
 * 5. Guardar PO y capturar número
 * 6. Navegación: Inventory → Flowers → PO Receiving
 * 7. Búsqueda de PO por número
 * 8. Proceso de recepción:
 *    - Clic en Receive
 *    - Clic en Autofill
 *    - Clic en Print (Receive boxes)
 *    - Clic en Save (Accept P.O)
 * 9. Validaciones:
 *    - Mensaje: "Purchase Order Received Successfully!"
 *    - Marca de agua visible (imgPOReceived)
 * 
 * 🔧 SQL PRE-SETUP:
 * - Activa automáticamente Margin Phase 1 en Alpha y Beta antes de ejecutar
 * - Query: UPDATE dbo.[Settings.Inventory] SET MarginOperationEnabled = 2
 * 
 * ⚡ EJECUCIÓN:
 * - Alpha (por defecto): npx playwright test po-receiving-flowers.spec.ts --headed
 * - Beta: npx playwright test po-receiving-flowers.spec.ts --headed --project=beta
 * - Con UI: npx playwright test po-receiving-flowers.spec.ts --ui
 * 
 * 📊 REPORTE:
 * - Ver HTML: npx playwright show-report
 * - Capturas de pantalla en cada paso crítico
 * - Métricas de performance al finalizar
 * 
 * ═════════════════════════════════════════════════════════════════
 */

test.describe('Webflowers - PO Receiving Flowers (End-to-End)', () => {
  
  /**
   * 🔧 Setup SQL: Activar Margin Phase 1 ANTES de los tests
   */
  test.beforeAll(async ({}, testInfo) => {
    const projectName = testInfo.project.name.toLowerCase();
    const envName = projectName === 'beta' ? 'beta' : 'alpha';
    
    // Suprimir mensajes de consola no deseados
    const originalLog = console.log;
    const originalError = console.error;
    
    console.log = (...args: any[]) => {
      const message = args.join(' ');
      if (!message.includes('[HTTP ERROR] 400') && !message.includes('[SLOW REQUEST] POST')) {
        originalLog.apply(console, args);
      }
    };
    
    console.error = (...args: any[]) => {
      const message = args.join(' ');
      if (!message.includes('[HTTP ERROR] 400') && !message.includes('[SLOW REQUEST] POST')) {
        originalError.apply(console, args);
      }
    };
    
    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log(`║   🔧 PRE-SETUP SQL - ${envName.toUpperCase()}${' '.repeat(40 - envName.length)} ║`);
    console.log('╚═══════════════════════════════════════════════════════════╝');
    
    try {
      await enableMarginPhase1(envName as 'alpha' | 'beta');
      const isValid = await validateMarginConfig(envName as 'alpha' | 'beta', 2);
      
      if (!isValid) {
        throw new Error('Margin Phase 1 no se activó correctamente');
      }
      
      console.log(`✅ Margin Phase 1 ACTIVADO en ${envName.toUpperCase()}`);
      console.log('═════════════════════════════════════════════════════════════\n');
    } catch (error: any) {
      console.error(`\n❌ SQL Setup falló: ${error.message}`);
      console.error(`💡 Ejecutar: npx ts-node scripts/config-landed-cost.ts --env=${envName} --entity-id=2\n`);
      throw error;
    }
  });
  
  test('Crear PO con Landed Cost y Recibir en Inventory', async ({ page }, testInfo) => {
    // ══════════════════════════════════════════════════════════════
    // PREREQUISITO: Test new-po-product-with-landed-cost.spec.ts
    // ══════════════════════════════════════════════════════════════
    /**
     * ⚠️ IMPORTANTE - PREREQUISITO:
     * Este test ejecuta el flujo completo de creación de PO con Landed Cost
     * (equivalente a new-po-product-with-landed-cost.spec.ts) como primer paso,
     * luego procede con la recepción de la PO creada.
     * 
     * 📋 FLUJO COMPLETO:
     * FASE 1: Creación de PO (Prerequisito)
     *   - Login
     *   - Navegación a New PO
     *   - Configurar cabecera (Vendor, Carrier, Reference, Due Date)
     *   - Agregar productos via QuickSearch
     *   - Aplicar QuickFill
     *   - Guardar PO y capturar número
     *   - Asignar Landed Cost
     * 
     * FASE 2: Recepción de PO (Objetivo de este test)
     *   - Navegación a PO Receiving
     *   - Búsqueda de PO
     *   - Proceso de recepción
     *   - Validaciones
     */
    
    // ══════════════════════════════════════════════════════════════
    // CONFIGURACIÓN E INICIALIZACIÓN
    // ══════════════════════════════════════════════════════════════
    const projectName = testInfo.project.name || 'alpha';
    const credentials = getCredentials(projectName);
    const testData = receivingData[projectName as keyof typeof receivingData];
    const metrics = setupPerformanceMonitoring(page, {
      slowThreshold: 2000,
      logSlowRequests: false  // Desactivar logging de requests lentas
    });
    
    let poNumber = ''; // Variable para almacenar número de PO
    const stepTimes: Record<string, number> = {}; // Tracking de tiempos por paso
    
    // Banner inicial
    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║   WEBFLOWERS ERP - PO RECEIVING FLOWERS                  ║');
    console.log(`║   Ambiente: ${projectName.toUpperCase()}${' '.repeat(47 - projectName.length)} ║`);
    console.log(`║   URL: ${credentials.baseUrl.substring(0, 48).padEnd(48)} ║`);
    console.log('╚═══════════════════════════════════════════════════════════╝\n');
    
    // Inicializar Page Objects
    const loginPage = new LoginPage(page);
    const newPOPage = new NewPOPage(page);
    const productSearchModal = new ProductSearchModal(page);
    const quickFillModal = new QuickFillModal(page);
    const landedCostModal = new LandedCostModal(page);
    const poReceivingPage = new POReceivingPage(page);
    
    // ══════════════════════════════════════════════════════════════
    // FASE 1: CREACIÓN DE PO
    // ══════════════════════════════════════════════════════════════
    
    // ══════════════════════════════════════════════════════════════
    // PASO 1: LOGIN
    // ══════════════════════════════════════════════════════════════
    await test.step('01 - Login to Webflowers', async () => {
      const stepStart = Date.now();
      console.log('\n📍 FASE 1: CREACIÓN DE PO');
      console.log('═'.repeat(60));
      console.log('\n📍 PASO 1: LOGIN');
      console.log('─'.repeat(60));
      
      await loginPage.navigate('/');
      
      // Detectar MFA (común en Beta)
      const mfaPresent = await page.locator('text=/MFA|Two.Factor|Verification/i').count() > 0;
      if (mfaPresent) {
        console.log('🔐 MFA detectado - Complete manualmente');
        await page.pause();
      }
      
      await loginPage.login(credentials.email, credentials.password);
      await page.waitForTimeout(3000);
      
      await loginPage.screenshot('01-login-success');
      stepTimes['01-Login'] = Date.now() - stepStart;
      console.log(`✅ Login completado (${stepTimes['01-Login']}ms)\n`);
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 2: NAVEGACIÓN A NEW PO
    // ══════════════════════════════════════════════════════════════
    await test.step('02 - Navigate to New PO', async () => {
      const stepStart = Date.now();
      console.log('📍 PASO 2: NAVEGACIÓN A NEW PO');
      console.log('─'.repeat(60));
      
      await newPOPage.navigateToNewPO();
      await newPOPage.waitForCenterFrameReady();
      await page.waitForTimeout(2000);
      
      await newPOPage.screenshot('02-new-po-page-loaded');
      stepTimes['02-Navigate'] = Date.now() - stepStart;
      console.log(`✅ Módulo New PO cargado (${stepTimes['02-Navigate']}ms)\n`);
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 3: CABECERA DE PO
    // ══════════════════════════════════════════════════════════════
    await test.step('03 - Fill PO Header', async () => {
      const stepStart = Date.now();
      console.log('📍 PASO 3: CABECERA DE PO');
      console.log('─'.repeat(60));
      
      // Vendor
      console.log(`▸ Vendor: ${testData.poCreation.vendor.name} (value=${testData.poCreation.vendor.value})`);
      await newPOPage.selectVendor(testData.poCreation.vendor.value);
      await page.waitForTimeout(1000);
      
      // Carrier
      console.log(`▸ Carrier: ${testData.poCreation.carrier.searchText}`);
      await newPOPage.selectCarrier(testData.poCreation.carrier.searchText);
      await page.waitForTimeout(1000);
      
      // Reference
      console.log(`▸ Reference: ${testData.poCreation.reference}`);
      await newPOPage.fillReference(testData.poCreation.reference);
      await page.waitForTimeout(500);
      
      // Due Date (fecha actual)
      console.log('▸ Due Date: Fecha actual');
      await newPOPage.setDueDate();
      await page.waitForTimeout(500);
      
      await newPOPage.screenshot('03-po-header-filled');
      stepTimes['03-Header'] = Date.now() - stepStart;
      console.log(`✅ Cabecera completada (${stepTimes['03-Header']}ms)\n`);
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 4: AGREGAR PRODUCTOS
    // ══════════════════════════════════════════════════════════════
    await test.step('04 - Add Products via QuickSearch', async () => {
      const stepStart = Date.now();
      console.log('📍 PASO 4: AGREGAR PRODUCTOS');
      console.log('─'.repeat(60));
      
      await newPOPage.openQuickSearch();
      await page.waitForTimeout(1000);
      await newPOPage.screenshot('04a-quicksearch-modal-opened');
      
      console.log(`▸ Configurando criterio: All`);
      await productSearchModal.selectSearchBy('All');
      await page.waitForTimeout(1000);
      
      console.log(`▸ Buscando: "${testData.poCreation.searchQuery}"`);
      await productSearchModal.searchProduct(testData.poCreation.searchQuery);
      await page.waitForTimeout(2000);
      await productSearchModal.screenshot('04b-products-search-results');
      
      console.log(`▸ Seleccionando ${testData.poCreation.productsToSelect} productos`);
      await productSearchModal.selectFirstProducts(testData.poCreation.productsToSelect);
      await page.waitForTimeout(1000);
      await productSearchModal.screenshot('04c-products-selected');
      
      await productSearchModal.closeAndAddProducts();
      await page.waitForTimeout(2000);
      await newPOPage.screenshot('04d-products-added-to-po');
      
      stepTimes['04-AddProducts'] = Date.now() - stepStart;
      console.log(`✅ ${testData.poCreation.productsToSelect} productos agregados (${stepTimes['04-AddProducts']}ms)\n`);
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 5: QUICK FILL
    // ══════════════════════════════════════════════════════════════
    await test.step('05 - Apply QuickFill', async () => {
      const stepStart = Date.now();
      console.log('📍 PASO 5: QUICK FILL');
      console.log('─'.repeat(60));
      
      await newPOPage.clickQuickFill();
      await page.waitForTimeout(1000);
      await newPOPage.screenshot('05a-quickfill-modal-opened');
      
      console.log(`▸ Customer: ${testData.poCreation.quickFill.customer}`);
      console.log(`▸ Boxes: ${testData.poCreation.quickFill.boxes}`);
      console.log(`▸ Cost: ${testData.poCreation.quickFill.cost}`);
      
      await quickFillModal.fillQuickFillForm(
        testData.poCreation.quickFill.customer,
        testData.poCreation.quickFill.boxes,
        testData.poCreation.quickFill.cost
      );
      await page.waitForTimeout(1000);
      
      await quickFillModal.applyQuickFill();
      await page.waitForTimeout(2000);
      
      await newPOPage.screenshot('05b-quickfill-applied');
      stepTimes['05-QuickFill'] = Date.now() - stepStart;
      console.log(`✅ QuickFill aplicado (${stepTimes['05-QuickFill']}ms)\n`);
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 6: GUARDAR PO Y CAPTURAR NÚMERO
    // ══════════════════════════════════════════════════════════════
    await test.step('06 - Save PO and Capture Number', async () => {
      const stepStart = Date.now();
      console.log('📍 PASO 6: GUARDAR PO');
      console.log('─'.repeat(60));
      
      await newPOPage.savePO();
      await page.waitForTimeout(3000);
      
      poNumber = await newPOPage.getPONumber();
      console.log(`✅ PO CREADA: #${poNumber}`);
      
      await newPOPage.screenshot(`06-po-saved-${poNumber}`);
      stepTimes['06-SavePO'] = Date.now() - stepStart;
      console.log(`⏱️  Tiempo: ${stepTimes['06-SavePO']}ms\n`);
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 7: LANDED COST
    // ══════════════════════════════════════════════════════════════
    await test.step('07 - Add Landed Cost', async () => {
      const stepStart = Date.now();
      console.log('📍 PASO 7: LANDED COST');
      console.log('─'.repeat(60));
      
      // Abrir ventana Landed Cost (nueva pestaña)
      console.log('💰 Abriendo ventana Landed Cost...');
      const [landedCostPage] = await Promise.all([
        page.context().waitForEvent('page'),
        newPOPage.clickLandedCost()
      ]);
      
      await landedCostPage.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      await landedCostPage.waitForTimeout(3000);
      await newPOPage.screenshot('07a-landed-cost-window-opened');
      
      // Cambiar contexto a LandedCostModal con la nueva página
      const landedCostModalWithPage = new LandedCostModal(landedCostPage);
      
      console.log('▸ Asignando Landed Cost a productos');
      
      // Producto 1: Checkbox 1
      console.log('  - Producto 1: Marcando checkbox 1');
      await landedCostModalWithPage.checkProducts([1]);
      await landedCostPage.waitForTimeout(1000);
      
      await landedCostModalWithPage.clickApplyToAll();
      await landedCostPage.waitForTimeout(2000);
      
      await landedCostModalWithPage.searchLandedCostCode(testData.poCreation.landedCost.searchQuery);
      await landedCostPage.waitForTimeout(2000);
      
      await landedCostModalWithPage.selectLine(1);
      await landedCostModalWithPage.saveAndClosePopup();
      await landedCostPage.waitForTimeout(1000);
      
      // Producto 2: Checkbox 1 y 2
      console.log('  - Producto 2: Marcando checkboxes 1 y 2');
      await landedCostModalWithPage.checkProducts([1, 2]);
      await landedCostPage.waitForTimeout(1000);
      
      await landedCostModalWithPage.clickApplyToAll();
      await landedCostPage.waitForTimeout(2000);
      
      await landedCostModalWithPage.searchLandedCostCode(testData.poCreation.landedCost.searchQuery);
      await landedCostPage.waitForTimeout(2000);
      
      await landedCostModalWithPage.selectLine(2);
      await landedCostModalWithPage.saveAndClosePopup();
      await landedCostPage.waitForTimeout(1000);
      
      // Capturar totales ANTES de cerrar la ventana
      console.log('\n💾 Capturando totales...');
      const totals = await landedCostModalWithPage.captureTotals();
      
      console.log(`   💰 Total Amount: ${totals.totalAmount.toFixed(4)}`);
      console.log(`   💰 Total Landed: ${totals.totalLanded.toFixed(4)}`);
      console.log(`   💰 Total Amount + Landed: ${totals.totalAmountPlusLanded.toFixed(4)}`);
      console.log(`   💰 Landed Cost: ${totals.landedCost.toFixed(4)}`);
      
      // Cerrar ventana Landed Cost
      console.log('\n🔒 Cerrando ventana Landed Cost...');
      await landedCostPage.close();
      await page.bringToFront();
      await page.waitForTimeout(2000);
      
      await newPOPage.screenshot('07b-landed-cost-completed');
      stepTimes['07-LandedCost'] = Date.now() - stepStart;
      console.log(`✅ Landed Cost completado (${stepTimes['07-LandedCost']}ms)\n`);
      
      // Guardar totales en el contexto del test para validaciones
      (page as any).landedCostTotals = totals;
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 7.5: VALIDACIONES DECIMALES
    // ══════════════════════════════════════════════════════════════
    await test.step('07.5 - Validate Totals (4 Decimal Precision)', async () => {
      const stepStart = Date.now();
      console.log('📍 PASO 7.5: VALIDACIONES DECIMALES');
      console.log('─'.repeat(60));
      
      // Recuperar totales capturados
      const memorizedTotals = (page as any).landedCostTotals;
      
      if (!memorizedTotals) {
        console.error('❌ No se capturaron totales de la ventana Landed Cost');
        throw new Error('Totales no disponibles para validación');
      }
      
      console.log('📊 Leyendo valores de pantalla PO...\n');
      
      console.log('🧮 VALIDACIÓN (Precisión 4 decimales):');
      console.log('═'.repeat(39));
      
      const calculated = memorizedTotals.totalAmount + memorizedTotals.totalLanded;
      const diff = Math.abs(memorizedTotals.totalAmountPlusLanded - calculated);
      
      console.log(`📌 Total Amount: ${memorizedTotals.totalAmount.toFixed(4)}`);
      console.log(`📌 Total Landed: ${memorizedTotals.totalLanded.toFixed(4)}`);
      console.log(`📌 Suma calculada: ${calculated.toFixed(4)}`);
      console.log(`📌 Total Amount + Landed: ${memorizedTotals.totalAmountPlusLanded.toFixed(4)}`);
      console.log(`📌 Diferencia: ${diff.toFixed(4)}`);
      
      const isValid = diff < 0.0001; // Tolerancia de 4 decimales
      
      if (isValid) {
        console.log('\n✅ VALIDACIÓN EXITOSA - Diferencia < 0.0001');
      } else {
        console.log('\n❌ VALIDACIÓN FALLIDA - Diferencia > 0.0001');
      }
      
      console.log('═'.repeat(39));
      
      stepTimes['07.5-Validation'] = Date.now() - stepStart;
      console.log(`⏱️  Tiempo: ${stepTimes['07.5-Validation']}ms\n`);
      
      expect(isValid, 'Total Amount + Total Landed debe ser igual a Total Amount + Landed (tolerancia 0.0001)').toBeTruthy();
    });
    
    // ══════════════════════════════════════════════════════════════
    // FASE 2: RECEPCIÓN DE PO
    // ══════════════════════════════════════════════════════════════
    
    // ══════════════════════════════════════════════════════════════
    // PASO 8: NAVEGACIÓN A PO RECEIVING
    // ══════════════════════════════════════════════════════════════
    await test.step('08 - Navigate to PO Receiving', async () => {
      const stepStart = Date.now();
      console.log('\n📍 FASE 2: RECEPCIÓN DE PO');
      console.log('═'.repeat(60));
      console.log('\n📍 PASO 8: NAVEGACIÓN A PO RECEIVING');
      console.log('─'.repeat(60));
      
      await poReceivingPage.navigateToReceiving();
      await page.waitForTimeout(2000);
      
      stepTimes['08-NavigateReceiving'] = Date.now() - stepStart;
      console.log(`✅ Módulo PO Receiving cargado (${stepTimes['08-NavigateReceiving']}ms)\n`);
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 9: BUSCAR PO
    // ══════════════════════════════════════════════════════════════
    await test.step('09 - Search for PO', async () => {
      const stepStart = Date.now();
      console.log('📍 PASO 9: BUSCAR PO');
      console.log('─'.repeat(60));
      
      await poReceivingPage.searchPO(poNumber);
      stepTimes['09-SearchPO'] = Date.now() - stepStart;
      console.log(`✅ PO encontrada en búsqueda (${stepTimes['09-SearchPO']}ms)\n`);
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 10: PROCESO DE RECEPCIÓN
    // ══════════════════════════════════════════════════════════════
    await test.step('10 - Receive PO', async () => {
      const stepStart = Date.now();
      console.log('📍 PASO 10: PROCESO DE RECEPCIÓN');
      console.log('─'.repeat(60));
      
      await poReceivingPage.receivePO();
      stepTimes['10-ReceivePO'] = Date.now() - stepStart;
      console.log(`✅ Proceso de recepción ejecutado (${stepTimes['10-ReceivePO']}ms)\n`);
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 11: VALIDAR MENSAJE DE ÉXITO
    // ══════════════════════════════════════════════════════════════
    await test.step('11 - Validate Success Message', async () => {
      const stepStart = Date.now();
      console.log('📍 PASO 11: VALIDAR MENSAJE DE ÉXITO');
      console.log('─'.repeat(60));
      
      await poReceivingPage.validateSuccessMessage();
      stepTimes['11-ValidateSuccess'] = Date.now() - stepStart;
      console.log(`✅ Mensaje "Purchase Order Received Successfully!" validado (${stepTimes['11-ValidateSuccess']}ms)\n`);
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 12: VALIDAR MARCA DE AGUA
    // ══════════════════════════════════════════════════════════════
    await test.step('12 - Validate Watermark', async () => {
      const stepStart = Date.now();
      console.log('📍 PASO 12: VALIDAR MARCA DE AGUA');
      console.log('─'.repeat(60));
      
      await poReceivingPage.validateWatermark();
      stepTimes['12-ValidateWatermark'] = Date.now() - stepStart;
      console.log(`✅ Marca de agua (imgPOReceived) visible (${stepTimes['12-ValidateWatermark']}ms)\n`);
    });
    
    // ══════════════════════════════════════════════════════════════
    // RESUMEN FINAL
    // ══════════════════════════════════════════════════════════════
    const totalTime = Object.values(stepTimes).reduce((a, b) => a + b, 0);
    const memorizedTotals = (page as any).landedCostTotals;
    
    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║   ✅ TEST COMPLETADO EXITOSAMENTE                        ║');
    console.log('╠═══════════════════════════════════════════════════════════╣');
    console.log(`║   PO Creada: #${poNumber.padEnd(45)} ║`);
    console.log(`║   Estado: RECIBIDA${' '.repeat(37)} ║`);
    console.log(`║   Ambiente: ${projectName.toUpperCase()}${' '.repeat(44 - projectName.length)} ║`);
    console.log('╠═══════════════════════════════════════════════════════════╣');
    console.log(`║   💰 Total Amount: $${memorizedTotals.totalAmount.toFixed(2).padEnd(35)} ║`);
    console.log(`║   💰 Total Landed: $${memorizedTotals.totalLanded.toFixed(2).padEnd(35)} ║`);
    console.log(`║   💰 Total Amount+Landed: $${memorizedTotals.totalAmountPlusLanded.toFixed(2).padEnd(28)} ║`);
    console.log('╠═══════════════════════════════════════════════════════════╣');
    console.log('║   ⏱️  TIEMPOS DE EJECUCIÓN POR PASO                      ║');
    console.log('╠═══════════════════════════════════════════════════════════╣');
    
    Object.entries(stepTimes).forEach(([step, time]) => {
      const timeStr = `${time}ms`;
      const padding = 52 - step.length - timeStr.length;
      console.log(`║   ${step}:${' '.repeat(padding)}${timeStr} ║`);
    });
    
    console.log('╠═══════════════════════════════════════════════════════════╣');
    console.log(`║   ⏱️  TIEMPO TOTAL: ${totalTime}ms${' '.repeat(37 - totalTime.toString().length)} ║`);
    console.log('╚═══════════════════════════════════════════════════════════╝\n');
    
    // Métricas de performance
    metrics.printSummary();
  });
});
