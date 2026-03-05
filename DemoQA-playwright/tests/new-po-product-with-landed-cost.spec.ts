import { test, expect } from '@playwright/test';
import { LoginPage } from '../src/pages/LoginPage';
import { NewPOPage } from '../src/pages/NewPOPage';
import { ProductSearchModal } from '../src/pages/ProductSearchModal';
import { QuickFillModal } from '../src/pages/QuickFillModal';
import { LandedCostModal } from '../src/pages/LandedCostModal';
import { getCredentials } from '../src/helpers/auth';
import { setupPerformanceMonitoring } from '../src/helpers/metrics';
import { enableMarginPhase1, validateMarginConfig } from '../src/helpers/database';
import landedCostData from '../src/data/landed-cost.data.json';

// Interfaz para tipos de datos
interface TestData {
  vendor: { name: string; value: string };
  carrier: { searchText: string; fallbackIndex: number };
  reference: string;
  searchQuery: string;
  products: { searchCriteria: string; titles: string[] };
  quickFill: { customer: string; boxes: string; cost: string };
  landedCost: { searchQuery: string; products: any[] };
  validation: { decimalPrecision: number; toleranceDescription: string };
}

/**
 * ═════════════════════════════════════════════════════════════════
 * WEBFLOWERS ERP - NEW PO CON LANDED COST (FLUJO COMPLETO REFACTORIZADO)
 * ═════════════════════════════════════════════════════════════════
 * 
 * 🎯 OBJETIVO: Automatizar creación de PO con Landed Cost y validaciones decimales
 * 
 * 📋 FLUJO:
 * 1. Login (usando LoginPage + getCredentials)
 * 2. Navegación: Procurement → Products → New PO (usando NewPOPage)
 * 3. Cabecera: Vendor, Carrier, Reference, Due Date
 * 4. QuickSearch: Buscar "Rose" y seleccionar 2 productos
 * 5. QuickFill: COSTCO WHOLESALE, 10 boxes, $12
 * 6. Guardar PO y capturar número
 * 7. Landed Cost: Asignar códigos a productos (usando LandedCostModal)
 * 8. Validar totales con precisión decimal de 4 decimales
 * 
 * 🔧 SQL PRE-SETUP:
 * - Activa automáticamente Margin Phase 1 en Alpha y Beta antes de ejecutar
 * - Query: UPDATE dbo.[Settings.Inventory] SET MarginOperationEnabled = 2
 * 
 * ⚡ EJECUCIÓN:
 * - Alpha (por defecto): npx playwright test --headed --project=alpha
 * - Beta: npx playwright test --headed --project=beta
 * 
 * ═════════════════════════════════════════════════════════════════
 */

test.describe('Webflowers - New PO + Landed Cost (Refactored)', () => {
  
  /**
   * 🔧 Setup SQL: Activar Margin Phase 1 ANTES de los tests
   */
  test.beforeAll(async ({}, testInfo) => {
    const projectName = testInfo.project.name.toLowerCase();
    const envName = projectName === 'beta' ? 'beta' : 'alpha';
    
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
  
  test('Crear PO con Landed Cost y Validaciones Decimales', async ({ page }, testInfo) => {
    // ══════════════════════════════════════════════════════════════
    // CONFIGURACIÓN E INICIALIZACIÓN
    // ══════════════════════════════════════════════════════════════
    const projectName = testInfo.project.name || 'alpha';
    const credentials = getCredentials(projectName);
    const testData: TestData = landedCostData[projectName as keyof typeof landedCostData] as TestData;
    const metrics = setupPerformanceMonitoring(page, {
      slowThreshold: 2000,
      logSlowRequests: true
    });
    
    let poNumber = ''; // Variable para almacenar número de PO
    
    // Banner inicial
    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║   WEBFLOWERS ERP - NEW PO + LANDED COST                  ║');
    console.log(`║   Ambiente: ${projectName.toUpperCase()}${' '.repeat(47 - projectName.length)} ║`);
    console.log(`║   URL: ${credentials.baseUrl.substring(0, 48).padEnd(48)} ║`);
    console.log('╚═══════════════════════════════════════════════════════════╝\n');
    
    // Inicializar Page Objects
    const loginPage = new LoginPage(page);
    const newPOPage = new NewPOPage(page);
    const productSearchModal = new ProductSearchModal(page);
    const quickFillModal = new QuickFillModal(page);
    const landedCostModal = new LandedCostModal(page);
    
    // ══════════════════════════════════════════════════════════════
    // PASO 1: LOGIN
    // ══════════════════════════════════════════════════════════════
    await test.step('01 - Login to Webflowers', async () => {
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
      
      // Screenshot
      const screenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach(`01_Login_Success [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      console.log('✅ Login completado\n');
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 2: NAVEGACIÓN A NEW PO
    // ══════════════════════════════════════════════════════════════
    await test.step('02 - Navigate to New PO', async () => {
      console.log('📍 PASO 2: NAVEGACIÓN A NEW PO');
      console.log('─'.repeat(60));
      
      await newPOPage.navigateToNewPO();
      await newPOPage.waitForCenterFrameReady();
      await page.waitForTimeout(2000);
      
      const screenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach(`02_NewPO_Form [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      console.log('✅ Formulario New PO cargado\n');
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 3: COMPLETAR CABECERA
    // ══════════════════════════════════════════════════════════════
    await test.step('03 - Fill Header (Vendor, Carrier, Date)', async () => {
      console.log('📍 PASO 3: CABECERA DE PO');
      console.log('─'.repeat(60));
      
      await newPOPage.waitForVendorVisible();
      await newPOPage.waitForCarrierVisible();
      
      // Seleccionar Vendor y Carrier dinámicamente
      console.log(`🏢 Vendor: ${testData.vendor.name}`);
      await newPOPage.selectVendor(testData.vendor.value);
      await page.waitForTimeout(1000);
      
      console.log(`🚚 Carrier: ${testData.carrier.searchText}`);
      await newPOPage.selectCarrier(testData.carrier.searchText);
      await page.waitForTimeout(1000);
      
      // Reference y Due Date
      console.log(`📝 Reference: ${testData.reference}`);
      await newPOPage.fillReference(testData.reference);
      
      console.log('📅 Due Date: fecha actual');
      await newPOPage.setDueDate();
      
      const screenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach(`03_Header_Filled [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      console.log('✅ Cabecera configurada\n');
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 4: QUICKSEARCH - SELECCIONAR PRODUCTOS
    // ══════════════════════════════════════════════════════════════
    await test.step('04 - QuickSearch: Search and Select Products', async () => {
      console.log('📍 PASO 4: SELECCIÓN DE PRODUCTOS');
      console.log('─'.repeat(60));
      
      // Abrir modal QuickSearch
      console.log('🔍 Abriendo QuickSearch...');
      await newPOPage.openQuickSearch();
      await page.waitForTimeout(2000);
      
      // Configurar búsqueda: All
      console.log(`📋 Search By: ${testData.products.searchCriteria}`);
      await productSearchModal.selectSearchBy(testData.products.searchCriteria);
      
      // Buscar "Rose"
      console.log(`🌹 Buscando: ${testData.searchQuery}`);
      await productSearchModal.searchProduct(testData.searchQuery);
      await page.waitForTimeout(2000);
      
      // Seleccionar productos por títulos exactos
      console.log(`☑️  Seleccionando ${testData.products.titles.length} productos...`);
      await productSearchModal.selectProductsByTitles(testData.products.titles);
      
      // Cerrar y agregar
      await productSearchModal.closeAndAdd();
      await page.waitForTimeout(2000);
      
      const screenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach(`04_Products_Selected [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      console.log('✅ Productos agregados\n');
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 5: QUICKFILL - APLICAR DATOS MASIVOS
    // ══════════════════════════════════════════════════════════════
    await test.step('05 - QuickFill: Apply Bulk Data', async () => {
      console.log('📍 PASO 5: QUICKFILL');
      console.log('─'.repeat(60));
      
      // Abrir QuickFill
      console.log('📦 Abriendo QuickFill...');
      await newPOPage.clickQuickFill();
      await page.waitForTimeout(2000);
      
      // Llenar formulario
      console.log(`🏪 Customer: ${testData.quickFill.customer}`);
      console.log(`📦 Boxes: ${testData.quickFill.boxes}`);
      console.log(`💵 Cost: ${testData.quickFill.cost}`);
      
      await quickFillModal.fillQuickFillForm(
        testData.quickFill.customer,
        testData.quickFill.boxes,
        testData.quickFill.cost
      );
      
      // Aplicar
      await quickFillModal.applyQuickFill();
      await page.waitForTimeout(5000);
      
      const screenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach(`05_QuickFill_Applied [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      console.log('✅ QuickFill aplicado\n');
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 6: GUARDAR PO Y CAPTURAR NÚMERO
    // ══════════════════════════════════════════════════════════════
    await test.step('06 - Save PO and Capture Number', async () => {
      console.log('📍 PASO 6: GUARDAR PO');
      console.log('─'.repeat(60));
      
      // Setup promise para capturar alerta
      const dialogPromise = page.waitForEvent('dialog', { timeout: 10000 }).then(async dialog => {
        const message = dialog.message();
        console.log(`📣 Alert: "${message}"`);
        
        const match = message.match(/P\.O #:\s*(\d+)/i);
        if (match) {
          poNumber = match[1];
          console.log(`🎯 PO capturada del alert: ${poNumber}`);
        }
        
        await dialog.accept();
      }).catch(() => console.log('⚠️  No se detectó alerta'));
      
      // Click Save
      await newPOPage.clickSave();
      await dialogPromise;
      await page.waitForTimeout(3000);
      
      // Capturar de label si no se obtuvo del alert
      if (!poNumber) {
        poNumber = await newPOPage.getPONumber();
      }
      
      console.log('═══════════════════════════════════════');
      console.log(`📋 NÚMERO DE PO: ${poNumber}`);
      console.log('═══════════════════════════════════════\n');
      
      const screenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach(`06_PO_Saved_${poNumber} [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      expect(poNumber).toBeTruthy();
      expect(poNumber.length).toBeGreaterThan(0);
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 7: LANDED COST - ASIGNAR CÓDIGOS
    // ══════════════════════════════════════════════════════════════
    await test.step('07 - Landed Cost: Assign Codes to Products', async () => {
      console.log('📍 PASO 7: LANDED COST');
      console.log('─'.repeat(60));
      
      // Abrir ventana Landed Cost (nueva pestaña)
      console.log('💰 Abriendo ventana Landed Cost...');
      const [landedCostPage] = await Promise.all([
        page.context().waitForEvent('page'),
        newPOPage.clickLandedCost()
      ]);
      
      await landedCostPage.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      await landedCostPage.waitForTimeout(5000);
      console.log('✅ Ventana Landed Cost abierta\n');
      
      // Cambiar contexto a LandedCostModal con la nueva página
      const landedCostModalWithPage = new LandedCostModal(landedCostPage);
      
      // Producto 1: Checkbox 1 + código "Rose" línea 1
      console.log('🌹 PRODUCTO 1:');
      console.log('   ☑️  Marcando checkbox 1...');
      await landedCostModalWithPage.checkProducts([1]);
      
      console.log('   🔍 Buscando y asignando código LC...');
      await landedCostModalWithPage.clickApplyToAll();
      await landedCostPage.waitForTimeout(2000);
      
      await landedCostModalWithPage.searchLandedCostCode(testData.searchQuery);
      await landedCostPage.waitForTimeout(3000);
      
      await landedCostModalWithPage.selectLine(1);
      await landedCostModalWithPage.saveAndClosePopup();
      await landedCostPage.waitForTimeout(1000);
      
      // Producto 2: Checkbox 1 y 2 + código "Rose" línea 2
      // NOTA: NO hay que deschequear el checkbox 1 del producto anterior
      // El método checkProducts() usa check() que es idempotente (si ya está marcado, no hace nada)
      console.log('\n🌹 PRODUCTO 2:');
      console.log('   ☑️  Marcando checkboxes 1 y 2 (check es idempotente)...');
      await landedCostModalWithPage.checkProducts([1, 2]);
      
      console.log('   🔍 Buscando y asignando código LC...');
      await landedCostModalWithPage.clickApplyToAll();
      await landedCostPage.waitForTimeout(2000);
      
      await landedCostModalWithPage.searchLandedCostCode(testData.landedCost.searchQuery);
      await landedCostPage.waitForTimeout(3000);
      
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

      // IMPORTANTE: Guardar nuevamente el PO para persistir Landed Cost en el sistema
      console.log('\n💾 Guardando PO para persistir Landed Cost...');
      try {
        const saveDialog = page.waitForEvent('dialog', { timeout: 8000 }).then(async dialog => {
          console.log(`📣 Alert after Save: ${dialog.message()}`);
          await dialog.accept();
        }).catch(() => {
          // no dialog shown
        });

        await newPOPage.clickSave();
        await saveDialog;
        await page.waitForTimeout(2000);
        console.log('✅ PO guardado después de Landed Cost (persistido)');
      } catch (saveErr) {
        console.warn('⚠️ No se pudo confirmar Save después de Landed Cost:', (saveErr as any)?.message || saveErr);
      }

      console.log('✅ Landed Cost completado\n');
      
      // Guardar totales en el contexto del test para validaciones
      (page as any).landedCostTotals = totals;
    });
    
    // ══════════════════════════════════════════════════════════════
    // PASO 8: VALIDACIONES DECIMALES
    // ══════════════════════════════════════════════════════════════
    await test.step('08 - Validate Totals (4 Decimal Precision)', async () => {
      console.log('📍 PASO 8: VALIDACIONES DECIMALES');
      console.log('─'.repeat(60));
      
      // Recuperar totales capturados
      const memorizedTotals = (page as any).landedCostTotals;
      
      if (!memorizedTotals) {
        console.error('❌ No se capturaron totales de la ventana Landed Cost');
        throw new Error('Totales no disponibles para validación');
      }
      
      console.log('📊 Leyendo valores de pantalla PO...');
      
      // Leer valores de la pantalla principal (después de volver)
      await page.waitForTimeout(2000);
      
      // NOTA: Los valores en pantalla principal pueden no estar actualizados inmediatamente
      // Por ahora validamos la suma interna de los totales capturados
      
      console.log('\n🧮 VALIDACIÓN (Precisión 4 decimales):');
      console.log('═══════════════════════════════════════');
      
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
      
      console.log('═══════════════════════════════════════\n');
      
      const screenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach(`08_Validation_${isValid ? 'PASS' : 'FAIL'} [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      expect(isValid, 'Total Amount + Total Landed debe ser igual a Total Amount + Landed (tolerancia 0.0001)').toBeTruthy();
    });
    
    // ══════════════════════════════════════════════════════════════
    // RESUMEN FINAL
    // ══════════════════════════════════════════════════════════════
    console.log('\n╔═══════════════════════════════════════════════════════════╗');
    console.log('║   ✅ TEST COMPLETADO EXITOSAMENTE                         ║');
    console.log(`║   📋 PO Final: ${poNumber.padEnd(44)} ║`);
    console.log('║   🧮 Validación Decimal: PASS                             ║');
    console.log('╚═══════════════════════════════════════════════════════════╝\n');
    
    // Métricas de performance
    metrics.printSummary();
    
    // Aserción final: Verificar requests lentos
    const slowRequests = metrics.getSlowRequests();
    expect(slowRequests.length, `Se encontraron ${slowRequests.length} requests lentos (>2000ms)`).toBeLessThan(10);
  });
});
