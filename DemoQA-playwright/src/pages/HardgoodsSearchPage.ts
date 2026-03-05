import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Page Object para la página de búsqueda de Hardgoods
 * Maneja la búsqueda y listado de productos hardgoods
 */
export class HardgoodsSearchPage extends BasePage {
  // Locators
  readonly hardgoodTypeDropdown: Locator;
  readonly searchButton: Locator;
  readonly resultsGrid: Locator;
  readonly gridLoadingOverlay: Locator;
  readonly firstRowEditButton: Locator;
  
  /**
   * Constructor
   * @param page - Instancia de Page de Playwright
   */
  constructor(page: Page) {
    super(page);
    
    // NOTA: La aplicación usa Angular Material (md-select), NO <select> HTML estándar
    // El formulario está en frame 'main' después de navegar
    // Estos locators se usan relativos al frame, no al page principal
    
    // Angular Material dropdown (aria-label="Type: Cardboards")
    this.hardgoodTypeDropdown = page.locator('md-select[aria-label*="Type"]').first();
    this.searchButton = page.locator('button:has-text("Search")').first();
    
    // Selectores para AgGrid
    this.resultsGrid = page.locator('.ag-root, [role="grid"]');
    this.gridLoadingOverlay = page.locator('.ag-overlay-loading-wrapper, .ag-overlay');
    
    // Selector para botón Edit en primera fila
    // Busca en la primera fila del grid el botón Edit (última columna)
    this.firstRowEditButton = page.locator('.ag-row[row-index="0"], .ag-row:first-child')
      .locator('button:has-text("Edit"), a:has-text("Edit"), input[value="Edit"]')
      .first();
  }
  
  /**
   * Navega a la página de Hardgoods desde el menú
   * IMPORTANTE: La aplicación usa frames (legacy ASP.NET)
   * El menú está en Frame 2 (MenuHtml5.aspx)
   * El contenido se carga en Frame 3 (ContentFrame)
   */
  async navigateFromMenu() {
    console.log('🧭 Iniciando navegación: Hardgoods -> Search');
    
    // Buscar el frame del menú por NAME (Frame 2: left_page1 / MenuHtml5.aspx)
    const menuFrame = this.page.frames().find(f => f.name() === 'left_page1');
    
    if (!menuFrame) {
      throw new Error('❌ Frame de menú no encontrado! Se esperaba frame con name="left_page1"');
    }
    
    console.log(`✅ Frame de menú encontrado: ${menuFrame.url()}`);
    
    // Esperar a que el menú esté listo
    await this.wait(2000);
    await this.waitForLoadingComplete();
    
    // Paso 1: Click en Hardgoods (módulo principal)
    // NOTA: Usar evaluate porque el elemento puede no ser visible en el DOM
    console.log('  ▶️  Haciendo clic en Hardgoods...');
    const hardgoodsMenu = menuFrame.locator('xpath=(//div[contains(text(), "Hardgoods")])[2]');
    await hardgoodsMenu.evaluate((el: HTMLElement) => el.click());
    await this.wait(1500);
    await this.waitForLoadingComplete();
    
    // Paso 2: Click en Search
    console.log('  ▶️  Haciendo clic en Search...');
    const searchMenu = menuFrame.locator('a[href*="NewSearchHardgoods.aspx"]').first();
    await searchMenu.evaluate((el: HTMLElement) => el.click());
    await this.wait(2000);
    await this.waitForLoadingComplete();
    
    console.log('✅ Navegación completada');
    
    // Esperar que el frame 'main' cargue con el formulario de búsqueda
    await this.wait(2000);
    
    // Buscar el frame de contenido por NAME (más confiable que URL)
    const contentFrame = this.page.frames().find(f => f.name() === 'main');
    
    if (!contentFrame) {
      throw new Error('❌ Frame "main" no encontrado! La página no cargó correctamente');
    }
    
    console.log(`✅ Frame de contenido encontrado: ${contentFrame.url()}`);
    
    // Esperar md-select de Angular Material EN EL FRAME
    // NOTA: La aplicación usa aria-label="Type: Cardboards" por defecto
    const dropdown = contentFrame.locator('md-select[aria-label*="Type"]').first();
    await dropdown.waitFor({ state: 'visible', timeout: 30000 });
    console.log(`✅ Página de búsqueda de Hardgoods cargada`);
    
    await this.screenshot('01-hardgoods-search-page');
  }
  
  /**
   * Selecciona un tipo de hardgood del dropdown (Angular Material)
   * @param hardgoodType - Nombre del tipo (ej: "Cardboards")
   * 
   * NOTA: Angular Material md-select requiere:
   * 1. Click en el md-select para abrir el menú
   * 2. Click en la opción md-option con el texto deseado
   * 3. Las opciones se renderizan DENTRO DEL FRAME, no en el page principal
   */
  async selectHardgoodType(hardgoodType: string) {
    // Buscar en frame 'main'
    const mainFrame = this.page.frames().find(f => f.name() === 'main');
    if (!mainFrame) throw new Error('Frame main no encontrado');
    
    const dropdown = mainFrame.locator('md-select[aria-label*="Type"]').first();
    
    // Click para abrir el dropdown
    await dropdown.click();
    await this.page.waitForTimeout(500); // Esperar animación de apertura
    
    // ⭐ CRÍTICO: Las opciones están en el FRAME, no en el page
    const option = mainFrame.locator(`md-option:has-text("${hardgoodType}")`).first();
    await option.click();
    
    console.log(`✅ Tipo seleccionado: ${hardgoodType}`);
    await this.page.waitForTimeout(500); // Esperar que se cierre el menú
  }
  
  /**
   * Ejecuta la búsqueda y espera los resultados
   * CRÍTICO: La aplicación es lenta, esperamos el grid directamente
   */
  async search() {
    // Click en Search - buscar en frame
    const mainFrame = this.page.frames().find(f => f.name() === 'main');
    if (!mainFrame) throw new Error('Frame main no encontrado');
    
    const searchBtn = mainFrame.locator('button:has-text("Search")').first();
    await searchBtn.click();
    console.log(`✅ Click en botón Search`);
    
    // Esperar que aparezca el grid en el frame
    // NOTA: No confiamos en waitForResponse porque la aplicación es lenta y puede no disparar eventos
    await this.page.waitForLoadState('domcontentloaded', { timeout: 30000 }).catch(() => {});
    await this.page.waitForTimeout(3000); // Dar tiempo a la aplicación para renderizar
    
    // Esperar que el grid tenga datos (primera fila visible) EN EL FRAME
    const firstRow = mainFrame.locator('.ag-row[row-index="0"], .ag-row:first-child').first();
    await firstRow.waitFor({ state: 'attached', timeout: 60000 });
    
    console.log(`✅ Grid cargado con resultados`);
    
    await this.screenshot('02-search-results');
  }
  
  /**
   * Hace click en el botón Edit de la primera fila
   * NOTA: El botón Edit es un ícono MD "mode_edit" en la última celda
   * AgGrid virtualiza, así que usamos force:true
   */
  async clickEditFirstRow() {
    const mainFrame = this.page.frames().find(f => f.name() === 'main');
    if (!mainFrame) throw new Error('Frame main no encontrado');
    
    // El "botón" Edit es un ícono material "mode_edit" en la celda col-id="0"
    const editCell = mainFrame.locator('.ag-row[row-index="0"] .ag-cell[col-id="0"], .ag-row:first-child .ag-cell[col-id="0"]').first();
    
    // AgGrid virtualiza filas, así que usamos force:true
    await editCell.click({ force: true, timeout: 30000 });
    console.log(`✅ Click en ícono Edit de primera fila`);
    
    // Esperar navegación o modal (la app es lenta)
    await this.page.waitForLoadState('domcontentloaded', { timeout: 60000 });
    await this.page.waitForTimeout(2000);
  }
  
  /**
   * Verifica que el grid tenga resultados
   * NOTA: AgGrid usa virtualización, las filas pueden estar hidden pero attached
   */
  async expectGridHasResults() {
    const mainFrame = this.page.frames().find(f => f.name() === 'main');
    if (!mainFrame) throw new Error('Frame main no encontrado');
    
    const grid = mainFrame.locator('.ag-root, [class*="ag-"]').first();
    const firstRow = mainFrame.locator('.ag-row[row-index="0"], .ag-row:first-child').first();
    
    await expect(grid).toBeVisible({ timeout: 30000 });
    // IMPORTANTE: AgGrid virtualiza filas, así que verificamos attached en vez de visible
    await expect(firstRow).toBeAttached({ timeout: 30000 });
    
    console.log('✅ Grid con resultados verificado');
  }
}
