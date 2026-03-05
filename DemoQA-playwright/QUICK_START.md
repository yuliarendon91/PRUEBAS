# ⚡ Ejecución Rápida: Webflowers New PO (Alpha - Predeterminado)

## 🎯 Comandos Rápidos

```bash
# ⭐ COMANDO PREDETERMINADO (ejecuta en Alpha automáticamente)
npm test

# O específicamente
npm run test:alpha

# Windows PowerShell (script específico)
.\run-test.ps1

# Comando manual con archivo específico
npx playwright test tests/webflowers-simple.spec.ts --headed

# Otros ambientes (si es necesario)
npm run test:beta
npm run test:prod
```

---

## 🌐 Ambientes Disponibles

- **🎯 Alpha** (Predeterminado): webflowersalphambb2.azurewebsites.net
- **Beta**: betambb.ghtcorptest.com  
- **Prod**: URL de producción (definida en .env)

**Nota:** Por defecto, todos los tests se ejecutan en **Alpha** a menos que se especifique otro ambiente.

---

## 📊 Ver Reporte Después de Ejecutar

```bash
npx playwright show-report
```

---

## 📋 Lo Que Hace Este Test

1. ✅ **Login automático** → qaauto/qaauto
2. ✅ **Navegación** → Procurement → Products → New PO
3. ✅ **Configuración** → Vendor: Florexpo Central, Carrier: Florexpo
4. ✅ **Búsqueda** → QuickSearch → "Rose" → 2 productos
5. ✅ **Quick Fill** → Cliente: COSTCO, 10 cajas, $12
6. ✅ **Guardar** → Medir tiempo de respuesta
7. ✅ **Capturar** → Mostrar número de PO en consola

---

## 🔥 Características

- 🔄 **Reintentos automáticos** (hasta 2 intentos en clicks)
- ⏳ **Detección de spinners** (.working, .loading, .spinner)
- 📸 **11 screenshots adjuntados** al reporte HTML
- 📊 **Métricas de performance** de red
- 🎬 **Traces completas** para debugging

---

## 🖥️ Output Esperado en Consola

```
🔐 Iniciando login...
✅ Login completado en 2340ms

🧭 Navegando a New PO...
✅ Navegación completada en 3120ms

⚙️ Configurando Vendor y Carrier...
✅ Spinner desapareció: [class*="loading"]
✅ Configuración completada en 2890ms

...

============================================================
✅ PO CREADA EXITOSAMENTE
============================================================
📄 Número de PO: PO-2024-00512
⏱️  Tiempo de guardado: 3450ms
⏱️  Tiempo total: 18540ms
============================================================
```

---

## 📁 Archivos Importantes

- **Test:** [tests/new-po.spec.ts](tests/new-po.spec.ts)
- **Configuración:** [playwright.config.ts](playwright.config.ts)
- **Datos:** [src/data/new-po.data.json](src/data/new-po.data.json)
- **Credenciales:** `.env` (no commitear)

---

## 📚 Documentación Completa

Ver: [docs/WEBFLOWERS_BETA_COMPLETE_GUIDE.md](docs/WEBFLOWERS_BETA_COMPLETE_GUIDE.md)

---

## 🆘 Troubleshooting Rápido

### Error de credenciales
```bash
# Verifica .env tenga:
BETA_URL=https://betambb.ghtcorptest.com/
BETA_USER=qaauto
BETA_PASS=qaauto
```

### Elementos no encontrados
```bash
# Ejecutar en modo visible para ver qué pasa:
npx playwright test new-po.spec.ts --project=beta --headed --debug
```

### Ver reporte siempre
```bash
npx playwright show-report
```

---

**⚡ Tip:** Usa el script `run-test.ps1` para un menú interactivo de opciones de ejecución.
