import { test, expect } from '../src/helpers/test-extended';
import { LoginPage } from '../src/pages/LoginPage';
import { getCredentials } from '../src/helpers/auth';
import { setupPerformanceMonitoring } from '../src/helpers/metrics';
import loginData from '../src/data/login.data.json';

/**
 * Suite de pruebas para el flujo de Login
 */
test.describe('1.Login Flow - WebFlowers', () => {
  let loginPage: LoginPage;
  
  /**
   * Setup antes de cada test
   */
  test.beforeEach(async ({ page }) => {
    // Instanciar el Page Object
    loginPage = new LoginPage(page);
    
    // Navegar a la página de login (nueva sesión limpia)
    await loginPage.navigate('/');
    
    // Esperar que la página cargue completamente
    await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
    
    // Captura inicial
    await loginPage.screenshot('01-login-page-loaded');
  });
  
  /**
   * Cleanup después de cada test
   */
  test.afterEach(async ({ page, context }) => {
    // Cerrar todas las páginas/tabs abiertas
    const pages = context.pages();
    for (const p of pages) {
      await p.close().catch(() => {});
    }
    
    // Limpiar cookies y storage
    await context.clearCookies().catch(() => {});
    await context.clearPermissions().catch(() => {});
  });
  
  /**
   * Test 1: Login exitoso con credenciales válidas
   */
  test('should login successfully with valid credentials', async ({ page }) => {
    // Configurar monitoreo de performance
    const metrics = setupPerformanceMonitoring(page, {
      slowThreshold: 2000,
      logSlowRequests: true,
      logErrorRequests: true
    });
    
    // Obtener credenciales del ambiente actual
    const projectName = process.env.PROJECT_NAME || 'alpha';
    const credentials = getCredentials(projectName);
    
    await test.step('Verificar página de login cargada', async () => {
      await loginPage.expectToBeOnLoginPage();
      console.log(`✅ Página de login cargada correctamente`);
    });
    
    await test.step('Ingresar credenciales', async () => {
      await loginPage.login(credentials.email, credentials.password);
      await loginPage.screenshot('02-credentials-entered');
      console.log(`✅ Credenciales ingresadas: ${credentials.email}`);
    });
    
    await test.step('Verificar login exitoso', async () => {
      // Esperar a que la URL cambie (indicador de navegación exitosa)
      // Usamos waitForFunction para esperar que la URL no contenga '/login'
      await page.waitForFunction(() => !window.location.href.includes('/login'), { timeout: 10000 });
      
      // Captura después del login
      await loginPage.screenshot('03-after-login');
      
      // Verificar que ya no estamos en la página de login
      const currentUrl = await loginPage.getCurrentURL();
      console.log(`✅ URL después del login: ${currentUrl}`);
      
      // Verificar que la URL cambió (ajustar según tu aplicación)
      expect(currentUrl).not.toContain('/login');
      
      console.log(`✅ Login exitoso!`);
    });
    
    // Imprimir resumen de métricas
    metrics.printSummary();
    
    // Aserciones sobre performance
    const slowRequests = metrics.getSlowRequests();
    if (slowRequests.length > 0) {
      console.warn(`⚠️ Se detectaron ${slowRequests.length} requests lentos`);
    }
    
    // Opcional: Fallar el test si hay demasiados requests lentos
    // expect(slowRequests.length).toBeLessThan(5);
  });
  
  /**
   * Test 2: Login fallido con credenciales inválidas (usuario y contraseña incorrectos)
   */
  test('should show error with invalid credentials', async ({ page }) => {
    const metrics = setupPerformanceMonitoring(page);
    
    await test.step('Intentar login con credenciales inválidas', async () => {
      await loginPage.login(
        loginData.invalidCredentials.username,
        loginData.invalidCredentials.password
      );
      await loginPage.screenshot('04-invalid-credentials');
      console.log(`✅ Intento de login con credenciales inválidas`);
    });
    
    await test.step('Verificar mensaje de error', async () => {
      await loginPage.expectLoginError(loginData.invalidCredentials.expectedError);
      await loginPage.screenshot('05-error-message-shown');
      console.log(`✅ Mensaje de error mostrado: "${loginData.invalidCredentials.expectedError}"`);
    });
    
    await test.step('Verificar que permanece en login', async () => {
      await loginPage.expectToBeOnLoginPage();
      console.log(`✅ Usuario permanece en página de login`);
    });
    
    metrics.printSummary();
  });
  
  /**
   * Test 3: Login fallido con usuario incorrecto
   */
  test('should show error with invalid username', async ({ page }) => {
    const metrics = setupPerformanceMonitoring(page);
    
    await test.step('Intentar login con usuario incorrecto', async () => {
      await loginPage.login(
        loginData.invalidUsername.username,
        loginData.invalidUsername.password
      );
      await loginPage.screenshot('06-invalid-username');
      console.log(`✅ Intento de login con usuario incorrecto`);
    });
    
    await test.step('Verificar mensaje de error', async () => {
      await loginPage.expectLoginError(loginData.invalidUsername.expectedError);
      await loginPage.screenshot('07-error-invalid-username');
      console.log(`✅ Mensaje de error mostrado: "${loginData.invalidUsername.expectedError}"`);
    });
    
    metrics.printSummary();
  });
  
  /**
   * Test 4: Login fallido con contraseña incorrecta
   */
  test('should show error with invalid password', async ({ page }) => {
    const metrics = setupPerformanceMonitoring(page);
    
    await test.step('Intentar login con contraseña incorrecta', async () => {
      await loginPage.login(
        loginData.invalidPassword.username,
        loginData.invalidPassword.password
      );
      await loginPage.screenshot('08-invalid-password');
      console.log(`✅ Intento de login con contraseña incorrecta`);
    });
    
    await test.step('Verificar mensaje de error', async () => {
      await loginPage.expectLoginError(loginData.invalidPassword.expectedError);
      await loginPage.screenshot('09-error-invalid-password');
      console.log(`✅ Mensaje de error mostrado: "${loginData.invalidPassword.expectedError}"`);
    });
    
    metrics.printSummary();
  });
  
  /**
   * Test 5: Validación de campos vacíos
   */
  test('should show error with empty fields', async ({ page }) => {
    await test.step('Intentar login sin credenciales', async () => {
      await loginPage.login(
        loginData.emptyFields.username,
        loginData.emptyFields.password
      );
      await loginPage.screenshot('10-empty-fields');
      console.log(`✅ Intento de login con campos vacíos`);
    });
    
    await test.step('Verificar mensaje de error', async () => {
      await loginPage.expectLoginError(loginData.emptyFields.expectedError);
      await loginPage.screenshot('11-error-empty-fields');
      console.log(`✅ Mensaje de error mostrado: "${loginData.emptyFields.expectedError}"`);
    });
  });
});
