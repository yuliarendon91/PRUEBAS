# ⚡ Quick Start - Webflowers New PO Automation

## 🎯 ¿Qué hace este script?

Automatiza el flujo **completo E2E** de creación de una **Purchase Order (PO)** en **Webflowers ERP**, incluyendo:

1. **Login** con credenciales
2. **Navegación** por iframes anidados (Procurement → Products → New PO)
3. **Configuración** de Vendor y Carrier
4. **QuickSearch** para buscar productos ("Rose")
5. **Selección** del primer producto
6. **QuickFill** con Customer (COSTCO), Boxes (10), Cost ($12)
7. **Guardado** de la PO
8. **Extracción** del número de PO generado

---

## 🚀 Ejecución Rápida

### Opción 1: Script PowerShell (Recomendado)
```powershell
.\run-newpo-test.ps1
```

### Opción 2: Comando Directo
```powershell
npx playwright test new-po-real.spec.ts --project=beta --headed --workers=1
```

---

## 📊 Ver Resultados

### Reporte HTML (Con screenshots)
```powershell
npx playwright show-report
```

### Trace Viewer (Si falló)
```powershell
npx playwright show-trace test-results/.../trace.zip
```

---

## 🔧 Opciones Avanzadas

### Ejecutar con Slow Motion (Demo)
```powershell
.\run-newpo-test.ps1 -SlowMo 1000
```

### Ejecutar en modo Debug
```powershell
.\run-newpo-test.ps1 -Debug
```

### Ejecutar en otro ambiente
```powershell
.\run-newpo-test.ps1 -Environment alpha
```

---

## 📂 Archivos Clave

| Archivo | Descripción |
| :--- | :--- |
| `tests/new-po-real.spec.ts` | Test principal con 9 pasos |
| `src/pages/NewPOPage.ts` | Page Object para formulario New PO |
| `src/pages/ProductSearchModal.ts` | Modales QuickSearch y QuickFill |
| `playwright.config.ts` | Config optimizada para Webflowers ERP |
| `run-newpo-test.ps1` | Script de ejecución simplificado |
| `docs/WEBFLOWERS_REAL_SELECTORS_GUIDE.md` | Guía completa (250+ líneas) |

---

## 🏗️ Arquitectura de Selectores

Todos los selectores usan **IDs reales** del sistema:

```typescript
// Formulario New PO
#ddlVendor       // Dropdown de Vendor
#ddlCarrier      // Dropdown de Carrier
#btnQuickSearch  // Botón para abrir QuickSearch

// Modal QuickSearch
#txtSearch       // Input de búsqueda
#btnSearch       // Botón Search
#btnApply        // Botón Apply

// Modal QuickFill
#txtCustomer     // Input Customer
#txtBoxes        // Input Boxes
#txtCost         // Input Unit Cost
#btnApplyQuickFill  // Botón Apply

// Finalización
#btnSavePO       // Botón Save
#lblPOId         // Label con número de PO generado
```

---

## 📸 Screenshots Automáticos

El test captura **9 screenshots** en cada ejecución:
1. Login Success
2. New PO Form
3. Vendor/Carrier Selected
4. QuickSearch Results
5. Product Selected
6. Selection Applied
7. QuickFill Applied
8. PO Saved
9. Final PO Number

**Todos adjuntados al HTML report.**

---

## ⏱️ Telemetría de Tiempos

Ejemplo de salida en consola:

```
📍 PASO 1: LOGIN
⏱️  01_LOGIN: 3.421s
✅ Login completado

📍 PASO 2: NAVEGACIÓN
⏱️  02_NAVIGATION: 8.134s
✅ Navegación completada

...

═══════════════════════════════════════
📋 PO GENERADA: PO-2026-00123
═══════════════════════════════════════
```

---

## 🐛 Troubleshooting

### ❌ "Frame detached"
➡️ **Aumentar esperas** en `waitForLoadingComplete()`

### ❌ "Timeout exceeded"
➡️ **Verificar loaders**: `text=Working...`, `text=Loading...`

### ❌ "Element not clickable"
➡️ **Revisar modales abiertos** o usar `force: true`

### ❌ "Strict mode violation"
➡️ **Desambiguar selector** con `.first()`, `.last()`, `.nth()`

---

## 📚 Documentación Completa

Para más detalles, consulta:
- **Guía completa**: [docs/WEBFLOWERS_REAL_SELECTORS_GUIDE.md](docs/WEBFLOWERS_REAL_SELECTORS_GUIDE.md)
- **Standards**: [docs/STANDARDS.md](docs/STANDARDS.md)
- **Architecture**: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

---

## ✅ Validación Post-Ejecución

- [ ] Test completó los 9 pasos
- [ ] Consola muestra: `📋 PO GENERADA: PO-XXXX-XXXXX`
- [ ] HTML report tiene 9 screenshots adjuntos
- [ ] Tiempo total: 27-46 segundos (benchmark esperado)

---

## 🎯 Próximos Pasos

1. **Ejecutar el test** con el script o comando directo
2. **Ver el reporte HTML** para validar screenshots
3. **Si falla**, revisar trace viewer o logs de consola
4. **Ajustar timeouts** si el ambiente es más lento de lo esperado

---

**Versión**: 2.0 (Real Selectors)  
**Última actualización**: Febrero 2026  
**Soporte**: QA Automation Team
