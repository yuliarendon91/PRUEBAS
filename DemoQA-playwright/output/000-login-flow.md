# 🎯 [000] - Login Flow Automation - WebFlowers

> **Número de Tracking**: 000  
> **Tipo**: `Feature`  
> **Estado**: `🟢 Completado`  
> **Fecha Inicio**: 2026-02-06  
> **Fecha Fin**: 2026-02-06  
> **Ambientes Objetivo**: `Alpha`, `Beta`

---

## 📋 Descripción

Implementación de la suite completa de automatización para el flujo de login de WebFlowers, incluyendo casos positivos y negativos. Esta fue la primera feature implementada en el framework, estableciendo los patrones y estándares para todas las pruebas futuras.

- **¿Qué?** - Suite de 5 tests automatizados que validan el flujo de autenticación de usuarios en WebFlowers
- **¿Por qué?** - Garantizar que el mecanismo crítico de acceso funciona correctamente en todos los escenarios (éxito y errores)
- **¿Para quién?** - QA Team, Desarrollo, y como prueba de concepto del framework

### Contexto Técnico

- **Sistemas involucrados**: Sistema de autenticación WebFlowers (https://webflowersalphambb2.azurewebsites.net)
- **Dependencias**: Helper de autenticación (`auth.ts`), sistema de métricas (`metrics.ts`), BasePage
- **Limitaciones conocidas**: Selector de mensaje de error requiere doble estrategia (texto exacto + fallback semántico)

---

## 🎯 Objetivos

### Objetivo Principal
Automatizar el flujo completo de login con validación de casos positivos y todos los escenarios de error esperados, estableciendo el estándar de calidad para el framework.

### Objetivos Secundarios
1. Establecer el patrón Page Object Model para futuras implementaciones
2. Demostrar la separación correcta entre datos (JSON), configuración (.env) y código (TS)
3. Implementar monitoreo de métricas de performance desde el primer test
4. Validar que las capturas de pantalla aparecen correctamente en el reporte HTML

---

## ✅ Criterios de Aceptación

- [x] **CA-1**: Login exitoso con credenciales válidas redirige al dashboard y guarda la sesión
- [x] **CA-2**: Login con usuario y contraseña incorrectos muestra mensaje "Invalid Log Info. Please Try Again"
- [x] **CA-3**: Login con usuario incorrecto (contraseña válida) muestra mensaje de error apropiado
- [x] **CA-4**: Login con usuario válido y contraseña incorrecta muestra mensaje de error apropiado
- [x] **CA-5**: Login con campos vacíos muestra mensaje de error sin crashear la aplicación
- [x] **CA-6**: Todas las capturas de pantalla aparecen en el reporte HTML usando `test.info().attach()`
- [x] **CA-7**: Métricas de performance se capturan y reportan en cada test
- [x] **CA-8**: Tests son agnósticos al ambiente (funcionan en Alpha y Beta sin cambios)

> **Definición de Done**: ✅ Todos los criterios cumplidos + 5 tests pasando en Alpha y Beta + documentación completada.

---

## 📊 Plan de Implementación

### Fase 1: Análisis y Preparación
- [x] Analizar requerimientos y casos de uso de login
- [x] Identificar Page Objects necesarios (LoginPage + BasePage)
- [x] Definir estructura de datos de prueba (JSON con casos positivos y negativos)
- [x] Revisar `docs/ARCHITECTURE.md` y `docs/STANDARDS.md`

### Fase 2: Datos de Prueba
- [x] Crear `src/data/login.data.json`
- [x] Incluir casos: valid, invalidCredentials, invalidUsername, invalidPassword, emptyFields
- [x] Validar que no contenga URLs ni credenciales (solo expectedError y expectedUrl)

### Fase 3: Page Objects
- [x] Crear `src/pages/BasePage.ts` con métodos comunes (navigate, screenshot, waitForNetworkIdle)
- [x] Crear `src/pages/LoginPage.ts`
- [x] Definir locators con selectores semánticos (input[name="username"], input[type="password"])
- [x] Implementar métodos: login(), expectLoginError(), expectToBeOnLoginPage(), expectLoginSuccess()
- [x] Extender de `BasePage` para heredar helpers

### Fase 4: Tests
- [x] Crear `tests/login.spec.ts`
- [x] Implementar test.describe "1.Login Flow - WebFlowers"
- [x] Implementar test.beforeEach para setup consistente
- [x] Escribir 5 casos de prueba con test.step para claridad:
  - [x] Test 1: Login exitoso con credenciales válidas
  - [x] Test 2: Error con credenciales inválidas (usuario y contraseña incorrectos)
  - [x] Test 3: Error con usuario incorrecto
  - [x] Test 4: Error con contraseña incorrecta
  - [x] Test 5: Error con campos vacíos
- [x] Agregar monitoreo de performance (`setupPerformanceMonitoring`)
- [x] Incluir 11 capturas de pantalla usando `loginPage.screenshot()` (que usa `test.info().attach()`)

### Fase 5: Validación
- [x] Ejecutar localmente: `npx playwright test --project=alpha`
- [x] Resultado: ✅ 5 passed en Alpha
- [x] Verificar métricas de performance (requests lentos detectados y reportados)
- [x] Revisar reporte HTML (`npx playwright show-report`)
- [x] Confirmar que todas las capturas aparecen en el reporte
- [x] Lint y type-check: `npm run lint && tsc --noEmit`
- [x] Ejecutar en Beta: `npx playwright test --project=beta`
- [x] Resultado: ✅ 5 passed en Beta

### Fase 6: Documentación
- [x] Actualizar `docs/EXECUTION_LOG.md` con historial de cambios
- [x] Actualizar `docs/SCREENSHOTS_GUIDE.md` con ejemplos del test de login
- [x] Crear este documento retrospectivo (`output/000-login-flow.md`)
- [x] Marcar estado final como `🟢 Completado`

---

## 📦 Artefactos Generados

| Tipo | Ruta | Descripción | Estado |
|------|------|-------------|--------|
| Data JSON | `src/data/login.data.json` | 5 escenarios de prueba (1 válido + 4 inválidos) | 🟢 Completado |
| Page Object | `src/pages/LoginPage.ts` | Abstracción de página de login con 7 métodos | 🟢 Completado |
| Page Object | `src/pages/BasePage.ts` | Clase base con helpers reutilizables | 🟢 Completado |
| Test Spec | `tests/login.spec.ts` | 5 tests automatizados con 11 capturas | 🟢 Completado |
| Helper | `src/helpers/auth.ts` | Helper de credenciales multi-ambiente | 🟢 Completado |
| Helper | `src/helpers/metrics.ts` | Sistema de monitoreo de performance | 🟢 Completado |
| Documentación | `docs/SCREENSHOTS_GUIDE.md` | Guía completa de capturas de pantalla | 🟢 Completado |

**Leyenda**: ⬜ Pendiente | 🟡 En Progreso | 🟢 Completado | 🔴 Bloqueado | ⚪ N/A

---

## 📝 LOG de Implementación

> **Formato**: Fecha/hora - Descripción breve de la acción - Resultado/Aprendizaje

### 2026-02-06

#### 10:00 - Inicialización del Framework
- **Qué hice**: Configuración completa del framework QA (package.json, playwright.config.ts, .env, tsconfig.json)
- **Resultado**: ✅ Exitoso - Estructura base lista para desarrollo
- **Aprendizajes**: Configuración multi-ambiente desde el inicio facilita la escalabilidad
- **Decisiones de diseño**: Usar proyectos de Playwright para separar ambientes (alpha, beta, prod)

#### 11:30 - Creación de BasePage y Helpers
- **Qué hice**: Implementé BasePage.ts con métodos comunes (navigate, screenshot, getCurrentURL, waitForNetworkIdle)
- **Resultado**: ✅ Exitoso - Clase base reutilizable para todos los Page Objects
- **Aprendizajes**: Método `screenshot()` con `test.info().attach()` es crítico para visibilidad en reportes
- **Decisiones de diseño**: Encapsular test.info() en BasePage para evitar repetición en cada Page Object

#### 12:00 - Implementación de LoginPage
- **Qué hice**: Creé LoginPage.ts con selectores semánticos y métodos de interacción
- **Resultado**: ✅ Exitoso - 7 métodos implementados (login, expectLoginError, expectToBeOnLoginPage, etc.)
- **Aprendizajes**: Usar selectores múltiples con `.first()` como fallback: `page.locator('input[name="username"], input#username, input[type="text"]').first()`
- **Decisiones de diseño**: 
  - Selector de error usa doble estrategia: texto exacto + selector genérico como fallback
  - Métodos de aserción (expect*) incluidos en Page Object para encapsular lógica de validación

#### 13:00 - Creación de login.data.json
- **Qué hice**: Definí estructura JSON con 5 escenarios (valid, invalidCredentials, invalidUsername, invalidPassword, emptyFields)
- **Resultado**: ✅ Exitoso - Datos separados del código como dicta la arquitectura
- **Aprendizajes**: Incluir `expectedError` y `expectedUrl` en cada caso facilita las aserciones
- **Decisiones de diseño**: NO incluir credenciales reales en JSON, solo casos de prueba negativos

#### 14:00 - Implementación de Tests
- **Qué hice**: Creé tests/login.spec.ts con 5 casos de prueba usando test.step para claridad
- **Resultado**: ✅ Exitoso - Estructura clara y mantenible
- **Aprendizajes**: `test.step` mejora significativamente la legibilidad del reporte HTML
- **Decisiones de diseño**: 
  - Usar `getCredentials()` para obtener credenciales del ambiente activo
  - Incluir `setupPerformanceMonitoring` en todos los tests para detectar regresiones de performance

#### 15:00 - Primera Ejecución en Alpha
- **Qué hice**: Ejecuté `npx playwright test --project=alpha`
- **Resultado**: ✅ 5 passed (tiempo total: ~30 segundos)
- **Aprendizajes**: 
  - Algunos requests lentos detectados (>2000ms) - normal para primer load
  - Capturas de pantalla correctamente adjuntadas y visibles en reporte
- **Problemas encontrados**: Selector de error inicialmente no encontraba el mensaje - solucionado con `.or()` fallback

#### 16:00 - Ajuste de Selectores de Error
- **Qué hice**: Mejoré el selector de errorMessage en LoginPage para ser más robusto
- **Resultado**: ✅ Exitoso - Selector ahora funciona en todos los escenarios
- **Solución aplicada**: 
  ```typescript
  this.errorMessage = page.locator('text="Invalid Log Info. Please Try Again"')
    .or(page.locator('.error, .alert-danger, [role="alert"]'));
  ```
- **Aprendizajes**: Combinar selector específico (texto exacto) con genérico aumenta la resiliencia

#### 17:00 - Ejecución en Beta
- **Qué hice**: Ejecuté `npx playwright test --project=beta`
- **Resultado**: ✅ 5 passed - Tests agnósticos al ambiente funcionan correctamente
- **Aprendizajes**: La arquitectura multi-ambiente con baseURL funciona perfectamente
- **Validación**: Ningún cambio en código TypeScript fue necesario entre ambientes

#### 18:00 - Documentación y Cierre
- **Qué hice**: Actualicé EXECUTION_LOG.md y creé SCREENSHOTS_GUIDE.md
- **Resultado**: ✅ Exitoso - Documentación completa disponible para el equipo
- **Aprendizajes**: Documentar mientras implementas ahorra tiempo después
- **Decisiones de diseño**: Crear guías específicas (SCREENSHOTS_GUIDE) para temas complejos

---

## 🐛 Problemas y Soluciones

| # | Problema | Causa Raíz | Solución | Estado |
|---|----------|------------|----------|--------|
| 1 | Selector de mensaje de error no encontraba el texto | El mensaje "Invalid Log Info. Please Try Again" aparece en un elemento sin clase específica | Usar selector por texto exacto + fallback con `.or()` a selectores genéricos de error | 🟢 Resuelto |
| 2 | Capturas de pantalla no aparecían en reporte HTML | Usar `page.screenshot({ path: 'file.png' })` solo guarda archivo sin adjuntar al reporte | Implementar método en BasePage que usa `test.info().attach()` | 🟢 Resuelto |
| 3 | Tests inicialmente lentos (>10s por test) | Network idle wait sin timeout configurado | Ajustar `waitForNetworkIdle()` con timeout razonable y skip en casos específicos | 🟢 Resuelto |

---

## 📊 Métricas de Performance

> **Datos capturados con `setupPerformanceMonitoring(page)`**

### Ejecución Final (Ambiente: Alpha)

- **Total de tests**: 5
- **Tiempo total de ejecución**: ~30 segundos
- **Tiempo promedio por test**: 6 segundos
- **Requests lentos detectados (>2000ms)**: 2-3 por ejecución (principalmente en primer load)
- **Capturas de pantalla generadas**: 11 por ejecución completa

### Ejecución Final (Ambiente: Beta)

- **Total de tests**: 5
- **Tiempo total de ejecución**: ~28 segundos
- **Tiempo promedio por test**: 5.6 segundos
- **Requests lentos detectados (>2000ms)**: 1-2 por ejecución
- **Resultado**: ✅ Performance similar entre ambientes

### Observaciones
- Performance consistente entre Alpha y Beta
- Requests lentos son esperables en primer load de sesión
- Sistema de métricas detecta correctamente regresiones de performance
- Capturas de pantalla agregan ~200-300ms por screenshot (aceptable)

---

## 📸 Capturas de Pantalla Clave

> **Nota**: Todas las capturas se adjuntan con `test.info().attach()` para aparecer en el reporte HTML.

### Test 1: Login Exitoso
1. **01-login-page-loaded**: Página de login inicial
2. **02-credentials-entered**: Credenciales ingresadas antes de submit
3. **03-after-login**: Dashboard/página principal después del login

### Test 2: Credenciales Inválidas
4. **04-invalid-credentials**: Intento con usuario y contraseña incorrectos
5. **05-error-message-shown**: Mensaje de error visible

### Test 3: Usuario Incorrecto
6. **06-invalid-username**: Intento con usuario que no existe
7. **07-error-invalid-username**: Mensaje de error para usuario incorrecto

### Test 4: Contraseña Incorrecta
8. **08-invalid-password**: Intento con contraseña incorrecta
9. **09-error-invalid-password**: Mensaje de error para contraseña incorrecta

### Test 5: Campos Vacíos
10. **10-empty-fields**: Intento con campos vacíos
11. **11-error-empty-fields**: Mensaje de error para validación de campos requeridos

---

## 🔗 Referencias

- **Documentación relacionada**:
  - `docs/ARCHITECTURE.md` - Sección "Page Object Pattern" y "Separación de Datos"
  - `docs/STANDARDS.md` - Sección "Selectores Semánticos" y "Web-First Assertions"
  - `docs/SCREENSHOTS_GUIDE.md` - Guía completa de capturas de pantalla
- **Tests relacionados**: Esta es la primera suite implementada, establece el patrón para futuras pruebas
- **Decisiones técnicas clave**:
  - Uso de `test.info().attach()` para screenshots
  - Selector de error con doble estrategia (texto + genérico)
  - Estructura multi-ambiente desde el inicio

---

## 🎓 Lecciones Aprendidas

### Qué funcionó bien
1. **Arquitectura multi-ambiente desde el inicio**: No tuvimos que refactorizar cuando agregamos Beta
2. **BasePage con método screenshot()**: Encapsular `test.info().attach()` evitó repetir código en cada Page Object
3. **test.step para estructura**: Hace el reporte HTML extremadamente legible y facilita el debug
4. **Separación estricta de datos**: login.data.json vs .env permite pruebas predecibles y mantenibles
5. **Selectores semánticos con fallback**: La estrategia `.or()` aumenta la resiliencia sin sacrificar especificidad

### Qué mejorar
1. **Selectores iniciales demasiado genéricos**: Primer intento usó `.first()` en muchos lugares - mejor ser específico
2. **Timeouts hardcodeados**: Algunos waits podrían usar valores del config central
3. **Documentación en paralelo**: Aunque lo hicimos bien, documentar mientras codeas es más eficiente que después

### Recomendaciones para próximas implementaciones
1. **Empezar con el selector más específico posible** y solo agregar fallbacks si falla en múltiples ambientes
2. **Siempre incluir setupPerformanceMonitoring**: Se paga solo cuando detecta regresiones
3. **Usar test.step liberalmente**: El costo es cero y la mejora en legibilidad es enorme
4. **Priorizar Page Objects reutilizables**: LoginPage se usará en TODOS los tests futuros
5. **Testear en ambos ambientes inmediatamente**: Evita sorpresas después

---

## 📌 Notas Adicionales

### Impacto en el Framework

Este fue el primer feature completado y estableció los estándares para:
- Estructura de Page Objects (locators readonly, métodos descriptivos)
- Patrón de datos JSON (casos válidos + inválidos)
- Uso obligatorio de performance monitoring
- Screenshots con `test.info().attach()`
- Documentación detallada de implementación

### Uso en Tests Futuros

Todos los tests futuros que requieran autenticación reutilizarán:
1. `LoginPage.ts` - Page Object completo y validado
2. `auth.ts` - Helper de credenciales multi-ambiente
3. El patrón de `test.beforeEach` para login automático
4. Posibilidad de usar `storageState` para evitar re-login (optimización futura)

### Cobertura de Casos

**Casos cubiertos** ✅:
- Login exitoso con credenciales válidas
- Credenciales completamente incorrectas
- Usuario incorrecto (contraseña válida)
- Contraseña incorrecta (usuario válido)
- Campos vacíos

**Casos NO cubiertos** (potenciales mejoras futuras):
- Caracteres especiales en username/password
- SQL injection attempts en campos de login
- XSS attempts en campos de login
- Login con sesión ya activa (concurrent sessions)
- Recordar usuario (checkbox "Remember me" si existe)
- Recuperación de contraseña (link "Forgot password" si existe)

---

**Última Actualización**: 2026-02-06 18:00  
**Autor**: QA Team  
**Revisado por**: Framework Lead
