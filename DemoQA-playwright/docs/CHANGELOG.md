# Changelog

Todos los cambios notables en el framework de automatización QA serán documentados en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y este proyecto adhiere a [Semantic Versioning](https://semver.org/lang/es/).

---

## [Unreleased]

### 📂 Changed
- Reorganización de estructura de documentación: separación de `docs/` (agent-core) y `output/` (implementaciones)
- Sistema de tracking numerado para implementaciones (000, 001, 002...)
- `EXECUTION_LOG.md` ahora funciona como índice maestro apuntando a documentos individuales en `output/`

### ➕ Added
- Template estandarizado para documentación de implementaciones (`output/TEMPLATE.md`)
- Sistema de TODO lists con checkboxes GFM por implementación
- Sección de LOG de implementación cronológico en cada documento
- `output/README.md` explicando sistema de numeración y flujo de trabajo
- `output/archive/` para documentos históricos o one-time analysis
- Este archivo `CHANGELOG.md` para tracking de cambios del framework

---

## [1.0.0] - 2026-02-06

### ➕ Added
- Configuración inicial del framework Playwright + TypeScript
- Arquitectura basada en Page Object Model (POM)
- Separación de datos (JSON), configuración (.env), y código (TS)
- Soporte multi-ambiente (Alpha, Beta, Prod) con `playwright.config.ts`
- Helper de autenticación (`src/helpers/auth.ts`) con `getCredentials()`
- Sistema de monitoreo de performance (`src/helpers/metrics.ts`)
- `BasePage` con métodos comunes (navigate, screenshot con attach)
- Documentación completa:
  - `ARCHITECTURE.md` - Arquitectura del framework
  - `STANDARDS.md` - Estándares de código y selectores
  - `EXECUTION_LOG.md` - Estado y tracking de implementaciones
  - `QUICK_REFERENCE.md` - Comandos comunes
  - `SCREENSHOTS_GUIDE.md` - Guía de capturas con `test.info().attach()`
  - `SLOW_MODE.md` - Uso de slow motion para demos
  - `README.md` - Introducción y quick start
- `.github/copilot-instructions.md` - Instrucciones para AI agents

### 🧪 Features Implemented
- **Login Flow** (000-login-flow):
  - 5 casos de prueba (éxito, credenciales inválidas, campos vacíos, etc.)
  - Validación en Alpha y Beta
  - `LoginPage.ts` con selectores semánticos
  - `login.data.json` con escenarios de prueba
  
- **Hardgoods Integration** (001-hardgoods-integration):
  - Test para edición de códigos de integración (6 tipos)
  - `HardgoodsSearchPage.ts` y `HardgoodsEditPage.ts`
  - `hardgoods.data.json` con 6 tipos de hardgoods
  - Soporte para arquitectura legacy ASP.NET con frames
  - Estado: 🔴 Bloqueado por issue de frame detection

### 🛠️ Technical
- ESLint configurado con reglas para TypeScript
- TypeScript strict mode habilitado
- Playwright test timeout: 60s (backend lento)
- Slow mode configurable vía `SLOW_MO` environment variable
- Screenshot automático en failures
- HTML reporter configurado
- CI/CD ready (GitHub Actions compatible)

---

## Tipos de Cambios

- **➕ Added** - Nueva funcionalidad
- **📂 Changed** - Cambios en funcionalidad existente
- **❌ Deprecated** - Funcionalidad que será removida
- **🗑️ Removed** - Funcionalidad removida
- **🐛 Fixed** - Bug fixes
- **🔒 Security** - Vulnerabilidades y seguridad

---

## Guía de Versiones

- **MAJOR** (X.0.0) - Cambios incompatibles con versiones anteriores (breaking changes)
  - Ejemplo: Cambio de estructura de `playwright.config.ts` que rompe tests existentes
  
- **MINOR** (1.X.0) - Nueva funcionalidad compatible con versiones anteriores
  - Ejemplo: Nuevo helper en `src/helpers/`, nuevo método en `BasePage`
  
- **PATCH** (1.0.X) - Bug fixes y mejoras menores
  - Ejemplo: Fix en selector, ajuste en timeout, mejora de documentación

---

**Nota**: Las implementaciones de features individuales (Login, Hardgoods, etc.) NO incrementan el versionado del framework. Solo cambios en la arquitectura, configuración, helpers compartidos, o estructura del proyecto lo hacen.

Para tracking de features, ver `output/NNN-nombre-feature.md` y la tabla en `docs/EXECUTION_LOG.md`.
