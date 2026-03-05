# 🛡️ Estándares de Calidad y Código

## 1. Jerarquía de Selectores (Evitar Flakiness)

El agente debe preferir selectores en este orden estricto (inspirado en Testing Library y Playwright Best Practices):

### Orden de Prioridad (De más robusto a menos robusto):

1. **Rol y Nombre Accesible** (🥇 MÁS RECOMENDADO)
   ```typescript
   page.getByRole('button', { name: /guardar/i })
   page.getByRole('textbox', { name: 'Email' })
   page.getByRole('link', { name: 'Siguiente' })
   ```
   *Beneficios*: Resistente a cambios de diseño, promueve accesibilidad, imita cómo usuarios interactúan.

2. **Etiqueta (Label)**
   ```typescript
   page.getByLabel('Nombre del Producto')
   page.getByLabel('Cantidad', { exact: true })
   ```
   *Uso*: Ideal para formularios con labels asociados.

3. **Placeholder**
   ```typescript
   page.getByPlaceholder('Ingrese cantidad')
   page.getByPlaceholder('Buscar productos...')
   ```
   *Uso*: Cuando no hay label visible pero sí placeholder.

4. **Texto Visible**
   ```typescript
   page.getByText('Bienvenido')
   page.getByText(/pedido confirmado/i)
   ```
   *Precaución*: Puede ser frágil si el texto cambia frecuentemente (traducciones, copywri ting).

5. **Test ID** (Último Recurso)
   ```typescript
   page.getByTestId('submit-btn')
   page.getByTestId('product-card-123')
   ```
   *Uso*: Solo cuando otros selectores no son viables. Requiere coordinación con desarrollo.

### 🚫 SELECTORES PROHIBIDOS

❌ **CSS Selectors Complejos**: 
```typescript
// NUNCA HACER ESTO:
page.locator('.container > div.form-wrapper > button:nth-child(3)')
page.locator('#app > div.main > section:last-of-type button')
```

❌ **XPaths Absolutos o Frágiles**:
```typescript
// NUNCA HACER ESTO:
page.locator('xpath=/html/body/div[2]/div/span')
page.locator('xpath=//div/div/button[@class="btn-primary"]')
```

### ✅ Excepciones Válidas

Solo usar `locator()` con CSS cuando:
- Se combina con otros métodos más robustos:
  ```typescript
  page.locator('article').getByRole('button', { name: 'Leer más' })
  ```
- Se usa filtrado por texto visible:
  ```typescript
  page.locator('li').filter({ hasText: 'Producto 2' }).getByRole('button')
  ```

---

## 2. Aserciones y Esperas

### Web-First Assertions (Obligatorio)

✅ **USAR** - Aserciones con auto-waiting integrado:
```typescript
// Visibilidad
await expect(page.getByRole('alert')).toBeVisible();
await expect(page.getByText('Error')).toBeHidden();

// Contenido
await expect(page.getByRole('heading')).toHaveText('Dashboard');
await expect(page.locator('.price')).toContainText('$99.99');

// Estados
await expect(page.getByRole('button', { name: 'Submit' })).toBeEnabled();
await expect(page.getByLabel('Email')).toHaveValue('user@example.com');
await expect(page.getByRole('checkbox')).toBeChecked();

// Contadores
await expect(page.getByRole('listitem')).toHaveCount(5);
```

❌ **PROHIBIDO** - Aserciones manuales sin espera:
```typescript
// NUNCA HACER ESTO:
expect(await page.getByText('welcome').isVisible()).toBe(true);
const text = await page.locator('.message').textContent();
expect(text).toBe('Success');
```

### Esperas Explícitas

✅ **USAR** - Esperas basadas en eventos del navegador:
```typescript
// Esperar respuesta de API antes de verificar UI
await page.waitForResponse(response => 
  response.url().includes('/api/products') && response.status() === 200
);

// Esperar navegación
await page.waitForURL('**/dashboard');
await page.waitForLoadState('networkidle');

// Esperar función personalizada
await page.waitForFunction(() => window.appReady === true);
```

❌ **PROHIBIDO** - Esperas arbitrarias con timeout:
```typescript
// NUNCA HACER ESTO:
await page.waitForTimeout(5000);  // ❌ Tiempo muerto arbitrario
await new Promise(resolve => setTimeout(resolve, 3000)); // ❌ Peor aún
```

---

## 3. Captura de Métricas (Performance Monitoring)

### Implementación Obligatoria en Cada Test

Cada test generado DEBE incluir monitoreo de rendimiento:

```typescript
import { test, expect } from '@playwright/test';

test('crear producto con métricas', async ({ page }) => {
  // 📊 Inicializar colector de métricas
  const metrics: Array<{ method: string; url: string; duration: number; status: number }> = [];
  
  page.on('requestfinished', async (request) => {
    const response = await request.response();
    if (response) {
      const timing = request.timing();
      const metric = {
        method: request.method(),
        url: request.url(),
        duration: timing.responseEnd,
        status: response.status()
      };
      
      metrics.push(metric);
      
      // ⚠️ Detectar requests lentos (threshold: 2000ms)
      if (timing.responseEnd > 2000) {
        console.warn(`⚠️ [SLOW REQUEST] ${request.method()} ${request.url()} - ${timing.responseEnd.toFixed(0)}ms`);
      }
      
      // ❌ Detectar errores HTTP
      if (response.status() >= 400) {
        console.error(`❌ [HTTP ERROR] ${response.status()} - ${request.url()}`);
      }
    }
  });

  // ... resto del test ...

  // 📈 Log resumen al final
  console.log(`\n📊 Métricas de la prueba:`);
  console.log(`Total de requests: ${metrics.length}`);
  const avgDuration = metrics.reduce((acc, m) => acc + m.duration, 0) / metrics.length;
  console.log(`Tiempo promedio: ${avgDuration.toFixed(0)}ms`);
  
  const slowRequests = metrics.filter(m => m.duration > 2000);
  if (slowRequests.length > 0) {
    console.log(`⚠️ Requests lentos: ${slowRequests.length}`);
  }
});
```

### Función Helper Reutilizable

Crear en `src/helpers/metrics.ts`:

```typescript
export function setupPerformanceMonitoring(page: Page) {
  const metrics: RequestMetric[] = [];
  
  page.on('requestfinished', async (request) => {
    // Implementación arriba
  });
  
  return {
    getMetrics: () => metrics,
    getSlowRequests: (threshold = 2000) => metrics.filter(m => m.duration > threshold),
    printSummary: () => {
      // Log formateado
    }
  };
}
```

---

## 4. Manejo de Errores y Recuperación

### Estrategia de Retry Inteligente

```typescript
// playwright.config.ts
export default defineConfig({
  retries: process.env.CI ? 2 : 0,  // Retry solo en CI
  timeout: 30000,
  expect: {
    timeout: 10000  // Timeout para aserciones individuales
  }
});
```

### Capturas de Pantalla en Fallos

```typescript
test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus) {
    // Captura automática en fallo
    const screenshot = await page.screenshot({ 
      path: `screenshots/${testInfo.title}-${Date.now()}.png`,
      fullPage: true 
    });
    await testInfo.attach('screenshot', { 
      body: screenshot, 
      contentType: 'image/png' 
    });
  }
});
```

### Capturas de Pantalla en Pasos del Test (Best Practice)

**IMPORTANTE**: Para que las capturas aparezcan en el reporte HTML de Playwright, SIEMPRE usar `test.info().attach()`:

```typescript
// ✅ CORRECTO - Aparece en reporte HTML
await test.step('Ingresar credenciales', async () => {
  await loginPage.login(email, password);
  
  const screenshot = await page.screenshot({ 
    path: `screenshots/credentials-entered-${Date.now()}.png`,
    fullPage: true 
  });
  
  await test.info().attach('Credenciales ingresadas', {
    body: screenshot,
    contentType: 'image/png'
  });
});

// ✅ MEJOR - Método helper en BasePage
// src/pages/BasePage.ts
async screenshot(name: string, fullPage: boolean = true) {
  const timestamp = Date.now();
  const screenshotPath = `screenshots/${name}-${timestamp}.png`;
  
  const screenshot = await this.page.screenshot({ 
    path: screenshotPath,
    fullPage 
  });
  
  // Adjuntar al reporte (CRÍTICO para visibilidad en HTML report)
  await test.info().attach(name, {
    body: screenshot,
    contentType: 'image/png'
  });
  
  return screenshotPath;
}

// Uso en test
await loginPage.screenshot('02-credentials-entered');
```

❌ **INCORRECTO** - Solo guarda archivo, NO aparece en reporte:
```typescript
// MAL - No se adjunta al reporte
await page.screenshot({ path: 'screenshot.png' });
```

---

## 5. Organización de Código

### Estructura de Page Objects

```typescript
// src/pages/BasePage.ts
export class BasePage {
  constructor(protected page: Page) {}
  
  async navigate(path: string) {
    await this.page.goto(path);  // Usa baseURL del config
  }
  
  async screenshot(name: string) {
    await this.page.screenshot({ path: `screenshots/${name}.png` });
  }
}

// src/pages/LoginPage.ts
export class LoginPage extends BasePage {
  // Locators como propiedades readonly
  readonly emailInput = this.page.getByLabel('Email');
  readonly passwordInput = this.page.getByLabel('Password');
  readonly submitButton = this.page.getByRole('button', { name: /login|ingresar/i });
  readonly errorMessage = this.page.getByRole('alert');
  
  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }
  
  async expectLoginError(message: string) {
    await expect(this.errorMessage).toContainText(message);
  }
}
```

### Estructura de Tests

```typescript
import { test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import testData from '../data/login.data.json';

test.describe('Login Flow', () => {
  let loginPage: LoginPage;
  
  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.navigate('/login');
  });
  
  test('successful login with valid credentials', async ({ page }) => {
    const { email, password } = testData.validUser;
    
    await loginPage.login(email, password);
    await expect(page).toHaveURL(/dashboard/);
  });
  
  test('show error with invalid credentials', async () => {
    const { email, password } = testData.invalidUser;
    
    await loginPage.login(email, password);
    await loginPage.expectLoginError('Invalid credentials');
  });
});
```

---

## 6. Datos de Prueba

### Separación de Configuración vs Datos

#### `.env` - Configuración de Infraestructura (NO COMMITEAR)
```bash
# Ambientes
ALPHA_URL=https://alpha.example.com
ALPHA_USER=qa_alpha@test.com
ALPHA_PASS=SecurePass123!

BETA_URL=https://beta.example.com
BETA_USER=qa_beta@test.com
BETA_PASS=SecurePass456!

PROD_URL=https://example.com
PROD_USER=qa_prod@test.com
PROD_PASS=SecurePass789!
```

#### JSON - Datos Transaccionales (SÍ COMMITEAR)
```json
{
  "crearProducto": {
    "nombre": "Laptop HP Pavilion",
    "categoria": "Electrónica",
    "precio": 899.99,
    "stock": 50,
    "descripcion": "Laptop de alto rendimiento"
  },
  "editarProducto": {
    "nombre": "Laptop HP Pavilion 15",
    "precio": 949.99,
    "stock": 45
  }
}
```

### Acceso a Credenciales desde Tests

Crear `src/helpers/auth.ts`:
```typescript
import * as dotenv from 'dotenv';
dotenv.config();

export function getCredentials(env: string) {
  const envUpper = env.toUpperCase();
  return {
    email: process.env[`${envUpper}_USER`],
    password: process.env[`${envUpper}_PASS`],
    baseUrl: process.env[`${envUpper}_URL`]
  };
}

// Uso en test:
const creds = getCredentials(process.env.TEST_ENV || 'alpha');
```

---

## 7. Naming Conventions

### Archivos
- Tests: `*.spec.ts` (ej. `crear-producto.spec.ts`)
- Page Objects: PascalCase (ej. `ProductPage.ts`)
- Datos: `*.data.json` (ej. `producto.data.json`)
- Helpers: camelCase (ej. `authHelper.ts`)

### Tests y Describes
```typescript
// ✅ Descriptivo, en lenguaje natural
test('should create a new product with valid data', async ({ page }) => {});

// ✅ Usa describe para agrupar
test.describe('Product Management', () => {
  test.describe('Create Product', () => {
    test('creates product successfully', async ({ page }) => {});
    test('shows validation error for empty name', async ({ page }) => {});
  });
});

// ❌ Nombres técnicos o crípticos
test('test1', async ({ page }) => {});  // MAL
test('CP_001', async ({ page }) => {});  // MAL
```

---

## 8. CI/CD y Trazabilidad

### Configuración de Traces

```typescript
// playwright.config.ts
export default defineConfig({
  use: {
    trace: 'on-first-retry',  // Solo en primer retry
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  }
});
```

### Reporters

```typescript
reporter: [
  ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ['json', { outputFile: 'test-results/results.json' }],
  ['junit', { outputFile: 'test-results/junit.xml' }],
  ['list']  // Para logs en consola
]
```

---

## 9. Linting y TypeScript

### ESLint Rules (Requerido)

```json
{
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended"
  ],
  "rules": {
    "@typescript-eslint/no-floating-promises": "error",
    "@typescript-eslint/await-thenable": "error",
    "no-console": ["warn", { "allow": ["warn", "error", "info"] }]
  }
}
```

### Pre-commit Checks

```bash
# Antes de commit:
npm run lint
npm run type-check  # tsc --noEmit
npm run test:smoke  # Tests rápidos
```

---

## 10. Paralelización y Optimización

### Configuración Recomendada

```typescript
export default defineConfig({
  workers: process.env.CI ? 2 : undefined,  // Auto en local
  fullyParallel: true,
  forbidOnly: !!process.env.CI,  // No permitir .only en CI
  
  use: {
    actionTimeout: 10000,
    navigationTimeout: 30000
  }
});
```

### Tests Paralelos en Mismo Archivo

```typescript
// Por defecto tests en el mismo archivo corren secuencialmente
// Para paralelizar dentro del mismo archivo:
test.describe.configure({ mode: 'parallel' });

test.describe('Parallel Suite', () => {
  test('test 1', async ({ page }) => {});
  test('test 2', async ({ page }) => {});  // Corre en paralelo con test 1
});
```

---

## 📚 Referencias

- [Playwright Best Practices](https://playwright.dev/docs/best-practices)
- [Testing Library Principles](https://testing-library.com/docs/queries/about/#priority)
- [Web Content Accessibility Guidelines (WCAG)](https://www.w3.org/WAI/WCAG21/quickref/)
