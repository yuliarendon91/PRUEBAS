import { Page, Locator, FrameLocator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Page Object para New PO (Purchase Order) de Webflowers ERP
 * Usa estructura de iframes: frame[@name='main'] -> iframe[@id='left_page1'] y iframe[@id='center_page']
 * Selectores basados en IDs reales proporcionados del sistema
 */
export class NewPOPage extends BasePage {
  // Estructura de iframes de Webflowers (CONFIRMADA)
  private mainFrame: FrameLocator;
  private leftFrame: FrameLocator;   // Menu lateral (left_page1)
  private centerFrame: FrameLocator; // Contenido principal (center_page)

  // Selectores para el formulario de New PO (IDs exactos del sistema)
  readonly addProductsButton: Locator;           // id=cmbAddProduct
  readonly quickSearchSelect: Locator;           // id=apcOrder_cmbSearchProductBy
  readonly vendorLabel: Locator;                 // id=lblVendor (label de solo lectura)
  readonly carrierLabel: Locator;                // id=lblCarriers (label de solo lectura)
  readonly vendorDropdown: Locator;              // Select que contiene option[title="Florexpo Central"]
  readonly carrierDropdown: Locator;             // Select que contiene option[title="Florexpo"]
  readonly orderDateInput: Locator;              // id=txtDueDate
  readonly quickFillButton: Locator;             // id=btnQuickFill
  readonly saveButton: Locator;                  // id=btnSave
  readonly poNumberLabel: Locator;               // id=lblPOId
  readonly closeAndAddProductButton: Locator;    // id=apcOrder_btncloseAndAddProduct
  readonly referenceInput: Locator;              // id=txtReference
  readonly landedCostButton: Locator;            // id=btnLandedCost

  constructor(page: Page) {
    super(page);
    
    // Estructura de iframes usando selectores ESTABLES por id/name
    // Evitamos .nth() porque es frágil ante cambios en orden de carga
    // Usamos XPath explícito igual que CostingSystemAcceptancePage
    
    this.mainFrame = this.page.frameLocator('iframe'); // Referencia base (fallback)
    this.leftFrame = this.page.frameLocator('//iframe[@id="left_page1"]');
    this.centerFrame = this.page.frameLocator('//iframe[@id="center_page"]');
    
    // Locators del formulario New PO con IDs REALES del sistema
    this.addProductsButton = this.centerFrame.locator('#cmbAddProduct');
    this.quickSearchSelect = this.centerFrame.locator('#apcOrder_cmbSearchProductBy');
    
    // Labels de solo lectura
    this.vendorLabel = this.centerFrame.locator('#lblVendor');
    this.carrierLabel = this.centerFrame.locator('#lblCarriers');
    
    // Dropdowns interactuables
    // Filtrar SOLO selects VISIBLES (evitar cmbHiddenCustomers y otros ocultos)
    // Estructura: Vendor (visible select[0]), Location (visible select[1]), Carrier (visible select[2])
    this.vendorDropdown = this.centerFrame.locator('select:visible').first();
    this.carrierDropdown = this.centerFrame.locator('select:visible').nth(2);
    
    this.orderDateInput = this.centerFrame.locator('#txtDueDate');
    this.quickFillButton = this.centerFrame.locator('#btnQuickFill');
    this.saveButton = this.centerFrame.locator('#btnSave');
    this.poNumberLabel = this.centerFrame.locator('#lblPOId');
    this.closeAndAddProductButton = this.centerFrame.locator('#apcOrder_btncloseAndAddProduct');
    this.referenceInput = this.centerFrame.locator('#txtReference');
    this.landedCostButton = this.centerFrame.locator('#btnLandedCost');
  }

  /**
   * Helper para obtener el frame de contenido central
   */
  getCenterFrame(): FrameLocator {
    return this.centerFrame;
  }

  /**
   * Helper para obtener el frame del menú lateral (left_page1)
   */
  getLeftFrame(): FrameLocator {
    return this.leftFrame;
  }

  /**
   * Navega a New PO: Procurement -> Products -> New PO
   * Usa la estructura de iframes: main -> left_page1 (módulos)
   */
  async navigateToNewPO() {
    console.log('🧭 Iniciando navegación: Procurement -> Products -> New PO');
    
    const menuFrame = this.getLeftFrame();
    
    // Esperar a que el frame de módulos esté disponible
    await this.wait(2000);
    await this.waitForLoadingComplete();
    
    // Paso 1: Click en Procurement - usar XPath específico (segundo elemento)
    console.log('  ▶️  Haciendo clic en Procurement...');
    const procurementMenu = menuFrame.locator('xpath=(//div[contains(text(), "Procurement")])[2]');
    await procurementMenu.click({ timeout: 15000 });
    await this.wait(1500);
    await this.waitForLoadingComplete();
    
    // Paso 2: Click en Products - usar XPath específico (segundo elemento)
    console.log('  ▶️  Haciendo clic en Products...');
    const productsMenu = menuFrame.locator('xpath=(//div[contains(text(), "Products")])[2]');
    await productsMenu.click({ timeout: 15000 });
    await this.wait(1500);
    await this.waitForLoadingComplete();
    
    // Paso 3: Click en New PO - usar XPath específico con span (primer elemento)
    console.log('  ▶️  Haciendo clic en New PO...');
    const newPOMenu = menuFrame.locator('xpath=//span[contains(text(), "New PO")]').first();
    await newPOMenu.click({ timeout: 15000 });
    await this.wait(2000);
    await this.waitForLoadingComplete();
    
    console.log('✅ Navegación completada');
  }

  /**
   * Verifica que el vendor esté visible
   */
  async waitForVendorVisible() {
    console.log('📋 Verificando Vendor visible...');
    await this.vendorLabel.waitFor({ state: 'visible', timeout: 15000 });
    const vendorText = await this.vendorLabel.innerText();
    console.log(`  ✅ Vendor label: ${vendorText}`);
    await this.wait(500);
  }

  /**
   * Verifica que el carrier esté visible
   */
  async waitForCarrierVisible() {
    console.log('🚚 Verificando Carrier visible...');
    await this.carrierLabel.waitFor({ state: 'visible', timeout: 15000 });
    const carrierText = await this.carrierLabel.innerText();
    console.log(`  ✅ Carrier label: ${carrierText}`);
    await this.wait(500);
  }

  /**
   * Selecciona un Vendor del dropdown
   * Selecciona específicamente value="497"
   * @param vendorValue - Value específico (default: "497")
   */
  async selectVendor(vendorValue: string = '497') {
    console.log(`🏢 Seleccionando Vendor con value="${vendorValue}"...`);
    
    await this.vendorDropdown.waitFor({ state: 'visible', timeout: 15000 });
    
    // Seleccionar directamente por value (más confiable que por label)
    await this.vendorDropdown.selectOption({ value: vendorValue });
    
    // Verificar que se seleccionó correctamente
    const selectedValue = await this.vendorDropdown.inputValue();
    const selectedText = await this.vendorDropdown.locator(`option[value="${selectedValue}"]`).innerText();
    
    console.log(`  ✅ Vendor seleccionado: value="${selectedValue}" - "${selectedText.trim()}"`);
    
    await this.wait(1000); // Esperar propagación
  }

  /**
   * Selecciona un Carrier del dropdown
   * Estrategia flexible: selecciona la primera opción válida (no placeholder)
   * @param carrierLabel - Label específico (opcional). Si no se encuentra, selecciona primera opción disponible
   */
  async selectCarrier(carrierLabel?: string) {
    console.log(`🚚 Seleccionando Carrier...`);
    
    await this.carrierDropdown.waitFor({ state: 'visible', timeout: 15000 });
    
    // Obtener todas las opciones usando el locator correcto del dropdown
    const options = await this.carrierDropdown.locator('option').allTextContents();
    console.log(`  📜 Total opciones: ${options.length}`);
    console.log(`  📜 Opciones RAW: ${JSON.stringify(options.slice(0, 10))}`);
    
    // Filtrar opciones válidas (sin placeholders)
    const validOptions = options
      .map(opt => opt.trim())  // ¡IMPORTANTE! Remover espacios extra
      .filter(opt => 
        opt.length > 0 && 
        !opt.includes('[Selected]') && 
        !opt.includes('[Not Defined]') &&
        !opt.includes('[None]')
      );
    
    console.log(`  ✅ Opciones válidas: ${validOptions.length}`);
    console.log(`  📝 Válidas: ${JSON.stringify(validOptions.slice(0, 5))}`);
    
    if (validOptions.length === 0) {
      throw new Error(`No se encontraron opciones válidas en Carrier. Opciones: ${JSON.stringify(options)}`);
    }
    
    // Intentar seleccionar la opción especificada, o la primera válida
    let targetOption = carrierLabel || validOptions[0];
    
    // Si el label especificado no existe, usar primera válida
    if (carrierLabel && !options.includes(carrierLabel)) {
      console.log(`  ⚠️  "${carrierLabel}" no disponible, usando primera válida: "${validOptions[0]}"`);
      targetOption = validOptions[0];
    }
    
    // Seleccionar por label
    await this.carrierDropdown.selectOption({ label: targetOption });
    console.log(`  ✅ Carrier seleccionado: "${targetOption}"`);
    
    await this.wait(1000); // Esperar propagación
  }

  /**
   * Llena el campo Due Date con la fecha actual (formato MM/DD/YYYY)
   * Campo: id=txtDueDate
   */
  async setDueDate() {
    console.log('📅 Configurando Due Date (fecha actual)...');
    
    await this.orderDateInput.waitFor({ state: 'visible', timeout: 15000 });
    
    // Obtener fecha actual en formato MM/DD/YYYY
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const year = today.getFullYear();
    const formattedDate = `${month}/${day}/${year}`;
    
    // Limpiar campo y llenar
    await this.orderDateInput.clear();
    await this.orderDateInput.fill(formattedDate);
    
    console.log(`  ✅ Due Date configurado: ${formattedDate}`);
    await this.wait(500);
  }

  /**
   * Abre el modal de QuickSearch
   * Selecciona value="QuickSearch" en el select #cmbAddProduct
   */
  async openQuickSearch() {
    console.log('🔍 Abriendo QuickSearch...');
    
    // cmbAddProduct es un SELECT - seleccionar opción value="QuickSearch"
    console.log('  ▶️  Seleccionando QuickSearch en cmbAddProduct...');
    await this.addProductsButton.waitFor({ state: 'visible', timeout: 15000 });
    
    try {
      // Intentar por value exacto
      await this.addProductsButton.selectOption({ value: 'QuickSearch' });
      console.log('  ✅ QuickSearch seleccionado por value');
    } catch (e) {
      try {
        // Fallback: por label (string literal)
        await this.addProductsButton.selectOption({ label: 'QuickSearch' });
        console.log('  ✅ QuickSearch seleccionado por label');
      } catch (e2) {
        // Último intento: por índice
        console.log('  ⚠️  Selección por value/label falló, intentando índice 1...');
        await this.addProductsButton.selectOption({ index: 1 });
      }
    }
    
    // Esperar a que el popup/modal se abra
    await this.wait(2000);
    await this.waitForLoadingComplete();
    console.log('✅ Modal QuickSearch abierto');
  }

  /**
   * Hace clic en el botón QuickFill para abrir el modal de llenado rápido
   */
  async clickQuickFill() {
    console.log('📦 Abriendo QuickFill...');
    await this.quickFillButton.waitFor({ state: 'visible', timeout: 15000 });

    // Esperar overlays comunes que interceptan clicks
    const overlayLocators = [
      this.centerFrame.locator('#divWorking'),
      this.page.locator('#divWorking'),
      this.centerFrame.locator('#divBackground'),
      this.page.locator('#divBackground')
    ];
    for (const ov of overlayLocators) {
      try {
        await ov.waitFor({ state: 'hidden', timeout: 10000 });
      } catch {}
    }

    // Intentar click con reintentos y fallback evaluate
    try {
      await this.clickWithRetry(this.quickFillButton, 3);
    } catch (e) {
      console.log('  ⚠️ clickWithRetry falló para QuickFill, intentando evaluate click');
      try {
        await this.quickFillButton.evaluate((el: any) => (el as HTMLElement).click());
      } catch (ev) {
        console.log('  ⚠️ Fallback evaluate click falló para QuickFill:', (ev as any)?.message || ev);
        throw e;
      }
    }

    await this.wait(2000);
    await this.waitForLoadingComplete();
    console.log('✅ Modal QuickFill abierto');
  }

  /**
   * Guarda la PO, acepta el alert del navegador y espera confirmación
   * FLUJO: Clic Save → Alert del browser → Aceptar → Aparece PO# en lblPOId
   * Botón: id=btnSave
   */
  async savePO() {
    console.log('💾 Guardando Purchase Order...');
    console.log('👉 Haciendo clic en botón "Save" (id=btnSave)...');
    
    // Implementar reintentos para guardar la PO si el backend responde con timeouts/500
    const maxRetries = 3;
    let attempt = 0;
    let lastError: any = null;

    while (attempt < maxRetries) {
      attempt++;
      console.log(`  ▸ Save attempt ${attempt}/${maxRetries}`);

      // Variable para capturar información del dialog
      let dialogMessage = '';
      let isError = false;
      let dialogHandled = false;

      const dialogHandler = async (dialog: any) => {
        dialogHandled = true;
        dialogMessage = dialog.message();
        console.log(`📣 ALERT DEL NAVEGADOR: "${dialogMessage}"`);
        if (dialogMessage.toLowerCase().includes('error') || dialogMessage.toLowerCase().includes('timeout')) {
          isError = true;
          console.log('❌ ALERT DE ERROR detectado');
        }
        try {
          await dialog.accept();
          console.log('✅ Alert del navegador aceptado');
        } catch (e) {
          console.log('⚠️ No se pudo aceptar alerta automáticamente');
        }
      };

      this.page.on('dialog', dialogHandler);

      try {
        await this.saveButton.waitFor({ state: 'visible', timeout: 20000 });
        try {
          await this.saveButton.click({ timeout: 20000 });
        } catch (clickErr) {
          // fallback evaluate click
          console.log('  ⚠️ Click normal en Save falló, intentando evaluate click');
          try {
            await this.saveButton.evaluate((el: any) => (el as HTMLElement).click());
          } catch (evErr) {
            console.log('  ⚠️ Fallback evaluate click también falló');
            throw evErr;
          }
        }

        // esperar un breve tiempo a que aparezca/sea manejado el dialog
        const start = Date.now();
        while (!dialogHandled && Date.now() - start < 8000) {
          await this.wait(200);
        }

        // Esperar a que los loaders desaparezcan
        await this.waitForLoadingComplete();

        // Comprobar si la PO obtuvo un número real
        const gotNumber = await this.waitForRealPONumber();
        if (gotNumber) {
          console.log('✅ Purchase Order guardada exitosamente');
          // cleanup listener
          try { this.page.off('dialog', dialogHandler); } catch {}
          return; // éxito
        }

        // si no obtuvo número, marcar error y reintentar
        lastError = `PO todavía es 'New Order' después de intento ${attempt}`;
        console.log(`  ⚠️ ${lastError}`);

      } catch (err) {
        lastError = err;
        console.log(`  ⚠️ Error guardando PO en intento ${attempt}: ${(err as any)?.message || err}`);
      } finally {
        try { this.page.off('dialog', dialogHandler); } catch {}
      }

      // Esperar antes de reintentar
      if (attempt < maxRetries) {
        await this.wait(3000);
        console.log('  ▸ Reintentando Save...');
      }
    }

    throw new Error(`Guardado falló después de ${maxRetries} intentos: ${(lastError as any)?.message || lastError}`);
  }

  /**
   * Espera a que aparezca el número REAL de PO en lblPOId
   * @returns true si el número cambio de "New Order" a un número real
   */
  async waitForRealPONumber(): Promise<boolean> {
    try {
      console.log('⏳ Esperando que aparezca número REAL de PO en #lblPOId...');
      
      // Esperar a que lblPOId NO contenga "New Order" (debe cambiar a número real)
      await this.poNumberLabel.waitFor({ state: 'visible', timeout: 10000 });
      
      // Esperar hasta que el texto NO sea "New Order"
      let attempts = 0;
      let currentText = '';
      
      while (attempts < 20) { // Máximo 10 segundos (20 * 500ms)
        currentText = await this.poNumberLabel.innerText().catch(() => 'New Order');
        
        if (currentText !== 'New Order' && currentText.trim().length > 0) {
          console.log(`✅ Número REAL de PO apareció: "${currentText}"`);
          return true;
        }
        
        await this.wait(500);
        attempts++;
      }
      
      console.log(`⚠️  Timeout: lblPOId sigue siendo "${currentText}" después de 10 segundos`);
      return false;
    } catch (error) {
      console.log('⚠️  Error esperando número real de PO:', error);
      return false;
    }
  }

  /**
   * Obtiene el número de PO generado desde #lblPOId
   * @returns El número de PO como string
   */
  async getPONumber(): Promise<string> {
    console.log('🔢 Extrayendo número de Purchase Order...');
    await this.poNumberLabel.waitFor({ state: 'visible', timeout: 20000 });
    const poNumber = await this.poNumberLabel.innerText();
    console.log(`\n═══════════════════════════════════════`);
    console.log(`📋 PO GENERADA: ${poNumber}`);
    console.log(`═══════════════════════════════════════\n`);
    return poNumber;
  }

  /**
   * Espera que el iframe center_page esté completamente cargado
   */
  async waitForCenterFrameReady() {
    await this.wait(1500);
    await this.waitForLoadingComplete(this.centerFrame);
  }

  /**
   * Llena el campo Reference (id=txtReference)
   * @param referenceText - Texto para el campo Reference
   */
  async fillReference(referenceText: string) {
    console.log(`📝 Llenando Reference: "${referenceText}"...`);
    await this.referenceInput.waitFor({ state: 'visible', timeout: 15000 });
    await this.referenceInput.clear();
    await this.referenceInput.fill(referenceText);
    console.log(`  ✅ Reference configurado`);
    await this.wait(500);
  }

  /**
   * Hace clic en el botón Landed Cost (id=btnLandedCost)
   * Abre el popup de Landed Cost
   */
  async clickLandedCost() {
    console.log('💰 Abriendo Landed Cost...');
    await this.landedCostButton.waitFor({ state: 'visible', timeout: 15000 });
    
    try {
      // Intento normal
      await this.landedCostButton.click({ timeout: 5000 });
    } catch (e) {
      // Fallback: evaluate click (por si hay elementos sobrepuestos)
      console.log('  ⚠️  Click normal falló, intentando evaluate...');
      await this.landedCostButton.evaluate((el: any) => el.click());
    }
    
    await this.wait(2000);
    await this.waitForLoadingComplete();
    console.log('✅ Popup Landed Cost abierto');
  }

  /**
   * Hace clic en el botón Save (id=btnSave)
   * Alias para savePO() para consistencia de nomenclatura
   */
  async clickSave() {
    await this.savePO();
  }}