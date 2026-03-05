# 🏗️ Arquitectura del Framework de Automatización

## 1. Patrón de Diseño: Page Object Model (POM) Modular

No escribimos scripts planos. Usamos clases encapsuladas siguiendo el patrón oficial de Playwright.

### Estructura de Directorios

```
/Volumes/DATOS/GHT/QA/
├── .github/
│   └── copilot-instructions.md          # Instrucciones para agentes IA
├── docs/
│   ├── ARCHITECTURE.md                   # Este archivo
│   ├── STANDARDS.md                      # Estándares de código
│   └── EXECUTION_LOG.md                  # Log de ejecución
├── src/
│   ├── pages/                           # Page Objects
│   │   ├── BasePage.ts                  # Clase base con métodos comunes
│   │   ├── LoginPage.ts
│   │   └── ProductPage.ts
│   ├── routines/                        # Flujos multi-página
│   │   ├── LoginRoutine.ts
│   │   └── CheckoutRoutine.ts
│   ├── helpers/                         # Utilidades
│   │   ├── auth.ts                      # Manejo de credenciales
│   │   ├── metrics.ts                   # Monitoreo de performance
│   │   └── data.ts                      # Helpers para cargar JSONs
│   └── data/                            # Datos de prueba (JSON)
│       ├── login.data.json
│       └── producto.data.json
├── tests/                               # Test specs
│   ├── login.spec.ts
│   └── productos/
│       ├── crear-producto.spec.ts
│       └── editar-producto.spec.ts
├── screenshots/                         # Capturas generadas
├── playwright-report/                   # Reportes HTML
├── test-results/                        # Resultados JSON/JUnit
├── .env                                 # Variables de entorno (NO COMMITEAR)
├── .env.example                         # Template de variables
├── playwright.config.ts                 # Configuración de Playwright
├── package.json
└── tsconfig.json
```

### Componentes Principales

#### A. Page Objects (`src/pages/`)

Representación de pantallas de la aplicación como clases TypeScript.

**Características clave:**
- Herencia de `BasePage` para métodos comunes
- Locators definidos como propiedades `readonly`
- Métodos públicos que representan acciones de usuario
- Sin lógica de negocio compleja (eso va en Routines)

**Ejemplo:**
```typescript
// src/pages/BasePage.ts
export class BasePage {
  constructor(protected page: Page) {}
  
  async navigate(path: string) {
    await this.page.goto(path);  // Usa baseURL del config
  }
}

// src/pages/LoginPage.ts
export class LoginPage extends BasePage {
  readonly emailInput = this.page.getByLabel('Email');
  readonly passwordInput = this.page.getByLabel('Password');
  readonly submitButton = this.page.getByRole('button', { name: /login/i });
  
  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }
}
```

#### B. Routines (`src/routines/`)

Flujos de negocio que orquestan múltiples Page Objects.

**Cuándo usar:**
- Flujo span múltiples páginas (ej. Login → Dashboard → Action)
- Necesitas validaciones complejas entre pasos
- Quieres reutilizar secuencias completas en varios tests

**Ejemplo:**
```typescript
// src/routines/LoginRoutine.ts
export class LoginRoutine {
  constructor(
    private loginPage: LoginPage,
    private dashboardPage: DashboardPage
  ) {}
  
  async loginAndVerifyDashboard(credentials: Credentials) {
    await this.loginPage.navigate('/login');
    await this.loginPage.login(credentials.email, credentials.password);
    
    // Esperar navegación a dashboard
    await expect(this.dashboardPage.page).toHaveURL(/dashboard/);
    
    // Validar que el token se guardó
    const storage = await this.dashboardPage.page.context().storageState();
    expect(storage.cookies.some(c => c.name === 'auth_token')).toBe(true);
  }
}
```

---

## 2. Estrategia de Datos (Data-Driven Testing)

### Principio Fundamental: Separación de Responsabilidades

**Configuración vs Datos vs Código**

| Tipo | Ubicación | Contenido | Commitear? |
|------|-----------|-----------|------------|
| **Configuración** | `.env` | URLs, credenciales, API keys | ❌ NO |
| **Datos de Prueba** | `src/data/*.json` | Datos de negocio (productos, cantidades, etc.) | ✅ SÍ |
| **Código** | `src/pages/`, `tests/` | Lógica de automatización | ✅ SÍ |

### A. Configuración de Ambientes (.env)

Variables de infraestructura que cambian por ambiente.

**Archivo:** `.env` (agregarlo a `.gitignore`)

```env
# Ambiente Alpha (Desarrollo)
ALPHA_URL=https://alpha.example.com
ALPHA_USER=qa_alpha@test.com
ALPHA_PASS=SecurePass123!

# Ambiente Beta (Staging)
BETA_URL=https://beta.example.com
BETA_USER=qa_beta@test.com
BETA_PASS=SecurePass456!

# Ambiente Prod (Producción)
PROD_URL=https://example.com
PROD_USER=qa_prod@test.com
PROD_PASS=SecurePass789!

# Configuración adicional
API_TIMEOUT=30000
HEADLESS=true
```

**Importante:** Crear también `.env.example` (SÍ commitear) con placeholders:
```env
ALPHA_URL=https://your-alpha-url.com
ALPHA_USER=your-alpha-user
ALPHA_PASS=your-alpha-password
...
```

### B. Datos de Prueba (JSON)

Datos transaccionales específicos del test. Pueden variar por ambiente si es necesario.

**Archivo:** `src/data/crear-producto.data.json`

```json
{
  "productoBasico": {
    "nombre": "Laptop HP Pavilion",
    "categoria": "Electrónica",
    "precio": 899.99,
    "stock": 50,
    "descripcion": "Laptop de alto rendimiento para uso profesional"
  },
  "productoConDescuento": {
    "nombre": "Mouse Inalámbrico",
    "categoria": "Accesorios",
    "precio": 29.99,
    "descuento": 15,
    "stock": 200
  },
  "productoInvalido": {
    "nombre": "",
    "categoria": "Sin categoría",
    "precio": -10,
    "stock": 0
  }
}
```

**Opción: Datos específicos por ambiente:**

Si necesitas datos diferentes por ambiente:

```json
{
  "alpha": {
    "productoBasico": {
      "nombre": "Test Product Alpha",
      "precio": 10.00
    }
  },
  "beta": {
    "productoBasico": {
      "nombre": "Test Product Beta",
      "precio": 15.00
    }
  },
  "prod": {
    "productoBasico": {
      "nombre": "Real Product",
      "precio": 899.99
    }
  }
}
```

### C. Carga de Datos en Tests

**Helper de carga:** `src/helpers/data.ts`

```typescript
import * as fs from 'fs';
import * as path from 'path';

export function loadTestData<T>(fileName: string, environment?: string): T {
  const filePath = path.join(__dirname, '../data', fileName);
  const rawData = fs.readFileSync(filePath, 'utf-8');
  const data = JSON.parse(rawData);
  
  // Si hay nodos por ambiente y se especificó uno
  if (environment && data[environment]) {
    return data[environment];
  }
  
  return data;
}

// Uso en test:
const testData = loadTestData<ProductData>('producto.data.json');
```

---

## 3. Configuración Multi-Ambiente (playwright.config.ts)

### Proyectos de Playwright

Cada ambiente es un "proyecto" separado con su propia configuración.

```typescript
import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  testDir: './tests',
  timeout: 30000,
  expect: {
    timeout: 10000
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  
  reporter: [
    ['html', { outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['list']
  ],
  
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10000
  },
  
  projects: [
    {
      name: 'alpha',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.ALPHA_URL,
        storageState: 'auth/alpha-auth.json'  // Estado de autenticación
      }
    },
    {
      name: 'beta',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BETA_URL,
        storageState: 'auth/beta-auth.json'
      }
    },
    {
      name: 'prod',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.PROD_URL,
        storageState: 'auth/prod-auth.json'
      }
    }
  ]
});
```

### Comandos de Ejecución

```bash
# Ejecutar en Alpha (default)
npx playwright test --project=alpha

# Ejecutar en Beta
npx playwright test --project=beta

# Ejecutar en Prod
npx playwright test --project=prod

# Ejecutar un test específico en Beta
npx playwright test crear-producto.spec.ts --project=beta

# Ejecutar en modo UI (interactivo)
npx playwright test --ui --project=alpha

# Ejecutar con debug
npx playwright test --debug --project=alpha

# Ejecutar solo tests marcados como @smoke
npx playwright test --grep @smoke --project=alpha
```

---

## 4. Gestión de Autenticación

### Estrategia: Reutilización de Estado (Storage State)

En lugar de hacer login en cada test, Playwright permite guardar el estado de autenticación y reutilizarlo.

### Setup de Autenticación Global

**Archivo:** `tests/setup/auth.setup.ts`

```typescript
import { test as setup } from '@playwright/test';
import { LoginPage } from '../../src/pages/LoginPage';
import { getCredentials } from '../../src/helpers/auth';

const authFiles = {
  alpha: 'auth/alpha-auth.json',
  beta: 'auth/beta-auth.json',
  prod: 'auth/prod-auth.json'
};

setup('authenticate', async ({ page, request }, testInfo) => {
  const projectName = testInfo.project.name as keyof typeof authFiles;
  const credentials = getCredentials(projectName);
  
  const loginPage = new LoginPage(page);
  await loginPage.navigate('/login');
  await loginPage.login(credentials.email, credentials.password);
  
  // Esperar que el login sea exitoso
  await page.waitForURL(/dashboard/);
  
  // Guardar el estado (cookies, localStorage, sessionStorage)
  await page.context().storageState({ path: authFiles[projectName] });
});
```

**Configuración en playwright.config.ts:**

```typescript
export default defineConfig({
  projects: [
    {
      name: 'setup-alpha',
      testMatch: /.*\.setup\.ts/
    },
    {
      name: 'alpha',
      use: {
        baseURL: process.env.ALPHA_URL,
        storageState: 'auth/alpha-auth.json'
      },
      dependencies: ['setup-alpha']  // Ejecuta setup antes
    }
    // Repetir para beta y prod
  ]
});
```

**Beneficios:**
- Login se ejecuta UNA sola vez antes de todos los tests
- Tests son más rápidos (no login repetido)
- Reduce flakiness de autenticación

---

## 5. Monitoreo de Performance y Métricas

### Implementación Automática en Tests

Cada test debe capturar métricas de red automáticamente usando el helper de `metrics.ts`.

**Archivo:** `src/helpers/metrics.ts`

```typescript
import { Page } from '@playwright/test';

export interface RequestMetric {
  method: string;
  url: string;
  status: number;
  duration: number;
  timestamp: string;
}

export function setupPerformanceMonitoring(page: Page, options = { slowThreshold: 2000 }) {
  const metrics: RequestMetric[] = [];
  
  page.on('requestfinished', async (request) => {
    const response = await request.response();
    if (response) {
      const timing = request.timing();
      const metric: RequestMetric = {
        method: request.method(),
        url: request.url(),
        status: response.status(),
        duration: timing.responseEnd,
        timestamp: new Date().toISOString()
      };
      
      metrics.push(metric);
      
      // Log automático de requests problemáticos
      if (timing.responseEnd > options.slowThreshold) {
        console.warn(`⚠️ [SLOW] ${metric.method} ${metric.url} - ${metric.duration.toFixed(0)}ms`);
      }
      
      if (response.status() >= 400) {
        console.error(`❌ [ERROR] ${metric.status} - ${metric.url}`);
      }
    }
  });
  
  return {
    getMetrics: () => metrics,
    getSlowRequests: (threshold = options.slowThreshold) => 
      metrics.filter(m => m.duration > threshold),
    getErrorRequests: () => 
      metrics.filter(m => m.status >= 400),
    printSummary: () => {
      console.log(`\n📊 Performance Summary:`);
      console.log(`Total requests: ${metrics.length}`);
      if (metrics.length > 0) {
        const avgDuration = metrics.reduce((acc, m) => acc + m.duration, 0) / metrics.length;
        console.log(`Average duration: ${avgDuration.toFixed(0)}ms`);
        const slow = metrics.filter(m => m.duration > options.slowThreshold).length;
        if (slow > 0) console.log(`⚠️ Slow requests: ${slow}`);
        const errors = metrics.filter(m => m.status >= 400).length;
        if (errors > 0) console.log(`❌ Failed requests: ${errors}`);
      }
    }
  };
}
```

**Uso en Test:**

```typescript
import { test, expect } from '@playwright/test';
import { setupPerformanceMonitoring } from '../src/helpers/metrics';

test('crear producto con monitoreo', async ({ page }) => {
  const metrics = setupPerformanceMonitoring(page);
  
  // ... tu test aquí ...
  
  // Al final del test
  metrics.printSummary();
  
  // Opcional: Aserciones sobre performance
  const slowRequests = metrics.getSlowRequests();
  expect(slowRequests.length).toBeLessThan(5);  // Max 5 requests lentos
});
```

---

## 6. Fixtures Personalizados

### Extender Funcionalidad de Playwright

Los fixtures permiten inyectar dependencias y setup automático en tests.

**Archivo:** `src/fixtures/pageFixtures.ts`

```typescript
import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { ProductPage } from '../pages/ProductPage';
import { setupPerformanceMonitoring } from '../helpers/metrics';

type PageFixtures = {
  loginPage: LoginPage;
  productPage: ProductPage;
  metrics: ReturnType<typeof setupPerformanceMonitoring>;
};

export const test = base.extend<PageFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  
  productPage: async ({ page }, use) => {
    await use(new ProductPage(page));
  },
  
  metrics: async ({ page }, use) => {
    const metrics = setupPerformanceMonitoring(page);
    await use(metrics);
    metrics.printSummary();  // Auto-imprime al final
  }
});

export { expect } from '@playwright/test';
```

**Uso simplificado en Tests:**

```typescript
import { test, expect } from '../src/fixtures/pageFixtures';

test('login con fixtures', async ({ loginPage, metrics }) => {
  // loginPage ya está instanciado
  await loginPage.navigate('/login');
  await loginPage.login('user@test.com', 'password');
  
  // metrics ya está capturando automáticamente
  // No necesitas hacer nada más, se imprimirá al final
});
```

---

## 7. Estrategia de Reportes y Trazas

### Configuración de Reporters

```typescript
reporter: [
  ['html', { 
    outputFolder: 'playwright-report',
    open: 'never'  // No abrir automáticamente
  }],
  ['json', { 
    outputFile: 'test-results/results.json' 
  }],
  ['junit', { 
    outputFile: 'test-results/junit.xml'  // Para CI/CD
  }],
  ['list']  // Output en consola durante ejecución
]
```

### Trazas (Traces)

Las trazas son grabaciones completas de la ejecución del test (DOM snapshots, network, console logs).

**Configuración:**
```typescript
use: {
  trace: 'on-first-retry',  // Solo si el test falla y hace retry
  screenshot: 'only-on-failure',
  video: 'retain-on-failure'
}
```

**Ver trazas:**
```bash
# Abrir reporte HTML que contiene links a trazas
npx playwright show-report

# Abrir traza específica directamente
npx playwright show-trace test-results/trace.zip
```

---

## 8. Integración con CI/CD

### GitHub Actions Example

**Archivo:** `.github/workflows/playwright.yml`

```yaml
name: Playwright Tests

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  test-alpha:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      
      - name: Install dependencies
        run: npm ci
      
      - name: Install Playwright Browsers
        run: npx playwright install --with-deps chromium
      
      - name: Run Alpha Tests
        env:
          ALPHA_URL: ${{ secrets.ALPHA_URL }}
          ALPHA_USER: ${{ secrets.ALPHA_USER }}
          ALPHA_PASS: ${{ secrets.ALPHA_PASS }}
        run: npx playwright test --project=alpha
      
      - name: Upload HTML Report
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: playwright-report-alpha
          path: playwright-report/
          retention-days: 30
      
      - name: Upload Test Results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: test-results-alpha
          path: test-results/
          retention-days: 30
```

### Variables de Entorno en CI

Configurar en GitHub Secrets:
- `ALPHA_URL`, `ALPHA_USER`, `ALPHA_PASS`
- `BETA_URL`, `BETA_USER`, `BETA_PASS`
- Etc.

---

## 9. Patrones Avanzados

### A. Espera de Condiciones Complejas

```typescript
// Esperar múltiples elementos
await Promise.all([
  expect(page.getByRole('heading')).toBeVisible(),
  expect(page.getByText('Loaded')).toBeVisible()
]);

// Esperar que desaparezca un loader
await expect(page.getByTestId('spinner')).toBeHidden();

// Esperar respuesta específica de API
const responsePromise = page.waitForResponse(
  response => response.url().includes('/api/products') && 
             response.status() === 200
);
await page.click('button');
const response = await responsePromise;
const data = await response.json();
expect(data.products).toHaveLength(10);
```

### B. Manejo de Modales y Alerts

```typescript
// Esperar y manejar dialog
page.on('dialog', dialog => {
  console.log(`Dialog: ${dialog.message()}`);
  dialog.accept();
});

await page.click('button[data-testid="delete"]');
// El dialog se aceptará automáticamente por el handler arriba
```

### C. Capturas de Pantalla en Tests

**CRÍTICO**: Para que las capturas aparezcan en el reporte HTML de Playwright, SIEMPRE usar `test.info().attach()`.

**Implementación en BasePage** (ya incluida en el framework):

```typescript
// src/pages/BasePage.ts
import { Page } from '@playwright/test';
import { test } from '@playwright/test';

export class BasePage {
  constructor(protected page: Page) {}
  
  /**
   * Toma captura y la adjunta al reporte de Playwright
   * CRÍTICO: Usar test.info().attach() para que aparezca en HTML report
   */
  async screenshot(name: string, fullPage: boolean = true) {
    const timestamp = Date.now();
    const screenshotPath = `screenshots/${name}-${timestamp}.png`;
    
    // Tomar captura y guardar en disco
    const screenshot = await this.page.screenshot({ 
      path: screenshotPath,
      fullPage 
    });
    
    // Adjuntar al reporte (aparecerá en HTML report)
    await test.info().attach(name, {
      body: screenshot,
      contentType: 'image/png'
    });
    
    return screenshotPath;
  }
}
```

**Uso en Tests:**

```typescript
await test.step('Ingresar credenciales', async () => {
  await loginPage.login(email, password);
  
  // ✅ Método recomendado - usa helper de BasePage
  await loginPage.screenshot('02-credentials-entered');
});

// ✅ También funciona - manual con adjunto
const screenshot = await page.screenshot({ path: 'file.png' });
await test.info().attach('Step name', {
  body: screenshot,
  contentType: 'image/png'
});

// ❌ INCORRECTO - solo guarda archivo, NO aparece en reporte
await page.screenshot({ path: 'file.png' });
```

**Resultado:** Las capturas aparecerán en el reporte HTML bajo la sección "Attachments" de cada test step.

### C. Intercepción y Mock de APIs

```typescript
// Mockear respuesta de API
await page.route('**/api/products', route => {
  route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      products: [
        { id: 1, name: 'Test Product', price: 99.99 }
      ]
    })
  });
});

await page.goto('/products');
// La página cargará con datos mockeados
```

---

## 10. Troubleshooting y Debug

### Comandos de Debug

```bash
# Pausar ejecución en breakpoints
npx playwright test --debug

# Modo UI interactivo (recomendado)
npx playwright test --ui

# Ver trace de un test fallido
npx playwright show-trace test-results/[...]/trace.zip

# Generar selectores con codegen
npx playwright codegen https://example.com

# Ejecutar con logs verbosos
DEBUG=pw:api npx playwright test
```

### Debugging en Código

```typescript
// Pausar ejecución (abre Playwright Inspector)
await page.pause();

// Tomar screenshot manual
await page.screenshot({ path: 'debug.png', fullPage: true });

// Log del HTML actual
console.log(await page.content());

// Evaluar expresión en contexto del navegador
const title = await page.evaluate(() => document.title);
console.log(title);
```

---

## 📚 Referencias y Recursos

- **Documentación Oficial**: https://playwright.dev/docs/intro
- **Best Practices**: https://playwright.dev/docs/best-practices
- **API Reference**: https://playwright.dev/docs/api/class-playwright
- **GitHub Examples**: https://github.com/microsoft/playwright/tree/main/examples

---

## 🔄 Versionamiento y Mantenimiento

### Actualización de Playwright

```bash
# Ver versión actual
npx playwright --version

# Actualizar a última versión
npm install -D @playwright/test@latest

# Actualizar navegadores
npx playwright install
```

### Revisión Periódica

- ✅ **Mensual**: Actualizar Playwright a última versión estable
- ✅ **Por Release**: Revisar selectores si la UI cambió
- ✅ **Trimestral**: Auditar tests obsoletos o redundantes
- ✅ **Anual**: Revisar arquitectura y refactorizar si es necesario

---

**Última actualización de arquitectura:** Febrero 2026  
**Versión de Playwright recomendada:** 1.40+  
**Versión de Node recomendada:** 18+