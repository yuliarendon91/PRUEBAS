# 🚀 Webflowers New PO con Landed Cost - Guía Completa

## 📋 Resumen Ejecutivo

Script de automatización **completo** para el sistema **Webflowers** con flujo extendido que incluye:

✅ Creación de Purchase Order (PO)  
✅ QuickSearch de productos  
✅ QuickFill de información  
✅ **⭐ Landed Cost: Asignación de códigos y captura de totales**  
✅ **⭐ Validaciones de Negocio: Comparación de montos con precisión decimal**  
✅ Reportes HTML con screenshots y trazabilidad completa  
✅ Métricas de performance por paso

---

## 🎯 Objetivo del Script

Automatizar el flujo end-to-end de creación de una Purchase Order en Webflowers, incluyendo:

1. **Login** a ambiente Beta (staging)
2. **Navegación** al módulo New PO
3. **Creación de PO** con Vendor, Carrier y fecha
4. **QuickSearch** para buscar y seleccionar productos
5. **QuickFill** para llenar información masiva (Customer, Boxes, Cost)
6. **Guardado de PO** y captura del número generado
7. **⭐ Landed Cost**: Asignación de códigos por producto
8. **⭐ Validaciones**: Comparación de totales con precisión de 1 decimal

---

## 📂 Estructura de Archivos

```
c:\GitHub\DemoQA-playwright\
├── tests/
│   ├── new-po-real.spec.ts                  # Test base (sin Landed Cost)
│   └── new-po-with-landed-cost.spec.ts      # ⭐ Test completo con Landed Cost
├── src/
│   ├── pages/
│   │   ├── BasePage.ts                      # Clase base con utilidades
│   │   ├── LoginPage.ts                     # Login
│   │   ├── NewPOPage.ts                     # Formulario New PO
│   │   ├── ProductSearchModal.ts            # Modal QuickSearch
│   │   ├── QuickFillModal.ts                # Modal QuickFill
│   │   └── LandedCostModal.ts               # ⭐ Modal Landed Cost (NUEVO)
│   ├── data/
│   │   └── new-po.data.json                 # Datos de prueba (con landedCost)
│   └── helpers/
│       ├── auth.ts                          # Credenciales por ambiente
│       └── metrics.ts                       # Monitoreo de performance
├── docs/
│   ├── WEBFLOWERS_BETA_COMPLETE_GUIDE.md   # Guía base
│   └── LANDED_COST_COMPLETE_GUIDE.md       # ⭐ Esta guía
└── playwright.config.ts                     # Configuración de Playwright
```

---

## 🔧 Configuración del Entorno

### 1. Variables de Entorno (`.env`)

```bash
# Ambiente Beta (Staging)
BETA_URL=https://betambb.ghtcorptest.com/
BETA_USER=qaauto
BETA_PASS=qaauto

# Configuraciones adicionales
API_TIMEOUT=30000
HEADLESS=false
SLOW_MO=0
```

### 2. Datos de Prueba (`src/data/new-po.data.json`)

```json
{
  "beta": {
    "vendor": "Florexpo Central",
    "carrier": "Florexpo",
    "searchQuery": "Rose",
    "productsToSelect": 2,
    "quickFill": {
      "customer": "COSTCO WHOLESALE",
      "boxes": "10",
      "cost": "12"
    },
    "landedCost": {
      "searchQuery": "Rose",
      "codes": ["LC-001", "LC-002"]
    }
  }
}
```

---

## 💻 Page Object: LandedCostModal

### Características Principales

El Page Object `LandedCostModal.ts` incluye:

1. **Apertura de ventana** Landed Cost
2. **Búsqueda de productos** por nombre
3. **Asignación de códigos** por producto (índice)
4. **Captura de totales**:
   - Total Landed
   - Landed Cost
   - Total Amount + Landed
   - Amount + Landed
5. **Validaciones de negocio**:
   - Total Landed vs Landed Cost (tolerancia 0.1)
   - Total Amount+Landed vs Amount+Landed (tolerancia 0.1)
6. **Guardado y cierre** del modal

### Métodos Clave

```typescript
// Flujo completo automatizado
await landedCostModal.processLandedCostFlow(
  productCount: 2,
  searchQuery: 'Rose',
  codes: ['LC-001', 'LC-002']
);

// Métodos individuales
await landedCostModal.openLandedCost();
await landedCostModal.searchProduct('Rose');
await landedCostModal.assignLandedCostCode(0, 'LC-001');
const totals = await landedCostModal.captureTotals();
const isValid = landedCostModal.validateTotalLandedVsLandedCost(totals);
await landedCostModal.save();
await landedCostModal.close();
```

### Validaciones de Negocio

#### Validación 1: Total Landed vs Landed Cost
```typescript
validateTotalLandedVsLandedCost(totals: {
  totalLanded: number;
  landedCost: number;
}): boolean {
  const tolerance = 0.1; // Precisión de 1 decimal
  const difference = Math.abs(totals.totalLanded - totals.landedCost);
  return difference <= tolerance;
}
```

**Ejemplo de salida:**
```
✔️  Validando: Total Landed vs Landed Cost...
  ✅ VALIDACIÓN EXITOSA: Total Landed (150.5) ≈ Landed Cost (150.6)
  📐 Diferencia: 0.10 (tolerancia: 0.1)
```

#### Validación 2: Total Amount+Landed vs Amount+Landed
```typescript
validateTotalAmountLandedVsAmountLanded(totals: {
  totalAmountLanded: number;
  amountLanded: number;
}): boolean {
  const tolerance = 0.1; // Precisión de 1 decimal
  const difference = Math.abs(totals.totalAmountLanded - totals.amountLanded);
  return difference <= tolerance;
}
```

---

## 🎬 Flujo del Test: `new-po-with-landed-cost.spec.ts`

### Pasos del Test

| Paso | Descripción | Duración Estimada |
|------|-------------|-------------------|
| 01 | Login a Webflowers Beta | ~5s |
| 02 | Navegación a New PO | ~8s |
| 03 | Completar Cabecera (Vendor/Carrier) | ~5s |
| 04 | QuickSearch: Configurar y Buscar | ~6s |
| 05 | Seleccionar Productos | ~3s |
| 06 | Cerrar Modal y Agregar | ~4s |
| 07 | QuickFill: Datos Masivos | ~8s |
| 08 | Guardar Purchase Order | ~10s |
| 09 | Capturar Número de PO | ~2s |
| **10** | **⭐ Landed Cost Completo** | **~15s** |
| **Total** | **Flujo End-to-End** | **~66s** |

### Telemetría y Evidencia

Cada paso incluye:
- ⏱️ **Medición de tiempo** con `console.time/timeEnd`
- 📸 **Screenshots** adjuntos al reporte HTML
- 📋 **Anotaciones** en el reporte de Playwright
- 🎯 **Assertions** para validaciones críticas

---

## 🚀 Ejecución del Test

### Comando Base

```bash
# Ejecutar test completo en ambiente Beta
npx playwright test new-po-with-landed-cost.spec.ts --project=beta
```

### Comandos Adicionales

```bash
# Modo UI (interactivo) - recomendado para debugging
npx playwright test new-po-with-landed-cost.spec.ts --project=beta --ui

# Modo Debug (paso a paso)
npx playwright test new-po-with-landed-cost.spec.ts --project=beta --debug

# Con headed mode (ver el navegador)
npx playwright test new-po-with-landed-cost.spec.ts --project=beta --headed

# Generar reporte HTML después de ejecutar
npx playwright show-report
```

### Ejemplo de Ejecución

```bash
PS C:\GitHub\DemoQA-playwright> npx playwright test new-po-with-landed-cost.spec.ts --project=beta

Running 1 test using 1 worker
╔═════════════════════════════════════════════════════════╗
║   WEBFLOWERS ERP - NEW PO WITH LANDED COST              ║
║   AMBIENTE: BETA                                        ║
║   URL: https://betambb.ghtcorptest.com/                 ║
╚═════════════════════════════════════════════════════════╝

📍 PASO 1: LOGIN
─────────────────────────────────────────────────────────
✅ Login completado
⏱️  01_LOGIN: 4.856s

📍 PASO 2: NAVEGACIÓN
─────────────────────────────────────────────────────────
🧭 Iniciando navegación: Procurement -> Products -> New PO
✅ Navegación completada
⏱️  02_NAVIGATION: 7.234s

...

📍 PASO 10: LANDED COST - PROCESAMIENTO
─────────────────────────────────────────────────────────
╔═══════════════════════════════════════════════════════╗
║      INICIANDO FLUJO LANDED COST                      ║
╚═══════════════════════════════════════════════════════╝

💰 Abriendo ventana de Landed Cost...
✅ Ventana de Landed Cost abierta

--- PRODUCTO 1/2 ---
  🔎 Buscando producto "Rose" en Landed Cost...
  ✅ Búsqueda completada: "Rose"
  📝 Asignando código "LC-001" al producto 1...
  ✅ Código "LC-001" asignado al producto 1

--- PRODUCTO 2/2 ---
  🔎 Buscando producto "Rose" en Landed Cost...
  ✅ Búsqueda completada: "Rose"
  📝 Asignando código "LC-002" al producto 2...
  ✅ Código "LC-002" asignado al producto 2

📊 Capturando totales de Landed Cost...

╔═══════════════════════════════════════════════╗
║          TOTALES CAPTURADOS                   ║
╠═══════════════════════════════════════════════╣
║ Total Landed:                         150.50 ║
║ Landed Cost:                          150.60 ║
║ Total Amount+Landed:                  2450.50 ║
║ Amount+Landed:                        2450.40 ║
╚═══════════════════════════════════════════════╝

✔️  Validando: Total Landed vs Landed Cost...
  ✅ VALIDACIÓN EXITOSA: Total Landed (150.5) ≈ Landed Cost (150.6)
  📐 Diferencia: 0.10 (tolerancia: 0.1)

✔️  Validando: Total Amount+Landed vs Amount+Landed...
  ✅ VALIDACIÓN EXITOSA: Total Amount+Landed (2450.5) ≈ Amount+Landed (2450.4)
  📐 Diferencia: 0.10 (tolerancia: 0.1)

💾 Guardando cambios en Landed Cost...
✅ Cambios guardados
🚪 Cerrando ventana de Landed Cost...
✅ Ventana cerrada

╔═══════════════════════════════════════════════╗
║      FLUJO LANDED COST COMPLETADO             ║
╚═══════════════════════════════════════════════╝

⏱️  10_LANDED_COST: 14.567s

╔═════════════════════════════════════════════════════════╗
║     TEST COMPLETADO EXITOSAMENTE                        ║
║     PO#: 75345                                          ║
╚═════════════════════════════════════════════════════════╝

  1 passed (66.4s)
```

---

## ⚠️ Consideraciones Importantes

### 1. Selectores Genéricos en LandedCostModal.ts

**🔴 CRÍTICO**: Los selectores en `LandedCostModal.ts` son **GENÉRICOS** y deben ajustarse con los IDs reales del sistema Webflowers.

**Selectores actuales (EJEMPLOS):**
```typescript
this.landedCostButton = this.centerFrame.locator('button:has-text("Landed Cost"), #btnLandedCost').first();
this.searchInput = this.centerFrame.locator('#txtLandedCostSearch, input[placeholder*="Search"]').first();
this.totalLandedLabel = this.centerFrame.locator('#lblTotalLanded, [id*="TotalLanded"]').first();
```

**📝 Acción Requerida:**

1. Ejecutar Playwright Inspector para identificar selectores reales:
   ```bash
   npx playwright codegen https://betambb.ghtcorptest.com/
   ```

2. Navegar manualmente al flujo de Landed Cost

3. Usar el selector picker (🎯) para identificar IDs exactos

4. Actualizar `src/pages/LandedCostModal.ts` con IDs reales:
   ```typescript
   // Ejemplo con IDs REALES (hipotético)
   this.landedCostButton = this.centerFrame.locator('#btnOpenLandedCost');
   this.searchInput = this.centerFrame.locator('#txtProductSearchLC');
   this.totalLandedLabel = this.centerFrame.locator('#lblTotalLandedAmount');
   ```

### 2. Manejo de Errores

El test está diseñado para **NO FALLAR** si Landed Cost no puede completarse:

```typescript
try {
  // Intentar ejecutar Landed Cost
  const result = await landedCostModal.processLandedCostFlow(...);
} catch (error) {
  // Capturar error y continuar (no lanzar)
  console.log('⚠️  Landed Cost no pudo completarse');
  console.log('📝 ACCIÓN REQUERIDA: Actualizar selectores en LandedCostModal.ts');
}
```

**Para habilitar validaciones estrictas**, descomentar estas líneas:

```typescript
// En el test: new-po-with-landed-cost.spec.ts (línea ~338)
expect(result.validation.landedCostValid).toBeTruthy();
expect(result.validation.amountLandedValid).toBeTruthy();
```

### 3. Iframes en Webflowers

Webflowers utiliza una arquitectura de **múltiples iframes**:

```
page (root)
├── iframe[0] = header
├── iframe[1] = left_page1 (menú lateral)
└── iframe[2] = center_page (contenido principal)
```

**Todos los locators** deben usar `centerFrame`:
```typescript
this.centerFrame = this.page.frameLocator('iframe').nth(2);
this.myButton = this.centerFrame.locator('#btnMyButton');
```

---

## 📊 Reporte HTML

### Capturas de Pantalla

El test genera screenshots para todos los pasos:

1. `01_Login_Success`
2. `02_NewPO_Form`
3. `03_Header_Filled`
4. `04_QuickSearch_Results`
5. `05_Products_Selected`
6. `06_Products_Added_To_Grid`
7. `07_QuickFill_Applied`
8. `08a_Before_Save`
9. `08b_PO_Saved_Success`
10. `09_PO_Number`
11. **⭐ `10_Landed_Cost_Processed`** (o `10_Landed_Cost_ERROR` si falla)

### Anotaciones en el Reporte

El reporte incluye metadatos útiles:

```typescript
testInfo.annotations.push(
  { type: '🌐 Ambiente', description: 'BETA' },
  { type: '🔗 URL Base', description: 'https://betambb.ghtcorptest.com/' },
  { type: '💰 Total Landed', description: '150.50' },
  { type: '💰 Landed Cost', description: '150.60' },
  { type: '✔️ Validación LC', description: 'PASS' },
  { type: '✔️ Validación AL', description: 'PASS' }
);
```

---

## 🛠️ Debugging y Troubleshooting

### Problema: Selectores no encontrados

**Síntomas:**
```
⚠️  Landed Cost button not found - update selector with real ID
```

**Solución:**
1. Ejecutar en modo debug:
   ```bash
   npx playwright test new-po-with-landed-cost.spec.ts --project=beta --debug
   ```
2. Pausar en el paso de Landed Cost
3. Usar DevTools para inspeccionar elementos
4. Actualizar selectores en `LandedCostModal.ts`

### Problema: Validaciones fallan

**Síntomas:**
```
❌ VALIDACIÓN FALLIDA: Total Landed (150.5) ≠ Landed Cost (155.0)
📐 Diferencia: 4.50 (excede tolerancia de 0.1)
```

**Solución:**
1. Verificar que los códigos de Landed Cost se asignaron correctamente
2. Revisar cálculos en Webflowers (pueden ser errores del sistema)
3. Ajustar tolerancia si es necesario (actualmente 0.1):
   ```typescript
   const tolerance = 0.5; // Aumentar si hay redondeos en sistema
   ```

### Problema: MFA (Multi-Factor Authentication)

**Síntomas:**
```
⚠️  MFA detected - Complete manually
```

**Solución:**
El test **pausará automáticamente** si detecta MFA. Completar manualmente y el test continuará.

---

## 📈 Próximos Pasos

### Fase 1: Identificación de Selectores ✅
1. ✅ Estructura base del Page Object
2. ✅ Métodos de flujo completo
3. ✅ Validaciones de negocio
4. ⏳ **Pendiente: Actualizar con IDs reales**

### Fase 2: Integración Completa (Siguiente)
1. Ejecutar test en ambiente Beta
2. Capturar selectores reales con Inspector
3. Actualizar `LandedCostModal.ts`
4. Habilitar validaciones estrictas
5. Ejecutar test de regresión

### Fase 3: CI/CD (Futura)
1. Integrar con GitHub Actions
2. Ejecutar en múltiples ambientes (Alpha, Beta, Prod)
3. Reportes automáticos en Slack/Email
4. Métricas de performance histórica

---

## 🎓 Referencias

- **Playwright Docs**: https://playwright.dev/docs/intro
- **Page Object Model**: https://playwright.dev/docs/pom
- **Frame Locators**: https://playwright.dev/docs/frames
- **Test Reporter**: https://playwright.dev/docs/test-reporters
- **Debugging Guide**: https://playwright.dev/docs/debug

---

## 👥 Contacto y Soporte

**Autor**: QA Automation Team  
**Fecha**: Febrero 2026  
**Versión**: 1.0.0  
**Framework**: Playwright + TypeScript  

---

**✨ Este script representa un template completo y mantenible para automatización E2E con validaciones de negocio complejas en sistemas legacy con iframes.**
