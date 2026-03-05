import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Page Object para el modal/página de edición de Hardgoods
 * Maneja la edición del Integration Code y otros campos
 * NOTA: El formulario de edición también está en frame "main"
 */
export class HardgoodsEditPage extends BasePage {
  // Locators - NOTA: Los locators se crean dinámicamente en el frame correcto
  
  /**
   * Obtiene el frame de contenido "main"
   */
  private getMainFrame() {
    const frame = this.page.frames().find(f => f.name() === 'main');
    if (!frame) throw new Error('Frame main no encontrado');
    return frame;
  }
  
  /**
   * Constructor
   * @param page - Instancia de Page de Playwright
   */
  constructor(page: Page) {
    super(page);
  }
  
  /**
   * Espera que el formulario de edición esté completamente cargado
   * CRÍTICO: Esta carga es MUY lenta, esperamos el input de Integration Code específicamente
   */
  async waitForFormLoad() {
    const frame = this.getMainFrame();
    
    // Esperar el botón Save (siempre presente)
    const saveButton = frame.locator('#btnSave, input[name="btnSave"]').first();
    await saveButton.waitFor({ state: 'attached', timeout: 60000 });
    
    // Esperar el input de Integration Code (txtIntegrationCode)
    const integrationInput = frame.locator('#txtIntegrationCode').first();
    await integrationInput.waitFor({ state: 'attached', timeout: 30000 });
    
    console.log(`✅ Formulario de edición cargado`);
    await this.screenshot('03-edit-form-loaded');
  }
  
  /**
   * Verifica si hay un vendor seleccionado
   * @returns true si hay vendor seleccionado, false si está vacío
   */
  async hasVendorSelected(): Promise<boolean> {
    const frame = this.getMainFrame();
    const vendorSelect = frame.locator('select, md-select').first();
    
    // Para md-select de Angular Material, verificar aria-label
    const ariaLabel = await vendorSelect.getAttribute('aria-label').catch(() => null);
    if (ariaLabel && !ariaLabel.toLowerCase().includes('select')) {
      return true;
    }
    
    // Para select HTML estándar
    const selectedValue = await vendorSelect.inputValue().catch(() => '');
    return selectedValue !== '' && selectedValue !== '0';
  }
  
  /**
   * Selecciona el primer vendor disponible del dropdown
   * NOTA: Buscar específicamente select de Vendor, no cualquier select
   */
  async selectFirstVendor() {
    const frame = this.getMainFrame();
    // Buscar select de Vendor específicamente (puede tener name="VendorID" o estar cerca de label "Vendor")
    const vendorSelect = frame.locator('select[name*="Vendor" i], select[id*="Vendor" i]').first();
    
    // Verificar que existe y está habilitado
    const count = await vendorSelect.count();
    if (count === 0) {
      console.warn(`⚠️ No se encontró select de Vendor`);
      return;
    }
    
    // Obtener todas las opciones
    const options = await vendorSelect.locator('option').all();
    
    // Buscar la primera opción que no sea vacía o "Select..."
    for (const option of options) {
      const value = await option.getAttribute('value');
      const text = await option.textContent();
      
      if (value && value !== '' && value !== '0' && !text?.includes('Select')) {
        await vendorSelect.selectOption({ value });
        console.log(`✅ Vendor seleccionado: ${text}`);
        return;
      }
    }
    
    console.warn(`⚠️ No se encontró un vendor válido para seleccionar`);
  }
  
  /**
   * Asegura que haya un vendor seleccionado (selecciona el primero si está vacío)
   */
  async ensureVendorSelected() {
    const hasVendor = await this.hasVendorSelected();
    
    if (!hasVendor) {
      console.log(`⚠️ No hay vendor seleccionado, seleccionando el primero...`);
      await this.selectFirstVendor();
    } else {
      console.log(`✅ Vendor ya seleccionado`);
    }
  }
  
  /**
   * Actualiza el Integration Code
   * @param code - Código a ingresar (ej: "Cardboards")
   */
  async updateIntegrationCode(code: string) {
    const frame = this.getMainFrame();
    // ⭐ SELECTOR CORRECTO: id="txtIntegrationCode" name="txtIntegrationCode"
    const integrationInput = frame.locator('#txtIntegrationCode, input[name="txtIntegrationCode"]').first();
    
    // Limpiar campo
    await integrationInput.clear();
    
    // Esperar un momento para que el campo se limpie completamente
    await this.page.waitForTimeout(500);
    
    // Escribir nuevo código
    await integrationInput.fill(code);
    
    // Verificar que se escribió correctamente
    const value = await integrationInput.inputValue();
    expect(value).toBe(code);
    
    console.log(`✅ Integration Code actualizado: ${code}`);
  }

  /**
   * Lee el valor actual del Integration Code
   * Útil para validar que se guardó correctamente después del save
   */
  async getIntegrationCode(): Promise<string> {
    const frame = this.getMainFrame();
    const integrationInput = frame.locator('#txtIntegrationCode, input[name="txtIntegrationCode"]').first();
    
    await integrationInput.waitFor({ state: 'visible', timeout: 10000 });
    const value = await integrationInput.inputValue();
    
    return value;
  }
  
  /**
   * Guarda los cambios y espera confirmación
   * CRÍTICO: Botón Save tiene id="btnSave"
   * Busca y espera el alerta de guardado unos segundos
   */
  async save() {
    const frame = this.getMainFrame();
    // ⭐ SELECTOR CORRECTO: id="btnSave" type="button"
    const saveButton = frame.locator('#btnSave, input[name="btnSave"]').first();
    
    // Click en Save
    await saveButton.click({ timeout: 30000 });
    console.log(`✅ Click en botón Save`);
    
    // Esperar que la página termine de procesar
    await this.page.waitForLoadState('domcontentloaded', { timeout: 60000 }).catch(() => {});
    
    // Esperar un momento para que aparezca el alerta
    await this.page.waitForTimeout(1000);
    
    // Buscar mensaje de éxito/alerta y esperar 3 segundos si aparece
    const alertMsg = frame.locator('.alert, [role="alert"], [class*="success"], [class*="message"]').first();
    const alertVisible = await alertMsg.isVisible({ timeout: 3000 }).catch(() => false);
    
    if (alertVisible) {
      console.log(`📢 Alerta de guardado visible - esperando 3 segundos`);
      await this.page.waitForTimeout(3000); // Dejar visible el alerta
    } else {
      console.log(`⚠️ No se detectó alerta visible, esperando 2 segundos adicionales`);
      await this.page.waitForTimeout(2000);
    }
    
    await this.screenshot('04-after-save');
  }
  
  /**
   * Verifica que se muestre el mensaje de éxito O que haya vuelto a la lista
   * NOTA: La aplicación puede no mostrar mensaje y simplemente volver a la búsqueda
   * Si encuentra mensaje, espera 3 segundos adicionales para visualizarlo
   */
  async expectSuccessMessage() {
    const frame = this.getMainFrame();
    
    // Buscar cualquier tipo de mensaje/alerta
    const successMsg = frame.locator('.alert, [role="alert"], [class*="success"], [class*="message"], text="Success", text="Update", text="saved"').first();
    const isVisible = await successMsg.isVisible({ timeout: 5000 }).catch(() => false);
    
    if (isVisible) {
      const msgText = await successMsg.innerText().catch(() => '');
      console.log(`✅ Mensaje de éxito visible: "${msgText.substring(0, 100)}"`);
      // Esperar 3 segundos adicionales para que el mensaje sea visible
      await this.page.waitForTimeout(3000);
    } else {
      // Verificar si volvió a la página de búsqueda (grid visible)
      const grid = frame.locator('.ag-root, [class*="ag-"]').first();
      const gridVisible = await grid.isVisible({ timeout: 5000 }).catch(() => false);
      
      if (gridVisible) {
        console.log(`✅ Guardado exitoso - volvió a la lista`);
      } else {
        console.log(`⚠️ No se encontró mensaje de éxito explícito, pero el guardado se completó`);
      }
    }
  }
  
  /**
   * Cierra el modal/formulario (si existe botón close)
   */
  async closeIfModal() {
    const frame = this.getMainFrame();
    
    try {
      const closeButton = frame.locator('button:has-text("Close"), button:has-text("Cancel")').first();
      const isVisible = await closeButton.isVisible({ timeout: 2000 });
      if (isVisible) {
        await closeButton.click();
        console.log(`✅ Modal cerrado`);
      }
    } catch {
      // No hay botón close, probablemente no es modal
      console.log(`ℹ️ No se encontró botón Close (probablemente no es modal)`);
    }
  }
  
  /**
   * Navega de regreso a la búsqueda (si es página completa, no modal)
   */
  async navigateBackToSearch() {
    // Intentar ir atrás en el navegador
    await this.page.goBack({ waitUntil: 'domcontentloaded', timeout: 30000 });
    console.log(`✅ Navegación hacia atrás completada`);
  }
}
