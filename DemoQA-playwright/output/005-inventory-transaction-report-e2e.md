# 🎯 005 - Inventory Transaction Report E2E Cycle

> **Número de Tracking**: 005  
> **Tipo**: `Feature` | `Validation`  
> **Estado**: `🟢 Completado`  
> **Fecha Inicio**: 2026-02-17  
> **Fecha Fin**: 2026-02-17  
> **Ambientes Objetivo**: `Alpha`

---

## 📋 Descripción

Implementación de un ciclo completo End-to-End para validar la integridad de los datos de inventario desde la creación de una Orden de Compra (PO) hasta su reflejo en el Reporte de Transacciones de Inventario.

- **¿Qué?** - Flujo: Login → New PO → Receiving → Costing Accept → Stored Procedure (Margin) → Inventory Adjustment → Inventory Transaction Report.
- **¿Por qué?** - Garantizar que los valores financieros (Avg Cost) y operativos (Trx Qty) capturados durante el ajuste de inventario coincidan exactamente con lo reportado en el libro contable de inventario (Transaction Report).
- **¿Para quién?** - Equipos de Finanzas y Operaciones de Webflowers.

### Contexto Técnico

- **Sistemas involucrados**: New PO, Product Receiving, Costing System Acceptance, Inventory Adjustment, Inventory Transaction Report.
- **Desafío**: El reporte utiliza **AG Grid con virtualización horizontal**, requiriendo scroll programático (`scrollLeft`) y re-localización estable por `row-index` para extraer columnas ocultas (`EndQuantity`, `EndCost`).
- **Dependencias**: Base de datos SQL Azure para la ejecución de procesos de margen.

---

##  Objetivos

### Objetivo Principal
Validar que `Trx Qty` capturado en Adjustment coincida con `EndQuantity` en el Reporte, y que `Avg Cost` coincida con `EndCost`.

### Objetivos Secundarios
1. Implementar un selector resiliente para AG Grid virtualizado.
2. Automatizar el trigger de base de datos (`MarginOperation`) mediante helpers de Node.js.
3. Generar un reporte de evidencias HTML/PDF consolidado con capturas de pantalla y comparativa de valores.

---

##  Criterios de Aceptación

- [x] **CA-1**: Crear PO exitosamente con productos de flores.
- [x] **CA-2**: Recibir el PO y procesar el Costing (Accept) sin errores.
- [x] **CA-3**: Ejecutar `MarginOperation` y capturar valores en la pantalla de Adjustment.
- [x] **CA-4**: Filtrar el Reporte por Location y Costing Group, localizar el PO exacto y validar valores.
- [x] **CA-5**: Coincidencia de decimales (4-6 decimales de precisión).

> **Definición de Done**: Todos los criterios de aceptación cumplidos + tests pasando en Alpha + reporte de evidencias generado.

---

##  Plan de Implementación

### Fase 1: Análisis y Preparación
- [x] Analizar estructura de AG Grid en el Transaction Report.
- [x] Identificar la necesidad de `scrollLeft` para columnas virtualizadas.
- [x] Definir el uso de `row-index` para mantener la referencia del elemento tras el scroll.

### Fase 2: Datos de Prueba
- [x] Usar `src/data/inventory-adjustment-results.data.json` para persistencia entre pasos.
- [x] Validar que los datos capturados en el paso 21 se usen en el paso 24.

### Fase 3: Page Objects
- [x] Actualizar `LoginPage.ts`, `NewPOPage.ts`, `POReceivingPage.ts`, `CostingSystemAcceptancePage.ts`.
- [x] Implementar lógica de extracción en el test spec (a refactorizar a PO más tarde).

### Fase 4: Tests
- [x] Implementar `tests/inventory-transaction-report.spec.ts`.
- [x] Agregar `setupPerformanceMonitoring`.
- [x] Implementar lógica de scroll horizontal inyectada vía JS.
- [x] **Corrección**: Limitar a 20 screenshots para evitar crash de `page.setContent` en el reporte final.

### Fase 5: Validación
- [x] Ejecutar localmente: `npx playwright test inventory-transaction-report.spec.ts --project=alpha`.
- [x] Verificar métricas de performance (requests lentos < 5).
- [x] PO #314798 validado con éxito.

### Fase 6: Documentación
- [x] Actualizar este documento con resultados finales.
- [x] Actualizar `docs/EXECUTION_LOG.md` tabla de features.
- [x] Marcar estado final como ` Completado`.

---

##  Artefactos Generados

| Tipo | Ruta | Descripción | Estado |
|------|------|-------------|--------|
| Data JSON | `src/data/inventory-adjustment-results.data.json` | Almacén de valores temporales |  |
| Test Spec | `tests/inventory-transaction-report.spec.ts` | Ciclo completo E2E |  |
| Evidence HTML | `test-results/evidence-inventory...html` | Reporte visual de la corrida |  |
| Summary JSON | `test-results/report-summary...json` | Resultado de la validación |  |
| Comparison Box | `PDF Evidence` | PDF Final consolidado |  |

---

##  Log de Decisiones
- **2026-02-17 14:00**: Se decide usar `scrollLeft = 3000` vía `evaluate` porque Playwright `scrollIntoViewIfNeeded` fallaba con celdas virtualizadas de AG Grid.
- **2026-02-17 15:30**: Se implementa `row-index` como ancla de estabilidad para evitar que el scroll cause la pérdida de la referencia del locator original.
- **2026-02-17 16:40**: Se limita la inclusión de capturas de pantalla en el reporte de evidencias a las últimas 20 para evitar saturación de memoria en el renderizado PDF.

---

##  Métricas de Performance Final (PO #314798)
- **Total Requests**: 645
- **Avg Duration**: 173ms
- **Slowest**: 5807ms (ProductReceiving.aspx POST)
- **Total Execution Time**: 5.3 minutes.

---

##  Problemas y Soluciones

| Problema | Solución |
|----------|----------|
| Virtualización de AG Grid oculta columnas | Inyección de JS `scrollLeft` y captura de `row-index`. |
| Error `strict mode` en viewport scroll | Usar `.first()` para asegurar que se escrolea el grid principal y no modales de fondo. |
| Crash de reporte PDF | Limitar screenshots a 20 y validar integridad del HTML antes de `setContent`. |
| Desajuste de decimales | Normalización de strings mediante regex `[^0-9.\-]` y truncado a 6 decimales. |
| Sprinting (esperas) | Uso de `networkidle` en pasos de carga pesados (Costing Accept). |

---

##  Lecciones Aprendidas
1. En AG Grids masivos, el locator de fila se destruye al escrolear horizontalmente si la celda sale del viewport virtual. Es vital capturar la "llave" de la fila (ej. ID o index) y volver a consultar el DOM.
2. Las evidencias visuales con base64 pueden saturar el proceso de guardado si no se gestionan (limpieza periódica de la carpeta `screenshots`).

---

**Última Actualización**: 2026-02-17 16:50  
**Actualizado por**: GitHub Copilot  
**Estado Final**: ` Completado`
