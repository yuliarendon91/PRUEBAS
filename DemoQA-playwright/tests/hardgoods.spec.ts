import { test, expect } from '@playwright/test';
import { LoginPage } from '../src/pages/LoginPage';
import { HardgoodsSearchPage } from '../src/pages/HardgoodsSearchPage';
import { HardgoodsEditPage } from '../src/pages/HardgoodsEditPage';
import { getCredentials } from '../src/helpers/auth';
import { setupPerformanceMonitoring } from '../src/helpers/metrics';
import hardgoodsData from '../src/data/hardgoods.data.json';

/**
 * Suite de pruebas para edición de Integration Codes en Hardgoods
 * 
 * Flujo:
 * 1. Login
 * 2. Navegar a Hardgoods Search
 * 3. Para cada tipo de hardgood:
 *    - Seleccionar tipo
 *    - Buscar
 *    - Editar primer registro
 *    - Validar/seleccionar vendor
 *    - Actualizar Integration Code
 *    - Guardar
 *    - Verificar mensaje de éxito
 * 
 * IMPORTANTE: La aplicación es muy lenta, se usan esperas de red (waitForResponse)
 * en lugar de timeouts fijos
 */
test.describe('REQ479834 - Hardgoods - Edit Integration Codes', () => {
  let loginPage: LoginPage;
  let hardgoodsSearchPage: HardgoodsSearchPage;
  let hardgoodsEditPage: HardgoodsEditPage;
  
  /**
   * Setup: Login antes de cada test
   */
  test.beforeEach(async ({ page }, testInfo) => {
    // Configurar métricas de performance
    const metrics = setupPerformanceMonitoring(page);
    
    // Instanciar Page Objects
    loginPage = new LoginPage(page);
    hardgoodsSearchPage = new HardgoodsSearchPage(page);
    hardgoodsEditPage = new HardgoodsEditPage(page);
    
    await test.step('Login con credenciales válidas', async () => {
      const projectName = process.env.PROJECT_NAME || 'alpha';
      const credentials = getCredentials(projectName);
      
      await loginPage.navigate('/');
      await loginPage.login(credentials.email, credentials.password);
      
      // Esperar que el login complete
      await page.waitForURL(/Main\.aspx/i, { timeout: 30000 });
      await testInfo.attach('login-success', {
        body: `✅ Login exitoso como ${credentials.email}`,
        contentType: 'text/plain'
      });
    });
    
    await test.step('Navegar a Hardgoods Search', async () => {
      await hardgoodsSearchPage.navigateFromMenu();
      await testInfo.attach('hardgoods-search-navigation', {
        body: '✅ Navegación a Hardgoods Search completada',
        contentType: 'text/plain'
      });
    });
    
    metrics.printSummary();
  });
  
  /**
   * Test principal: Iterar por cada tipo de hardgood
   * Data-driven con los tipos definidos en hardgoods.data.json
   */
  for (const hardgoodType of hardgoodsData.hardgoodTypes) {
    test(`Edit Integration Code for ${hardgoodType.name}`, async ({ page }, testInfo) => {
      // Configurar métricas
      const metrics = setupPerformanceMonitoring(page, {
        slowThreshold: 3000, // App es lenta, aumentamos threshold
        logSlowRequests: true,
        logErrorRequests: true
      });
      
      // Re-instanciar Page Objects con la página actual (ya instanciados en beforeEach)
      
      await test.step(`Select Hardgood Type: ${hardgoodType.name}`, async () => {
        await hardgoodsSearchPage.selectHardgoodType(hardgoodType.name);
        await hardgoodsSearchPage.screenshot(`03-${hardgoodType.name}-selected`);
      });
      
      await test.step('Search for records', async () => {
        await hardgoodsSearchPage.search();
        await hardgoodsSearchPage.expectGridHasResults();
        await hardgoodsSearchPage.screenshot(`04-${hardgoodType.name}-search-results`);
      });
      
      await test.step('Click Edit on first row', async () => {
        await hardgoodsSearchPage.clickEditFirstRow();
        // Esperar que el formulario de edición cargue (LENTO)
        await hardgoodsEditPage.waitForFormLoad();
        await hardgoodsEditPage.screenshot(`05-${hardgoodType.name}-edit-form`);
      });
      
      await test.step('Validate and select Vendor if empty', async () => {
        await hardgoodsEditPage.ensureVendorSelected();
        await hardgoodsEditPage.screenshot(`06-${hardgoodType.name}-vendor-selected`);
      });
      
      await test.step(`Update Integration Code to: ${hardgoodType.integrationCode}`, async () => {
        await hardgoodsEditPage.updateIntegrationCode(hardgoodType.integrationCode);
        await hardgoodsEditPage.screenshot(`07-${hardgoodType.name}-code-updated`);
      });
      
      await test.step('Save changes', async () => {
        await hardgoodsEditPage.save();
        await hardgoodsEditPage.screenshot(`08-${hardgoodType.name}-after-save`);
      }, { timeout: 45000 }); // Aumentado para permitir alertas y esperas de red
      
      await test.step('Verify save completed', async () => {
        await hardgoodsEditPage.expectSuccessMessage();
        await hardgoodsEditPage.screenshot(`09-${hardgoodType.name}-after-save-complete`);
        await testInfo.attach(`hardgood-${hardgoodType.name}-success`, {
          body: `✅ "${hardgoodType.name}" procesado exitosamente`,
          contentType: 'text/plain'
        });
      });
      
      // Imprimir resumen de métricas
      metrics.printSummary();
      
      // Validar que no haya demasiados requests lentos
      const slowRequests = metrics.getSlowRequests();
      if (slowRequests.length > 10) {
        await testInfo.attach(`slow-requests-${hardgoodType.name}`, {
          body: `⚠️ Se detectaron ${slowRequests.length} requests lentos (>3s)`,
          contentType: 'text/plain'
        });
      }
    });
  }
});
