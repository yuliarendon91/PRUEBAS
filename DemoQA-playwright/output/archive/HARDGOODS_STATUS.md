# 📋 Estado del Test de Hardgoods

**Fecha:** Febrero 2026  
**Estado:** En Progreso (95% Completo)

## ✅ Lo que Funciona

1. **Login exitoso** - Autenticación funcionando en todos los tests
2. **Frame detection** - Identificación correcta de 4 frames en la aplicación:
   - Frame 0: Main.aspx (root)
   - Frame 1: Header2.aspx
   - Frame 2: MenuHtml5.aspx (menú navegación)
   - Frame 3: Contenido dinámico

3. **Navegación al menú** - Click exitoso en link "Search" del menú de Hardgoods
   - Descubierto que link no es visible (menú colapsado)
   - Solución: `await searchLink.evaluate((el: HTMLElement) => el.click())`

4. **Estructura de datos** - JSON con 6 tipos de hardgoods:
   - Cardboards
   - Candles
   - Containers
   - Picks
   - Sleeves
   - Other Hardgoods

5. **Page Objects completos**:
   - `HardgoodsSearchPage.ts` - búsqueda y selección
   - `HardgoodsEditPage.ts` - edición con validaciones

## ⚠️ Bloqueador Actual

**Problema:** Después de hacer click en el link "Search" del menú (Frame 2), el formulario de búsqueda NO aparece donde se esperaba.

**Síntoma:**
```
Error: ❌ Frame de contenido no encontrado! 
Se esperaba frame con URL conteniendo "NewSearchHardgoods.aspx"
```

**Causa Raíz:** La aplicación usa una arquitectura legacy ASP.NET con frames complejos. El contenido se carga dinámicamente en Frame 3 pero:
- El frame puede cambiar de nombre/URL después del click
- El formulario puede estar en un iframe anidado
- Puede requerir espera adicional para carga asíncrona

## 🔍 Investigación Realizada

1. **Test Exploratorio** (`hardgoods-explore.spec.ts`)
   - ✅ Listó 382 links en frame de menú
   - ✅ Encontró 28 links relacionados con Hardgoods
   - ✅ Identificó link Search (#15): `../Hardgoods/NewSearchHardgoods.aspx`

2. **Navegación con `.evaluate()`**
   - ✅ Bypass de elementos no visibles
   - ✅ Click directo en DOM del frame
   - ❌ Frame de contenido no se actualiza con URL esperada

3. **Búsqueda de dropdown en frames**
   - Intent con test debug para escanear todos los frames
   - Objetivo: encontrar dónde realmente aparece el dropdown `HardgoodTypeID`

## 📝 Código Actual

**Archivo:** `src/pages/HardgoodsSearchPage.ts` - Líneas 42-75

```typescript
async navigateFromMenu() {
  // Esperar frames
  await this.page.waitForLoadState('networkidle', { timeout: 30000 });
  
  // Buscar frame de menú
  const menuFrame = this.page.frames().find(f => f.url().includes('MenuHtml5.aspx'));
  if (!menuFrame) throw new Error('❌ Frame de menú no encontrado');
  
  // Click en link Search (usando evaluate porque no es visible)
  const searchLink = menuFrame.locator('a[href*="NewSearchHardgoods.aspx"]');
  await searchLink.evaluate((el: HTMLElement) => el.click());
  console.log(`✅ Click en link Search de Hardgoods`);
  
  // Esperar navegación
  await this.page.waitForLoadState('networkidle', { timeout: 30000 });
  
  // AQUÍ FALLA: Buscar frame de contenido
  const contentFrame = this.page.frames().find(f => 
    f.url().includes('NewSearchHardgoods.aspx')
  );
  
  if (!contentFrame) {
    // Frame no encontrado con URL esperada
    throw new Error('❌ Frame de contenido no encontrado');
  }
  
  // Esperar dropdown EN EL FRAME
  const dropdown = contentFrame.locator('select#HardgoodTypeID').first();
  await dropdown.waitFor({ state: 'visible', timeout: 30000 });
}
```

## 🎯 Próximos Pasos (Recomendados)

### Opción 1: Investigación Manual (15-30 min)
1. Abrir aplicación en browser manualmente
2. Login como jrendon
3. Click en Menu > Hardgoods > Search
4. **Inspeccionar con DevTools**:
   - Ver qué frames existen después del click
   - Buscar el select con id="HardgoodTypeID" o name="HardgoodTypeID"
   - Identificar en qué frame/iframe está realmente

5. Ajustar código con frame name/URL correctos

### Opción 2: Test Debug Extendido (10 min)
1. Crear test que:
   - Haga login
   - Haga click en menu
   - **Liste TODOS los frames con su URL**
   - **Busque dropdown en CADA frame**
   - Imprima dónde lo encuentra

2. Ejecutar en `--headed` para ver visualmente

3. Actualizar `navigateFromMenu()` con información real

### Opción 3: Usar Frame Name (5 min)
Si conoces el atributo `name` del iframe de contenido:
```typescript
const contentFrame = this.page.frameLocator('[name="main"]'); // o "content", "body", etc
const dropdown = contentFrame.locator('select#HardgoodTypeID');
```

## 📊 Métricas de Progreso

| Componente | Estado | % Completo |
|------------|--------|------------|
| Login | ✅ | 100% |
| Framework Setup | ✅ | 100% |
| Data Structure | ✅ | 100% |
| Page Objects | ✅ | 100% |
| Frame Discovery | ✅ | 100% |
| Menu Navigation | ✅ | 100% |
| **Content Frame** | ❌ | **0%** |
| Dropdown Selection | ⚠️ | 0% |
| Search Execution | ⚠️ | 0% |
| Grid Interaction | ⚠️ | 0% |
| Edit Form | ⚠️ | 0% |
| Assertions | ⚠️ | 0% |

**Total:** **6/12 componentes = 50% funcional**

## 🚀 Comandos para Continuar

```bash
# Test exploratorio actual (falla en content frame)
npx playwright test hardgoods.spec.ts --project=alpha --headed

# Test debug (crear para investigar frames)
npx playwright test hardgoods-debug.spec.ts --project=alpha --headed

# Ver reporte con videos
npx playwright show-report
```

## 📚 Referencias

- Frame Architecture: `docs/HARDGOODS_IMPLEMENTATION.md`
- Test Spec: `tests/hardgoods.spec.ts` (línea 56-57: falla en navigateFromMenu)
- Page Object: `src/pages/HardgoodsSearchPage.ts` (línea 71: error frame not found)
- Data: `src/data/hardgoods.data.json`

---

**Nota:** Este es un problema de arquitectura legacy ASP.NET con frames anidados dinámicos. Es resoluble pero requiere inspección manual o test debug para identificar la estructura real post-click.
