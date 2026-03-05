import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Page Object para el Modal de Landed Cost
 * 
 * Esta página se abre en una NUEVA PESTAÑA cuando se hace click en el botón
 * "Landed Cost" desde la página de New PO.
 * 
 * Maneja:
 * - Selección de checkboxes de productos
 * - Aplicar códigos de Landed Cost a productos seleccionados
 * - Búsqueda y selección de líneas de código LC
 * - Captura de totales (Amount, Landed, Amount+Landed)
 */
export class LandedCostModal extends BasePage {
  // Locators principales
  readonly applyAllButton: Locator;
  readonly saveLineButton: Locator;
  readonly searchInput: Locator;
  readonly gridContainer: Locator;
  
  // Labels de totales
  readonly totalAmountLabel: Locator;
  readonly totalLandedLabel: Locator;
  readonly totalAmountPlusLandedLabel: Locator;

  constructor(page: Page) {
    super(page);
    
    // Botones de acción
    this.applyAllButton = page.locator('#btnAddlandedCostAll');
    this.saveLineButton = page.locator('#btnSavelandeCostByLine');
    
    // Campo de búsqueda en el modal de selección de código (ng-model correcto)
    this.searchInput = page.locator('xpath=//input[@ng-model="filters.CodeOrDescription"]');
    
    // Grid con resultados
    this.gridContainer = page.locator('#materialModallandeCostByLine');
    
    // Labels de totales (usar selector correcto del backup: labels con clase wf-label)
    // NOTA: Estos labels están en la pantalla principal de Landed Cost, NO en el modal de búsqueda
    const totalLabels = page.locator('xpath=//label[@class="wf-label ml-1 font-weight-bold ng-binding"]');
    this.totalAmountLabel = totalLabels.nth(0);
    this.totalLandedLabel = totalLabels.nth(1);
    this.totalAmountPlusLandedLabel = totalLabels.nth(2);
  }

  /**
   * Marca checkboxes específicos de productos en el grid
   * IMPORTANTE: Usa check() que es idempotente (si ya está marcado, no hace nada)
   * 
   * @param checkboxIndexes - Array de índices de checkboxes a marcar (1-indexed)
   * @example await landedCostModal.checkProducts([1, 2]); // Marca checkbox 1 y 2
   */
  async checkProducts(checkboxIndexes: number[]) {
    console.log(`      ☑️  Marcando ${checkboxIndexes.length} checkbox(es)...`);
    
    for (const index of checkboxIndexes) {
      // XPath para checkbox en AgGrid: (//div[@ref='eContainer']//input[@ref='eInput'])[index]
      const checkbox = this.page.locator(`xpath=(//div[@ref='eContainer']//input[@ref='eInput'])[${index}]`);
      await checkbox.waitFor({ state: 'attached', timeout: 10000 });
      
      // Usar check() con force: true como en el backup
      // check() es idempotente: si ya está marcado, no hace nada
      await checkbox.check({ force: true });
      await this.wait(300);
      
      console.log(`        ✓ Checkbox ${index} marcado`);
    }
  }

  /**
   * Click en botón "Apply" para abrir modal de selección de código LC
   */
  async clickApplyToAll() {
    console.log(`      🔓 Click en Apply (abre modal de códigos LC)...`);
    await this.applyAllButton.click();
    await this.wait(1000);
  }

  /**
   * Busca un término en el modal de códigos LC y hace clic en buscar
   * 
   * @param searchTerm - Término a buscar (ej: "Rose")
   */
  async searchLandedCostCode(searchTerm: string) {
    console.log(`      🔍 Buscando código LC: "${searchTerm}"...`);
    await this.searchInput.fill(searchTerm);
    await this.wait(500);
    
    // Click en botón de búsqueda (btnQuickSearch)
    const searchBtn = this.page.locator('#btnQuickSearch');
    await searchBtn.click();
    await this.wait(3000); // Esperar resultados
    
    // Esperar que desaparezca "Working..."
    await this.waitForLoadingComplete();
  }

  /**
   * Selecciona una línea específica del grid de resultados
   * 
   * @param lineNumber - Número de línea a seleccionar (1-indexed)
   */
  async selectLine(lineNumber: number) {
    console.log(`      ✓ Seleccionando línea ${lineNumber}...`);
    
    // Click en la fila específica del grid dentro del modal
    // XPath del backup que funciona: (//div[@id='materialModallandeCostByLine']//div[@ref='eContainer']//div[@aria-label='Press SPACE to select this row.'])[lineNumber]
    const row = this.page.locator(`xpath=(//div[@id='materialModallandeCostByLine']//div[@ref='eContainer']//div[@aria-label='Press SPACE to select this row.'])[${lineNumber}]`);
    await row.waitFor({ state: 'visible', timeout: 10000 });
    
    // Hacer scroll al elemento primero
    await row.scrollIntoViewIfNeeded().catch(() => {});
    await this.wait(500);
    
    // Intentar click normal primero
    await row.click();
    await this.wait(300);
  }

  /**
   * Click en botón "Apply" del popup para guardar el código LC asignado
   * y cerrar el modal manualmente
   */
  async saveAndClosePopup() {
    console.log(`      ✅ Guardando código LC (btnSavelandeCostByLine)...`);
    await this.saveLineButton.click();
    await this.wait(1000);
    
    // El modal NO se cierra automáticamente, hay que hacer click en botón Close
    console.log(`      🔒 Cerrando modal (btnClose)...`);
    const closeButton = this.page.locator('xpath=//i[@class="ght-icons ght-icons-close float-r material-modal-close closmodal"]');
    await closeButton.click().catch(() => {
      console.log(`      ⚠️  Click en close button falló, modal posiblemente ya cerrado`);
    });
    await this.wait(500);
    
    // Ahora SÍ esperar que el popup desaparezca del DOM
    await this.page.waitForSelector('#materialModallandeCostByLine', {
      state: 'hidden',
      timeout: 10000
    });
    console.log(`      ✅ Modal de búsqueda LC cerrado completamente`);
    
    // IMPORTANTE: Después de cerrar el modal, la pantalla New PO se actualiza
    // Dar tiempo para que se actualicen los valores en la página principal
    console.log(`      ⏳ Esperando actualización de pantalla New PO...`);
    await this.wait(2000);
  }

  /**
   * Flujo completo: asignar código LC a productos seleccionados
   * 
   * @param checkboxIndexes - Checkboxes a marcar
   * @param searchTerm - Término de búsqueda de código LC
   * @param lineNumber - Línea del grid a seleccionar
   */
  async assignLandedCostToProducts(
    checkboxIndexes: number[],
    searchTerm: string,
    lineNumber: number
  ) {
    // Paso 1: Marcar checkboxes
    await this.checkProducts(checkboxIndexes);
    
    // Paso 2: Abrir modal de códigos LC
    await this.clickApplyToAll();
    
    // Paso 3: Buscar código
    await this.searchLandedCostCode(searchTerm);
    
    // Paso 4: Seleccionar línea
    await this.selectLine(lineNumber);
    
    // Paso 5: Guardar y cerrar
    await this.saveAndClosePopup();
  }

  /**
   * Captura los totales del pie de página del grid
   * 
   * @returns Objeto con los 3 totales como números
   */
  async captureTotals(): Promise<{
    totalAmount: number;
    totalLanded: number;
    totalAmountPlusLanded: number;
    landedCost: number;
  }> {
    console.log('      💰 Capturando totales del grid...');
    
    // Espera de 1500ms para que los totales se actualicen (como en backup)
    await this.wait(1500);
    
    // Verificar cuántos labels se encuentran
    const labelsLocator = this.page.locator('xpath=//label[@class="wf-label ml-1 font-weight-bold ng-binding"]');
    const count = await labelsLocator.count();
    console.log(`        📊 Labels encontrados: ${count}`);
    
    if (count < 3) {
      console.log(`        ⚠️  Se esperaban 3 labels, se encontraron ${count}`);
    }
    
    // Capturar textos
    const totalAmountText = await this.totalAmountLabel.innerText();
    const totalLandedText = await this.totalLandedLabel.innerText();
    const totalAmountPlusLandedText = await this.totalAmountPlusLandedLabel.innerText();
    
    console.log(`        Total Amount: ${totalAmountText}`);
    console.log(`        Total Landed: ${totalLandedText}`);
    console.log(`        Total Amount + Landed: ${totalAmountPlusLandedText}`);
    
    // Parsear strings a números (formato: "$ 1,560.00")
    // Eliminar $, espacios y comas, luego convertir a número
    const parseAmount = (text: string): number => {
      const cleaned = text.replace(/[$,\s]/g, '');
      return parseFloat(cleaned);
    };
    
    const totalAmount = parseAmount(totalAmountText);
    const totalLanded = parseAmount(totalLandedText);
    const totalAmountPlusLanded = parseAmount(totalAmountPlusLandedText);
    const landedCost = totalLanded; // Landed Cost es igual a Total Landed
    
    return {
      totalAmount,
      totalLanded,
      totalAmountPlusLanded,
      landedCost
    };
  }

  /**
   * Cierra la pestaña de Landed Cost y vuelve a la pestaña original de PO
   */
  async closeAndReturnToPO() {
    console.log('      🔙 Cerrando modal de Landed Cost...');
    await this.page.close();
    console.log('      ✅ Retornado a página de PO');
  }

  /**
   * Espera que el grid cargue completamente
   */
  async waitForGridLoad() {
    await this.gridContainer.waitFor({ state: 'visible', timeout: 15000 });
    await this.wait(1000);
  }

  /**
   * Convierte un string de moneda a número
   * Ej: "$1,234.56" -> 1234.56
   */
  static parseCurrency(value: string): number {
    return parseFloat(value.replace(/[$,]/g, ''));
  }

  /**
   * Valida que la suma de totales sea correcta con precisión decimal
   * 
   * @param totals - Objeto con los 3 totales
   * @param precision - Tolerancia de diferencia (default: 0.0001)
   * @returns true si la validación pasa
   */
  static validateTotalsSum(
    totals: { totalAmount: string; totalLanded: string; totalAmountPlusLanded: string },
    precision: number = 0.0001
  ): boolean {
    const amount = LandedCostModal.parseCurrency(totals.totalAmount);
    const landed = LandedCostModal.parseCurrency(totals.totalLanded);
    const sum = LandedCostModal.parseCurrency(totals.totalAmountPlusLanded);
    
    const calculatedSum = amount + landed;
    const diff = Math.abs(calculatedSum - sum);
    
    console.log(`\n🔢 VALIDACIÓN DE TOTALES:`);
    console.log(`   Amount:         ${amount}`);
    console.log(`   Landed:         ${landed}`);
    console.log(`   Sum (calc):     ${calculatedSum}`);
    console.log(`   Sum (actual):   ${sum}`);
    console.log(`   Diff:           ${diff}`);
    console.log(`   Precision:      ${precision}`);
    console.log(`   Valid:          ${diff < precision ? '✅ SÍ' : '❌ NO'}\n`);
    
    return diff < precision;
  }
}
