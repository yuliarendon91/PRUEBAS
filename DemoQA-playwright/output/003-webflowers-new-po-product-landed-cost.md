# 🎯 003 - Webflowers New PO - Product + Landed Cost

> **Número de Tracking**: 003  
> **Tipo**: `Feature`  
> **Estado**: `🟡 En Progreso`  
> **Fecha Inicio**: 2026-02-08  
> **Fecha Fin**: En curso  
> **Ambientes Objetivo**: `Alpha`, `Beta`

---

## 📋 Descripción

Automatización del flujo **completo y avanzado** de creación de Purchase Order (PO) en Webflowers ERP con **Landed Cost** (costos de importación). Este test implementa el flujo end-to-end que incluye configuración SQL previa, asignación de códigos de Landed Cost a productos, y **validaciones financieras con precisión decimal de 4 decimales**.

### Contexto Técnico

- **Sistemas involucrados**: 
  - Login
  - SQL Server (pre-configuración de Margin Phase)
  - New PO Form
  - QuickSearch Modal
  - QuickFill Modal
  - **Landed Cost Modal** (ventana emergente nueva)
  - **LC Summary Modal** (entrada de QA codes)
- **Arquitectura de iframes**: 
  - `frame[@name='main']` → contenedor principal
  - `iframe#left_page1` → menú lateral de navegación
  - `iframe#center_page` → área de contenido principal
  - **Nueva ventana popup** → Landed Cost modal (no es iframe, es `window.open()`)
- **Dependencias**: 
  - **Pre-requisito SQL**: `UPDATE dbo.[Settings.Inventory] SET MarginOperationEnabled = 2`
  - Script: `scripts/config-landed-cost.ts` (setup automatizado)
  - Helper: `src/helpers/database.ts` (conexión MSSQL)
  - Page Object: `src/pages/LandedCostModal.ts` (gestión de modal LC)
  - Data: `src/data/landed-cost.data.json` (productos, vendors, LC codes)
- **Limitaciones conocidas**: 
  - Requiere setup SQL previo en ambos ambientes
  - Landed Cost Modal es ventana emergente (no iframe) - requiere `page.context().waitForEvent('page')`
  - Validaciones decimales tienen tolerancia de 0.0001 para evitar errores de redondeo
  - AG-Grid checkboxes requieren estrategia especial de selección

---

## 🎯 Objetivos

### Objetivo Principal
Validar que un usuario QA puede crear una Purchase Order completa con asignación de Landed Cost codes a productos y verificar que los totales financieros sean correctos con precisión de 4 decimales (cumpliendo estándares contables).

### Objetivos Secundarios
1. Automatizar configuración SQL pre-requisito con script TypeScript
2. Validar cálculo correcto de `TotalLanded = ∑(ProductLanded)`
3. Validar cálculo correcto de `TotalAmountLanded = TotalAmount + TotalLanded`
4. Verificar que la asignación de múltiples LC codes a productos funciona
5. Capturar evidencia visual de cada validación financiera

---

## ✅ Criterios de Aceptación

- [x] **CA-1**: Setup SQL ejecuta correctamente en Alpha y Beta
- [x] **CA-2**: `MarginOperationEnabled = 2` confirmado en ambos ambientes
- [x] **CA-3**: Login exitoso y navegación a New PO funcional
- [ ] **CA-4**: Creación de PO con productos usando QuickSearch/QuickFill
- [ ] **CA-5**: Botón "Landed Cost" despliega modal en nueva ventana
- [ ] **CA-6**: Productos visibles en grid AG-Grid del modal LC
- [ ] **CA-7**: Asignación de códigos LC (AIR, OCEAN) a productos seleccionados
- [ ] **CA-8**: Entrada de QA codes en LC Summary modal funcional
- [ ] **CA-9**: Captura correcta de 4 totales: `TotalAmount`, `TotalLanded`, `TotalAmountPlusLanded`, `LandedCost`
- [ ] **CA-10**: Validación matemática: `TotalLanded = ∑(ProductLanded)` con tolerancia 0.0001
- [ ] **CA-11**: Validación matemática: `TotalAmountLanded = TotalAmount + TotalLanded` con tolerancia 0.0001
- [ ] **CA-12**: Test ejecuta exitosamente en Alpha y Beta sin modificar código

> **Definición de Done**: 12/12 criterios cumplidos + test refactorizado usando Page Objects modulares + documentación completa.

---

## 📊 Plan de Implementación

### Fase 1: Análisis y Preparación ✅
- [x] Analizar requerimientos de Landed Cost y validaciones financieras
- [x] Identificar que requiere setup SQL previo (`MarginOperationEnabled = 2`)
- [x] Investigar estructura de modal LC (nueva ventana, no iframe)
- [x] Revisar precisión decimal requerida (4 decimales para contabilidad)
- [x] Identificar Page Objects necesarios: LandedCostModal (nuevo)

### Fase 2: Datos de Prueba ✅
- [x] Crear `src/data/landed-cost.data.json`
- [x] Estructura: vendor, carrier, products (con titles array), quickFill, landedCost (codes)
- [x] Validar separación de ambientes (alpha, beta)
- [x] Validar que no contenga URLs ni credenciales

### Fase 3: Infraestructura ✅
- [x] Crear `src/helpers/database.ts` con métodos `enableMarginPhase1()`, `validateMarginConfig()`
- [x] Crear script `scripts/config-landed-cost.ts` con CLI args (--env, --entity-id)
- [x] Consolidar scripts duplicados (setup-alpha-db.ts, setup-beta-db.ts) en uno parametrizado
- [x] Refactorizar `database.ts` para usar `config.ts` (eliminar duplicación)

### Fase 4: Page Objects ✅
- [x] Crear `src/pages/LandedCostModal.ts` con manejo de nueva ventana
- [x] Implementar métodos:
  - `checkProducts(checkboxIndexes)` - Marcar productos en AG-Grid
  - `assignLandedCostToProducts()` - Flujo completo de asignación
  - `captureTotals()` - Extraer 4 totales del footer
  - `validateTotalsSum()` - Validación con tolerancia 0.0001
  - `parseCurrency()` - Helper para convertir "$1,234.56" → 1234.56
- [x] Extender de `BasePage` para screenshots y logging

### Fase 5: Tests 🟡
- [ ] **PENDIENTE**: Refactorizar `tests/new-po-product-with-landed-cost.spec.ts`
  - **Problema actual**: 903 líneas con clase monolítica `WebflowersAutomation`
  - **Objetivo**: Reducir a ~150 líneas usando Page Objects modulares
  - **Pasos**:
    - Eliminar clase `WebflowersAutomation`
    - Usar `LoginPage` + `getCredentials()` en lugar de método `paso1_login()`
    - Usar `NewPOPage` para navegación y cabecera
    - Usar `QuickFillModal` para productos
    - Usar `LandedCostModal` para asignación LC y validaciones
    - Cargar datos desde `landed-cost.data.json`
- [ ] Agregar monitoreo de performance (`setupPerformanceMonitoring`)
- [ ] Incluir capturas de pantalla con `testInfo.attach()` en cada validación

### Fase 6: Validación ⬜
- [ ] Ejecutar script SQL setup: `npx ts-node scripts/config-landed-cost.ts --env=alpha --entity-id=2`
- [ ] Ejecutar test en Alpha: `npx playwright test new-po-product-with-landed-cost --project=alpha`
- [ ] Verificar validaciones decimales en logs
- [ ] Revisar reporte HTML con screenshots de totales
- [ ] Ejecutar en Beta con setup previo
- [ ] Lint y type-check: `npm run lint && tsc --noEmit`

### Fase 7: Documentación 🟡
- [x] Crear este documento (003-webflowers-new-po-product-landed-cost.md)
- [ ] Completar secciones de LOG de Implementación con timestamps
- [ ] Documentar problemas encontrados y soluciones
- [ ] Capturar métricas finales de performance
- [ ] Actualizar `docs/EXECUTION_LOG.md` con entrada #003
- [ ] Marcar estado final como `🟢 Completado`

---

## 📦 Artefactos Generados

| Tipo | Ruta | Descripción | Estado |
|------|------|-------------|--------|
| Data JSON | `src/data/landed-cost.data.json` | Datos de prueba (vendor, products, LC codes) | 🟢 Completado |
| Helper | `src/helpers/database.ts` | Conexión MSSQL y métodos de configuración | 🟢 Refactorizado |
| Helper | `src/helpers/config.ts` | Helper genérico `getEnvVars<T>()` | 🟢 Completado |
| Script | `scripts/config-landed-cost.ts` | Setup SQL automatizado con CLI args | 🟢 Completado |
| Page Object | `src/pages/LandedCostModal.ts` | Modal LC con validaciones decimales | 🟢 Completado |
| Test Spec | `tests/new-po-product-with-landed-cost.spec.ts` | 903 líneas (NECESITA REFACTOR) | 🔴 Pendiente |

---

## 📝 LOG de Implementación

### 2026-02-08

#### 14:00 - Análisis de requisitos de Landed Cost
- **Qué hice**: Investigué el flujo de Landed Cost en Webflowers Beta manualmente
- **Resultado**: ✅ Identificado que requiere SQL setup previo (`MarginOperationEnabled = 2`)
- **Aprendizajes**: Sin este flag, el botón "Landed Cost" no funciona
- **Decisiones**: Automatizar setup SQL con script TypeScript

#### 16:00 - Creación de database.ts helper
- **Qué hice**: Implementé helper MSSQL con métodos `enableMarginPhase1()`, `validateMarginConfig()`
- **Resultado**: ✅ Conexión exitosa a Azure SQL Server en Alpha y Beta
- **Aprendizajes**: Requiere variables `{ENV}_SERVIDOR_BD`, `{ENV}_BD`, `{ENV}_USER_BD`, `{ENV}_PASS_BD` en .env
- **Decisiones**: Usar patrón `{ENV}_{VARIABLE}` para multi-ambiente

#### 18:00 - Script de setup SQL automatizado
- **Qué hice**: Creé `scripts/setup-alpha-db.ts` y `scripts/setup-beta-db.ts`
- **Resultado**: ⚠️ Scripts funcionan pero tienen 80% código duplicado
- **Aprendizajes**: Duplicación genera riesgo de inconsistencias
- **Decisiones**: **PENDIENTE** - Consolidar en un script parametrizado

### 2026-02-09

#### 08:00 - Investigación de modal Landed Cost
- **Qué hice**: Analicé con DevTools cómo se abre el modal LC
- **Resultado**: ✅ Identificado que es `window.open()`, no iframe
- **Aprendizajes**: Playwright requiere `page.context().waitForEvent('page')` para capturar nueva ventana
- **Decisiones**: Crear Page Object específico `LandedCostModal` para manejo de ventana emergente

#### 10:00 - Implementación de LandedCostModal.ts
- **Qué hice**: Creé Page Object con métodos para AG-Grid checkboxes y validaciones
- **Resultado**: ✅ 229 líneas con métodos completos
- **Aprendizajes**: 
  - AG-Grid checkboxes requieren selector `.ag-selection-checkbox input[type="checkbox"]`
  - Validaciones decimales requieren tolerancia de 0.0001 para evitar falsos negativos
  - Helper `parseCurrency()` necesario para convertir "$1,234.56" a número
- **Decisiones**: 
  - Usar `Math.abs(expected - actual) < 0.0001` para validaciones
  - Agregar método estático `validateTotalsSum()` reutilizable

#### 11:00 - Consolidación de scripts DB duplicados
- **Qué hice**: Creé `scripts/config-landed-cost.ts` con argumentos CLI (--env, --entity-id)
- **Resultado**: ✅ Script único reemplaza setup-alpha-db.ts y setup-beta-db.ts
- **Aprendizajes**: Usar librería `minimist` para parsing de args es más robusto
- **Decisiones**: 
  - Eliminar scripts duplicados
  - Usar patrón `--env=alpha|beta` en lugar de archivos separados
  - Agregar validación de argumentos requeridos

#### 11:30 - Refactorización de database.ts con config.ts
- **Qué hice**: Eliminé duplicación entre auth.ts y database.ts usando helper genérico
- **Resultado**: ✅ database.ts ahora usa `getEnvVars<DbConfig>()` del helper config.ts
- **Aprendizajes**: Helper genérico con TypeScript generics elimina 80% de código duplicado
- **Decisiones**: Aplicar mismo patrón a auth.ts (reducción de 35 a 10 líneas)

---

## 🐛 Problemas y Soluciones

| # | Problema | Causa Raíz | Solución | Estado |
|---|----------|------------|----------|--------|
| 1 | Scripts setup-alpha-db.ts y setup-beta-db.ts duplicados | Falta de parametrización | Consolidar en config-landed-cost.ts con CLI args | 🟢 Resuelto |
| 2 | Landed Cost Modal no detectado como iframe | Es `window.open()`, no iframe | Usar `page.context().waitForEvent('page')` | 🟢 Resuelto |
| 3 | Validaciones decimales fallan con igualdad estricta | Errores de redondeo en JavaScript floats | Usar tolerancia de 0.0001 en validaciones | 🟢 Resuelto |
| 4 | Checkboxes de AG-Grid no detectables con getByRole | AG-Grid usa estructura DOM custom | Selector CSS `.ag-selection-checkbox input` | 🟢 Resuelto |
| 5 | Test monolítico de 903 líneas difícil de mantener | Clase `WebflowersAutomation` con toda la lógica | Refactorizar usando Page Objects modulares | 🔴 Pendiente |
| 6 | Código duplicado en auth.ts y database.ts (80%) | Parsing de env vars repetido en ambos | Crear helper genérico config.ts con `getEnvVars<T>()` | 🟢 Resuelto |

---

## 📊 Métricas de Performance

> **Datos capturados con `setupPerformanceMonitoring(page)` (PENDIENTE - implementar al refactorizar test)**

### Ejecución Final (Ambiente: TBD)

- **Total requests**: TBD
- **Request más lento**: TBD ms (URL)
- **Requests > 2000ms**: TBD
- **Tiempo total de ejecución**: ~120-150 segundos estimado (incluye setup SQL + asignación LC)

### Observaciones (Estimadas)
- Setup SQL agrega ~5-10s al inicio del test
- Modal Landed Cost (nueva ventana) agrega ~10-15s de latencia
- Validaciones decimales son instantáneas (<100ms)
- AG-Grid rendering puede tardar 2-3s con muchos productos

---

## 📸 Capturas de Pantalla Clave

> **Nota**: Capturas planificadas con `testInfo.attach()` - PENDIENTE implementación en test refactorizado.

1. **01_SQL_Setup_Success**: Confirmación de `MarginOperationEnabled = 2`
2. **02_PO_Created**: PO guardado con número capturado
3. **03_LandedCost_Modal_Opened**: Ventana emergente con grid AG-Grid
4. **04_Products_Checked**: Checkboxes marcados en productos
5. **05_LC_Code_Assigned**: Código "AIR" asignado a producto 1
6. **06_LC_Summary_Modal**: QA codes ingresados
7. **07_Totals_Captured**: Footer con 4 totales visibles
8. **08_Validation_Success**: Logs mostrando validaciones exitosas (✅ decimales correctos)

---

## 🔗 Referencias

- **Issue/Ticket**: N/A (feature request interno)
- **Documentación relacionada**:
  - `docs/ARCHITECTURE.md` - Sección "Database Helpers"
  - `docs/STANDARDS.md` - Sección "Aserciones con tolerancia"
  - `output/002-webflowers-new-po-product-simple.md` - Versión simple sin LC
- **Decisiones de diseño**: 
  - Consolidación de scripts: Evitar duplicación según principio DRY
  - Tolerancia decimal: Estándar contable de 4 decimales (0.0001)
  - Ventana emergente vs iframe: Playwright context pages pattern
- **Tests relacionados**: 
  - `tests/new-po-product-simple.spec.ts` (flujo base sin LC)

---

## 🎓 Lecciones Aprendidas

### Qué funcionó bien
1. **Setup SQL automatizado**: Script TypeScript elimina setup manual y reduce errores
2. **Validaciones con tolerancia**: Evita falsos negativos por redondeo de floats
3. **Helper genérico config.ts**: Elimina duplicación y facilita agregar nuevos ambientes
4. **Page Object para modal LC**: Encapsula complejidad de nueva ventana y AG-Grid

### Qué mejorar
1. **Test monolítico**: 903 líneas es inmanejable - refactorizar es urgente
2. **Documentación inline**: Agregar más comentarios JSDoc en LandedCostModal.ts
3. **Error messages**: Mejorar claridad de mensajes de validación decimal
4. **Setup SQL timing**: Verificar si se puede ejecutar en beforeAll en lugar de test

### Recomendaciones para próximas implementaciones
1. **NUNCA crear clases monolíticas** - Usar Page Objects desde el inicio
2. **Validaciones financieras siempre con tolerancia** - Evitar igualdad estricta `===` con decimales
3. **Scripts DB parametrizados** - Un script con args > múltiples scripts duplicados
4. **Capturar ventanas emergentes con pattern**: `const [popup] = await Promise.all([page.context().waitForEvent('page'), trigger])`
5. **Helpers genéricos con generics TypeScript** - Elimina duplicación y mejora type safety

---

## 📌 Notas Adicionales

**Pre-requisito crítico:**
Antes de ejecutar el test, SIEMPRE ejecutar setup SQL:
```bash
# Alpha
npx ts-node scripts/config-landed-cost.ts --env=alpha --entity-id=2

# Beta
npx ts-node scripts/config-landed-cost.ts --env=beta --entity-id=2
```

**Validaciones decimales:**
- Tolerancia: 0.0001 (4 decimales)
- Razón: Estándar contable y evitar errores de redondeo JavaScript
- Fórmulas validadas:
  - `TotalLanded = ∑(ProductLanded)`
  - `TotalAmountLanded = TotalAmount + TotalLanded`

**Próximos pasos (Task #7 pendiente):**
1. Eliminar clase `WebflowersAutomation` del test
2. Importar y usar Page Objects existentes (LoginPage, NewPOPage, QuickFillModal, LandedCostModal)
3. Cargar datos desde `landed-cost.data.json`
4. Reducir de 903 a ~150 líneas
5. Agregar performance monitoring
6. Agregar screenshots con `testInfo.attach()`

---

**Última Actualización**: 2026-02-09 11:45  
**Actualizado por**: AI Agent  
**Estado Final**: `🟡 En Progreso` (infraestructura completa, test pendiente de refactor)
