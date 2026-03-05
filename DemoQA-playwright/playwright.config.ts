import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';

// Cargar variables de entorno desde .env
dotenv.config();

/**
 * Configuración de Playwright para múltiples ambientes
 * Ver: https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './tests',
  
  /* Global setup files - ejecutar hooks automáticamente */
  setupFiles: ['./tests/reporting.hooks.ts'],
  
  /* Timeout por test - OPTIMIZADO PARA WEBFLOWERS ERP (múltiples iframes + loaders) */
  timeout: 180000, // 3 minutos por test (navegación de iframes es lenta)
  
  /* Timeout para aserciones (expect) - aumentado por loaders frecuentes */
  expect: {
    timeout: 15000 // 15 segundos para esperar elementos
  },
  
  /* Ejecutar tests en serie para Webflowers (evita conflictos de sesión) */
  fullyParallel: false,
  
  /* No permitir .only en CI */
  forbidOnly: !!process.env.CI,
  
  /* Reintentos: permitir hasta 2 reintentos por fallo transitorio */
  retries: 2,
  
  /* Workers: 1 para evitar conflictos de sesión en Webflowers */
  workers: 1,
  
  /* 🎯 PROYECTO PREDETERMINADO: ALPHA
     - Comando simple: npm test (ejecuta Alpha automáticamente)
     - Comando explícito: npm run test:alpha
     - Otros ambientes: npm run test:beta | npm run test:prod
  */
  reporter: [
    ['html', { 
      outputFolder: 'playwright-report', 
      open: 'never',
      attachmentsBaseURL: undefined // Asegurar que las imágenes se muestren en tamaño completo
    }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['list'],
    ['line']
  ],
  
  /* Configuración compartida - OPTIMIZADA PARA WEBFLOWERS ERP */
  use: {
    /* Traces: on-first-retry para debugging (iframes complejos) */
    trace: 'on-first-retry',
    
    /* Screenshots: always para evidencia completa */
    screenshot: 'on',
    
    /* Videos: on-first-retry para análisis de fallos */
    video: 'on-first-retry',
    
    /* Timeout para acciones - aumentado por loaders frecuentes */
    actionTimeout: 20000, // 20 segundos por acción
    
    /* Timeout para navegación - aumentado por carga de iframes anidados */
    navigationTimeout: 60000, // 60 segundos para cargar página con iframes
    
    /* Viewport consistente para capturas (configurado para 1280x720) */
    viewport: { width: 1280, height: 720 },
    /* Forzar deviceScaleFactor para consistencia Headed vs Headless */
    deviceScaleFactor: 1,
    
    /* Ignorar errores HTTPS (común en ambientes de staging) */
    ignoreHTTPSErrors: true,
    
    /* User Agent = Chrome Desktop */
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    
    /* 🎯 AISLAMIENTO DE TESTS: Cada test tiene su propio contexto limpio */
    storageState: undefined, // No compartir estado de autenticación entre tests
    
    /* Limpiar cookies y storage entre tests */
    contextOptions: {
      clearCookies: true,
    } as any,
  },

  /* Configuración por ambiente (proyectos) - WEBFLOWERS ERP OPTIMIZADO */
  /* ⭐ ORDEN IMPORTANTE: Alpha es el ambiente PRINCIPAL (predeterminado) */
  projects: [
    {
      name: 'alpha', // 🎯 AMBIENTE PRINCIPAL - Ejecuta con: npm test
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.ALPHA_URL,
        launchOptions: {
          slowMo: parseInt(process.env.SLOW_MO || '0'),
          // Args de Chrome optimizados para iframes y ERP
          args: [
              '--window-size=1280,720',
              '--disable-blink-features=AutomationControlled', // Evitar detección
              '--disable-dev-shm-usage', // Mejor manejo de memoria
              '--no-sandbox', // Necesario para algunos ambientes corporativos
              '--disable-setuid-sandbox',
              '--disable-web-security', // Necesario para iframes cross-origin
              '--disable-features=IsolateOrigins,site-per-process', // Mejor compatibilidad con iframes
            ],
        },
      }
    },

    {
      name: 'beta',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.BETA_URL,
        launchOptions: {
          slowMo: parseInt(process.env.SLOW_MO || '0'),
          args: [
            '--window-size=1280,720',
            '--disable-blink-features=AutomationControlled',
            '--disable-dev-shm-usage',
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-web-security',
            '--disable-features=IsolateOrigins,site-per-process',
          ],
        },
      }
    },

    {
      name: 'prod',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: process.env.PROD_URL,
        launchOptions: {
          slowMo: parseInt(process.env.SLOW_MO || '0'),
          args: [
            '--window-size=1280,720',
            '--disable-blink-features=AutomationControlled',
            '--disable-dev-shm-usage',
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-web-security',
            '--disable-features=IsolateOrigins,site-per-process',
          ],
        },
      }
    }

    /* Opcional: Tests en otros navegadores
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], baseURL: process.env.ALPHA_URL }
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], baseURL: process.env.ALPHA_URL }
    }
    */
  ],

  /* Opcional: Servidor de desarrollo local
  webServer: {
    command: 'npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  }
  */
});
