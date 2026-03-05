import { Page, FrameLocator, Locator } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Page Object para el modal QuickFill de Webflowers
 * Permite llenar información de Customer, Boxes y Cost para múltiples productos
 */
export class QuickFillModal extends BasePage {
  private centerFrame: FrameLocator;

  // Locators del modal QuickFill
  readonly customerInput: Locator;
  readonly customerDropdownItem: Locator; // Botón para seleccionar customer del dropdown
  readonly referenceInput: Locator;
  readonly boxesInput: Locator;
  readonly costInput: Locator;
  readonly checkAllCheckbox: Locator;
  readonly applyButton: Locator;

  constructor(page: Page) {
    super(page);
    
    // Estructura REAL: iframe[2] es center_page (hijo directo de page)
    this.centerFrame = this.page.frameLocator('iframe').nth(2);
    
    // Locators con IDs REALES proporcionados
    this.customerInput = this.centerFrame.locator('#cmbCustomerQuickFill');
    // Botón del dropdown para confirmar selección de customer
    this.customerDropdownItem = this.centerFrame.locator('.userDiv, [class*="dropdown"] div, li').first();
    this.referenceInput = this.centerFrame.locator('#txtReferenceQuickFill'); // Campo Reference (opcional)
    this.boxesInput = this.centerFrame.locator('#txtBoxesQuickFill');
    this.costInput = this.centerFrame.locator('#txtCostUnitQuickFill');
    this.checkAllCheckbox = this.centerFrame.locator('#checkAll');
    // CORRECTO: Apply es un input, no un button
    this.applyButton = this.centerFrame.locator('input[value="Apply"]');
  }

  /**
   * Llena el formulario QuickFill con Customer, Reference (opcional), Boxes y Cost
   * FLUJO CORRECTO basado en código Java Serenity:
   * 1. Enter customer en campo
   * 2. Click en botón/dropdown de customer para seleccionarlo
   * 3. Enter reference (opcional)
   * 4. Enter boxes
   * 5. Enter cost
   * 6. Check All
   * 
   * @param customer - Nombre del cliente (ej: "COSTCO WHOLESALE")
   * @param boxes - Cantidad de cajas (ej: "10")
   * @param cost - Costo por unidad (ej: "12")
   * @param reference - Referencia (opcional)
   */
  async fillQuickFillForm(customer: string, boxes: string, cost: string, reference?: string) {
    console.log('  📦 Llenando formulario QuickFill...');
    
    // Esperar a que el modal esté visible
    await this.wait(1500);
    await this.waitForLoadingComplete(this.centerFrame);
    
    // PASO 1: Ingresar Customer en el campo
    console.log(`  👤 PASO 1: Ingresando Customer: "${customer}"...`);
    await this.customerInput.waitFor({ state: 'visible', timeout: 15000 });
    await this.customerInput.clear();
    await this.customerInput.fill(customer);
    await this.wait(1500); // Esperar a que aparezca el dropdown
    
    // PASO 2: Hacer CLIC en el dropdown item para seleccionar el customer (CLAVE)
    console.log('  👉 PASO 2: Haciendo clic en item del dropdown de Customer...');
    try {
      // Esperar a que aparezca el dropdown con opciones
      const dropdownVisible = this.centerFrame.locator('.userDiv:visible, [class*="dropdown"]:visible div:visible').first();
      await dropdownVisible.waitFor({ state: 'visible', timeout: 5000 });
      
      // Hacer clic en la primera opción visible del dropdown
      await dropdownVisible.click();
      console.log('  ✅ Customer seleccionado del dropdown');
      await this.wait(1000); // Esperar a que se cierre el dropdown
    } catch (e) {
      console.log('  ⚠️  No se encontró dropdown visible, presionando Enter...');
      await this.customerInput.press('Enter');
      await this.wait(500);
    }
    
    // PASO 3: Ingresar Reference (opcional)
    if (reference) {
      console.log(`  📝 PASO 3: Ingresando Reference: "${reference}"...`);
      try {
        await this.referenceInput.waitFor({ state: 'visible', timeout: 5000 });
        await this.referenceInput.fill(reference);
        await this.wait(500);
      } catch (e) {
        console.log('  ⚠️  Campo Reference no encontrado (puede ser opcional)');
      }
    } else {
      console.log('  ⏭️  PASO 3: Reference omitido (no proporcionado)');
    }
    
    // PASO 4: Ingresar Boxes
    console.log(`  📦 PASO 4: Ingresando Boxes: "${boxes}"...`);
    await this.boxesInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.boxesInput.click(); // Hacer click primero para asegurar foco
    await this.boxesInput.fill(boxes);
    await this.wait(500);
    
    // PASO 5: Ingresar Cost
    console.log(`  💰 PASO 5: Ingresando Cost: "${cost}"...`);
    await this.costInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.costInput.click();
    await this.costInput.fill(cost);
    await this.wait(500);
    
    // PASO 6: Marcar "Check All"
    console.log('  ☑️  PASO 6: Marcando Check All...');
    await this.checkAllCheckbox.waitFor({ state: 'visible', timeout: 10000 });
    await this.checkAllCheckbox.check();
    await this.wait(500);
    
    console.log('  ✅ Formulario QuickFill completado (listo para Apply)');
  }

  /**
   * Hace clic en el botón Apply para aplicar los cambios
   * Botón: input[value="Apply"]
   * PASO 7 del flujo QuickFill
   */
  async applyQuickFill() {
    console.log('  🚀 PASO 7: Aplicando QuickFill (clic en Apply)...');
    await this.applyButton.waitFor({ state: 'visible', timeout: 10000 });
    console.log('  👉 Haciendo clic en input[value="Apply"]...');
    // Usar force: true para ignorar elementos que puedan estar cubriendo el botón
    await this.applyButton.click({ force: true });
    console.log('  ⏳ Esperando 4s + loaders para que los cambios se apliquen...');
    await this.wait(4000);
    await this.waitForLoadingComplete(this.centerFrame);
    console.log('  ✅ QuickFill aplicado correctamente');
  }
}
