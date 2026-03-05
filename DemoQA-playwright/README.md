# 🧪 QA Automation Framework - Playwright + TypeScript

> Framework de automatización end-to-end para **Webflowers ERP** usando Playwright y TypeScript con arquitectura Page Object Model (POM)

[![Playwright](https://img.shields.io/badge/Playwright-1.40+-green.svg)](https://playwright.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue.svg)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)

---

## 🚀 Quick Start

### ¿Primera vez usando el framework?
👉 **Lee la guía completa**: [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md)

### Instalación Rápida

```powershell
# 1. Clonar repositorio
git clone <repository-url> DemoQA-playwright
cd DemoQA-playwright

# 2. Instalar dependencias
npm install

# 3. Instalar navegadores
npx playwright install chromium --with-deps

# 4. Configurar credenciales
Copy-Item .env.example .env
notepad .env   # Editar con tus credenciales

# 5. Ejecutar test de ejemplo (Predeterminado: Alpha)
npm test tests/webflowers-simple.spec.ts
```

---

## 📋 Pre-requisitos

- **Node.js** v18+ ([descargar](https://nodejs.org/))
- **Git** ([descargar](https://git-scm.com/))
- **Windows 10/11** o **macOS** o **Linux**

---

## 🧪 Ejecutar Tests

### 🎯 Ambiente Predeterminado: ALPHA

**IMPORTANTE**: Todos los tests se ejecutan en **Alpha** por defecto. Solo ejecuta en Beta o Prod bajo solicitud explícita.

### Comandos Principales

```powershell
# 🎯 COMANDO PREDETERMINADO (ejecuta en Alpha)
npm test

# Ejecutar por ambiente (si es necesario)
npm run test:alpha        # Desarrollo (PREDETERMINADO)
npm run test:beta         # Staging (solo bajo solicitud)
npm run test:prod         # Producción (solo bajo solicitud)

# Modos de visualización
npm run test:headed       # Con navegador visible
npm run test:ui           # Interfaz interactiva
npm run test:debug        # Debug paso a paso

# Modos lentos (para demos)
npm run test:demo         # 800ms entre acciones
npm run test:slow         # 500ms entre acciones
npm run test:very-slow    # 1000ms entre acciones

# Ver reportes
npm run report            # Abrir último reporte HTML
```

### Test Específico: New Purchase Order (New PO)

```powershell
# 🎯 PREDETERMINADO - Ejecuta en Alpha
npm test new-po-real.spec.ts

# Con navegador visible
npm test new-po-real.spec.ts -- --headed

# Modo demo (lento, perfecto para presentaciones)
npm run test:demo -- new-po-real.spec.ts

# Otros ambientes (solo bajo solicitud)
npx playwright test new-po-real.spec.ts --project=beta --headed
npx playwright test new-po-real.spec.ts --project=prod --headed
```

**Flujo del Test** (9 pasos automatizados):
1. Login → Autenticación
2. Navegación → Procurement → Products → New PO
3. Cabecera → Vendor + Carrier + Due Date
4. QuickSearch → Buscar "Rose"
5. Selección → 2 productos específicos
6. Agregar → Productos al grid
7. QuickFill → Customer, Boxes, Cost
8. Guardar → Purchase Order
9. Capturar → Número de PO

⏱️ **Tiempo**: ~55 segundos | 📸 **Screenshots**: 9 puntos críticos | 📊 **Métricas**: Performance por paso

---

## 📁 Estructura del Proyecto

```
DemoQA-playwright/
├── .env                           # ❌ Credenciales (NO commitear)
├── .env.example                   # ✅ Template de configuración
├── playwright.config.ts           # Configuración multi-ambiente
├── package.json                   # Scripts npm
├── docs/
│   ├── GETTING_STARTED.md        # ⭐ Guía de inicio
│   ├── QUICK_REFERENCE.md        # Comandos rápidos
│   ├── ARCHITECTURE.md           # Arquitectura detallada
│   ├── STANDARDS.md              # Estándares de código
│   ├── EXECUTION_LOG.md          # Historial de cambios
│   └── SLOW_MODE.md              # Guía de modo lento
├── src/
│   ├── pages/                    # Page Object Model (POM)
│   │   ├── BasePage.ts           # Clase base compartida
│   │   ├── LoginPage.ts          # Login
│   │   ├── NewPOPage.ts          # ⭐ New Purchase Order
│   │   ├── ProductSearchModal.ts # QuickSearch modal
│   │   └── QuickFillModal.ts     # QuickFill modal
│   └── helpers/
│       ├── auth.ts               # Gestión de credenciales
│       └── metrics.ts            # Telemetría y performance
└── tests/
    ├── login.spec.ts             # Test de login
    └── new-po-real.spec.ts       # ⭐ Test E2E New PO
```

---

## 🏗️ Arquitectura del Framework

### Principios Fundamentales

✅ **Agnóstico al Ambiente**: Un test funciona en Alpha, Beta y Prod sin cambiar código
✅ **Page Object Model**: Separación clara entre lógica de página y tests
✅ **Zero Hardcoding**: URLs, credenciales y datos de prueba externalizados
✅ **Selectores Semánticos**: Prioridad a `getByRole`, `getByLabel` sobre CSS/XPath
✅ **Auto-Waiting**: Web-first assertions sin esperas arbitrarias

### Separación de Responsabilidades

```
📁 .env              → URLs, credenciales (NO commitear)
📁 src/data/*.json   → Datos de prueba (SÍ commitear)
📁 src/pages/*.ts    → Page Objects (lógica de interacción)
📁 tests/*.spec.ts   → Tests (flujos de negocio)
```

**Más detalles**: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

---

## ✨ Características Principales

### 🌍 Multi-Ambiente
- 3 ambientes configurables (Alpha, Beta, Prod)
- Cambio de ambiente con un solo parámetro: `--project=beta`
- Variables de entorno centralizadas en `.env`

### 📸 Telemetría y Reportes
- Screenshots automáticos en pasos críticos
- Métricas de performance por paso (`console.time/timeEnd`)
- Reportes HTML interactivos con logs, screenshots y traces
- Captura automática de errores con contexto de página

### 🔍 Debugging Avanzado
- Modo UI interactivo: `npm run test:ui`
- Modo debug paso a paso: `--debug`
- Slow motion configurable: `SLOW_MO=800`
- Trace viewer para análisis post-mortem

### 🎯 Mantenibilidad
- Selectores resilientes con estrategia de fallback
- Manejo automático de loaders/spinners
- Gestión inteligente de iframes (Webflowers ERP)
- Retry logic para elementos dinámicos

---

## 🎯 Ambientes Soportados

| Ambiente | Uso | Variable | Comando |
|----------|-----|----------|---------|
| **Alpha** | Desarrollo | `ALPHA_*` | `npm run test:alpha` |
| **Beta** | Staging (recomendado) | `BETA_*` | `npm run test:beta` |
| **Prod** | Producción | `PROD_*` | `npm run test:prod` |

**Configuración**: Editar `.env` con las credenciales correspondientes a cada ambiente.

---

## 📚 Documentación

### Guías Principales
- 🚀 [**GETTING_STARTED.md**](docs/GETTING_STARTED.md) - **¡Empieza aquí!**
- ⚡ [**QUICK_REFERENCE.md**](docs/QUICK_REFERENCE.md) - Comandos rápidos
- 🏗️ [**ARCHITECTURE.md**](docs/ARCHITECTURE.md) - Arquitectura detallada
- 📏 [**STANDARDS.md**](docs/STANDARDS.md) - Estándares de código

### Guías Especializadas
- 🐢 [**SLOW_MODE.md**](docs/SLOW_MODE.md) - Modo lento para demos
- 📸 [**SCREENSHOTS_GUIDE.md**](docs/SCREENSHOTS_GUIDE.md) - Capturas de pantalla
- 📋 [**EXECUTION_LOG.md**](docs/EXECUTION_LOG.md) - Historial de ejecución

### Recursos Externos
- [Playwright Docs](https://playwright.dev/docs/intro) - Documentación oficial
- [TypeScript Handbook](https://www.typescriptlang.org/docs/) - Guía TypeScript

---

## 🛠️ Utilidades Adicionales

```powershell
# Verificar código
npm run lint              # ESLint
npm run type-check        # TypeScript compiler

# Generar selectores
npm run codegen           # Abre codegen en URL configurada

# Instalar/actualizar navegadores
npm run install:browsers  # Chromium, Firefox, WebKit
```

---

## 🤝 Contribuir al Framework

### Antes de Crear Tests:
1. ✅ Leer [docs/STANDARDS.md](docs/STANDARDS.md) (selectores, assertions, naming)
2. ✅ Revisar Page Objects existentes en `src/pages/`
3. ✅ Verificar si el flujo ya existe en `tests/`

### Workflow de Desarrollo:
```powershell
# 1. Crear Page Object (si no existe)
# src/pages/MiNuevaPagina.ts

# 2. Crear test
# tests/mi-nuevo-test.spec.ts

# 3. Ejecutar localmente
npx playwright test mi-nuevo-test.spec.ts --project=beta --headed

# 4. Validar código
npm run lint && npm run type-check

# 5. Actualizar documentación
# docs/EXECUTION_LOG.md
```

### Convenciones:
- **Selectores**: `getByRole` > `getByLabel` > `getByPlaceholder` > `getByTestId`
- **Assertions**: Web-first (`toBeVisible`, `toHaveText`, `toHaveValue`)
- **Naming**: `camelCase` para métodos, `PascalCase` para clases
- **Screenshots**: Siempre usar `test.info().attach()` para que aparezcan en reportes

---

## ❓ FAQ / Troubleshooting

### ¿Por qué se ejecuta en Beta por defecto?
Beta es el ambiente más estable para pruebas automatizadas. Alpha puede tener cambios frecuentes.

### ¿Puedo ejecutar tests en paralelo?
No recomendado para Webflowers ERP (conflictos de datos). Usar `--workers=1`.

### ¿Cómo debuggear un test que falla?
```powershell
# Opción 1: Modo debug interactivo
npx playwright test mi-test.spec.ts --debug

# Opción 2: Modo lento + headed
cross-env SLOW_MO=1000 npx playwright test mi-test.spec.ts --headed

# Opción 3: Ver trace del último run
npx playwright show-trace test-results/.../trace.zip
```

### ¿Cómo aumentar timeouts?
```powershell
# Global (180 segundos)
npx playwright test --timeout=180000

# O editar playwright.config.ts:
timeout: 180 * 1000,
```

### Error: "Puerto del reporte ocupado (EADDRINUSE)"
```powershell
# Cerrar navegador con reporte anterior, o usar puerto diferente:
npx playwright show-report --port=9324
```

**Más problemas comunes**: [docs/GETTING_STARTED.md#troubleshooting](docs/GETTING_STARTED.md#-troubleshooting-común)

---

## 📊 Métricas del Framework

- ⚡ **Tests ejecutados**: 1 automatizado completo (New PO E2E)
- ⏱️ **Tiempo promedio**: ~55 segundos por test
- 📸 **Screenshots**: 9 por ejecución
- 🎯 **Cobertura**: Login, Navigation, Form Filling, Modal Interaction, Data Capture

---

## 📝 Licencia

MIT License - Ver [LICENSE](LICENSE) para más detalles.

---

## 🆘 Soporte

### ¿Necesitas ayuda?
1. 📖 Revisar [docs/GETTING_STARTED.md](docs/GETTING_STARTED.md)
2. 🔍 Buscar en [docs/EXECUTION_LOG.md](docs/EXECUTION_LOG.md) por problemas similares
3. 💬 Contactar al equipo de QA Automation

### Reportar Bugs
- 📸 Incluir screenshot del error
- 📋 Adjuntar logs completos
- 🌍 Especificar ambiente (Alpha/Beta/Prod)
- 💻 Versión de Node.js, Playwright, OS

---

**¡Framework listo para usar!** 🚀

*Última actualización: Febrero 6, 2026*## 🐛 Troubleshooting

### Error: Credenciales faltantes
```
Solución: Verificar que el archivo .env existe y tiene todas las variables
```

### Tests fallan por timeout
```
Solución: Aumentar timeout en playwright.config.ts o verificar conectividad
```

### Selectores no encontrados
```
Solución: Usar codegen para generar selectores correctos:
npm run codegen https://webflowersalphambb2.azurewebsites.net
```

## 📞 Soporte

Para dudas o problemas, consultar la documentación en `docs/` o revisar los logs en `test-results/`.

---

**Última actualización:** Febrero 2026  
**Versión:** 1.0.0  
**Mantenedor:** QA Team
