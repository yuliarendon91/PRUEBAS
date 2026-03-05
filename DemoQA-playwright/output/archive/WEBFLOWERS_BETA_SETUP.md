# 🎯 Webflowers - Guía Completa de Ejecución (Alpha & Beta)

## 📋 Índice
1. [Pre-requisitos](#pre-requisitos)
2. [Ambientes de Ejecución](#ambientes-de-ejecución)
3. [Configuración SQL Pre-Setup (Ambos Ambientes)](#configuración-sql-pre-setup-ambos-ambientes)
4. [Ejecución del Test](#ejecución-del-test)
5. [Validación de Resultados](#validación-de-resultados)
6. [Troubleshooting](#troubleshooting)

---

## Pre-requisitos

### 1. Variables de Entorno (.env)
Verifica que tu archivo `.env` contenga configuración para **ambos ambientes**:

```env
# 🟢 Ambiente Alpha (Development - Por Defecto)
ALPHA_URL=https://alphambb.ghtcorptest.com/
ALPHA_USER=admin
ALPHA_PASS=admin786
ALPHA_SERVIDOR_BD=260601.database.windows.net
ALPHA_BD=WebFlowersPruebas_MBB
ALPHA_USER_BD=GsAlphaUser
ALPHA_PASS_BD=GhtQaUserAllC+--06

# 🟡 Ambiente Beta (Staging - Solo cuando se solicite explícitamente)
BETA_URL=https://betambb.ghtcorptest.com/
BETA_USER=qaauto
BETA_PASS=qaauto
BETA_SERVIDOR_BD=260601.database.windows.net
BETA_BD=WebFlowersPruebas_MBB
BETA_USER_BD=GsBetaUser
BETA_PASS_BD=GhtQaUserAllC+--06
```

> **⚠️ IMPORTANTE**: Si no especificas `--project=beta`, el test se ejecutará en **Alpha por defecto**.

### 2. Dependencias Node.js
Instala las dependencias necesarias:

```powershell
npm install
```

**IMPORTANTE**: El helper de base de datos requiere el paquete `mssql`:
```powershell
npm install --save-dev mssql
npm install --save-dev @types/mssql
```

---

## Ambientes de Ejecución

### 🟢 Alpha (Ambiente Por Defecto - Development)

**Cuándo se usa:**
- Cuando NO especificas `--project=` en el comando
- Para desarrollo y debugging diario
- Pruebas rápidas sin requisitos especiales

**Características:**
- ⚠️ **Requiere SQL pre-setup** (Margin Phase 1 se activa automáticamente)
- ✅ Ejecución más rápida
- ✅ Usuario: `admin` / `admin786`
- ✅ URL: `https://alphambb.ghtcorptest.com/`

**Comando típico:**
```powershell
# Estas dos líneas son equivalentes (ambas usan Alpha)
npm run test:demo
npm run test:demo -- --project=alpha
```

### 🟡 Beta (Ambiente Staging - Solo bajo solicitud explícita)

**Cuándo se usa:**
- Cuando el QA Lead o SDET solicita explícitamente ejecución en Beta
- Para validar antes de producción
- Cuando se requiere probar Landed Cost con Margin Phase 1

**Características:**
- ⚠️ **Requiere SQL pre-setup obligatorio** (Margin Phase 1)
- ⏱️ Ejecución más lenta (ambiente compartido)
- 🔐 Usuario: `qaauto` / `qaauto`
- 🌐 URL: `https://betambb.ghtcorptest.com/`

**Comando típico:**
```powershell
npm run test:demo:beta
```

> **🎯 Regla de Oro**: Si no te piden explícitamente ejecutar en Beta, **SIEMPRE usa Alpha**.

---

## Configuración SQL Pre-Setup (Ambos Ambientes)

### ¿Por qué es necesario?
El flujo de **Landed Cost** requiere que la **Fase 1 de Margin** esté activada en la base de datos. Este es un pre-requisito obligatorio para **Alpha y Beta**.

> **✅ CONFIGURACIÓN AUTOMÁTICA**: El test ejecuta automáticamente el SQL setup en ambos ambientes antes de iniciar. No necesitas hacer nada manualmente a menos que el setup automático falle.

### Opción 1: Activación Automática (✅ YA CONFIGURADO)

El test `tests/webflowers-complete.spec.ts` **ya tiene configurado** el SQL setup automático:

```typescript
import { enableMarginPhase1 } from '../src/helpers/database';

test.beforeAll(async ({}, testInfo) => {
  const projectName = testInfo.project.name.toLowerCase();
  const envName = projectName === 'beta' ? 'beta' : 'alpha';
  
  // Se ejecuta AUTOMÁTICAMENTE para Alpha y Beta
  await enableMarginPhase1(envName);
  await validateMarginConfig(envName, 2);
});
```

### Opción 2: Activación Manual

Conecta a SQL Server con las credenciales de `.env` y ejecuta:

```sql
UPDATE dbo.[Settings.Inventory] 
SET MarginOperationEnabled = 2
WHERE MarginOperationEnabled != 2;
```

**Validación:**
```sql
SELECT MarginOperationEnabled 
FROM dbo.[Settings.Inventory];
-- Debe retornar: 2
```

### Opción 3: Script de Setup Standalone (Diagnóstico Manual)

Si el setup automático falla, puedes ejecutar manualmente:

**Para Alpha:**
```powershell
npx ts-node scripts/setup-alpha-db.ts
```

**Para Beta:**
```powershell
npx ts-node scripts/setup-beta-db.ts
```

Estos scripts ejecutan el mismo proceso que el test automático:
1. Test de conexión a la base de datos
2. Activar Margin Phase 1 (`MarginOperationEnabled = 2`)
3. Validar configuración

---

## Ejecución del Test

### 🟢 Ejecución en Alpha (Por Defecto)

#### Demo Mode (Slow Motion 800ms) - **Recomendado para presentaciones**:
```powershell
npm run test:demo
# O explícitamente:
npm run test:demo -- --project=alpha
```

#### Ejecución Normal (Sin Slow Motion):
```powershell
npm run test -- tests/webflowers-complete.spec.ts --headed
# O explícitamente:
npm run test -- tests/webflowers-complete.spec.ts --project=alpha --headed
```

#### Modo Headless (Sin UI):
```powershell
npm run test -- tests/webflowers-complete.spec.ts
```

#### Debug Mode (Paso a Paso):
```powershell
npx playwright test tests/webflowers-complete.spec.ts --debug
```

#### Ver UI Interactiva:
```powershell
npx playwright test tests/webflowers-complete.spec.ts --ui
```

---

### 🟡 Ejecución en Beta (Solo cuando se solicite)

**✅ SQL SETUP AUTOMÁTICO**: El test activa Margin Phase 1 automáticamente antes de ejecutar

#### Demo Mode (Slow Motion 800ms):
```powershell
npm run test:demo:beta
```

#### Ejecución Normal (Sin Slow Motion):
```powershell
npm run test -- tests/webflowers-complete.spec.ts --project=beta --headed
```

#### Modo Headless (Sin UI):
```powershell
npm run test -- tests/webflowers-complete.spec.ts --project=beta
```

#### Debug Mode (Paso a Paso):
```powershell
npx playwright test tests/webflowers-complete.spec.ts --project=beta --debug
```

#### Ver UI Interactiva:
```powershell
npx playwright test tests/webflowers-complete.spec.ts --project=beta --ui
```

---

### Flujo Completo Automatizado (Ambos Ambientes)

El test `tests/webflowers-complete.spec.ts` ya implementa el flujo completo:

```
1. ✅ Login (qaauto/qaauto)
2. ✅ Navegación → Procurement → Products → New PO
3. ✅ Cabecera → Vendor, Carrier, Reference, Due Date
4. ✅ Productos → QuickSearch "Rose" (2 productos)
5. ✅ QuickFill → COSTCO WHOLESALE, 10 boxes, $12
6. ✅ Guardar PO → Capturar número
7. ✅ Landed Cost → Asignar códigos (NEW TAB)
8. ✅ Summary → QA1, QA2
9. ✅ Validaciones → Total Landed, Total Amount (4 decimales)
10. ✅ Guardar Final → Capturar PO definitivo
```

### Comandos de Ejecución

#### Demo Mode (Slow Motion 800ms):
```powershell
npm run test:demo:beta
```

#### Ejecución Normal (Sin Slow Motion):
```powershell
npm run test -- tests/webflowers-complete.spec.ts --project=beta --headed
```

#### Modo Headless (Sin UI):
```powershell
npm run test -- tests/webflowers-complete.spec.ts --project=beta
```

#### Debug Mode (Paso a Paso):
```powershell
npx playwright test tests/webflowers-complete.spec.ts --project=beta --debug
```

#### Ver UI Interactiva:
```powershell
npx playwright test tests/webflowers-complete.spec.ts --project=beta --ui
```

---

## Validación de Resultados

### Durante la Ejecución
El test imprime en consola:

```
✅ Paso 1: Login exitoso
✅ Paso 2: Navegación completada
✅ Paso 3: Cabecera configurada (Vendor: Florexpo, Carrier: Florexpo)
✅ Paso 4: Productos agregados (2 productos)
✅ Paso 5: QuickFill aplicado (COSTCO, 10 boxes, $12)
✅ Paso 5b: PO Guardado - Número: 314XXX
✅ Paso 6: Landed Cost procesado
    → Producto 1: Código LC asignado
    → Producto 2: Código LC asignado
    → Total Landed: 1560.0000
    → Total Amount + Landed: 1688.4400
✅ Paso 8: Validaciones PASS
    → Diferencia Landed: 0.0000 (< 0.0001) ✓
    → Diferencia Amount: 0.0000 (< 0.0001) ✓
✅ Guardar Final: PO #314XXX confirmado
```

### HTML Report
Después de la ejecución, ver el reporte completo:

```powershell
npx playwright show-report
```

El reporte incluye:
- ✅ 10 screenshots del flujo completo
- ✅ Métricas de performance (tiempos de respuesta)
- ✅ Detalles de cada paso
- ✅ Errores (si los hay) con contexto visual

### Screenshots Capturados

| # | Paso | Archivo |
|---|------|---------|
| 1 | Login Exitoso | `01-login-success.png` |
| 2 | Navegación Completada | `02-navigation-complete.png` |
| 3 | Cabecera Configurada | `03-header-configured.png` |
| 4 | Productos Agregados | `04-products-added.png` |
| 5 | QuickFill Aplicado | `05-quickfill-applied.png` |
| 6 | PO Guardado (Primera vez) | `06-po-saved-first.png` |
| 7 | Landed Cost - Nueva Pestaña | `07-landed-cost-newtab.png` |
| 8 | Landed Cost - Totales | `08-landed-cost-totals.png` |
| 9 | Validaciones PASS | `09-validations-passed.png` |
| 10 | PO Final Guardado | `10-final-po-saved.png` |

---

## Troubleshooting

### ❌ Error: "No se pudo conectar a la BD Alpha/Beta"

**Causas posibles:**
1. Firewall bloqueando conexión a Azure SQL
2. Credenciales incorrectas en `.env`
3. IP no whitelisteada en Azure SQL Server

**Solución:**
```powershell
# 1. Verificar conectividad
Test-NetConnection 260601.database.windows.net -Port 1433

# 2. Ejecutar test de conexión (Alpha)
npx ts-node -e "import('./src/helpers/database').then(m => m.testConnection('alpha'))"

# 3. Ejecutar test de conexión (Beta)
npx ts-node -e "import('./src/helpers/database').then(m => m.testConnection('beta'))"

# 4. Si falla, contactar a DevOps para whitelist de IP
```

### ❌ Error: "Timeout navegando a New PO"

**Causas:**
- Ambiente lento o caído (Alpha/Beta)
- MFA activado (requiere código 2FA)
- Session timeout

**Solución:**
```typescript
// Aumentar timeout en playwright.config.ts
timeout: 300000, // 5 minutos para ambientes lentos
```

### ❌ Error: "Landed Cost - Nueva pestaña no detectada"

**Causas:**
- Pop-up bloqueado por navegador
- Cambio en comportamiento de Webflowers

**Solución:**
```typescript
// Verificar argumentos de Chrome en playwright.config.ts
args: [
  '--disable-popup-blocking', // Agregar si no está
  '--disable-web-security',
  '--disable-features=IsolateOrigins,site-per-process',
]
```

### ❌ Error: "Validación falló - Diferencia > 0.0001"

**Causas:**
- Redondeo incorrecto
- Landed Cost no aplicado correctamente
- Margin Phase 1 no activado

**Solución:**
1. Verificar que Margin esté activado (según tu ambiente):
   ```powershell
   # Para Alpha:
   npx ts-node -e "import('./src/helpers/database').then(m => m.validateMarginConfig('alpha', 2))"
   
   # Para Beta:
   npx ts-node -e "import('./src/helpers/database').then(m => m.validateMarginConfig('beta', 2))"
   ```

2. Si no está activado, ejecutar setup manual:
   ```powershell
   # Para Alpha:
   npx ts-node scripts/setup-alpha-db.ts
   
   # Para Beta:
   npx ts-node scripts/setup-beta-db.ts
   ```

### ❌ Error: "Port already in use ::1:9323"

**Causa:**
Playwright Report Server ya está corriendo.

**Solución:**
```powershell
# Opción 1: Usar puerto diferente
npx playwright show-report --port=9329

# Opción 2: Matar proceso Node.js existente
Get-Process node | Stop-Process -Force

# Opción 3: Buscar y matar proceso específico
netstat -ano | findstr :9323
taskkill /PID <PID> /F
```

### 📊 Performance Lenta

Si el test tarda más de 3 minutos:

**Optimizar:**
1. Reducir `SLOW_MO` de 800 a 500 o 0:
   ```powershell
   npm run test -- tests/webflowers-complete.spec.ts --project=beta --headed
   ```

2. Revisar métricas de red:
   ```
   El test imprime métricas automáticamente:
   📊 Network Performance:
       Total Requests: 45
       Slow Requests (>2s): 3
       Average Time: 850ms
   ```

3. Si hay muchos "Slow Requests", verificar estado de Beta.

---

## Comandos Útiles - Resumen

### 🟢 Alpha (Por Defecto)
```powershell
# 📥 Instalar dependencias
npm install

# � Instalar dependencia SQL (requerido para Landed Cost)
npm install --save-dev mssql @types/mssql

# 🚀 Ejecutar test en ALPHA (Demo Mode)
# ✅ SQL setup se ejecuta AUTOMÁTICAMENTE
npm run test:demo

# 📊 Ver reporte HTML
npx playwright show-report

# 🐛 Debug Mode
npx playwright test tests/webflowers-complete.spec.ts --debug

# 🎥 UI Mode (Interactivo)
npx playwright test tests/webflowers-complete.spec.ts --ui
```

### 🟡 Beta (Solo bajo solicitud)
```powershell
# 🔧 Setup SQL manual (solo si el automático falla)
npx ts-node scripts/setup-beta-db.ts

# 🚀 Ejecutar test en BETA (Demo Mode)
# ✅ SQL setup se ejecuta AUTOMÁTICAMENTE
npm run test:demo:beta

# 📊 Ver reporte HTML
npx playwright show-report --port=9329

# 🧪 Test de conexión BD (diagnóstico)
npx ts-node -e "import('./src/helpers/database').then(m => m.testConnection('beta'))"

# ✅ Validar Margin Phase 1 (diagnóstico)
npx ts-node -e "import('./src/helpers/database').then(m => m.validateMarginConfig('beta', 2))"

# 🐛 Debug Mode
npx playwright test tests/webflowers-complete.spec.ts --project=beta --debug

# 🎥 UI Mode (Interactivo)
npx playwright test tests/webflowers-complete.spec.ts --project=beta --ui
```

---

## Estructura del Test

### Test File: `tests/webflowers-complete.spec.ts`

```typescript
import { test, expect } from '@playwright/test';
import { enableMarginPhase1, validateMarginConfig } from '../src/helpers/database';

test.describe('Webflowers - PO + Landed Cost', () => {
  
  // 🔧 Setup SQL automático (se ejecuta en AMBOS ambientes: Alpha y Beta)
  test.beforeAll(async ({}, testInfo) => {
    const projectName = testInfo.project.name.toLowerCase();
    const envName = projectName === 'beta' ? 'beta' : 'alpha';
    
    console.log(`\n${projectName === 'beta' ? '🟡' : '🟢'} Detectado ambiente ${envName.toUpperCase()} - Ejecutando SQL setup...`);
    
    await enableMarginPhase1(envName);
    await validateMarginConfig(envName, 2);
    
    console.log('✅ Margin Phase 1 activado (requerido para Landed Cost)');
  });

  test('Flujo completo: Login → PO → Landed Cost → Validaciones', async ({ page }, testInfo) => {
    const automation = new WebflowersAutomation(page);
    
    // Paso 1: Login
    await test.step('Login', async () => {
      await automation.paso1_login(testInfo);
    });
    
    // ... resto de pasos
  });
});
```

**Comportamiento:**
- 🟢 **Alpha**: El `beforeAll` ejecuta `enableMarginPhase1('alpha')` automáticamente
- 🟡 **Beta**: El `beforeAll` ejecuta `enableMarginPhase1('beta')` automáticamente
- ✅ **Ambos ambientes** activan Margin Phase 1 antes de iniciar el test

### Page Object: `src/pages/WebflowersPage.ts` (Opcional)

Si quieres modularizar más, puedes crear Page Objects específicos:

```typescript
export class WebflowersPOPage {
  constructor(private page: Page) {}
  
  async fillVendor(vendorName: string) {
    const centerFrame = this.page.frameLocator('iframe[id="center_page"]');
    await centerFrame.locator('#lblVendor').selectOption({ label: vendorName });
  }
  
  // ... más métodos
}
```

---

## 🎯 Checklist de Ejecución

### 🟢 Para Alpha (Por Defecto)

Antes de ejecutar, verifica:

- [ ] Archivo `.env` configurado con credenciales ALPHA
- [ ] Dependencias instaladas: `npm install`
- [ ] Navegador Chrome instalado: `npx playwright install chrome`

Comando de ejecución:
```powershell
npm run test:demo
```

### 🟡 Para Beta (Solo bajo solicitud)

Antes de ejecutar, verifica:

- [ ] Archivo `.env` configurado con credenciales BETA
- [ ] Dependencia `mssql` instalada: `npm install mssql @types/mssql`
- [ ] Navegador Chrome instalado: `npx playwright install chrome`
- [ ] Red corporativa conectada (para acceso a Azure SQL)

> **ℹ️ NOTA**: Margin Phase 1 se activa automáticamente, no requiere ejecución manual

Comando de ejecución:
```powershell
npm run test:demo:beta
```

---

### Checklist Durante la Ejecución (Ambos Ambientes)

- [ ] Test inicia login correctamente
- [ ] No aparece MFA (si aparece, detener y solicitar código)
- [ ] Screenshot 01-login-success.png capturado
- [ ] Navegación a New PO completada
- [ ] Productos seleccionados (2 Roses)
- [ ] QuickFill aplicado (COSTCO, 10, 12)
- [ ] PO guardado y número capturado
- [ ] Landed Cost se abre en NUEVA PESTAÑA (no modal)
- [ ] Códigos LC asignados a productos
- [ ] Totales calculados con 4 decimales
- [ ] Validaciones PASS (diferencia < 0.0001)
- [ ] PO final guardado

Después de la ejecución:

- [ ] HTML Report generado
- [ ] 10 screenshots visibles en reporte
- [ ] Métricas de performance mostradas
- [ ] PO número confirmado en consola
- [ ] Test status: PASS

---

## 📞 Soporte

Si encuentras errores no documentados aquí:

1. Revisar logs en `test-results/`
2. Revisar HTML report con screenshots
3. Ejecutar en modo debug: `--debug`
4. Contactar al equipo de QA Automation

---

**Creado:** Febrero 2026  
**Última Actualización:** Febrero 2026  
**Mantenedor:** QA Team  
**Ambientes Soportados:** 
- 🟢 **Alpha (Por Defecto)**: https://alphambb.ghtcorptest.com/ - Usuario: `admin`
- 🟡 **Beta (Bajo solicitud)**: https://betambb.ghtcorptest.com/ - Usuario: `qaauto`

---

## 📝 Notas Importantes

1. **Alpha es SIEMPRE el ambiente por defecto** - No necesitas especificar `--project=alpha`
2. **Beta requiere solicitud explícita** - Debes usar `--project=beta` en el comando
3. **SQL setup es AUTOMÁTICO en ambos ambientes** - Margin Phase 1 se activa antes de cada ejecución
4. **Si tienes dudas, usa Alpha** - Es el ambiente de desarrollo diario
5. **Beta es para validaciones pre-producción** - Úsalo solo cuando te lo soliciten
6. **Landed Cost funciona en Alpha y Beta** - Ambos tienen SQL setup automático
