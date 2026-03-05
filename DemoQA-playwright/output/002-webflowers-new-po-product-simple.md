# 🎯 002 - Webflowers New PO - Product Simple

> **Número de Tracking**: 002  
> **Tipo**: `Feature`  
> **Estado**: `🟢 Completado`  
> **Fecha Inicio**: 2026-02-08  
> **Fecha Fin**: 2026-02-09  
> **Ambientes Objetivo**: `Alpha`, `Beta`

---

## 📋 Descripción

Automatización del flujo completo de creación de Purchase Order (PO) en Webflowers ERP sin complejidades adicionales. Este test implementa el **flujo básico y esencial** para crear una orden de compra, incluyendo selección de productos mediante QuickSearch y aplicación masiva de datos mediante QuickFill.

### Contexto Técnico

- **Sistemas involucrados**: Login, New PO Form, QuickSearch Modal, QuickFill Modal
- **Arquitectura de iframes**: 
  - `frame[@name='main']` → contenedor principal
  - `iframe#left_page1` → menú lateral de navegación
  - `iframe#center_page` → área de contenido principal
- **Dependencias**: 
  - LoginPage (credenciales por ambiente)
  - NewPOPage (gestión de formulario PO)
  - ProductSearchModal (búsqueda y selección de productos)
  - QuickFillModal (aplicación masiva de datos)
- **Limitaciones conocidas**: 
  - Vendor y Carrier se seleccionan dinámicamente (primera opción válida)
  - MFA puede requerir intervención manual en Beta
  - Los iframes tienen carga asíncrona que requiere esperas explícitas

---

## 🎯 Objetivos

### Objetivo Principal
Validar que un usuario QA puede crear una Purchase Order completa seleccionando productos mediante QuickSearch y aplicando valores masivos con QuickFill, obteniendo un número de PO válido al guardar.

### Objetivos Secundarios
1. Verificar estabilidad de selectores en arquitectura de iframes anidados
2. Capturar screenshots de cada paso crítico para evidencia visual
3. Medir performance de navegación y carga de modales
4. Validar que el test funciona en Alpha y Beta sin cambios de código

---

## ✅ Criterios de Aceptación

- [x] **CA-1**: Login exitoso con credenciales del ambiente correspondiente
- [x] **CA-2**: Navegación correcta a New PO desde menú (Procurement → Products → New PO)
- [x] **CA-3**: Formulario de cabecera completo (Vendor, Carrier, Due Date)
- [x] **CA-4**: QuickSearch funcional: búsqueda por "Rose" retorna resultados
- [x] **CA-5**: Selección correcta de primeros 2 productos desde modal
- [x] **CA-6**: QuickFill aplica datos masivos (Customer, Boxes, Cost) correctamente
- [x] **CA-7**: Botón Save genera un PO con número capturado (`#lblPOId`)
- [x] **CA-8**: Screenshots adjuntados correctamente en cada paso (visibles en HTML report)

> **Definición de Done**: ✅ Completado - Test ejecutándose exitosamente en Alpha y Beta, con 8/8 criterios cumplidos.

---

## 📊 Plan de Implementación

### Fase 1: Análisis y Preparación
- [x] Analizar requerimientos y casos de uso
- [x] Identificar Page Objects necesarios: LoginPage, NewPOPage, ProductSearchModal, QuickFillModal
- [x] Definir estructura de datos de prueba (JSON)
- [x] Revisar `docs/ARCHITECTURE.md` y `docs/STANDARDS.md`

### Fase 2: Datos de Prueba
- [x] Crear `src/data/new-po.data.json`
- [x] Validar que no contenga URLs ni credenciales (✅ solo vendor, carrier, searchQuery, quickFill)
- [x] Documentar estructura del JSON: alpha, beta, prod con propiedades idénticas

### Fase 3: Page Objects
- [x] Crear `src/pages/NewPOPage.ts` con métodos de navegación y gestión de cabecera
- [x] Crear `src/pages/ProductSearchModal.ts` para búsqueda y selección
- [x] Crear `src/pages/QuickFillModal.ts` para aplicación masiva de datos
- [x] Extender de `BasePage` para heredar screenshot() y wait()

### Fase 4: Tests
- [x] Crear `tests/new-po-product-simple.spec.ts`
- [x] Implementar test.describe y estructura de steps (8 pasos documentados)
- [x] Escribir casos de prueba con test.step para claridad
- [x] Agregar capturas de pantalla críticas con `testInfo.attach()`
- [x] Agregar telemetría con `console.time/timeEnd` por bloque

### Fase 5: Validación
- [x] Ejecutar localmente en Alpha: ✅ Exitoso
- [x] Ejecutar en Beta: ✅ Exitoso (MFA manual cuando es requerido)
- [x] Revisar reporte HTML con screenshots en tamaño grande
- [x] Lint y type-check: ✅ Sin errores

### Fase 6: Documentación
- [x] Crear este documento (002-webflowers-new-po-product-simple.md)
- [x] Actualizar `docs/EXECUTION_LOG.md` con entrada #002
- [x] Marcar estado final como `🟢 Completado`

---

## 📦 Artefactos Generados

| Tipo | Ruta | Descripción | Estado |
|------|------|-------------|--------|
| Data JSON | `src/data/new-po.data.json` | Datos de prueba (vendor, carrier, quickFill) | 🟢 Completado |
| Page Object | `src/pages/NewPOPage.ts` | Gestión de formulario PO y navegación | 🟢 Completado |
| Page Object | `src/pages/ProductSearchModal.ts` | Modal de búsqueda y selección de productos | 🟢 Completado |
| Page Object | `src/pages/QuickFillModal.ts` | Modal de aplicación masiva de datos | 🟢 Completado |
| Test Spec | `tests/new-po-product-simple.spec.ts` | 338 líneas - E2E test completo | 🟢 Completado |

---

## 📝 LOG de Implementación

### 2026-02-08

#### 10:00 - Análisis de arquitectura de iframes
- **Qué hice**: Investigué la estructura de iframes de Webflowers ERP usando DevTools
- **Resultado**: ✅ Identificada jerarquía: main frame → left_page1 (menú) + center_page (contenido)
- **Aprendizajes**: La navegación del menú requiere `evaluate()` clicks por visibilidad limitada
- **Decisiones**: Usar `frameLocator()` en lugar de `frame()` para mayor estabilidad

#### 12:30 - Creación de Page Objects modulares
- **Qué hice**: Implementé NewPOPage, ProductSearchModal, QuickFillModal como clases separadas
- **Resultado**: ✅ Separación de responsabilidades clara
- **Aprendizajes**: Cada modal tiene su propio ciclo de vida (open → interact → close)
- **Decisiones**: Extender BasePage para heredar screenshot() y logging helpers

#### 15:00 - Implementación de test E2E con telemetría
- **Qué hice**: Escribí test completo con 8 steps usando console.time/timeEnd
- **Resultado**: ✅ Test ejecuta en 60-90 segundos (variación por carga de red)
- **Aprendizajes**: iframes requieren esperas explícitas post-navegación (1-2s)
- **Decisiones**: Usar `testInfo.attach()` para screenshots en lugar de `page.screenshot()` para integración con HTML report

### 2026-02-09

#### 09:00 - Validación en Beta
- **Qué hice**: Ejecuté test en Beta con `npm run test:beta`
- **Resultado**: ✅ Exitoso con pausa manual para MFA
- **Aprendizajes**: Beta requiere autenticación MFA ocasional, Alpha no
- **Decisiones**: Agregué detección de MFA con `page.pause()` condicional

#### 10:30 - Optimización de selectores dinámicos
- **Qué hice**: Refactoricé `selectVendor()` y `selectCarrier()` para usar primera opción válida
- **Resultado**: ✅ Test agnóstico a cambios en catálogo de vendors
- **Aprendizajes**: Selects dinámicos requieren estrategia "primera opción no vacía"
- **Decisiones**: Eliminar hardcoding de nombres específicos de vendors

---

## 🐛 Problemas y Soluciones

| # | Problema | Causa Raíz | Solución | Estado |
|---|----------|------------|----------|--------|
| 1 | Elementos de menú no clicables con `.click()` | Playwright detecta visibilidad limitada en iframe | Usar `evaluate((el) => el.click())` para bypass | 🟢 Resuelto |
| 2 | Screenshots no aparecían en reporte HTML | Usar `page.screenshot()` sin adjuntarlos | Cambiar a `testInfo.attach()` con buffer de imagen | 🟢 Resuelto |
| 3 | Vendors/Carriers cambian entre ambientes | Hardcoding de nombres específicos | Estrategia de "primera opción válida" dinámica | 🟢 Resuelto |
| 4 | MFA bloquea ejecución desatendida en Beta | Seguridad adicional en ambiente staging | Detectar MFA y pausar con `page.pause()` | 🟢 Workaround |

---

## 📊 Métricas de Performance

> **Datos capturados con telemetría manual (`console.time/timeEnd`)**

### Ejecución Final (Ambiente: Alpha)

- **Tiempo total de ejecución**: ~75 segundos
- **01_LOGIN**: 8-12s (incluye carga de página y autenticación)
- **02_NAVIGATION**: 5-8s (navegación de menú + carga de iframe center_page)
- **03_HEADER_FILLED**: 3-5s (selección de dropdowns y fecha)
- **04_QUICKSEARCH_SEARCH**: 4-6s (apertura de modal + búsqueda)
- **05_SEARCH_SELECT**: 2-3s (selección de checkboxes)
- **06_ADD_PRODUCTS**: 3-5s (cerrar modal y cargar productos en grid)
- **07_QUICKFILL**: 8-12s (aplicar datos masivos a productos)
- **08_SAVE_PO**: 10-15s (guardado + captura de número)

### Observaciones
- iframes anidados agregan latencia (500-1000ms extra por navegación)
- QuickFill es el paso más lento (procesamiento masivo en grid AG-Grid)
- Save PO tiene latencia por inserción en base de datos Azure SQL

---

## 📸 Capturas de Pantalla Clave

> **Nota**: 8 capturas adjuntadas con `testInfo.attach()` - visibles en HTML report.

1. **01_Login_Success**: Página post-login con menú lateral visible
2. **02_NewPO_Form**: Formulario New PO con campos Vendor, Carrier, Date
3. **03_Header_Filled**: Cabecera completa con selecciones aplicadas
4. **04_QuickSearch_Results**: Modal con grid de resultados de búsqueda "Rose"
5. **05_Products_Selected**: Checkboxes marcados en primeros 2 productos
6. **06_Products_Added**: Grid principal con productos cargados
7. **07_QuickFill_Applied**: Productos con valores aplicados (Customer, Boxes, Cost)
8. **08_PO_Saved**: Mensaje de éxito con número de PO capturado

---

## 🔗 Referencias

- **Documentación relacionada**:
  - `docs/ARCHITECTURE.md` - Sección "Page Object Model"
  - `docs/STANDARDS.md` - Sección "Selectores Semánticos"
  - `docs/SCREENSHOTS_GUIDE.md` - Uso de testInfo.attach()
- **Tests relacionados**: 
  - `tests/new-po-product-with-landed-cost.spec.ts` (versión con validaciones financieras)
  - `tests/login.spec.ts` (test de login básico)

---

## 🎓 Lecciones Aprendidas

### Qué funcionó bien
1. **Page Object Model modular**: Separar modales en clases independientes facilita mantenimiento
2. **Estrategia de selectores dinámicos**: "Primera opción válida" hace test resiliente a cambios de catálogo
3. **testInfo.attach()**: Screenshots integrados directamente en reporte HTML sin configuración extra
4. **Telemetría con console.time**: Fácil de implementar y útil para debugging de performance

### Qué mejorar
1. **Esperas hardcodeadas**: Varios `page.waitForTimeout(1000)` podrían reemplazarse con esperas más inteligentes
2. **Detección de MFA**: Actualmente requiere intervención manual, podría automatizarse con OTP
3. **Logging**: Agregar más contexto en logs (valores seleccionados, IDs capturados)

### Recomendaciones para próximas implementaciones
1. **Reutilizar Page Objects existentes**: NewPOPage, QuickFillModal son genéricos y reutilizables
2. **Usar estrategia "primera opción válida"** para todos los dropdowns dinámicos
3. **Siempre usar testInfo.attach()** para screenshots, nunca solo `page.screenshot()`
4. **Agregar telemetría con console.time** en bloques de 5+ segundos para debugging

---

## 📌 Notas Adicionales

**Compatibilidad de ambientes:**
- ✅ Alpha: Ejecuta sin intervención manual
- ✅ Beta: Requiere completar MFA cuando es solicitado (detección automática con pause)
- ⚪ Prod: No ejecutado (requiere autorización)

**Próximos pasos:**
- Test #003 agregará validaciones de Landed Cost y cálculos decimales
- Considerar agregar validación de totales en grid (suma de costs)
- Evaluar migración de clase monolítica en #003 a Page Objects modulares

---

**Última Actualización**: 2026-02-09 11:45  
**Actualizado por**: AI Agent  
**Estado Final**: `🟢 Completado`
