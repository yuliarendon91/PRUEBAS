# 📋 Guía de Ejecución: Test New PO

## 🎯 Descripción del Test

Este test automatiza el flujo completo de creación de una Nueva Orden de Compra (PO) en el sistema Webflowers, incluyendo:

- ✅ Login automático con credenciales del ambiente
- ✅ Navegación al módulo de Procurement
- ✅ Configuración de Vendor, Carrier y Due Date
- ✅ Búsqueda y selección de productos (QuickSearch)
- ✅ Llenado rápido de datos con Quick Fill
- ✅ Guardado y captura del número de PO generado
- ✅ Monitoreo de métricas de performance
- ✅ 8 capturas de pantalla adjuntadas al reporte HTML

---

## 🚀 Comandos de Ejecución

### Ejecutar en ambiente Alpha (Desarrollo)
```bash
npx playwright test new-po.spec.ts --project=alpha
```

### Ejecutar en ambiente Beta (Staging)
```bash
npx playwright test new-po.spec.ts --project=beta
```

### Ejecutar en ambiente Prod (Producción)
```bash
npx playwright test new-po.spec.ts --project=prod
```

### Ejecutar con interfaz gráfica (Modo UI)
```bash
npx playwright test new-po.spec.ts --project=alpha --ui
```

### Ejecutar en modo visible (headed)
```bash
npx playwright test new-po.spec.ts --project=alpha --headed
```

### Ejecutar en modo debug
```bash
npx playwright test new-po.spec.ts --project=alpha --debug
```

### Ejecutar con slow motion (útil para demos)
```bash
SLOW_MO=500 npx playwright test new-po.spec.ts --project=alpha --headed
```

---

## 📊 Ver Resultados

### Ver reporte HTML
```bash
npx playwright show-report
```

El reporte incluye:
- ✅ Estado de cada paso (passed/failed)
- 📸 Screenshots de cada fase del proceso
- ⏱️ Tiempos de ejecución
- 📊 Métricas de red (requests, tiempos de respuesta)

### Ver screenshots generados
Las capturas se guardan en: `screenshots/`

### Ver número de PO generado
El número de PO se muestra en:
- Console log durante la ejecución
- Output del terminal en formato:
  ```
  ==================================================
  ✅ PO CREADA EXITOSAMENTE
  📄 Número de PO: [NÚMERO]
  ⏱️ Tiempo de guardado: [MS]ms
  ==================================================
  ```

---

## 🔧 Configuración de Datos de Prueba

### Modificar datos del test
Editar: `src/data/new-po.data.json`

```json
{
  "alpha": {
    "vendor": "Florexpo Central",
    "carrier": "Florexpo",
    "searchQuery": "Rose",
    "productsToSelect": 2,
    "quickFill": {
      "customer": "COSTCO WHOLESALE",
      "boxes": "10",
      "cost": "12"
    }
  }
}
```

### Modificar credenciales
Editar: `.env`

```env
ALPHA_URL=https://webflowersalphambb2.azurewebsites.net
ALPHA_USER=qaauto
ALPHA_PASS=qaauto
```

---

## 📁 Archivos Creados

### Page Objects
- `src/pages/NewPOPage.ts` - Página principal de Nueva PO
- `src/pages/ProductSearchModal.ts` - Modal de búsqueda y QuickFill

### Test Spec
- `tests/new-po.spec.ts` - Test completo E2E

### Datos de Prueba
- `src/data/new-po.data.json` - Datos por ambiente

---

## 🏗️ Arquitectura del Test

```
new-po.spec.ts
├── Step 01: Login
│   └── Screenshot: 01-login-completed
├── Step 02: Navigate to New PO
│   └── Screenshot: 02-new-po-page-loaded
├── Step 03: Configure Vendor & Carrier
│   └── Screenshot: 03-vendor-carrier-configured
├── Step 04: Open QuickSearch
│   ├── Screenshot: 04-quicksearch-modal-opened
│   └── Screenshot: 04-search-results
├── Step 05: Select Products
│   └── Screenshot: 05-products-selected
├── Step 06: Quick Fill
│   ├── Screenshot: 06-quickfill-modal
│   ├── Screenshot: 06-quickfill-filled
│   └── Screenshot: 06-po-with-products
├── Step 07: Save PO (con medición de tiempo)
│   └── Screenshot: 07-po-saved
├── Step 08: Capture PO Number
│   └── Screenshot: 08-final-po-number
└── Step 09: Performance Metrics Summary
```

---

## ⚡ Características Especiales

### 1. Agnóstico al Ambiente
El test se ejecuta en cualquier ambiente sin modificar código:
- URLs configuradas por proyecto en `playwright.config.ts`
- Credenciales dinámicas desde `.env` vía `getCredentials()`
- Datos específicos por ambiente en JSON

### 2. Screenshots Integrados en Reporte
Todas las capturas usan `test.info().attach()` para aparecer en el reporte HTML de Playwright.

### 3. Monitoreo de Performance
- Tracking de todos los requests HTTP
- Identificación de requests lentos (>2s)
- Métricas de tiempo de respuesta del guardado

### 4. Manejo de Indicadores de Carga
El test espera automáticamente a que desaparezcan los spinners/loaders antes de continuar.

### 5. Try-Catch para Resiliencia
Manejo de casos donde modales opcionales no aparecen.

---

## 🐛 Troubleshooting

### Error: "Faltan credenciales para el ambiente"
Verifica que `.env` tenga las variables correctas:
```env
ALPHA_USER=qaauto
ALPHA_PASS=qaauto
ALPHA_URL=https://webflowersalphambb2.azurewebsites.net
```

### Error: "Timeout waiting for selector"
- Verifica que los IDs en la aplicación coincidan con los del código
- Aumenta el timeout si la aplicación es lenta
- Usa modo `--headed` para ver qué está pasando

### Screenshots no aparecen en reporte
- Verifica que uses `await page.screenshot()` dentro de `test.info().attach()`
- O usa el método helper: `await newPOPage.screenshot('nombre')`

---

## 📝 Notas Importantes

1. **MFA (Multi-Factor Authentication)**: Si la aplicación requiere MFA, el test pausará. Considera usar `storageState` para reutilizar sesiones autenticadas.

2. **Selectores Dinámicos**: Si los IDs de elementos cambian, actualizar en los Page Objects correspondientes.

3. **Datos de Prueba**: Los datos JSON son específicos por ambiente. Actualizar según necesidades de cada entorno.

4. **Performance**: El test registra el tiempo de respuesta del botón "Save". Considera establecer SLAs si es necesario.

---

## 🔄 Próximos Pasos

- [ ] Ejecutar test en ambiente Alpha
- [ ] Validar que el flujo completo funcione
- [ ] Ajustar selectores si hay cambios en la UI
- [ ] Configurar ambientes Beta y Prod
- [ ] Activar test de validación de campos (actualmente `skip`)
- [ ] Considerar agregar más casos de prueba (PO sin productos, cancelación, etc.)

---

**Última Actualización:** 6 de febrero de 2026  
**Autor:** QA Automation Team  
**Framework:** Playwright + TypeScript
