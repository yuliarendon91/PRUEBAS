# 🚀 Getting Started - Webflowers New PO Automation

> Guía completa para ejecutar el test de automatización de New PO (Purchase Order) en Webflowers ERP

---

## 📋 Pre-requisitos

### 1. Software Requerido
- **Node.js** v18+ ([descargar](https://nodejs.org/))
- **Git** ([descargar](https://git-scm.com/))
- **VS Code** (recomendado) ([descargar](https://code.visualstudio.com/))

### 2. Verificar Instalación
```powershell
node --version   # Debe mostrar v18.x.x o superior
npm --version    # Debe mostrar 9.x.x o superior
git --version    # Debe mostrar 2.x.x o superior
```

---

## ⚙️ Configuración Inicial (Primera Vez)

### Paso 1: Clonar el Repositorio
```powershell
cd C:\GitHub
git clone <URL_DEL_REPOSITORIO> DemoQA-playwright
cd DemoQA-playwright
```

### Paso 2: Instalar Dependencias
```powershell
npm install
```

### Paso 3: Instalar Navegadores de Playwright
```powershell
npx playwright install --with-deps chromium
```

### Paso 4: Configurar Variables de Ambiente
```powershell
# Copiar template de configuración
Copy-Item .env.example .env

# Editar .env con tus credenciales
notepad .env
```

**Contenido del archivo `.env`:**
```env
# ============================================
# AMBIENTE ALPHA (Development)
# ============================================
ALPHA_BASE_URL=https://alpha.webflowers.com
ALPHA_USERNAME=tu_usuario_alpha@example.com
ALPHA_PASSWORD=tu_password_alpha
ALPHA_SERVIDOR_BD=ghtalphaserver.database.windows.net
ALPHA_BD=WebFlowersAlpha_MBB
ALPHA_USER_BD=Developer
ALPHA_PASS_BD=Desarrollo123

# ============================================
# AMBIENTE BETA (Staging)
# ============================================
BETA_BASE_URL=https://beta.webflowers.com
BETA_USERNAME=tu_usuario_beta@example.com
BETA_PASSWORD=tu_password_beta
ALPHA_SERVIDOR_BD=ghtalphaserver.database.windows.net
ALPHA_BD=WebFlowersAlpha_MBB
ALPHA_USER_BD=Developer
ALPHA_PASS_BD=Desarrollo123

# ============================================
# AMBIENTE PROD (Production)
# ============================================
PROD_BASE_URL=https://webflowers.com
PROD_USERNAME=tu_usuario_prod@example.com
PROD_PASSWORD=tu_password_prod
ALPHA_SERVIDOR_BD=xxxxxxx.database.windows.net
ALPHA_BD=WebFlowersAlpha_MBB
ALPHA_USER_BD=Developer
ALPHA_PASS_BD=Desarrollo123
```

⚠️ **IMPORTANTE**: El archivo `.env` contiene credenciales sensibles y NO debe commitearse a Git (ya está en `.gitignore`).

---

## 🎯 Ejecutar el Test de New PO

### Opción 1: Modo Normal (Headless)
```powershell
# Ejecutar en ambiente Beta (recomendado para pruebas)
npm run test:beta -- new-po-real.spec.ts

# Ejecutar en ambiente Alpha (desarrollo)
npm run test:alpha -- new-po-real.spec.ts
```

### Opción 2: Modo Visual (Ver el Navegador)
```powershell
# Con navegador visible (ejecuta en Alpha por defecto)
npx playwright test new-po-real.spec.ts --project=beta --headed

# Modo Demo (lento 800ms, perfecto para presentaciones)
npm run test:demo -- new-po-real.spec.ts
```

### Opción 3: Modo Debug (Interactivo)
```powershell
# Debug con pausa en cada paso
npx playwright test new-po-real.spec.ts --project=beta --debug

# UI Mode (interfaz gráfica interactiva)
npm run test:ui -- new-po-real.spec.ts
```

---

## 📊 ¿Qué Hace el Test?

El test `new-po-real.spec.ts` ejecuta un flujo end-to-end completo de creación de Purchase Order en Webflowers ERP:

### 9 Pasos Automatizados:

1. **Login** → Autenticación con credenciales del ambiente
2. **Navegación** → Procurement → Products → New PO
3. **Cabecera** → Selecciona Vendor, Carrier, Due Date (fecha actual)
4. **QuickSearch** → Busca productos con criterio "Rose"
5. **Selección** → Selecciona 2 productos específicos
6. **Agregar** → Cierra modal y agrega productos al grid
7. **QuickFill** → Llena Customer (COSTCO WHOLESALE), Boxes (10), Cost (12)
8. **Guardar** → Guarda la Purchase Order
9. **Capturar** → Extrae el número de PO generado

### Tiempo de Ejecución:
- **Modo normal**: ~55 segundos
- **Modo demo (lento)**: ~80 segundos
- **Modo debug**: Variable (controlado manualmente)

---

## ✅ Validar Ejecución Exitosa

### 1. Ver Output en Terminal
```
✅ Login completado (5.2s)
✅ Navegación completada (9.1s)
✅ Vendor y Carrier seleccionados (3.9s)
✅ QuickSearch configurado y búsqueda "Rose"
✅ 2 productos seleccionados
✅ Productos agregados a la PO
✅ QuickFill completado (11.5s)
✅ PO guardada exitosamente (3.2s)
✅ PO GENERADA: New Order

══════════════════════════════════════
│   TEST COMPLETADO EXITOSAMENTE    │
══════════════════════════════════════

1 passed (55.7s)
```

---

## 📸 Screenshots Mejorados (Resolución Full HD)

### Características de las Capturas

**Resolución:** 1920x1080 (Full HD) - imágenes mucho más grandes y detalladas

**10 Capturas Totales:**
1. **01_Login_Success** - Dashboard después del login
2. **02_NewPO_Form** - Formulario New PO cargado
3. **03_Header_Filled** - Vendor, Carrier y Due Date seleccionados
4. **04_QuickSearch_Results** - Resultados de búsqueda "Rose"
5. **05_Products_Selected** - 2 productos seleccionados (checkbox marcados)
6. **06_Products_Added_To_Grid** - Productos agregados a la grilla principal
7. **07_QuickFill_Applied** - Datos de Customer/Boxes/Cost aplicados
8. **08a_Before_Save** 🆕 - Estado ANTES de guardar (todos los datos llenos)
9. **08b_PO_Saved_Success** ✅ 🆕 - **#lblPOId con número real de PO (ej: "314484")**
10. **09_Final_PO_Number** - PO Number capturado desde #lblPOId

### ⭐ Paso 8: Guardado con Alert del Navegador

El **Paso 8** (Save Purchase Order) maneja automáticamente el flujo completo:

```
ANTES DEL GUARDADO
    ↓
08a_Before_Save 📋
    ↓
CLIC EN "SAVE"
    ↓
🔔 ALERT DEL NAVEGADOR APARECE
"Purchase Order saved successfully. P.O #: 314484"
    ↓
✅ AUTO-ACEPTAR ALERT
    ↓
⏳ ESPERAR que #lblPOId cambie de "New Order" → "314484"
    ↓
08b_PO_Saved_Success ✅ (con número real visible)
```

**¿Por qué solo 2 screenshots ahora?**
- **08a**: Evidencia de datos ANTES de guardar (auditable)
- **08b**: Captura el **momento exitoso** cuando #lblPOId muestra el número REAL de PO (no "New Order")
- El **alert del navegador** se maneja automáticamente (no es visible en screenshots porque Playwright lo acepta al instante)

### 🔍 Cómo Ver Screenshots en el Reporte

**Opción 1: Ver directamente (RECOMENDADO)**
- Los screenshots se muestran en **tamaño GRANDE** automáticamente
- No necesitas hacer clic para ver detalles
- Scroll para ver todos

**Opción 2: Expandir a Pantalla Completa**
- **Clic en cualquier imagen** → Expande a pantalla completa (95vw x 95vh)
- **Presiona ESC** o **clic fuera de la imagen** → Cierra
- Usa las flechas del teclado para navegar (si implementado)

**Metadatos Visibles:**
- 🌐 **Ambiente**: BETA / ALPHA / PROD
- 🔗 **URL**: https://betambb.ghtcorptest.com/
- 📐 **Resolución**: 1920x1080
- 🕐 **Fecha/Hora**: 2/6/2026, 10:30:45

---

### 2. Ver Reporte HTML (con Screenshots Mejorados 📸)
```powershell
# Abrir reporte mejorado con screenshots GRANDES
npm run report

# O manualmente:
# 1. Mejorar reporte (inyecta estilos CSS + JavaScript)
npm run enhance:report

# 2. Abrir en navegador
npx playwright show-report
```

**✨ Mejoras Visuales del Reporte:**
- 📸 **Screenshots en tamaño GRANDE** (1920x1080 Full HD)
- 🔍 **Clic en imagen** para expandir a pantalla completa
- ⌨️ **Presiona ESC** para cerrar imagen expandida
- 🌐 **Información del ambiente** en cada screenshot (BETA/ALPHA/PROD)
- 🎨 **Estilos mejorados** con sombras y efectos visuales

**El reporte incluye:**
- ✅ Estado de cada paso (pass/fail) con anotaciones de ambiente
- 📸 **10 Screenshots** en puntos críticos:
  - 01: Login Success
  - 02: New PO Form
  - 03: Header Filled (Vendor/Carrier/Date)
  - 04: QuickSearch Results
  - 05: Products Selected
  - 06: Products Added to Grid
  - 07: QuickFill Applied
  - **08a: Before Save** 🆕
  - **08b: PO Saved Success** ✅ 🆕 (con número real de PO visible en #lblPOId)
  - 09: Final PO Number
- ⏱️ Métricas de tiempo por paso
- 📋 Logs detallados de consola
- 🌐 Ambiente de ejecución (BETA/ALPHA/PROD)
- 🔗 URL del ambiente ejecutado

---

## 🔧 Troubleshooting Común

### Problema 1: Error de Autenticación
```
❌ Error: Navigation timeout
```

**Solución:**
1. Verificar credenciales en `.env` (no espacios extra)
2. Confirmar que la URL del ambiente es correcta
3. Verificar conectividad a internet

### Problema 2: Tests Fallan Intermitentemente
```
❌ TimeoutError: locator.waitFor
```

**Solución:**
```powershell
# Aumentar timeout global (180 segundos)
npx playwright test new-po-real.spec.ts --project=beta --timeout=180000

# O editar playwright.config.ts:
timeout: 180 * 1000,
```

### Problema 3: Navegadores No Instalados
```
❌ Error: Executable doesn't exist at...
```

**Solución:**
```powershell
npx playwright install chromium --with-deps
```

### Problema 4: Variable SLOW_MO No Reconocida
```
❌ 'SLOW_MO' is not recognized as an internal or external command
```

**Solución:**
- Usar `npm run test:demo` en lugar de comandos manuales
- O usar la sintaxis PowerShell: `$env:SLOW_MO=800; npx playwright test ...`

### Problema 5: Vendor/Carrier No Se Seleccionan
✅ **YA RESUELTO** - El test usa estrategia flexible:
- Filtra solo selects visibles (`:visible`)
- Hace `trim()` de opciones (elimina espacios extra)
- Selecciona primera opción válida disponible
- Funciona en Alpha, Beta y Prod sin cambios

### Problema 6: Puerto del Reporte HTML Ocupado
```
❌ Error: listen EADDRINUSE: address already in use ::1:9323
```

**Causa:** Ya hay un reporte HTML abierto en el navegador.

**Solución 1 - Cerrar ventana anterior:**
- Cerrar la pestaña/ventana del navegador con el reporte anterior
- Volver a ejecutar `npm run report`

**Solución 2 - Usar puerto diferente:**
```powershell
npx playwright show-report --port=9324
```

**Solución 3 - Matar proceso (PowerShell):**
```powershell
# Encontrar proceso usando el puerto
Get-NetTCPConnection -LocalPort 9323 -ErrorAction SilentlyContinue

# Matar proceso (reemplazar PID con el número real)
Stop-Process -Id <PID> -Force

# Luego ejecutar reporte nuevamente
npm run report
```

---

## 📁 Estructura del Proyecto

```
DemoQA-playwright/
├── .env                          # ❌ NO COMMITEAR (credenciales)
├── .env.example                  # ✅ Template de configuración
├── playwright.config.ts          # Configuración de Playwright
├── package.json                  # Scripts npm
├── docs/
│   ├── GETTING_STARTED.md       # ⭐ Este archivo
│   ├── QUICK_REFERENCE.md       # Comandos rápidos
│   ├── ARCHITECTURE.md          # Arquitectura detallada
│   └── STANDARDS.md             # Estándares de código
├── src/
│   ├── pages/
│   │   ├── BasePage.ts          # Clase base
│   │   ├── LoginPage.ts         # Login POM
│   │   ├── NewPOPage.ts         # New PO POM
│   │   ├── ProductSearchModal.ts
│   │   └── QuickFillModal.ts
│   └── helpers/
│       ├── auth.ts              # Manejo de credenciales
│       └── metrics.ts           # Telemetría
└── tests/
    ├── login.spec.ts            # Test de login
    └── new-po-real.spec.ts      # ⭐ Test principal New PO
```

---

## 🎓 Comandos Rápidos de Referencia

### Ejecución por Ambiente
```powershell
npm run test:alpha               # Desarrollo
npm run test:beta                # Staging (recomendado)
npm run test:prod                # Producción
```

### Modos de Visualización
```powershell
npm run test:headed              # Con navegador visible
npm run test:ui                  # Interfaz interactiva
npm run test:debug               # Modo debug paso a paso
```

### Modos Lentos (Para Demos)
```powershell
npm run test:demo                # 800ms (perfecto)
npm run test:slow                # 500ms
npm run test:very-slow           # 1000ms
```

### Utilidades
```powershell
npm run report                   # Ver último reporte HTML
npm run lint                     # Verificar sintaxis
npm run type-check               # Verificar tipos TypeScript
npm run codegen                  # Generar selectores
```

---

## 🌟 Próximos Pasos

### Ya Puedes Ejecutar el Test ✅
```powershell
# Test completo en Beta (recomendado)
npx playwright test new-po-real.spec.ts --project=beta --headed

# Modo demo para mostrar al equipo
npm run test:demo -- new-po-real.spec.ts
```

### Explorar Más:
- 📖 [Guía de Comandos Rápidos](QUICK_REFERENCE.md)
- 🏗️ [Arquitectura del Framework](ARCHITECTURE.md)
- 📏 [Estándares de Código](STANDARDS.md)
- 🐢 [Guía de Slow Mode](SLOW_MODE.md)

---

## 🆘 Soporte

### ¿Dudas o Problemas?
1. Revisar [ARCHITECTURE.md](ARCHITECTURE.md) para entender la estructura
2. Revisar [EXECUTION_LOG.md](EXECUTION_LOG.md) para ver historial de cambios
3. Contactar al equipo de QA Automation

### Reportar Bugs
- Incluir logs completos de la ejecución
- Adjuntar screenshots del reporte HTML
- Especificar ambiente (Alpha/Beta/Prod)
- Incluir versión de Node.js y Playwright

---

**¡Framework listo para usar!** 🚀

*Última actualización: Febrero 6, 2026*
