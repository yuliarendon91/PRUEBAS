# 📸 Guía de Screenshots en Playwright

> **Última actualización**: Febrero 2026  
> **Framework version**: 1.0

---

## ⚠️ Problema Común: Screenshots No Aparecen en Reporte

### Síntoma
Ejecutas un test con capturas de pantalla, pero al abrir el reporte HTML (`npx playwright show-report`) no ves las imágenes en la sección "Attachments".

### Causa Raíz
Usar `page.screenshot()` directamente **solo guarda la imagen en disco** pero **NO la adjunta al reporte HTML de Playwright**.

---

## ✅ Solución: Usar `test.info().attach()`

### Opción 1: Método Helper de BasePage (Recomendado)

**Tu Page Object hereda de BasePage:**

```typescript
import { BasePage } from '../pages/BasePage';

export class LoginPage extends BasePage {
  async login(email: string, password: string) {
    await this.emailInput.fill(email);
    await this.submitButton.click();
    
    // ✅ CORRECTO - Aparece en reporte HTML
    await this.screenshot('after-login');
  }
}
```

**Implementación interna (ya incluida en framework):**

```typescript
// src/pages/BasePage.ts
export class BasePage {
  async screenshot(name: string, fullPage: boolean = true) {
    const timestamp = Date.now();
    const screenshotPath = `screenshots/${name}-${timestamp}.png`;
    
    // 1. Guardar en disco
    const screenshot = await this.page.screenshot({ 
      path: screenshotPath,
      fullPage 
    });
    
    // 2. Adjuntar al reporte (CRÍTICO para visibilidad)
    await test.info().attach(name, {
      body: screenshot,
      contentType: 'image/png'
    });
    
    return screenshotPath;
  }
}
```

---

### Opción 2: Manual en el Test (Sin Helper)

```typescript
test('mi test', async ({ page }) => {
  await page.goto('/');
  
  // ✅ CORRECTO - Con adjunto
  const screenshot = await page.screenshot({ path: 'mi-captura.png' });
  await test.info().attach('Descripción de la captura', {
    body: screenshot,
    contentType: 'image/png'
  });
});
```

---

## ❌ Anti-Patrones (NO Hacer)

```typescript
// ❌ MAL - Solo guarda archivo, no aparece en reporte
await page.screenshot({ path: 'captura.png' });

// ❌ MAL - Falta adjuntar al reporte
const buffer = await page.screenshot();
// ... pero no se adjunta con test.info().attach()

// ❌ MAL - Usar fs.writeFile en lugar de Playwright API
import fs from 'fs';
fs.writeFileSync('captura.png', await page.screenshot());
```

---

## 🎯 Uso en Tests Reales

### Ejemplo Completo con Test Steps

```typescript
import { test, expect } from '@playwright/test';
import { LoginPage } from '../src/pages/LoginPage';

test('login flow con capturas', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.navigate('/');
  
  await test.step('Página de login cargada', async () => {
    await expect(page).toHaveTitle(/Login/);
    // ✅ Aparece en reporte bajo este step
    await loginPage.screenshot('01-login-page');
  });
  
  await test.step('Ingresar credenciales', async () => {
    await loginPage.login('user@test.com', 'password');
    // ✅ Aparece en reporte bajo este step
    await loginPage.screenshot('02-credentials-entered');
  });
  
  await test.step('Verificar redirección', async () => {
    await expect(page).toHaveURL(/dashboard/);
    // ✅ Aparece en reporte bajo este step
    await loginPage.screenshot('03-dashboard-loaded');
  });
});
```

**Resultado en HTML Report:**
```
✅ login flow con capturas (7.5s)
  ├─ 📸 Página de login cargada
  │   └─ Attachments: 01-login-page
  ├─ 📸 Ingresar credenciales  
  │   └─ Attachments: 02-credentials-entered
  └─ 📸 Verificar redirección
      └─ Attachments: 03-dashboard-loaded
```

---

## 🔧 Configuración Automática de Screenshots

En `playwright.config.ts` puedes configurar capturas automáticas:

```typescript
export default defineConfig({
  use: {
    // Captura automática solo en fallos
    screenshot: 'only-on-failure',
    
    // O captura en cada acción (genera muchas imágenes)
    screenshot: 'on',
    
    // O nunca (manual solamente)
    screenshot: 'off',
  },
});
```

**Recomendación:** Usar `'only-on-failure'` + capturas manuales con `test.info().attach()` en pasos críticos.

---

## 📂 Dónde se Guardan las Capturas

```
/Volumes/DATOS/GHT/QA/
├── screenshots/                    # Capturas manuales (con timestamp)
│   ├── 01-login-page-1707234561234.png
│   └── 02-dashboard-1707234567890.png
├── test-results/                   # Capturas automáticas por Playwright
│   └── login-spec-login-flow/
│       └── test-failed-1.png
└── playwright-report/              # Reporte HTML con todas las capturas
    └── data/
        └── [hash].png              # Capturas embebidas en reporte
```

---

## 🚀 Checklist para Agregar Screenshots

- [ ] Heredar tu Page Object de `BasePage`
- [ ] Usar `await this.screenshot('nombre-descriptivo')` en métodos críticos
- [ ] Incluir screenshots dentro de `test.step()` para organización
- [ ] Verificar en reporte HTML que aparezcan bajo "Attachments"
- [ ] NO usar `page.screenshot()` directamente sin adjuntar
- [ ] Configurar `screenshot: 'only-on-failure'` en playwright.config.ts

---

## 📚 Referencias

- **Documentación completa**: [docs/ARCHITECTURE.md](ARCHITECTURE.md#capturas-de-pantalla)
- **Estándares de código**: [docs/STANDARDS.md](STANDARDS.md#screenshots)
- **Instrucciones para AI**: [.github/copilot-instructions.md](../.github/copilot-instructions.md#capturas-de-pantalla)
- **Playwright Docs**: https://playwright.dev/docs/test-annotations#attach-files

---

**TL;DR**: Siempre usar `test.info().attach()` después de `page.screenshot()` para que las capturas aparezcan en el reporte HTML. El método `screenshot()` de `BasePage` ya lo hace automáticamente.
