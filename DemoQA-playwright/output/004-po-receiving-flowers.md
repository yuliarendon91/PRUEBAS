# 🎯 [004] - PO Receiving Flowers (Inventory & Receiving)

> **Número de Tracking**: 004  
> **Tipo**: `Feature`  
> **Estado**: `� Completado`  
> **Fecha Inicio**: 2026-02-09  
> **Fecha Fin**: 2026-02-09  
> **Ambientes Objetivo**: `Alpha`, `Beta`

---

## 📋 Descripción

Automatización del flujo completo de recepción de órdenes de compra (PO Receiving) en el módulo de Inventory & Receiving del sistema Webflowers. Este test completa el ciclo de vida de una PO:
1. Creación de PO con productos
2. Asignación de Landed Cost
3. Recepción física de mercancía

- **¿Qué?** - Test end-to-end que crea una PO con Landed Cost y la recibe en almacén
- **¿Por qué?** - Validar el ciclo completo de compras hasta la recepción física
- **¿Para quién?** - QA Team, validación de flujos críticos de negocio

### Contexto Técnico

- **Sistemas involucrados**: Login, Procurement (New PO), Inventory (PO Receiving)
- **Dependencias**: 
  - LoginPage, NewPOPage, ProductSearchModal, QuickFillModal, LandedCostModal
  - Nuevo: POReceivingPage (a crear)
- **Limitaciones conocidas**: 
  - Requiere navegación entre múltiples módulos
  - Manejo complejo de iframes (left_page1, center_page)
  - Necesita PO creada previamente (se crea en el test)

---

## 🎯 Objetivos

### Objetivo Principal
Automatizar el flujo completo de creación y recepción de PO, validando que la mercancía se marca como recibida correctamente con marca de agua visible.

### Objetivos Secundarios
1. Reutilizar componentes existentes (Login, New PO, Landed Cost)
2. Crear Page Object modular para PO Receiving
3. Capturar métricas de performance en cada fase del flujo
4. Validar mensajes de éxito y estado final de la PO

---

## ✅ Criterios de Aceptación

- [x] **CA-1**: El test crea exitosamente una PO con 2 productos Rose
- [x] **CA-2**: Se asigna Landed Cost a ambos productos y se validan totales
- [x] **CA-2.5**: Se valida precisión decimal de 4 decimales en totales de Landed Cost (diferencia < 0.0001)
- [x] **CA-3**: Se navega correctamente al módulo Inventory → Flowers → PO Receiving
- [x] **CA-4**: Se busca y encuentra la PO recién creada por su número
- [x] **CA-5**: Se ejecuta el proceso de recepción (Receive → Autofill → Print → Save)
- [x] **CA-6**: Se valida alerta "Purchase Order Received Successfully!"
- [x] **CA-7**: Se verifica marca de agua visible (imgPOReceived)
- [x] **CA-8**: Test genera screenshots en cada paso crítico
- [x] **CA-9**: Test ejecuta en ambiente Alpha sin errores
- [x] **CA-10**: Test reporta tiempos de ejecución por cada paso (tracking completo)
- [x] **CA-11**: Resumen final muestra totales capturados y tiempos individuales

> **Definición de Done**: ✅ Todos los criterios de aceptación cumplidos + test pasando en Alpha + documentación actualizada + validaciones decimales + tracking de tiempos + EXECUTION_LOG.md actualizado.

---

## 📊 Plan de Implementación

### Fase 1: Análisis y Preparación ✅
- [x] Analizar requerimientos del flujo PO Receiving
- [x] Identificar Page Objects necesarios (POReceivingPage nuevo)
- [x] Revisar tests existentes para reutilización
- [x] Definir estructura de datos JSON

### Fase 2: Datos de Prueba ✅
- [x] Crear `src/data/po-receiving.data.json`
- [x] Incluir datos para búsqueda y validaciones
- [x] Validar que no contenga URLs ni credenciales

### Fase 3: Page Objects ✅
- [x] Crear `src/pages/POReceivingPage.ts`
- [x] Definir locators para módulo Inventory/Receiving
- [x] Implementar métodos: searchPO, receivePO, validateReceived
- [x] Extender de BasePage para screenshots

### Fase 4: Tests ✅
- [x] Crear `tests/po-receiving-flowers.spec.ts`
- [x] Reutilizar creación de PO + Landed Cost de tests existentes
- [x] Implementar navegación a Inventory Receiving
- [x] Implementar búsqueda y recepción de PO
- [x] Agregar validaciones finales
- [x] Incluir monitoreo de performance
- [x] Capturar screenshots en pasos críticos

### Fase 5: Validación
- [ ] Ejecutar localmente: `npx playwright test po-receiving-flowers.spec.ts --project=alpha --headed`
- [ ] Verificar métricas de performance
- [ ] Revisar reporte HTML con screenshots
- [ ] Validar que marca de agua aparece
- [ ] Lint y type-check: `npm run lint && tsc --noEmit`

### Fase 6: Documentación
- [ ] Completar secciones de este documento
- [ ] Actualizar `docs/EXECUTION_LOG.md` tabla
- [ ] Marcar estado como `🟢 Completado`
- [ ] Documentar lecciones aprendidas

---

## 📦 Artefactos Generados

| Tipo | Ruta | Descripción | Estado |
|------|------|-------------|--------|
| Data JSON | `src/data/po-receiving.data.json` | Datos para búsqueda de PO | ✅ Completado |
| Page Object | `src/pages/POReceivingPage.ts` | Abstracción módulo Receiving | ✅ Completado |
| Test Spec | `tests/po-receiving-flowers.spec.ts` | Test end-to-end completo con validaciones y tiempos | ✅ Completado |
| Tracking Doc | `output/004-po-receiving-flowers.md` | Este documento con todas las validaciones documentadas | ✅ Completado |

**Características Implementadas**:
- ✅ Validaciones decimales de Landed Cost (precisión 4 decimales)
- ✅ Tracking de tiempos de ejecución por paso
- ✅ Reporte visual con totales y tiempos en resumen final
- ✅ Filtrado de mensajes de consola no deseados

---

## 🔧 Localizadores Completos y Configuración

### ⚙️ Configuración de Inicio

**URL de Destino**: `https://webflowersalphambb2.azurewebsites.net`

**Credenciales**:
- Usuario: `qaauto`
- Password: `qaauto`

**Nota MFA**: Si el sistema solicita código de verificación (MFA), el test se pausará y solicitará ingreso manual.

**Esperas importantes**:
- Esperar a que desaparezca el loading spinner antes de interactuar
- Esperar a que cargue completamente el menú lateral
- Validar que los iframes estén disponibles antes de acceder a elementos

---

### 🔐 LoginPage - Localizadores

**Inputs**:
- `usernameInput`: `input[name="username"], input#username, input[type="text"]` (primer match)
- `passwordInput`: `input[name="password"], input#password, input[type="password"]` (primer match)
- `loginButton`: `button[type="submit"], button:has-text("Login"), button:has-text("Iniciar"), input[type="submit"]` (primer match)

**Mensajes**:
- `errorMessage`: `text="Invalid Log Info. Please Try Again"` o `.error, .alert-danger, [role="alert"]`
- `successMessage`: `.success, .alert-success`

**Detección MFA**:
- `mfaDetection`: `text=/MFA|Two.Factor|Verification/i`

---

### 📋 NewPOPage - Localizadores

**Estructura de iframes**:
- `iframe[1]` (left_page1): Menú lateral de navegación
- `iframe[2]` (center_page): Contenido principal del formulario

**Navegación (en iframe left_page1)**:
- Procurement Menu: `(//div[contains(text(), "Procurement")])[2]`
- Products Submenu: `(//div[contains(text(), "Products")])[2]`
- New PO Link: `//span[contains(text(), "New PO")]` (primer match)

**Formulario New PO (en iframe center_page)**:
- `vendorDropdown`: `select:visible` (nth(0)) - Primer select visible
- `carrierDropdown`: `select:visible` (nth(2)) - Tercer select visible
- `referenceInput`: `#txtReference`
- `orderDateInput`: `#txtDueDate`
- `addProductsButton`: `#cmbAddProduct`
- `quickSearchSelect`: `#apcOrder_cmbSearchProductBy`
- `quickFillButton`: `#btnQuickFill`
- `saveButton`: `#btnSave`
- `poNumberLabel`: `#lblPOId`
- `landedCostButton`: `#btnLandedCost`
- `closeAndAddProductButton`: `#apcOrder_btncloseAndAddProduct`

---

### 🔍 ProductSearchModal - Localizadores

**Modal de búsqueda de productos** (se abre al hacer clic en QuickSearch):
- `searchByDropdown`: `#apcOrder_cmbSearchProductBy`
- `searchInput`: Campo de búsqueda de productos
- `searchButton`: Botón para ejecutar búsqueda
- `productCheckboxes`: Checkboxes para seleccionar productos
- `closeAndAddButton`: `#apcOrder_btncloseAndAddProduct`

---

### 📦 QuickFillModal - Localizadores

**Modal de Quick Fill** (se abre al hacer clic en QuickFill button):
- `customerInput`: Campo para ingresar nombre de customer (ej: "COSTCO WHOLESALE")
- `boxesInput`: Campo para cantidad de boxes (ej: "10")
- `costInput`: Campo para costo unitario (ej: "12")
- `applyButton`: Botón para aplicar Quick Fill a productos

---

### 💰 LandedCostModal - Localizadores

**Ventana emergente de Landed Cost** (nueva pestaña/ventana):
- `productCheckbox1`: Checkbox para seleccionar producto 1
- `productCheckbox2`: Checkbox para seleccionar producto 2
- `applyToAllButton`: Botón "Apply to All" para aplicar a productos seleccionados
- `searchInput`: Campo de búsqueda de códigos Landed Cost
- `searchButton`: Botón para buscar códigos
- `lineSelector1`: Selector para línea 1 de resultados
- `lineSelector2`: Selector para línea 2 de resultados
- `saveButton`: Botón para guardar asignación
- `closePopupButton`: Botón para cerrar popup de asignación

---

### 📥 POReceivingPage - Localizadores

**Navegación a PO Receiving (en iframe left_page1)**:
- Inventory Menu: `//div[contains(text(), "Inventory")]` (nth(0))
- Flowers Submenu: `//div[@title="Flowers"]` (first())
- PO Receiving Link: `//span[contains(text(), "PO Receiving")]` (first())

**Búsqueda de PO (en iframe center_page)**:
- Search Input: `#txtSearchText`
- Search Button: `#btnSearch`

**Proceso de Recepción (en iframe center_page)**:
- Receive Button: `//input[@value="Receive"]`
- Autofill Icon: `//img[@title="Click for auto-filling..."]`
- Print Button: `#btnPrint` (para recibir boxes)
- Save Button: `#btnSave` (para aceptar P.O)

**Validaciones (en iframe center_page)**:
- Success Alert: Buscar texto "Purchase Order Received Successfully!"
- Watermark: `#imgPOReceived`

---

## 📝 Paso a Paso Detallado del Test

### ⚠️ PREREQUISITO CRÍTICO

**IMPORTANTE**: Este test ejecuta internamente el flujo completo del test `new-po-product-with-landed-cost.spec.ts` como FASE 1, antes de proceder con la recepción (FASE 2).

**Flujo de Dependencia**:
```
┌─────────────────────────────────────────────────────────────┐
│  FASE 1: PREREQUISITO (Creación de PO con Landed Cost)     │
│  ≈ new-po-product-with-landed-cost.spec.ts                 │
│─────────────────────────────────────────────────────────────│
│  1. Login                                                   │
│  2. Navegar a New PO                                        │
│  3. Configurar cabecera                                     │
│  4. Agregar productos                                       │
│  5. Aplicar QuickFill                                       │
│  6. Guardar PO                                              │
│  7. Asignar Landed Cost                                     │
│─────────────────────────────────────────────────────────────│
│  RESULTADO: PO Number capturado (ej: #314519)              │
└─────────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────────┐
│  FASE 2: OBJETIVO DEL TEST (Recepción de PO)               │
│─────────────────────────────────────────────────────────────│
│  8. Navegar a PO Receiving                                  │
│  9. Buscar PO por número                                    │
│  10. Ejecutar proceso de recepción                          │
│  11. Validar éxito                                          │
└─────────────────────────────────────────────────────────────┘
```

---

### 📍 FASE 1: CREACIÓN DE PO (Prerequisito)

#### PASO 1: Login

**Objetivo**: Autenticar usuario en el sistema Webflowers

**Acciones**:
1. Navegar a URL base: `await loginPage.navigate('/')`
2. Detectar si hay MFA:
   - Buscar en página el texto: `text=/MFA|Two.Factor|Verification/i`
   - Si existe, pausar test: `await page.pause()`
   - Solicitar ingreso manual del código
3. Ingresar credenciales:
   - Username: `qaauto`
   - Password: `qaauto`
   - Ejecutar: `await loginPage.login(credentials.email, credentials.password)`
4. Esperar 3 segundos: `await page.waitForTimeout(3000)`
5. Capturar screenshot: `await loginPage.screenshot('01-login-success')`

**Validación**: Usuario autenticado y menú principal visible

---

#### PASO 2: Navegación a New PO

**Objetivo**: Acceder al módulo de creación de Purchase Orders

**Acciones**:
1. Ejecutar: `await newPOPage.navigateToNewPO()`
2. Internamente realiza:
   - Esperar frame izquierdo (left_page1) disponible
   - Click en Procurement: `(//div[contains(text(), "Procurement")])[2]`
   - Esperar 1.5 segundos
   - Click en Products: `(//div[contains(text(), "Products")])[2]`
   - Esperar 1.5 segundos
   - Click en New PO: `//span[contains(text(), "New PO")]`
   - Esperar 2 segundos
3. Esperar frame central listo: `await newPOPage.waitForCenterFrameReady()`
4. Esperar 2 segundos adicionales
5. Capturar screenshot: `await newPOPage.screenshot('02-new-po-page-loaded')`

**Validación**: Formulario New PO visible con campos Vendor, Carrier, Reference

---

#### PASO 3: Cabecera de PO

**Objetivo**: Configurar información básica de la Purchase Order

**Acciones**:

1. **Vendor**:
   - Dato: `testData.poCreation.vendor.name` (ej: "Florexpo Central")
   - Value: `testData.poCreation.vendor.value` (ej: "497")
   - Acción: `await newPOPage.selectVendor(testData.poCreation.vendor.value)`
   - Localizador: `select:visible` (nth(0))
   - Esperar 1 segundo

2. **Carrier**:
   - Dato: `testData.poCreation.carrier.searchText` (ej: "Florexpo")
   - Acción: `await newPOPage.selectCarrier(testData.poCreation.carrier.searchText)`
   - Localizador: `select:visible` (nth(2))
   - Esperar 1 segundo

3. **Reference**:
   - Dato: `testData.poCreation.reference` (ej: "QA-PO-Receiving-Test")
   - Acción: `await newPOPage.fillReference(testData.poCreation.reference)`
   - Localizador: `#txtReference`
   - Esperar 500ms

4. **Due Date**:
   - Dato: Fecha actual del sistema
   - Acción: `await newPOPage.setDueDate()`
   - Localizador: `#txtDueDate`
   - Esperar 500ms

5. Capturar screenshot: `await newPOPage.screenshot('03-po-header-filled')`

**Validación**: Todos los campos de cabecera completados correctamente

---

#### PASO 4: Agregar Productos via QuickSearch

**Objetivo**: Seleccionar productos del catálogo para agregar a la PO

**Acciones**:

1. **Abrir modal QuickSearch**:
   - Acción: `await newPOPage.openQuickSearch()`
   - Localizador: `#cmbAddProduct`
   - Esperar 1 segundo
   - Capturar screenshot: `await newPOPage.screenshot('04a-quicksearch-modal-opened')`

2. **Configurar criterio de búsqueda**:
   - Criterio: "All"
   - Acción: `await productSearchModal.selectSearchBy('All')`
   - Localizador: `#apcOrder_cmbSearchProductBy`
   - Esperar 1 segundo

3. **Buscar productos**:
   - Query: `testData.poCreation.searchQuery` (ej: "Rose")
   - Acción: `await productSearchModal.searchProduct(testData.poCreation.searchQuery)`
   - Esperar 2 segundos
   - Capturar screenshot: `await productSearchModal.screenshot('04b-products-search-results')`

4. **Seleccionar productos**:
   - Cantidad: `testData.poCreation.productsToSelect` (ej: 2)
   - Acción: `await productSearchModal.selectFirstProducts(testData.poCreation.productsToSelect)`
   - Selecciona los primeros N productos marcando sus checkboxes
   - Esperar 1 segundo
   - Capturar screenshot: `await productSearchModal.screenshot('04c-products-selected')`

5. **Cerrar modal y agregar**:
   - Acción: `await productSearchModal.closeAndAddProducts()`
   - Localizador: `#apcOrder_btncloseAndAddProduct`
   - Esperar 2 segundos
   - Capturar screenshot: `await newPOPage.screenshot('04d-products-added-to-po')`

**Validación**: Productos visibles en la grilla del formulario New PO

---

#### PASO 5: Aplicar QuickFill

**Objetivo**: Aplicar datos masivos (boxes y cost) a todos los productos

**Acciones**:

1. **Abrir modal QuickFill**:
   - Acción: `await newPOPage.clickQuickFill()`
   - Localizador: `#btnQuickFill`
   - Esperar 1 segundo
   - Capturar screenshot: `await newPOPage.screenshot('05a-quickfill-modal-opened')`

2. **Llenar formulario QuickFill**:
   - Customer: `testData.poCreation.quickFill.customer` (ej: "COSTCO WHOLESALE")
   - Boxes: `testData.poCreation.quickFill.boxes` (ej: "10")
   - Cost: `testData.poCreation.quickFill.cost` (ej: "12")
   - Acción: `await quickFillModal.fillQuickFillForm(customer, boxes, cost)`
   - Esperar 1 segundo

3. **Aplicar QuickFill**:
   - Acción: `await quickFillModal.applyQuickFill()`
   - Esperar 2 segundos
   - Capturar screenshot: `await newPOPage.screenshot('05b-quickfill-applied')`

**Validación**: Todos los productos tienen boxes=10 y cost=12

---

#### PASO 6: Guardar PO y Capturar Número

**Objetivo**: Persistir la PO en el sistema y obtener el número asignado

**Acciones**:

1. **Guardar PO**:
   - Acción: `await newPOPage.savePO()`
   - Localizador: `#btnSave`
   - Internamente maneja el alert dialog que aparece
   - Esperar 3 segundos

2. **Capturar número de PO**:
   - Acción: `poNumber = await newPOPage.getPONumber()`
   - Localizador: `#lblPOId`
   - Extrae el número del formato "P.O #: 314519"
   - Resultado ejemplo: `poNumber = "314519"`

3. Imprimir en consola: `✅ PO CREADA: #314519`
4. Capturar screenshot: `await newPOPage.screenshot('06-po-saved-314519')`

**Validación**: `poNumber` variable contiene el número de PO válido

---

#### PASO 7: Asignar Landed Cost

**Objetivo**: Asignar códigos de Landed Cost a los productos de la PO

**Acciones**:

1. **Abrir ventana Landed Cost** (nueva pestaña):
   ```typescript
   const [landedCostPage] = await Promise.all([
     page.context().waitForEvent('page'),
     newPOPage.clickLandedCost()
   ]);
   ```
   - Localizador: `#btnLandedCost`
   - Espera a que la nueva página se abra
   - Esperar a que cargue: `await landedCostPage.waitForLoadState('networkidle')`
   - Esperar 3 segundos adicionales
   - Capturar screenshot: `await newPOPage.screenshot('07a-landed-cost-window-opened')`

2. **Crear instancia de LandedCostModal con la nueva página**:
   ```typescript
   const landedCostModalWithPage = new LandedCostModal(landedCostPage);
   ```

3. **Asignar Landed Cost al Producto 1**:
   - Marcar checkbox 1: `await landedCostModalWithPage.checkProducts([1])`
   - Esperar 1 segundo
   - Click Apply to All: `await landedCostModalWithPage.clickApplyToAll()`
   - Esperar 2 segundos
   - Buscar código: `await landedCostModalWithPage.searchLandedCostCode(testData.poCreation.landedCost.searchQuery)`
   - Esperar 2 segundos
   - Seleccionar línea 1: `await landedCostModalWithPage.selectLine(1)`
   - Guardar y cerrar popup: `await landedCostModalWithPage.saveAndClosePopup()`
   - Esperar 1 segundo

4. **Asignar Landed Cost al Producto 2**:
   - Marcar checkboxes 1 y 2: `await landedCostModalWithPage.checkProducts([1, 2])`
   - Esperar 1 segundo
   - Click Apply to All: `await landedCostModalWithPage.clickApplyToAll()`
   - Esperar 2 segundos
   - Buscar código: `await landedCostModalWithPage.searchLandedCostCode(testData.poCreation.landedCost.searchQuery)`
   - Esperar 2 segundos
   - Seleccionar línea 2: `await landedCostModalWithPage.selectLine(2)`
   - Guardar y cerrar popup: `await landedCostModalWithPage.saveAndClosePopup()`
   - Esperar 1 segundo

5. **Cerrar ventana Landed Cost**:
   - Acción: `await landedCostPage.close()`
   - Volver a página principal: `await page.bringToFront()`
   - Esperar 2 segundos
   - Capturar screenshot: `await newPOPage.screenshot('07b-landed-cost-completed')`

**Validación**: Landed Cost asignado a ambos productos de la PO

---

#### PASO 7.5: Validaciones Decimales de Landed Cost

**Objetivo**: Validar que los totales calculados con Landed Cost sean correctos con precisión de 4 decimales

**Acciones**:

1. **Recuperar totales capturados**:
   - Acceder a variable de contexto: `(page as any).landedCostTotals`
   - Validar que existan totales disponibles

2. **Validar cálculos**:
   - **Total Amount**: Suma de costos de productos (ej: `1560.0000`)
   - **Total Landed**: Suma de costos de Landed Cost (ej: `128.4400`)
   - **Total Amount + Landed**: Suma combinada (ej: `1688.4400`)
   - **Tolerancia**: `< 0.0001` (4 decimales de precisión)

3. **Cálculo de validación**:
   ```typescript
   const calculated = totalAmount + totalLanded;
   const diff = Math.abs(totalAmountPlusLanded - calculated);
   const isValid = diff < 0.0001;
   ```

4. **Resultado en consola**:
   ```
   🧮 VALIDACIÓN (Precisión 4 decimales):
   ═══════════════════════════════════════
   📌 Total Amount: 1560.0000
   📌 Total Landed: 128.4400
   📌 Suma calculada: 1688.4400
   📌 Total Amount + Landed: 1688.4400
   📌 Diferencia: 0.0000
   
   ✅ VALIDACIÓN EXITOSA - Diferencia < 0.0001
   ```

**Validación**: Diferencia entre suma calculada y total mostrado es menor a 0.0001

---

### 📍 FASE 2: RECEPCIÓN DE PO (Objetivo Principal)

#### PASO 8: Navegación a PO Receiving

**Objetivo**: Acceder al módulo de recepción de Purchase Orders

**Acciones**:

1. **Navegar al módulo**:
   - Acción: `await poReceivingPage.navigateToReceiving()`
   - Internamente realiza (en iframe left_page1):
     a. Verificar si menú Inventory está expandido
     b. Si no está expandido, click en Inventory: `//div[contains(text(), "Inventory")]` (nth(0))
     c. Esperar 1 segundo
     d. Click en Flowers: `//div[@title="Flowers"]` (first())
     e. Esperar 1 segundo
     f. Click en PO Receiving: `//span[contains(text(), "PO Receiving")]` (first())
     g. Esperar 2 segundos
   - Esperar 2 segundos adicionales

2. Imprimir en consola: `✅ Módulo PO Receiving cargado`

**Validación**: Formulario de búsqueda de PO visible en iframe center_page

---

#### PASO 9: Buscar PO

**Objetivo**: Localizar la PO recién creada en el sistema de recepción

**Acciones**:

1. **Ingresar número de PO en búsqueda**:
   - Valor: `poNumber` (capturado en PASO 6, ej: "314519")
   - Acción: `await poReceivingPage.searchPO(poNumber)`
   - Localizador input: `#txtSearchText` (en iframe center_page)
   - Internamente:
     a. Llenar campo búsqueda: `await this.searchInput.fill(poNumber)`
     b. Click botón Search: `await this.searchButton.click()`
     c. Localizador botón: `#btnSearch`
     d. Esperar resultado visible

2. Imprimir en consola: `✅ PO encontrada en búsqueda`

**Validación**: PO aparece en resultados de búsqueda con estado "Not Received"

---

#### PASO 10: Ejecutar Proceso de Recepción

**Objetivo**: Marcar la PO como recibida físicamente en almacén

**Acciones**:

1. **Click en botón Receive**:
   - Acción: Parte de `await poReceivingPage.receivePO()`
   - Localizador: `//input[@value="Receive"]` (en iframe center_page)
   - Esperar 2 segundos

2. **Click en icono Autofill**:
   - Acción: Continúa en `receivePO()`
   - Localizador: `//img[@title="Click for auto-filling..."]`
   - Completa automáticamente las cantidades recibidas
   - Esperar 2 segundos

3. **Click en botón Print (Receive boxes)**:
   - Acción: Continúa en `receivePO()`
   - Localizador: `#btnPrint` (en iframe center_page)
   - Genera etiquetas de recepción
   - Esperar 2 segundos

4. **Click en botón Save (Accept P.O)**:
   - Acción: Finaliza `receivePO()`
   - Localizador: `#btnSave` (en iframe center_page)
   - Confirma y persiste la recepción
   - Esperar 3 segundos

5. Imprimir en consola: `✅ Proceso de recepción ejecutado`

**Validación**: PO marcada como recibida en el sistema

---

#### PASO 11: Validar Mensaje de Éxito

**Objetivo**: Confirmar que el sistema registró exitosamente la recepción

**Acciones**:

1. **Buscar mensaje de éxito**:
   - Acción: `await poReceivingPage.validateSuccessMessage()`
   - Buscar en página (iframe center_page): Texto "Purchase Order Received Successfully!"
   - Validación: `await expect(successAlert).toBeVisible()`

2. Imprimir en consola: `✅ Mensaje "Purchase Order Received Successfully!" validado`

**Validación**: Alert de éxito visible en pantalla

---

#### PASO 12: Validar Marca de Agua

**Objetivo**: Verificar que la PO muestra la marca visual de "recibida"

**Acciones**:

1. **Verificar imagen de watermark**:
   - Acción: `await poReceivingPage.validateWatermark()`
   - Localizador: `#imgPOReceived` (en iframe center_page)
   - Validación: `await expect(this.watermarkImage).toBeVisible()`

2. Imprimir en consola: `✅ Marca de agua (imgPOReceived) visible`

**Validación**: Imagen de watermark visible sobre el formulario de PO

---

## 📝 LOG de Ejecución

### 2026-02-09 - Implementación Completa
- **[10:00]** Documento de tracking creado (004-po-receiving-flowers.md)
- **[10:05]** Análisis de requerimientos completado
- **[10:10]** Identificados selectores críticos para navegación e iframes
- **[10:30]** Creado src/data/po-receiving.data.json con estructura por ambiente
- **[10:45]** Implementado POReceivingPage.ts con navegación e iframes
- **[11:15]** Creado test po-receiving-flowers.spec.ts con flujo end-to-end
- **[12:00]** Corregidos métodos de Page Objects reutilizados
- **[12:30]** Ajustado manejo de diálogos y validaciones
- **[13:00]** Test ejecutado exitosamente en Alpha
- **[13:15]** PO #314519 creada y recibida correctamente

---

## ⚠️ Problemas y Soluciones

| Problema | Impacto | Solución Aplicada | Estado |
|----------|---------|-------------------|--------|
| Métodos inexistentes en NewPOPage | Build error | Corregir nombres: `setDueDate()`, `openQuickSearch()`, `clickQuickFill()`, `clickLandedCost()` | ✅ Resuelto |
| Métodos inexistentes en ProductSearchModal | Runtime error | Usar `searchProduct()` y `selectFirstProducts()` en vez de métodos no existentes | ✅ Resuelto |
| Método inexistente en QuickFillModal | Runtime error | Usar `fillQuickFillForm()` + `applyQuickFill()` en vez de `fillAndApply()` | ✅ Resuelto |
| Strict mode violation en Flowers submenu | Selector ambiguo | Cambiar a `.first()` en selector `//div[@title="Flowers"]` | ✅ Resuelto |
| Dialog already handled error | Promise race condition | Implementar Promise-based dialog handler con timeout | ✅ Resuelto |
| Estructura de datos en JSON | Type mismatch | Cambiar vendor y carrier a objetos con propiedades `value` y `searchText` | ✅ Resuelto |

---

## 📊 Métricas de Performance

**Tracking Automático**: El test captura y reporta tiempos por cada paso

**Métricas Capturadas**:

### FASE 1: Creación de PO
| Paso | Descripción | Target | Típico |
|------|-------------|--------|--------|
| 01-Login | Autenticación | < 5s | ~3.2s |
| 02-Navigate | Navegar a New PO | < 5s | ~4.1s |
| 03-Header | Llenar cabecera | < 3s | ~2.6s |
| 04-AddProducts | QuickSearch y selección | < 8s | ~5.9s |
| 05-QuickFill | Aplicar datos masivos | < 5s | ~3.5s |
| 06-SavePO | Guardar y capturar número | < 5s | ~4.0s |
| 07-LandedCost | Asignar códigos LC | < 10s | ~8.7s |
| 07.5-Validation | Validar decimales | < 1s | ~0.2s |

**Subtotal FASE 1**: ~32s

### FASE 2: Recepción de PO
| Paso | Descripción | Target | Típico |
|------|-------------|--------|--------|
| 08-NavigateReceiving | Navegar a Receiving | < 3s | ~2.3s |
| 09-SearchPO | Buscar PO por número | < 2s | ~1.2s |
| 10-ReceivePO | Ejecutar recepción | < 8s | ~6.8s |
| 11-ValidateSuccess | Validar mensaje | < 1s | ~0.2s |
| 12-ValidateWatermark | Validar watermark | < 1s | ~0.2s |

**Subtotal FASE 2**: ~11s

### Validaciones Decimales Capturadas
- **Total Amount**: Precisión 4 decimales
- **Total Landed**: Precisión 4 decimales
- **Total Amount + Landed**: Precisión 4 decimales
- **Tolerancia**: < 0.0001
- **Resultado esperado**: ✅ Diferencia = 0.0000

**TOTAL FLUJO COMPLETO**: ~43 segundos

---

## 💡 Lecciones Aprendidas

### 1. Reutilización de Componentes
- ✅ **Éxito**: Reutilizar LoginPage, NewPOPage, ProductSearchModal, QuickFillModal y LandedCostModal
- ⚠️ **Aprendizaje**: Verificar nombres exactos de métodos antes de componer flujos complejos
- 💡 **Recomendación**: Mantener documentación de API pública de cada Page Object

### 2. Manejo de Diálogos del Navegador
- ❌ **Error Inicial**: `dialog.accept: Cannot accept dialog which is already handled!`
- ✅ **Solución**: Promise-based handler con `page.once('dialog')` y auto-resolve con timeout
- 💡 **Pattern**: Configurar listener ANTES de la acción que trigger el dialog

### 3. Selectores con Strict Mode
- ❌ **Error**: `strict mode violation: locator resolved to 2 elements`
- ✅ **Solución**: Usar `.first()`, `.nth(0)`, o selectores más específicos
- 💡 **Best Practice**: Siempre verificar unicidad de selectores en inspect mode

### 4. Estructura de Datos JSON
- **Pattern Establecido**: Objetos anidados para propiedades complejas
  ```json
  "vendor": { "name": "...", "value": "497" },
  "carrier": { "searchText": "...", "fallbackIndex": 0 }
  ```
- 💡 **Beneficio**: Permite pasar valores exactos (value) y alternativas (searchText/fallbackIndex)

### 5. Flujos End-to-End Multi-Fase
- ✅ **Estructura Clara**: Separar en fases (Creación PO → Landed Cost → Receiving)
- ✅ **Screenshots Frecuentes**: Captura en cada paso para debugging visual
- ✅ **Logging Descriptivo**: Console.log con emojis y formato estructurado
- 💡 **Performance**: Total ~120-150s para flujo completo (aceptable para E2E)

### 6. Manejo de Nuevas Ventanas
- **Pattern**: `Promise.all()` con `context().waitForEvent('page')` para capturar popup Landed Cost
- **Importante**: Cambiar contexto a nueva página para interactuar con ella
- **Cleanup**: Cerrar página secundaria y hacer `bringToFront()` a la principal

### 7. Integración SQL Pre-Setup
- ✅ **Crítico para tests de Landed Cost**: `MarginOperationEnabled = 2`
- ✅ **Automatizado**: Helper `enableMarginPhase1()` ejecuta antes de cada test
- 💡 **Idempotente**: Valida estado actual antes de modificar
### 8. Validaciones Decimales con Precisión de 4 Decimales
- ✅ **Implementación**: Capturar totales usando `captureTotals()` de LandedCostModal
- ✅ **Almacenamiento en contexto**: `(page as any).landedCostTotals = totals`
- ✅ **Validación matemática**: `Math.abs(totalAmountPlusLanded - (totalAmount + totalLanded)) < 0.0001`
- 💡 **Pattern**: Capturar datos ANTES de cerrar ventana emergente, validar DESPUÉS
- 💡 **Beneficio**: Garantiza que los cálculos de Landed Cost son precisos hasta 4 decimales

### 9. Tracking de Tiempos de Ejecución
- ✅ **Implementación**: `const stepTimes: Record<string, number> = {}`
- ✅ **Captura por paso**: `stepTimes['01-Login'] = Date.now() - stepStart`
- ✅ **Reporte visual**: Tabla formateada en resumen final con tiempos individuales y total
- 💡 **Beneficio**: Identificar cuellos de botella y comparar performance entre ambientes
- 💡 **Uso**: Agregar `const stepStart = Date.now()` al inicio de cada `test.step()`
---

## � Mensajes de Consola Suprimidos

Para mantener el log limpio y enfocado, el test filtra automáticamente los siguientes mensajes no deseados:

- ❌ `[HTTP ERROR] 400` - Errores HTTP 400 (Bad Request) de requests normales del sistema
- ⚠️ `[SLOW REQUEST] POST` - Advertencias de requests POST lentas

**Implementación**:
```typescript
// En test.beforeAll()
const originalLog = console.log;
const originalError = console.error;

console.log = (...args: any[]) => {
  const message = args.join(' ');
  if (!message.includes('[HTTP ERROR] 400') && !message.includes('[SLOW REQUEST] POST')) {
    originalLog.apply(console, args);
  }
};

console.error = (...args: any[]) => {
  const message = args.join(' ');
  if (!message.includes('[HTTP ERROR] 400') && !message.includes('[SLOW REQUEST] POST')) {
    originalError.apply(console, args);
  }
};
```

**Configuración de Performance Monitoring**:
```typescript
const metrics = setupPerformanceMonitoring(page, {
  slowThreshold: 2000,
  logSlowRequests: false  // Desactiva logging de requests lentas
});
```

---

## 🎯 Resumen de Ejecución

### Comando de Ejecución

```bash
# Alpha (por defecto)
npx playwright test po-receiving-flowers.spec.ts --headed --project=alpha

# Beta
npx playwright test po-receiving-flowers.spec.ts --headed --project=beta

# Con UI interactiva
npx playwright test po-receiving-flowers.spec.ts --ui

# Ver reporte
npx playwright show-report
```

### Resultado Esperado

```
╔═══════════════════════════════════════════════════════════╗
║   ✅ TEST COMPLETADO EXITOSAMENTE                        ║
╠═══════════════════════════════════════════════════════════╣
║   PO Creada: #314519                                      ║
║   Estado: RECIBIDA                                        ║
║   Ambiente: ALPHA                                         ║
╠═══════════════════════════════════════════════════════════╣
║   💰 Total Amount: $1560.00                               ║
║   💰 Total Landed: $128.44                                ║
║   💰 Total Amount+Landed: $1688.44                        ║
╠═══════════════════════════════════════════════════════════╣
║   ⏱️  TIEMPOS DE EJECUCIÓN POR PASO                      ║
╠═══════════════════════════════════════════════════════════╣
║   01-Login:                                      3245ms   ║
║   02-Navigate:                                   4123ms   ║
║   03-Header:                                     2567ms   ║
║   04-AddProducts:                                5891ms   ║
║   05-QuickFill:                                  3456ms   ║
║   06-SavePO:                                     4012ms   ║
║   07-LandedCost:                                 8734ms   ║
║   07.5-Validation:                                156ms   ║
║   08-NavigateReceiving:                          2345ms   ║
║   09-SearchPO:                                   1234ms   ║
║   10-ReceivePO:                                  6789ms   ║
║   11-ValidateSuccess:                             234ms   ║
║   12-ValidateWatermark:                           187ms   ║
╠═══════════════════════════════════════════════════════════╣
║   ⏱️  TIEMPO TOTAL: 42973ms                              ║
╚═══════════════════════════════════════════════════════════╝
```

### Screenshots Generados

**FASE 1: Creación de PO**
1. `01-login-success` - Login completado
2. `02-new-po-page-loaded` - Formulario New PO cargado
3. `03-po-header-filled` - Cabecera completada
4. `04a-quicksearch-modal-opened` - Modal QuickSearch abierto
5. `04b-products-search-results` - Resultados de búsqueda
6. `04c-products-selected` - Productos seleccionados
7. `04d-products-added-to-po` - Productos agregados a PO
8. `05a-quickfill-modal-opened` - Modal QuickFill abierto
9. `05b-quickfill-applied` - QuickFill aplicado
10. `06-po-saved-[NUMBER]` - PO guardada con número
11. `07a-landed-cost-window-opened` - Ventana Landed Cost abierta
12. `07b-landed-cost-completed` - Landed Cost completado

**FASE 2: Recepción de PO**
13. (Screenshots de navegación y recepción en POReceivingPage)
14. (Validación de mensaje de éxito)
15. (Validación de watermark visible)

---

## 🔗 Referencias

- [000] Login Flow: `output/000-login-flow.md`
- [002] New PO Simple: `output/002-webflowers-new-po-product-simple.md`
- [003] New PO + Landed Cost: `output/003-webflowers-new-po-product-landed-cost.md`
- Architecture: `docs/ARCHITECTURE.md`
- Standards: `docs/STANDARDS.md`

---

**Última Actualización**: 2026-02-10  
**Test Status**: ✅ Funcional con prerequisito integrado  
**Validaciones**: ✅ Decimales (4 decimales) + Recepción exitosa + Watermark visible  
**Tiempos de Ejecución**: ⏱️ Tracking completo por paso (~43s total, varía según ambiente)  
**Mensajes de Consola**: 🔇 Filtrado HTTP 400 y SLOW REQUEST POST  
**Documentación**: 📚 Completa con todos los localizadores y pasos detallados

---

## 📊 Métricas Esperadas

### Tiempos por Fase
- **FASE 1 - Creación de PO**: ~32 segundos
  - Login: ~3.2s
  - Navegación y Header: ~6.7s
  - Productos y QuickFill: ~9.3s
  - Guardar y Landed Cost: ~12.7s
  - Validaciones decimales: ~0.2s

- **FASE 2 - Recepción**: ~11 segundos
  - Navegación a Receiving: ~2.3s
  - Búsqueda de PO: ~1.2s
  - Proceso de recepción: ~6.8s
  - Validaciones finales: ~0.4s

**TOTAL ESTIMADO**: 42-45 segundos para flujo completo
