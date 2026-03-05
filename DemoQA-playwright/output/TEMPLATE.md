## Test Template (Playwright + Reporting)

This template shows the minimal structure for new tests so they automatically generate evidence reports (HTML + PDF) without additional code.

1) Create the test file under `tests/`, e.g. `tests/example.spec.ts`:

```ts
import { test, expect } from '../src/helpers/test-extended';

test('example smoke', async ({ page }) => {
  // Use baseURL from playwright.config.ts projects
  await page.goto('/');
  await expect(page).toHaveTitle(/Webflowers|Dashboard/);
});
```

2) (Optional) Include a data file to show contextual values in the report:

File: `src/data/example.data.json`

```json
{
  "note": "Smoke run",
  "owner": "qa-team@example.com"
}
```

Notes:
- The global hook `tests/reporting.hooks.ts` auto-loads `src/data/<testFileName>.data.json` and includes it in the report metadata.
- Do not add explicit report-generation code to tests; the hook will produce `test-results/evidence-<testFileName>-*.html` and PDF artifacts.
# 🎯 [NNN] - [Título de la Feature/Implementación]

> **Número de Tracking**: NNN  
> **Tipo**: `Feature` | `Bug Fix` | `Refactor` | `Enhancement`  
> **Estado**: `🟡 En Progreso` | `🟢 Completado` | `🔴 Bloqueado` | `⚪ Pendiente`  
> **Fecha Inicio**: YYYY-MM-DD  
> **Fecha Fin**: YYYY-MM-DD (o "En curso")  
> **Ambientes Objetivo**: `Alpha` | `Beta` | `Prod` | `Todos`

---

## 📋 Descripción

Descripción breve y clara de lo que se quiere implementar. Responde:
- **¿Qué?** - Funcionalidad o problema a resolver
- **¿Por qué?** - Razón de negocio o técnica
- **¿Para quién?** - Usuario final, QA, Dev, etc.

### Contexto Técnico

- **Sistemas involucrados**: Ej. Login, Hardgoods, Dashboard
- **Dependencias**: Otros tests, Page Objects, APIs externas
- **Limitaciones conocidas**: Restricciones técnicas o de ambiente

---

## 🎯 Objetivos

### Objetivo Principal
[Descripción del objetivo principal en 1-2 líneas]

### Objetivos Secundarios
1. [Objetivo secundario 1]
2. [Objetivo secundario 2]
3. [Objetivo secundario 3]

---

## ✅ Criterios de Aceptación

- [ ] **CA-1**: [Criterio de aceptación medible y verificable]
- [ ] **CA-2**: [Criterio de aceptación medible y verificable]
- [ ] **CA-3**: [Criterio de aceptación medible y verificable]
- [ ] **CA-4**: [Criterio de aceptación medible y verificable]

> **Definición de Done**: Todos los criterios de aceptación cumplidos + tests pasando en el ambiente objetivo + documentación actualizada.

---

## 📊 Plan de Implementación

### Fase 1: Análisis y Preparación
- [ ] Analizar requerimientos y casos de uso
- [ ] Identificar Page Objects necesarios (nuevos o existentes)
- [ ] Definir estructura de datos de prueba (JSON)
- [ ] Revisar `docs/ARCHITECTURE.md` y `docs/STANDARDS.md`

### Fase 2: Datos de Prueba
- [ ] Crear `src/data/[nombre].data.json`
- [ ] Validar que no contenga URLs ni credenciales
- [ ] Documentar estructura del JSON (si es complejo)

### Fase 3: Page Objects
- [ ] Crear/Actualizar `src/pages/[Nombre]Page.ts`
- [ ] Definir locators con selectores semánticos (getByRole, getByLabel)
- [ ] Implementar métodos públicos (acciones de usuario)
- [ ] Extender de `BasePage` para heredar helpers

### Fase 4: Tests
- [ ] Crear `tests/[nombre].spec.ts`
- [ ] Implementar test.describe y test.beforeEach
- [ ] Escribir casos de prueba con test.step para claridad
- [ ] Agregar monitoreo de performance (`setupPerformanceMonitoring`)
- [ ] Incluir capturas de pantalla críticas con `test.info().attach()`

### Fase 5: Validación
- [ ] Ejecutar localmente: `npx playwright test --project=alpha`
- [ ] Verificar métricas de performance (requests lentos < 5)
- [ ] Revisar reporte HTML (`npx playwright show-report`)
- [ ] Lint y type-check: `npm run lint && tsc --noEmit`
- [ ] Ejecutar en Beta (si aplica): `npx playwright test --project=beta`

### Fase 6: Documentación
- [ ] Actualizar este documento con resultados finales
- [ ] Actualizar `docs/EXECUTION_LOG.md` tabla de features
- [ ] Agregar entrada en `docs/CHANGELOG.md` (si impacta framework)
- [ ] Marcar estado final como `🟢 Completado`

---

## 📦 Artefactos Generados

| Tipo | Ruta | Descripción | Estado |
|------|------|-------------|--------|
| Data JSON | `src/data/[nombre].data.json` | Datos de prueba | ⬜ Pendiente |
| Page Object | `src/pages/[Nombre]Page.ts` | Abstracción de página | ⬜ Pendiente |
| Test Spec | `tests/[nombre].spec.ts` | Casos de prueba | ⬜ Pendiente |
| Helper (opcional) | `src/helpers/[nombre].ts` | Utilidades compartidas | ⬜ Opcional |
| Routine (opcional) | `src/routines/[nombre].ts` | Flujos multi-página | ⬜ Opcional |

**Leyenda**: ⬜ Pendiente | 🟡 En Progreso | 🟢 Completado | 🔴 Bloqueado | ⚪ N/A

---

## 📝 LOG de Implementación

> **Formato**: Fecha/hora - Descripción breve de la acción - Resultado/Aprendizaje

### 2026-MM-DD

#### HH:MM - [Acción realizada]
- **Qué hice**: Descripción de la acción (crear archivo, ajustar selector, investigar error)
- **Resultado**: Éxito, fallo parcial, bloqueado
- **Aprendizajes**: Insights técnicos o decisiones importantes
- **Decisiones de diseño**: Por qué elegí X sobre Y
- **Problemas encontrados**: Errores, blockers, workarounds

**Ejemplo**:
```
#### 14:30 - Creación inicial de LoginPage
- **Qué hice**: Implementé LoginPage.ts con selectores semánticos (getByLabel para inputs)
- **Resultado**: ✅ Exitoso - Selectores estables en Alpha y Beta
- **Aprendizajes**: getByLabel('Email') es más robusto que getByPlaceholder('Correo')
- **Decisiones**: Usé getByRole('button', {name: /login|ingresar/i}) para soportar i18n
```

---

## 🐛 Problemas y Soluciones

| # | Problema | Causa Raíz | Solución | Estado |
|---|----------|------------|----------|--------|
| 1 | [Descripción del problema] | [Causa identificada] | [Solución aplicada] | 🟢 Resuelto |
| 2 | [Descripción del problema] | [Causa identificada] | [Workaround temporal] | 🟡 Parcial |
| 3 | [Descripción del problema] | [En investigación] | [Próximos pasos] | 🔴 Bloqueado |

---

## 📊 Métricas de Performance

> **Datos capturados con `setupPerformanceMonitoring(page)`**

### Ejecución Final (Ambiente: Alpha)

- **Total requests**: X
- **Request más lento**: X ms (URL)
- **Requests > 1000ms**: X
- **Tiempo total de ejecución**: X segundos

### Observaciones
- [Nota sobre performance]
- [Optimizaciones aplicadas]
- [Recomendaciones futuras]

---

## 📸 Capturas de Pantalla Clave

> **Nota**: Todas las capturas se adjuntan con `test.info().attach()` para aparecer en el reporte HTML.

1. **[Paso 1 - Nombre descriptivo]**: `screenshots/nnn-paso-1.png`
2. **[Paso 2 - Nombre descriptivo]**: `screenshots/nnn-paso-2.png`
3. **[Paso 3 - Nombre descriptivo]**: `screenshots/nnn-paso-3.png`

---

## 🔗 Referencias

- **Issue/Ticket**: [Link al issue de GitHub o Jira si aplica]
- **Documentación relacionada**:
  - `docs/ARCHITECTURE.md` - [Sección relevante]
  - `docs/STANDARDS.md` - [Sección relevante]
- **Decisiones de diseño**: [Link a discusión en PR o comentarios]
- **Tests relacionados**: `tests/[otro-test].spec.ts`

---

## 🎓 Lecciones Aprendidas

### Qué funcionó bien
1. [Práctica o decisión que fue acertada]
2. [Herramienta o patrón que facilitó el trabajo]

### Qué mejorar
1. [Aspecto que podría optimizarse en futuras implementaciones]
2. [Patrón que generó fricción o deuda técnica]

### Recomendaciones para próximas implementaciones
1. [Consejo basado en esta experiencia]
2. [Patrón a reutilizar o evitar]

---

## 📌 Notas Adicionales

[Cualquier información extra que no encaje en las secciones anteriores pero sea relevante para el contexto del proyecto]

---

**Última Actualización**: YYYY-MM-DD HH:MM  
**Actualizado por**: [Nombre del QA/Dev o "AI Agent"]  
**Estado Final**: `🟡 En Progreso` | `🟢 Completado` | `🔴 Bloqueado`
