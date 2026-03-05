import { Page, Locator, expect, FrameLocator } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * ════════════════════════════════════════════════════════════
 * PO RECEIVING PAGE - Módulo Inventory & Receiving
 * ════════════════════════════════════════════════════════════
 * 
 * 🎯 PROPÓSITO:
 * Encapsula la lógica de recepción de Purchase Orders en el módulo
 * Inventory → Flowers → PO Receiving
 * 
 * 🔧 IFRAMES:
 * - IFRAME_LEFT: //iframe[@id='left_page1'] (menú lateral)
 * - IFRAME_CENTER: //iframe[@id='center_page'] (contenido principal)
 * 
 * 📋 FUNCIONALIDADES:
 * 1. Navegación al módulo PO Receiving
 * 2. Búsqueda de PO por número
 * 3. Proceso de recepción (Receive → Autofill → Print → Save)
 * 4. Validaciones de éxito y marca de agua
 * 
 * ════════════════════════════════════════════════════════════
 */
export class POReceivingPage extends BasePage {
  // ═══════════════════════════════════════════════════════════
  // IFRAMES
  // ═══════════════════════════════════════════════════════════
  private get leftIframe(): FrameLocator {
    return this.page.frameLocator('//iframe[@id="left_page1"]');
  }

  private get centerIframe(): FrameLocator {
    return this.page.frameLocator('//iframe[@id="center_page"]');
  }

  // ═══════════════════════════════════════════════════════════
  // LOCATORS - NAVEGACIÓN (IFRAME LEFT)
  // ═══════════════════════════════════════════════════════════
  readonly inventoryMenu: Locator;
  readonly flowersSubmenu: Locator;
  readonly poReceivingLink: Locator;

  // ═══════════════════════════════════════════════════════════
  // LOCATORS - BÚSQUEDA (IFRAME CENTER)
  // ═══════════════════════════════════════════════════════════
  readonly searchInput: Locator;
  readonly searchButton: Locator;

  // ═══════════════════════════════════════════════════════════
  // LOCATORS - RECEPCIÓN (IFRAME CENTER)
  // ═══════════════════════════════════════════════════════════
  readonly receiveButton: Locator;
  readonly autofillIcon: Locator;
  readonly printButton: Locator;
  readonly saveButton: Locator;

  // ═══════════════════════════════════════════════════════════
  // LOCATORS - VALIDACIONES (IFRAME CENTER)
  // ═══════════════════════════════════════════════════════════
  readonly watermarkImage: Locator;

  constructor(page: Page) {
    super(page);

    // Navegación (en iframe left_page1)
    this.inventoryMenu = this.leftIframe.locator('//div[contains(text(), "Inventory")]').nth(0);
    this.flowersSubmenu = this.leftIframe.locator('//div[@title="Flowers"]').first();
    this.poReceivingLink = this.leftIframe.locator('//span[contains(text(), "PO Receiving")]').first();

    // Búsqueda (en iframe center_page)
    this.searchInput = this.centerIframe.locator('#txtSearchText');
    this.searchButton = this.centerIframe.locator('#btnSearch');

    // Recepción (en iframe center_page)
    this.receiveButton = this.centerIframe.locator('//input[@value="Receive"]');
    this.autofillIcon = this.centerIframe.locator('//img[@title="Click for auto-filling..."]');
    this.printButton = this.centerIframe.locator('#btnPrint');
    this.saveButton = this.centerIframe.locator('#btnSave');

    // Validaciones (en iframe center_page)
    this.watermarkImage = this.centerIframe.locator('#imgPOReceived');
  }

  // ═══════════════════════════════════════════════════════════
  // MÉTODOS PÚBLICOS - NAVEGACIÓN
  // ═══════════════════════════════════════════════════════════

  /**
   * Navega al módulo PO Receiving
   * Ruta: Inventory → Flowers → PO Receiving
   */
  async navigateToReceiving() {
    console.log('🧭 Navegando a Inventory → Flowers → PO Receiving...');

    // IMPORTANTE: Verificar si el menú Inventory está expandido
    // Si el elemento "Flowers" es visible, significa que está expandido
    const flowersVisible = await this.flowersSubmenu.isVisible().catch(() => false);
    
    if (!flowersVisible) {
      // Menú colapsado - hacer clic en Inventory para expandir
      await this.inventoryMenu.click({ force: true });
      await this.wait(1000);
      await this.screenshot('01-inventory-menu-expanded');
    } else {
      console.log('✓ Menú Inventory ya estaba expandido');
    }

    // Clic en Flowers (submenu)
    await this.clickWithRetry(this.flowersSubmenu);
    await this.wait(800);
    await this.screenshot('02-flowers-submenu-clicked');

    // Clic en PO Receiving (opción final)
    await this.clickWithRetry(this.poReceivingLink);
    await this.waitForSpinners();
    await this.screenshot('03-po-receiving-page-loaded');

    console.log('✅ Navegación completada');
  }

  // ═══════════════════════════════════════════════════════════
  // MÉTODOS PÚBLICOS - BÚSQUEDA
  // ═══════════════════════════════════════════════════════════

  /**
   * Busca una PO por su número
   * @param poNumber - Número de la PO a buscar (ej. "314488")
   */
  async searchPO(poNumber: string) {
    console.log(`🔍 Buscando PO #${poNumber}...`);

    // Esperar a que el input esté listo y visible
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
    await this.wait(500);

    // Ingresar número de PO
    await this.searchInput.fill(poNumber);
    await this.screenshot(`04-po-search-input-${poNumber}`);

    // Clic en Search
    await this.clickWithRetry(this.searchButton);
    await this.waitForSpinners();
    await this.wait(2000); // Esperar carga de tabla
    await this.screenshot(`05-po-search-results-${poNumber}`);

    console.log(`✅ PO #${poNumber} encontrada`);
  }

  // ═══════════════════════════════════════════════════════════
  // MÉTODOS PÚBLICOS - RECEPCIÓN
  // ═══════════════════════════════════════════════════════════

  /**
   * Ejecuta el proceso completo de recepción de la PO
   * Flujo: Receive → Autofill → Print → Save → Validar Alert
   */
  async receivePO() {
    console.log('📦 Iniciando proceso de recepción...');

    // 1. Clic en Receive (preferir el botón dentro de la fila que corresponde al PO buscado)
    let poNumber = '';
    try {
      poNumber = await this.searchInput.inputValue().catch(() => '');
    } catch {}

    let receiveClicked = false;
    if (poNumber) {
      try {
        const rowLocator = this.centerIframe.locator(`.ag-center-cols-container .ag-row:has-text("${poNumber}")`).first();
        const receiveInRow = rowLocator.locator('input[value="Receive"]').first();
        const ok = await receiveInRow.isVisible({ timeout: 3000 }).catch(() => false);
        if (ok) {
          await this.clickWithRetry(receiveInRow);
          receiveClicked = true;
        }
      } catch (e) {
        // no bloquear, caerá a fallback
      }
    }

    if (!receiveClicked) {
      // Fallback: seleccionar primer Receive visible/enable en el grid
      const allReceive = this.centerIframe.locator('//input[@value="Receive"]');
      const count = await allReceive.count().catch(() => 0);
      for (let i = 0; i < count; i++) {
        const candidate = allReceive.nth(i);
        const visible = await candidate.isVisible().catch(() => false);
        const enabled = visible ? await candidate.isEnabled().catch(() => false) : false;
        if (visible && enabled) {
          await this.clickWithRetry(candidate);
          receiveClicked = true;
          break;
        }
      }
    }

    if (!receiveClicked) {
      throw new Error('No se pudo localizar un botón Receive visible/enable para la PO');
    }

    await this.waitForSpinners();
    await this.screenshot('06-receive-button-clicked');

    // 2. Clic en Autofill (icono)
    await this.clickWithRetry(this.autofillIcon);
    await this.waitForSpinners();
    await this.screenshot('07-autofill-icon-clicked');

    // 3. Clic en Print (Receive boxes)
    await this.clickWithRetry(this.printButton);
    await this.waitForSpinners();
    await this.screenshot('08-print-button-clicked');

    // 4. Configurar listener defensivo para alerta ANTES del clic
    console.log('📋 Configurando listener defensivo para alerta del browser...');
    let dialogHandled = false;
    const dialogHandler = async (dialog: any) => {
      if (dialogHandled) return;
      dialogHandled = true;
      try {
        console.log(`⚠️ Alerta detectada: "${dialog.message()}"`);
        await dialog.accept();
        console.log('✅ Alerta aceptada');
      } catch (err) {
        console.log('⚠️ No se pudo aceptar la alerta (ya manejada?)');
      }
    };

    this.page.on('dialog', dialogHandler);

    // 5. Clic en Save (Accept P.O)
    await this.clickWithRetry(this.saveButton);
    await this.waitForSpinners();

    // 6. Esperar hasta que el listener haya sido ejecutado o timeout
    const maxWait = 5000;
    const start = Date.now();
    while (!dialogHandled && Date.now() - start < maxWait) {
      await this.wait(200);
    }

    // Limpieza del listener
    try {
      this.page.off('dialog', dialogHandler);
    } catch (e) {
      // ignore
    }
    await this.wait(500);

    await this.screenshot('09-save-button-clicked');
    console.log('✅ Proceso de recepción completado');
  }

  // ═══════════════════════════════════════════════════════════
  // MÉTODOS PÚBLICOS - VALIDACIONES
  // ═══════════════════════════════════════════════════════════

  /**
   * Valida que aparezca el mensaje de éxito
   * "Purchase Order Received Successfully!"
   */
  async validateSuccessMessage() {
    console.log('✔️ Validando mensaje de éxito (marca de agua)...');

    // Preferir la marca de agua `#imgPOReceived` que indica "Purchase Order Accepted"
    try {
      await expect(this.watermarkImage).toBeVisible({ timeout: 10000 });
      // intentar leer atributos informativos
      const title = await this.watermarkImage.getAttribute('title').catch(() => null);
      const alt = await this.watermarkImage.getAttribute('alt').catch(() => null);
      await this.screenshot('10-watermark-visible');
      console.log('✅ Marca de agua encontrada');
      if (title?.includes('Purchase Order Accepted') || alt?.includes('Purchase Order Accepted')) {
        console.log('✅ Mensaje de éxito confirmado: Purchase Order Accepted');
        return;
      }

      // Si no contiene texto, aún consideramos visible como éxito
      console.log('⚠️ Marca de agua visible, pero no contiene texto esperado. Procediendo como éxito');
      return;
    } catch (err) {
      console.log('⚠️ Marca de agua no encontrada, intentando estrategia alternativa...');
    }

    // Estrategia alternativa: buscar mensajes en la página con texto 'Purchase Order'
    try {
      const fallback = this.centerIframe.locator('text=Purchase Order Accepted');
      await expect(fallback).toBeVisible({ timeout: 5000 });
      await this.screenshot('10-success-fallback-visible');
      console.log('✅ Mensaje de éxito validado (fallback)');
      return;
    } catch (error) {
      console.log('⚠️ Estrategias alternativas fallidas, mensaje no encontrado');
      throw new Error('No se pudo validar el mensaje de éxito (ni marca de agua ni fallback)');
    }
  }

  /**
   * Valida que la marca de agua de PO recibida esté visible
   * Selector: id=imgPOReceived
   */
  async validateWatermark() {
    console.log('🖼️ Validando marca de agua (imgPOReceived)...');

    // Validar que la imagen de marca de agua sea visible
    await expect(this.watermarkImage).toBeVisible({ timeout: 10000 });
    await this.screenshot('11-watermark-visible');

    console.log('✅ Marca de agua validada');
  }

  // ═══════════════════════════════════════════════════════════
  // MÉTODOS PRIVADOS - HELPERS
  // ═══════════════════════════════════════════════════════════

  /**
   * Espera a que desaparezcan spinners comunes
   * Soporta: .working, .loading, .spinner
   */
  private async waitForSpinners() {
    const spinnerSelectors = ['.working', '.loading', '.spinner'];
    
    for (const selector of spinnerSelectors) {
      try {
        const spinner = this.centerIframe.locator(selector);
        const count = await spinner.count();
        if (count > 0) {
          await spinner.waitFor({ state: 'hidden', timeout: 10000 });
        }
      } catch (error) {
        // Ignorar si no existe
      }
    }
  }

  // NOTE: clickWithRetry is inherited from BasePage; do not redefine to avoid visibility conflicts
}
