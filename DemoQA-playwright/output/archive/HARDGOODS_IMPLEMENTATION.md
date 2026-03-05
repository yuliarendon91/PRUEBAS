# 🔧 Hardgoods Test - Notas de Implementación

## 🎯 Objetivo
Crear test automatizado para editar códigos de integración de Hardgoods (Cardboards, Candles, Containers, Picks, Sleeves, Other Hardgoods).

## 🏗️ Arquitectura de la Aplicación

### Importante: Aplicación Basada en Frames
La aplicación WebFlowers usa una arquitectura antigua de ASP.NET con **frames/iframes**:

```
Main.aspx (Frame Principal)
├── Header2.aspx (Frame 1 - Encabezado)
├── MenuHtml5.aspx (Frame 2 - Menú de navegación) ⭐
└── DefaultHome.aspx (Frame 3 - Contenido)
```

**CRÍTICO**: Los elementos de navegación (menú) están dentro del frame `MenuHtml5.aspx`, NO en el frame principal.

## 📁 Archivos Creados

### 1. Datos de Prueba
**Archivo**: `src/data/hardgoods.data.json`
- 6 tipos de hardgoods
- Códigos de integración para cada tipo
- Mensaje de éxito esperado

### 2. Page Objects

#### `src/pages/HardgoodsSearchPage.ts`
- **Propósito**: Página de búsqueda de Hardgoods
- **Métodos clave**:
  - `navigateFromMenu()` - Navega desde menú principal
  - `selectHardgoodType()` - Selecciona tipo de dropdown
  - `search()` - Ejecuta búsqueda con espera de red
  - `clickEditFirstRow()` - Click en Edit de primera fila

**⚠️ Problema Actual**: El método `navigateFromMenu()` necesita ajuste porque la navegación está en un frame. Ver sección "Solución" abajo.

#### `src/pages/HardgoodsEditPage.ts`
- **Propósito**: Modal/página de edición de Hardgoods
- **Métodos clave**:
  - `waitForFormLoad()` - Espera carga del formulario (LENTO)
  - `ensureVendorSelected()` - Valida/selecciona vendor
  - `updateIntegrationCode()` - Actualiza código
  - `save()` - Guarda con espera de respuesta de red
  - `expectSuccessMessage()` - Valida mensaje "Successfully Updated"

### 3. Test Spec
**Archivo**: `tests/hardgoods.spec.ts`
- Loop data-driven sobre 6 tipos
- Estructura con `test.step()` para claridad
- Esperas de red con `waitForResponse()` (NO timeouts fijos)
- Métricas de performance incluidas

### 4. Test Exploratorio
**Archivo**: `tests/hardgoods-explore.spec.ts`
- Identifica frames en la página
- Lista links en cada frame
- Útil para descubrir selectores correctos

## 🐛 Problema Identificado: Navegación en Frames

### Error Actual
```
TimeoutError: locator('a:has-text("Menu")').first().click()
```

**Causa**: Los links de navegación están en el frame `MenuHtml5.aspx`, no en el frame principal.

## ✅ Solución: Trabajar con Frames

### Opción 1: Actualizar `navigateFromMenu()` para Usar Frames

```typescript
async navigateFromMenu() {
  // Obtener todos los frames
  const frames = this.page.frames();
  
  // Encontrar frame del menú
  const menuFrame = frames.find(f => f.url().includes('MenuHtml5.aspx'));
  
  if (!menuFrame) {
    throw new Error('Frame de menú no encontrado');
  }
  
  // Buscar link de Hardgoods en el frame del menú
  const hardgoodsLink = menuFrame.locator('a[href*="Hardgoods" i], a:has-text("Hardgoods")').first();
  await hardgoodsLink.waitFor({ state: 'visible', timeout: 30000 });
  await hardgoodsLink.click();
  
  console.log(`✅ Click en Hardgoods desde menú`);
  
  // Esperar navegación
  await this.page.waitForTimeout(3000); // La app es lenta
  
  // Buscar link de Search (puede estar en el frame del menú o en contenido)
  let searchLink;
  for (const frame of this.page.frames()) {
    const links = await frame.locator('a[href*="Search" i], a:has-text("Search")').all();
    if (links.length > 0) {
      searchLink = links[0];
      break;
    }
  }
  
  if (searchLink) {
    await searchLink.click();
    console.log(`✅ Click en Search`);
  }
  
  // Esperar que el dropdown de tipo cargue
  await this.hardgoodTypeDropdown.waitFor({ state: 'visible', timeout: 30000 });
}
```

### Opción 2: Navegación Directa por URL (Más Confiable)

```typescript
async navigateToHardgoodsSearch() {
  // Navegar directamente a la URL de búsqueda
  // NOTA: Reemplazar con la URL correcta después de exploración manual
  await this.page.goto('/Hardgoods/Search.aspx'); // Ajustar URL
  
  // Esperar que el dropdown cargue
  await this.hardgoodTypeDropdown.waitFor({ state: 'visible', timeout: 30000 });
}
```

## 🔍 Cómo Encontrar Selectores Correctos

### 1. Ejecutar Test Exploratorio
```bash
npx playwright test hardgoods-explore.spec.ts --project=alpha --headed
```

**Resultado Esperado**:
- Lista de frames encontrados
- Links en frame de menú (MenuHtml5.aspx)
- Links de Hardgoods y Search
- Capturas de pantalla en `screenshots/`

### 2. Revisar Consola
El test imprime:
```
✅ Frame de menú encontrado: .../MenuHtml5.aspx
📋 Total de links en el menú: 25
1. Text: "Hardgoods" | Href: "..." | Visible: true
...
```

### 3. Usar Codegen de Playwright
```bash
# Login manual primero, luego:
npx playwright codegen https://webflowersalphambb2.azurewebsites.net
```

**Importante**: Codegen puede no detectar frames automáticamente. Usa el Inspector de Playwright o DevTools para identificar el frame correcto.

### 4. Inspeccionar con DevTools
- F12 → Elements
- Top dropdown → Seleccionar frame correcto (MenuHtml5.aspx para navegación)
- Inspect element para obtener selectores

## ⚙️ Configuración de Esperas (Performance Lenta)

El test está configurado para la lentitud de la aplicación:

### Esperas de Red (Recomendado)
```typescript
const responsePromise = page.waitForResponse(
  response => response.url().includes('/Hardgoods') && response.status() === 200,
  { timeout: 60000 }
);
await searchButton.click();
await responsePromise;
```

### Timeouts Configurados
- `actionTimeout`: 10s (playwright.config.ts)
- `navigationTimeout`: 30s
- Esperas específicas: hasta 60s para operaciones lentas

## 📊 Ejecución del Test

### Comandos Disponibles
```bash
# Test completo (6 hardgoods)
npx playwright test hardgoods.spec.ts --project=alpha --headed --workers=1

# Solo un tipo (para debug)
npx playwright test hardgoods.spec.ts --project=alpha --headed --grep="Cardboards"

# Modo lento para observar
SLOW_MO=800 npx playwright test hardgoods.spec.ts --project=alpha --headed --workers=1

# Test exploratorio (para descubrir selectores)
npx playwright test hardgoods-explore.spec.ts --project=alpha --headed
```

### Flags Importantes
- `--workers=1`: Ejecutar secuencialmente (evita conflictos de sesión)
- `--headed`: Ver navegador (útil para debug)
- `--grep="..."`: Filtrar tests específicos

## 📝 Próximos Pasos

1. **Ejecutar test exploratorio** para identificar selectores exactos
   ```bash
   npx playwright test hardgoods-explore.spec.ts --project=alpha --headed
   ```

2. **Revisar screenshots generados** en carpeta `screenshots/`
   - `main-page.png` - Página después de login
   - `after-hardgoods-click.png` - Después de click en Hardgoods

3. **Actualizar `HardgoodsSearchPage.ts`** con la navegación corregida basada en frames

4. **Validar selectores de AgGrid** - El grid puede tener estructura específica de AgGrid:
   - `.ag-row[row-index="0"]` - Primera fila
   - `.ag-cell` - Celdas
   - Verificar estructura real con DevTools

5. **Ejecutar test completo** y ajustar tiempos de espera según sea necesario

## 🎯 Checklist de Implementación

- [x] Datos de prueba (JSON)
- [x] Page Object: HardgoodsSearchPage
- [x] Page Object: HardgoodsEditPage
- [x] Test spec con iteración data-driven
- [x] Test exploratorio para frames
- [ ] Ajustar navegación para frames (requiere selectores correctos)
- [ ] Validar selectores de AgGrid
- [ ] Ejecutar test end-to-end y verificar éxito

## 🚨 Troubleshooting

### Problema: "locator timeout"
**Solución**: Aumentar timeout o usar espera de red

### Problema: "Element not found"
**Solución**: Verificar que estás buscando en el frame correcto

### Problema: "Test muy lento"
**Solución**: Es esperado, la app es lenta. Usa `waitForResponse()` en lugar de `waitForTimeout()`

### Problema: No se ven cambios guardados
**Solución**: Verificar mensaje "Successfully Updated" y refrescar grid si es necesario

## 📚 Referencias
- [Playwright Frames](https://playwright.dev/docs/frames)
- [AgGrid Selectors](https://www.ag-grid.com/javascript-data-grid/testing/)
- [Slow Mode Guide](docs/SLOW_MODE.md)
- [Architecture](docs/ARCHITECTURE.md)

---

**Última Actualización**: 6 de febrero de 2026  
**Estado**: Implementación base completa, requiere ajuste de selectores para frames  
**Siguiente Paso**: Ejecutar `hardgoods-explore.spec.ts` y actualizar navegación
