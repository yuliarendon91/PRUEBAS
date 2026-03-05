# 🎯 [001] - Hardgoods Integration Code Editing

> **Número de Tracking**: 001  
> **Tipo**: `Feature`  
> **Estado**: `🔴 Bloqueado`  
> **Fecha Inicio**: 2026-02-06  
> **Fecha Fin**: En curso  
> **Ambientes Objetivo**: `Alpha`

---

## 📋 Descripción

Automatización end-to-end para la edición de códigos de integración de Hardgoods en el sistema WebFlowers. Este test permite actualizar sistemáticamente los códigos de integración para 6 tipos diferentes de hardgoods a través de la interfaz web, validando que cada actualización se guarde correctamente.

### Contexto Técnico

- **Sistemas involucrados**: WebFlowers (Legacy ASP.NET), módulo Hardgoods Search & Edit
- **Dependencias**: 
  - Autenticación (LoginPage.ts)
  - Arquitectura de frames/iframes (MenuHtml5.aspx, Main.aspx, Header2.aspx)
  - AgGrid para visualización de resultados de búsqueda
- **Limitaciones conocidas**: 
  - Aplicación legacy basada en frames ASP.NET con navegación compleja
  - Performance lenta del backend (60s timeout configurado)
  - Elementos de navegación en frame separado (MenuHtml5.aspx)
  - **BLOQUEADOR ACTUAL**: Frame de contenido dinámico no se detecta después de navegación desde menú

---

## 🎯 Objetivos

### Objetivo Principal
Automatizar la edición de códigos de integración para los 6 tipos de hardgoods (Cardboards, Candles, Containers, Picks, Sleeves, Other Hardgoods) con validación de éxito para cada actualización.

### Objetivos Secundarios
1. Implementar navegación robusta a través de arquitectura de frames legacy
2. Establecer patrón reutilizable para tests en aplicaciones multi-frame
3. Validar mensajes de éxito "Successfully Updated" para cada tipo de hardgood
4. Capturar métricas de performance en operaciones de búsqueda y guardado

---

## ✅ Criterios de Aceptación

- [ ] **CA-1**: El test debe ejecutar ediciones para los 6 tipos de hardgoods en secuencia
- [ ] **CA-2**: Cada edición debe actualizar el código de integración y validar el mensaje "Successfully Updated"
- [ ] **CA-3**: La navegación desde el menú principal debe funcionar consistentemente en todas las ejecuciones
- [ ] **CA-4**: El test debe capturar métricas de performance (requests lentos, tiempos de respuesta)
- [ ] **CA-5**: Las capturas de pantalla deben estar adjuntas al reporte HTML en pasos críticos
- [ ] **CA-6**: El test debe ejecutarse en modo headless sin intervención manual
- [ ] **CA-7**: Total de 12 hardgoods deben editarse exitosamente (6 tipos × 2 items por tipo)

> **Definición de Done**: Todos los criterios de aceptación cumplidos + tests pasando en ambiente Alpha + documentación actualizada + bloqueador de frames resuelto.

---

## 📊 Plan de Implementación

### Fase 1: Análisis y Preparación
- [x] Analizar requerimientos y casos de uso (6 tipos de hardgoods)
- [x] Identificar Page Objects necesarios (HardgoodsSearchPage, HardgoodsEditPage)
- [x] Definir estructura de datos de prueba (JSON con 6 tipos)
- [x] Revisar `docs/ARCHITECTURE.md` y `docs/STANDARDS.md`
- [x] Investigar arquitectura de frames de la aplicación (4 frames identificados)

### Fase 2: Datos de Prueba
- [x] Crear `src/data/hardgoods.data.json`
- [x] Validar que no contenga URLs ni credenciales
- [x] Documentar estructura del JSON (6 tipos con códigos de integración y mensaje de éxito)

### Fase 3: Page Objects
- [x] Crear `src/pages/HardgoodsSearchPage.ts`
- [x] Crear `src/pages/HardgoodsEditPage.ts`
- [x] Definir locators con selectores semánticos (getByRole, getByLabel)
- [x] Implementar métodos públicos (navigateFromMenu, selectHardgoodType, search, clickEditFirstRow)
- [x] Extender de `BasePage` para heredar helpers

### Fase 4: Tests
- [x] Crear `tests/hardgoods.spec.ts`
- [x] Crear `tests/hardgoods-explore.spec.ts` (test exploratorio para frames)
- [x] Implementar test.describe y test.beforeEach
- [x] Escribir casos de prueba con test.step para claridad
- [x] Agregar monitoreo de performance (`setupPerformanceMonitoring`)
- [x] Incluir capturas de pantalla críticas con `test.info().attach()`
- [x] Implementar iteración data-driven sobre 6 tipos

### Fase 5: Validación
- [ ] Ejecutar localmente: `npx playwright test hardgoods.spec.ts --project=alpha` (BLOQUEADO)
- [ ] Verificar métricas de performance (requests lentos < 5)
- [ ] Revisar reporte HTML (`npx playwright show-report`)
- [ ] Lint y type-check: `npm run lint && tsc --noEmit`
- [ ] Validar que 6/6 tipos se editen exitosamente

### Fase 6: Documentación
- [x] Crear documentación de implementación (HARDGOODS_IMPLEMENTATION.md)
- [x] Crear documentación de estado (HARDGOODS_STATUS.md)
- [x] Actualizar `docs/EXECUTION_LOG.md` tabla de features
- [ ] Consolidar en output/001-hardgoods-integration.md (este documento)
- [ ] Marcar estado final como `🟢 Completado` (pendiente resolución de bloqueador)

---

## 📦 Artefactos Generados

| Tipo | Ruta | Descripción | Estado |
|------|------|-------------|--------|
| Data JSON | `src/data/hardgoods.data.json` | Datos de 6 tipos de hardgoods con códigos de integración | 🟢 Completado |
| Page Object | `src/pages/HardgoodsSearchPage.ts` | Página de búsqueda con navegación y selección de tipo | 🟢 Completado |
| Page Object | `src/pages/HardgoodsEditPage.ts` | Modal de edición con validaciones y guardado | 🟢 Completado |
| Test Spec | `tests/hardgoods.spec.ts` | Test principal con iteración data-driven | 🟡 Bloqueado |
| Test Exploratorio | `tests/hardgoods-explore.spec.ts` | Test de investigación de frames y links | 🟢 Completado |
| Documentación | `docs/HARDGOODS_IMPLEMENTATION.md` | Notas de implementación y arquitectura | 🟢 Completado |
| Documentación | `docs/HARDGOODS_STATUS.md` | Estado actual y bloqueadores | 🟢 Completado |

**Leyenda**: ⬜ Pendiente | 🟡 En Progreso | 🟢 Completado | 🔴 Bloqueado | ⚪ N/A

---

## 📝 LOG de Implementación

> **Formato**: Fecha/hora - Descripción breve de la acción - Resultado/Aprendizaje

### 2026-02-06

#### 10:00 - Creación de estructura de datos
- **Qué hice**: Creé `src/data/hardgoods.data.json` con 6 tipos de hardgoods (Cardboards, Candles, Containers, Picks, Sleeves, Other Hardgoods)
- **Resultado**: ✅ Exitoso - JSON con estructura clara: tipo, código de integración, mensaje de éxito esperado
- **Aprendizajes**: Estructura data-driven permite fácil iteración en el test
- **Decisiones de diseño**: Incluir expectedSuccessMessage en cada tipo para validación específica

#### 10:30 - Implementación de HardgoodsSearchPage
- **Qué hice**: Creé Page Object para búsqueda con métodos: navigateFromMenu(), selectHardgoodType(), search(), clickEditFirstRow()
- **Resultado**: ✅ Exitoso - Selectores semánticos implementados
- **Aprendizajes**: La aplicación usa arquitectura de frames ASP.NET legacy
- **Decisiones de diseño**: Usar `waitForResponse()` en lugar de timeouts fijos para validar carga de datos

#### 11:00 - Implementación de HardgoodsEditPage
- **Qué hice**: Creé Page Object para edición con validaciones de vendor y guardado
- **Resultado**: ✅ Exitoso - Métodos: waitForFormLoad(), ensureVendorSelected(), updateIntegrationCode(), save()
- **Aprendizajes**: El formulario tarda hasta 60s en cargar (backend lento)
- **Decisiones de diseño**: Implementar espera de red con timeout extendido (60s) para operaciones críticas

#### 11:30 - Creación de test spec principal
- **Qué hice**: Implementé `tests/hardgoods.spec.ts` con loop sobre 6 tipos usando test.step() para claridad
- **Resultado**: ✅ Exitoso - Estructura clara con pasos separados
- **Aprendizajes**: test.step() mejora legibilidad en reporte HTML
- **Decisiones de diseño**: Un test por tipo de hardgood para aislamiento de fallos

#### 12:00 - Primer intento de ejecución
- **Qué hice**: Ejecuté test y encontré timeout en navegación desde menú
- **Resultado**: ❌ Fallo - Error: `TimeoutError: locator('a:has-text("Menu")').first().click()`
- **Problemas encontrados**: Los links de navegación están en un frame separado, no en el frame principal
- **Decisiones**: Crear test exploratorio para investigar estructura de frames

#### 14:00 - Creación de test exploratorio
- **Qué hice**: Creé `tests/hardgoods-explore.spec.ts` para listar frames y links en cada frame
- **Resultado**: ✅ Exitoso - Identificados 4 frames en la aplicación
- **Aprendizajes**: 
  - Frame 0: Main.aspx (root)
  - Frame 1: Header2.aspx (header)
  - Frame 2: MenuHtml5.aspx (menú de navegación - **382 links**)
  - Frame 3: Contenido dinámico
- **Decisiones**: Actualizar navigateFromMenu() para buscar links en Frame 2

#### 14:30 - Ajuste de navegación con frames
- **Qué hice**: Actualicé `navigateFromMenu()` para buscar link "Search" en frame MenuHtml5.aspx
- **Resultado**: 🟡 Parcial - Link encontrado (#15 de 382 links: `../Hardgoods/NewSearchHardgoods.aspx`)
- **Aprendizajes**: Link de Search existe pero no es visible (menú colapsado en UI)
- **Decisiones**: Usar `.evaluate((el: HTMLElement) => el.click())` para bypass de visibilidad

#### 15:00 - Click en link con .evaluate()
- **Qué hice**: Implementé click directo en DOM usando evaluate()
- **Resultado**: ✅ Exitoso - Click se ejecuta sin error de visibilidad
- **Aprendizajes**: `.evaluate()` permite interactuar con elementos no visibles en frames
- **Problemas encontrados**: Frame de contenido NO se actualiza con URL esperada

#### 15:30 - Búsqueda de frame de contenido
- **Qué hice**: Intenté encontrar frame con URL conteniendo "NewSearchHardgoods.aspx" después del click
- **Resultado**: ❌ Fallo - Error: `❌ Frame de contenido no encontrado! Se esperaba frame con URL conteniendo "NewSearchHardgoods.aspx"`
- **Problemas encontrados**: **BLOQUEADOR ACTUAL** - El frame 3 no se actualiza con la URL esperada después de la navegación
- **Decisiones**: Documentar bloqueador y crear opciones de investigación

#### 16:00 - Documentación de bloqueador
- **Qué hice**: Creé `docs/HARDGOODS_STATUS.md` con estado actual y bloqueador detallado
- **Resultado**: ✅ Exitoso - Documentación clara de problema
- **Aprendizajes**: Arquitectura legacy ASP.NET con frames dinámicos requiere investigación manual
- **Próximos pasos**: 
  1. Inspección manual con DevTools para identificar frame real
  2. Test debug extendido para listar frames post-click
  3. Considerar navegación directa por URL como workaround

#### 18:00 - Actualización de EXECUTION_LOG
- **Qué hice**: Registré todas las acciones en tabla de historial de EXECUTION_LOG.md
- **Resultado**: ✅ Exitoso - Contexto preservado entre sesiones
- **Aprendizajes**: Log de ejecución es crítico para mantener estado en desarrollo multi-sesión

---

## 🐛 Problemas y Soluciones

| # | Problema | Causa Raíz | Solución | Estado |
|---|----------|------------|----------|--------|
| 1 | **Frame de contenido no detectado después de navegación** | La aplicación ASP.NET usa frames dinámicos que no actualizan su URL al cargar contenido por AJAX o puede estar en iframe anidado | **Pendiente Investigación**: 1) Inspección manual con DevTools para identificar frame real, 2) Test debug para listar todos los frames post-click, 3) Considerar navegación directa por URL como workaround | 🔴 Bloqueado |
| 2 | Timeout en navegación desde menú | Links de navegación están en Frame 2 (MenuHtml5.aspx), no en frame principal | Actualizar selectores para buscar en frame correcto usando `page.frames().find(f => f.url().includes('MenuHtml5.aspx'))` | 🟢 Resuelto |
| 3 | Link "Search" no visible en UI | Menú colapsado por defecto en la interfaz | Usar `.evaluate((el: HTMLElement) => el.click())` para click directo en DOM bypass de visibilidad | 🟢 Resuelto |
| 4 | Backend lento en carga de formulario | Performance del servidor en ambiente Alpha | Configurar timeout extendido (60s) en `waitForResponse()` para operaciones de guardado | 🟢 Resuelto |
| 5 | Selectores de AgGrid requieren investigación | Grid puede tener estructura específica de AgGrid que varía | Pendiente validación post-resolución de bloqueador #1 | ⚪ Pendiente |

---

## 📊 Métricas de Performance

> **Datos capturados con `setupPerformanceMonitoring(page)`**

### Ejecución Final (Ambiente: Alpha)

**Estado**: ⚪ Pendiente - Test bloqueado, no se han capturado métricas finales

### Hallazgos Esperados (Post-Resolución)
- Total requests esperados: ~8-12 por ciclo de edición
- Request más lento esperado: 3000-5000ms (guardado de datos)
- Requests > 1000ms esperados: 2-3 (búsqueda inicial, carga de formulario, guardado)
- Tiempo total de ejecución esperado: 1.5-2 minutos para 6 tipos

### Observaciones
- La aplicación es notoriamente lenta en ambiente Alpha (configurado timeout de 60s)
- Se usa `waitForResponse()` en lugar de `waitForTimeout()` para esperas inteligentes
- Monitoreo de performance está implementado en el test, listo para capturar datos

---

## 📸 Capturas de Pantalla Clave

> **Nota**: Todas las capturas se adjuntan con `test.info().attach()` para aparecer en el reporte HTML.

1. **Login exitoso**: `screenshots/hardgoods-01-login.png` (mediante método helper de BasePage)
2. **Selección de tipo de hardgood**: `screenshots/hardgoods-02-type-selected.png`
3. **Resultados de búsqueda**: `screenshots/hardgoods-03-search-results.png`
4. **Formulario de edición cargado**: `screenshots/hardgoods-04-edit-form.png`
5. **Mensaje de éxito**: `screenshots/hardgoods-05-success-message.png`

**Estado**: ⚪ Pendiente - Screenshots configurados en código pero no generados por bloqueador

---

## 🔗 Referencias

- **Issue/Ticket**: N/A (desarrollo interno de framework QA)
- **Documentación relacionada**:
  - `docs/ARCHITECTURE.md` - Sección "Page Object Model" y "Helpers"
  - `docs/STANDARDS.md` - Sección 1 (Selectores Semánticos) y Sección 2 (Web-First Assertions)
  - `docs/HARDGOODS_IMPLEMENTATION.md` - Notas técnicas de arquitectura de frames
  - `docs/HARDGOODS_STATUS.md` - Estado actual y bloqueador detallado
- **Playwright Documentation**:
  - [Working with Frames](https://playwright.dev/docs/frames) - Guía oficial para manejo de frames/iframes
  - [AgGrid Testing](https://www.ag-grid.com/javascript-data-grid/testing/) - Patrones de selectores para AgGrid
- **Tests relacionados**: 
  - `tests/login.spec.ts` - Reutiliza LoginPage y autenticación
  - `tests/hardgoods-explore.spec.ts` - Test de investigación de frames

---

## 🎓 Lecciones Aprendidas

### Qué funcionó bien
1. **Test exploratorio sistemático** - Crear `hardgoods-explore.spec.ts` permitió descubrir 382 links en el menú y entender la estructura de frames antes de debug ciego
2. **Uso de .evaluate() para elementos no visibles** - Solución elegante para interactuar con menús colapsados sin forzar visibilidad con CSS
3. **Estructura data-driven con JSON** - Permite fácil mantenimiento y extensión a nuevos tipos de hardgoods
4. **Monitoreo de performance integrado desde inicio** - setupPerformanceMonitoring() listo para capturar métricas en cuanto el test ejecute
5. **Documentación paralela al desarrollo** - Mantener HARDGOODS_IMPLEMENTATION.md y HARDGOODS_STATUS.md facilitó tracking de progreso y decisiones

### Qué mejorar
1. **Investigación de arquitectura antes de codificar** - Una inspección manual de la estructura de frames al inicio habría identificado el bloqueador más temprano
2. **Validación de navegación con assertions tempranas** - Agregar assertions de frame URL después de cada navegación para fallar rápido
3. **Test debug como parte del workflow estándar** - Crear tests de investigación antes de tests funcionales en aplicaciones legacy desconocidas

### Recomendaciones para próximas implementaciones
1. **Para aplicaciones legacy con frames**: SIEMPRE crear test exploratorio primero que liste frames y su contenido antes de implementar navegación
2. **Usar `page.frameLocator()` en lugar de `page.frames().find()`** - API más moderna y robusta para trabajar con frames específicos
3. **Considerar navegación directa por URL como primera opción** - En aplicaciones multi-frame, puede ser más estable que simular clicks en menús
4. **Documentar arquitectura de frames en ARCHITECTURE.md** - Agregar sección específica sobre aplicaciones con frames para referencia futura
5. **Timeout configurables por operación** - Definir constantes como `SLOW_SEARCH_TIMEOUT = 60000` para documentar explícitamente operaciones lentas

### Patrones Reutilizables Extraídos
1. **Frame Navigation Pattern**: 
   ```typescript
   const menuFrame = page.frames().find(f => f.url().includes('MenuHtml5.aspx'));
   const link = menuFrame.locator('a[href*="Target.aspx"]');
   await link.evaluate((el: HTMLElement) => el.click());
   ```
2. **Wait for Response Pattern**:
   ```typescript
   const responsePromise = page.waitForResponse(
     response => response.url().includes('/endpoint') && response.status() === 200,
     { timeout: 60000 }
   );
   await actionButton.click();
   await responsePromise;
   ```
3. **Test Exploratorio Template**: Ver `hardgoods-explore.spec.ts` como base para investigar aplicaciones desconocidas

---

## 📌 Notas Adicionales

### Arquitectura de Frames Identificada

```
Main.aspx (Frame Principal)
├── Frame 1: Header2.aspx (Encabezado fijo)
├── Frame 2: MenuHtml5.aspx (Menú de navegación - 382 links) ⭐
└── Frame 3: Contenido dinámico (¿URL variable?)
```

### Opciones para Resolver Bloqueador

#### Opción 1: Inspección Manual con DevTools (15-30 min)
1. Abrir https://webflowersalphambb2.azurewebsites.net en Chrome
2. Login como jrendon
3. Click en Menu > Hardgoods > Search
4. F12 → Elements → Top dropdown → Seleccionar frame correcto
5. Buscar `select#HardgoodTypeID` en elementos
6. Identificar nombre/URL real del frame de contenido
7. Actualizar código con información real

#### Opción 2: Test Debug Extendido (10-15 min)
1. Crear test que liste TODOS los frames después del click en "Search"
2. Buscar dropdown `HardgoodTypeID` en CADA frame
3. Imprimir en consola dónde se encuentra
4. Ejecutar en modo `--headed` para validación visual
5. Actualizar `navigateFromMenu()` con frame name/URL correcto

#### Opción 3: Navegación Directa por URL (5 min - Workaround)
```typescript
async navigateToHardgoodsSearch() {
  await this.page.goto('/Hardgoods/NewSearchHardgoods.aspx'); // Ajustar URL
  await this.hardgoodTypeDropdown.waitFor({ state: 'visible', timeout: 30000 });
}
```

### Impacto del Bloqueador
- **Tests afectados**: 1 (hardgoods.spec.ts)
- **Page Objects afectados**: 1 (HardgoodsSearchPage.ts - método navigateFromMenu)
- **Progreso actual**: 50% funcional (6/12 componentes completados)
- **Estimación de resolución**: 30-60 minutos con inspección manual + ajuste de código

### Decisión Recomendada
**Opción 1 (Inspección Manual)** es la mejor opción porque:
1. Proporciona entendimiento completo de la arquitectura real
2. Solución permanente vs workaround temporal
3. Permite documentar correctamente la estructura para futuros tests
4. Tiempo estimado aceptable (30 min) vs beneficio a largo plazo

---

**Última Actualización**: 2026-02-09 (Consolidación de documentos en output/001-hardgoods-integration.md)

**Estado**: 🔴 Bloqueado - Frame de contenido no detectado después de navegación desde menú

**Próximo Paso**: Ejecutar Opción 1 (Inspección Manual con DevTools) para identificar frame real y actualizar `navigateFromMenu()` en HardgoodsSearchPage.ts
