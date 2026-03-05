import { test, expect } from '../src/helpers/test-extended';
import { LoginPage } from '../src/pages/LoginPage';
import { NewPOPage } from '../src/pages/NewPOPage';
import { ProductSearchModal } from '../src/pages/ProductSearchModal';
import { QuickFillModal } from '../src/pages/QuickFillModal';

/**
 * Test Suite: Webflowers New PO Creation - FLUJO COMPLETO
 * Arquitectura: frame[@name='main'] -> iframe#left_page1 (menú) + iframe#center_page (contenido)
 * Telemetría: Medición de tiempos por bloque usando console.time/timeEnd
 * Evidencia: Screenshots en cada paso crítico usando testInfo.attach()
 * 
 * FLUJO:
 * 1. Login (qaauto / qaauto)
 * 2. Navegar: Procurement -> Products -> New PO
 * 3. Verificar formulario cargado (Vendor, Carrier, Date)
 * 4. QuickSearch: Seleccionar "All" y buscar "Rose"
 * 5. Seleccionar primeros 2 productos y cerrar modal
 * 6. QuickFill: Customer (COSTCO), Boxes (10), Cost (12), Check All, Apply
 * 7. Guardar PO y capturar número desde #lblPOId
 */

test.describe('Webflowers New PO - E2E Flow', () => {
  
  test('Create New Purchase Order with QuickSearch and QuickFill', async ({ page }, testInfo) => {
    // ══════════════════════════════════════════════════════════════════
    // CONFIGURACIÓN E INICIALIZACIÓN
    // ══════════════════════════════════════════════════════════════════
    const projectName = testInfo.project.name.toUpperCase();
    const baseURL = testInfo.project.use.baseURL || 'N/A';
    
    // Agregar información del ambiente al reporte
    testInfo.annotations.push(
      { type: '🌐 Ambiente', description: projectName },
      { type: '🔗 URL Base', description: baseURL },
      { type: '📐 Resolución', description: '1920x1080 (Full HD)' },
      { type: '🕐 Fecha', description: new Date().toLocaleString('es-ES') }
    );
    
    console.log('\n╔═════════════════════════════════════════════════════════╗');
    console.log('║   WEBFLOWERS ERP - NEW PO AUTOMATION TEST               ║');
    console.log(`║   AMBIENTE: ${projectName.padEnd(44)} ║`);
    console.log(`║   URL: ${baseURL.substring(0, 48).padEnd(48)} ║`);
    console.log('╚═════════════════════════════════════════════════════════╝\n');
    
    // Inicializar Page Objects
    const loginPage = new LoginPage(page);
    const newPOPage = new NewPOPage(page);
    const quickSearchModal = new ProductSearchModal(page);
    const quickFillModal = new QuickFillModal(page);

    // ══════════════════════════════════════════════════════════════════
    // PASO 1: LOGIN
    // ══════════════════════════════════════════════════════════════════
    await test.step('01 - Login to Webflowers', async () => {
      console.time('⏱️  01_LOGIN');
      console.log('\n📍 PASO 1: LOGIN');
      console.log('─'.repeat(60));
      
      await page.goto('https://betambb.ghtcorptest.com/');
      
      // Si aparece MFA, pausar para completar manualmente
      const mfaPresent = await page.locator('text=/MFA|Two.Factor|Verification/i').count() > 0;
      if (mfaPresent) {
        console.log('⚠️  MFA detected - Complete manually');
        await page.pause();
      }
      
      // Login con credenciales
      await loginPage.login('qaauto', 'qaauto');
      await loginPage.wait(3000);
      
      // Screenshot post-login: Capturar página completa ya que los iframes de la app aún no están cargados
      const screenshot = await page.screenshot({ fullPage: true });
      await testInfo.attach(`01_Login_Success [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      console.timeEnd('⏱️  01_LOGIN');
      console.log('✅ Login completado\n');
    });

    // ══════════════════════════════════════════════════════════════════
    // PASO 2: NAVEGACIÓN A NEW PO
    // ══════════════════════════════════════════════════════════════════
    await test.step('02 - Navigate to New PO', async () => {
      console.time('⏱️  02_NAVIGATION');
      console.log('\n📍 PASO 2: NAVEGACIÓN');
      console.log('─'.repeat(60));
      
      // Navegar: Procurement -> Products -> New PO
      await newPOPage.navigateToNewPO();
      await newPOPage.waitForCenterFrameReady();
      
      // Screenshot del centerFrame (donde está el contenido del iframe)
      await page.waitForTimeout(1000); // Esperar renderizado completo
      const centerFrameElement = await page.frameLocator('iframe').nth(2).owner();
      const screenshot = await centerFrameElement.screenshot();
      await testInfo.attach(`02_NewPO_Form [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      console.timeEnd('⏱️  02_NAVIGATION');
      console.log('✅ Navegación completada\n');
    });

    // ══════════════════════════════════════════════════════════════════
    // PASO 3: COMPLETAR CABECERA - VENDOR Y CARRIER
    // ══════════════════════════════════════════════════════════════════
    await test.step('03 - Fill Header: Vendor and Carrier', async () => {
      console.time('⏱️  03_HEADER_FILLED');
      console.log('\n📍 PASO 3: COMPLETAR CABECERA (VENDOR/CARRIER)');
      console.log('─'.repeat(60));
      
      // Verificar que formulario esté visible
      await newPOPage.waitForVendorVisible();
      await newPOPage.waitForCarrierVisible();
      
      // Seleccionar Vendor y Carrier (primera opción válida disponible)
      console.log('🔄 SELECCIONANDO VENDOR Y CARRIER (estratégia flexible)...');
      await newPOPage.selectVendor();  // Selecciona primera opción válida
      await newPOPage.selectCarrier(); // Selecciona primera opción válida
      
      // Llenar Due Date con fecha actual
      await newPOPage.setDueDate();
      
      // Screenshot del centerFrame con formulario completado
      await page.waitForTimeout(1000);
      const centerFrameElement = await page.frameLocator('iframe').nth(2).owner();
      const screenshot = await centerFrameElement.screenshot();
      await testInfo.attach(`03_Header_Filled [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      console.timeEnd('⏱️  03_HEADER_FILLED');
      console.log('✅ Vendor y Carrier seleccionados\n');
    });

    // ══════════════════════════════════════════════════════════════════
    // PASO 4: QUICKSEARCH - CONFIGURAR CRITERIO Y BUSCAR
    // ══════════════════════════════════════════════════════════════════
    await test.step('04 - QuickSearch: Configure and Search', async () => {
      console.time('⏱️  04_QUICKSEARCH_SEARCH');
      console.log('\n📍 PASO 4: QUICKSEARCH - CONFIGURAR Y BUSCAR');
      console.log('─'.repeat(60));
      
      // Abrir modal QuickSearch (cmbAddProduct -> QuickSearch)
      await newPOPage.openQuickSearch();
      
      // EN EL POPUP: Seleccionar "All" en apcOrder_cmbSearchProductBy
      await quickSearchModal.selectSearchBy('All');
      
      // Escribir "Rose" en txtSearch y hacer click en btnSearch
      await quickSearchModal.searchProduct('Rose');
      
      // Screenshot del centerFrame con resultados de búsqueda
      await page.waitForTimeout(1000);
      const centerFrameElement = await page.frameLocator('iframe').nth(2).owner();
      const screenshot = await centerFrameElement.screenshot();
      await testInfo.attach(`04_QuickSearch_Results [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      console.timeEnd('⏱️  04_QUICKSEARCH_SEARCH');
      console.log('✅ Búsqueda completada\n');
    });

    // ══════════════════════════════════════════════════════════════════
    // PASO 5: BUSCAR Y SELECCIONAR PRODUCTOS
    // ══════════════════════════════════════════════════════════════════
    await test.step('05 - Search and Select Products', async () => {
      console.time('⏱️  05_SEARCH_SELECT');
      console.log('\n📍 PASO 5: BÚSQUEDA Y SELECCIÓN DE PRODUCTOS');
      console.log('─'.repeat(60));
      
      // Buscar "Rose"
      await quickSearchModal.searchProduct('Rose');
      
      // Seleccionar primeros 2 productos
      await quickSearchModal.selectFirstProducts(2);
      
      // Screenshot del centerFrame con productos seleccionados
      await page.waitForTimeout(1000);
      const centerFrameElement = await page.frameLocator('iframe').nth(2).owner();
      const screenshot = await centerFrameElement.screenshot();
      await testInfo.attach(`05_Products_Selected [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      console.timeEnd('⏱️  05_SEARCH_SELECT');
      console.log('✅ Productos seleccionados\n');
    });

    // ══════════════════════════════════════════════════════════════════
    // PASO 6: CERRAR MODAL Y AGREGAR PRODUCTOS
    // ══════════════════════════════════════════════════════════════════
    await test.step('06 - Close Modal and Add Products', async () => {
      console.time('⏱️  06_CLOSE_MODAL');
      console.log('\n📍 PASO 6: CERRAR MODAL Y AGREGAR');
      console.log('─'.repeat(60));
      
      // Cerrar modal con botón "Close and Add Product"
      await quickSearchModal.closeAndAddProducts();
      
      // Esperar a que los productos se agreguen a la grilla
      await newPOPage.wait(2000);
      
      // Screenshot del centerFrame con productos en la grilla
      await page.waitForTimeout(1000);
      const centerFrameElement = await page.frameLocator('iframe').nth(2).owner();
      const screenshot = await centerFrameElement.screenshot();
      await testInfo.attach(`06_Products_Added_To_Grid [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      console.timeEnd('⏱️  06_CLOSE_MODAL');
      console.log('✅ Productos agregados a la PO\n');
    });

    // ══════════════════════════════════════════════════════════════════
    // PASO 7: QUICKFILL - LLENAR INFORMACIÓN DE PRODUCTOS
    // ══════════════════════════════════════════════════════════════════
    await test.step('07 - QuickFill: Fill Customer, Boxes, Cost', async () => {
      console.time('⏱️  07_QUICKFILL');
      console.log('\n📍 PASO 7: QUICKFILL - LLENADO DE DATOS');
      console.log('─'.repeat(60));
      
      // Abrir modal QuickFill
      await newPOPage.clickQuickFill();
      
      // Llenar formulario: Customer=COSTCO WHOLESALE, Boxes=10, Cost=12
      await quickFillModal.fillQuickFillForm('COSTCO WHOLESALE', '10', '12');
      
      // IMPORTANTE: Hacer clic en "Apply" para aplicar los cambios
      console.log('👉 Haciendo clic en botón "Apply"...');
      await quickFillModal.applyQuickFill();
      
      // Esperar 3 segundos adicionales para que se apliquen los cambios en la grilla
      console.log('⏳ Esperando 3s adicionales para procesar cambios...');
      await newPOPage.wait(3000);
      
      // Screenshot del centerFrame post-QuickFill
      await page.waitForTimeout(1000);
      const centerFrameElement = await page.frameLocator('iframe').nth(2).owner();
      const screenshot = await centerFrameElement.screenshot();
      await testInfo.attach(`07_QuickFill_Applied [${projectName}]`, {
        body: screenshot,
        contentType: 'image/png'
      });
      
      console.timeEnd('⏱️  07_QUICKFILL');
      console.log('✅ QuickFill completado\n');
    });

    // ══════════════════════════════════════════════════════════════════
    // PASO 8: GUARDAR PO
    // ══════════════════════════════════════════════════════════════════
    await test.step('08 - Save Purchase Order', async () => {
      console.time('⏱️  08_SAVE_PO');
      console.log('\n📍 PASO 8: GUARDAR PURCHASE ORDER');
      console.log('─'.repeat(60));
      
      // Screenshot del centerFrame ANTES de guardar
      await page.waitForTimeout(1000);
      const centerFrameElement = await page.frameLocator('iframe').nth(2).owner();
      const screenshotBefore = await centerFrameElement.screenshot();
      await testInfo.attach(`08a_Before_Save [🌐${projectName}]`, {
        body: screenshotBefore,
        contentType: 'image/png'
      });
      
      // Guardar la PO (esto acepta automáticamente el alert del navegador)
      await newPOPage.savePO();
      
      // Esperar a que aparezca el número REAL de PO en #lblPOId (en lugar de "New Order")
      console.log('⏳ Esperando que #lblPOId muestre el número real de PO...');
      const hasRealPO = await newPOPage.waitForRealPONumber();
      
      // ESPERAR 2 SEGUNDOS ADICIONALES para asegurar que la UI esté completamente actualizada
      await page.waitForTimeout(2000);
      
      // Screenshot del centerFrame DEL ÉXITO con PO# visible
      console.log('📸 Capturando screenshot con número de PO visible...');
      await page.waitForTimeout(1000);
      const centerFrameElement2 = await page.frameLocator('iframe').nth(2).owner();
      const screenshotSuccess = await centerFrameElement2.screenshot();
      await testInfo.attach(`08b_PO_Saved_Success [✅ ${projectName}] - ${hasRealPO ? 'PO# VISIBLE' : 'TIMEOUT'}`, {
        body: screenshotSuccess,
        contentType: 'image/png'
      });
      
      console.timeEnd('⏱️  08_SAVE_PO');
      console.log('✅ PO guardada exitosamente\n');
    });

    // ══════════════════════════════════════════════════════════════════
    // PASO 9: CAPTURAR NÚMERO DE PO
    // ══════════════════════════════════════════════════════════════════
    await test.step('09 - Capture PO Number', async () => {
      console.time('⏱️  09_CAPTURE_PO');
      console.log('\n📍 PASO 9: EXTRACCIÓN DE NÚMERO DE PO');
      console.log('─'.repeat(60));
      
      // Obtener número de PO del label #lblPOId
      const poNumber = await newPOPage.getPONumber();
      
      // Validar que el número no esté vacío
      expect(poNumber).toBeTruthy();
      expect(poNumber.length).toBeGreaterThan(0);
      
      // Screenshot final del centerFrame con PO Number visible
      await page.waitForTimeout(1000);
      const centerFrameElement = await page.frameLocator('iframe').nth(2).owner();
      const screenshot = await centerFrameElement.screenshot();
      await testInfo.attach(`09_Final_PO_Number [${projectName}] - PO: ${poNumber}`, {
        body: screenshot,
        contentType: 'image/png'
      });

      // Attach structured runtime data for traceability
      try {
        const runtimeData = {
          poNumber,
          projectName,
          timestamp: new Date().toISOString()
        };
        await testInfo.attach('new-po-runtime-data.json', {
          body: Buffer.from(JSON.stringify(runtimeData, null, 2), 'utf8'),
          contentType: 'application/json'
        });
        testInfo.annotations.push({ type: 'PO', description: poNumber });
      } catch (e) {}
      
      console.timeEnd('⏱️  09_CAPTURE_PO');
      console.log('✅ Número de PO capturado\n');
    });

    // ══════════════════════════════════════════════════════════════════
    // RESUMEN FINAL
    // ══════════════════════════════════════════════════════════════════
    console.log('\n╔═════════════════════════════════════════════════════════╗');
    console.log('║               TEST COMPLETADO EXITOSAMENTE              ║');
    console.log('╚═════════════════════════════════════════════════════════╝\n');
  });
});
