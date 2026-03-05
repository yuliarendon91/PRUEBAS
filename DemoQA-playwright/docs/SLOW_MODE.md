# 🐢 Modo Lento (Slow Mode) - Guía de Uso

> Para observar mejor las acciones del test o hacer demos

---

## 🎯 ¿Por Qué Usar Slow Mode?

El modo lento es útil para:
- **Demos**: Mostrar el test a otras personas
- **Debugging**: Ver exactamente qué está pasando
- **Aprendizaje**: Entender el flujo del test
- **Validación visual**: Verificar que las acciones sean correctas

---

## 🚀 Formas de Usar Slow Mode

### Opción 1: Scripts NPM Predefinidos (Recomendado)

```bash
# Modo lento (500ms entre acciones)
npm run test:slow

# Modo muy lento (1000ms entre acciones)
npm run test:very-slow

# Modo demo (800ms - perfecto para presentaciones)
npm run test:demo
```

### Opción 2: Variable de Entorno Manual

```bash
# Personalizar el delay (en milisegundos)
SLOW_MO=300 npx playwright test --project=alpha --headed

# Delay más largo para demos
SLOW_MO=1500 npx playwright test --project=alpha --headed

# Test específico en modo lento
SLOW_MO=500 npx playwright test login.spec.ts --project=alpha --headed
```

### Opción 3: Modo UI (Interactivo)

```bash
# El modo UI tiene su propio control de velocidad integrado
npm run test:ui
```

En el modo UI puedes:
- ⏯️ Pausar/reanudar en cualquier momento
- ⏩ Avanzar paso a paso
- 🎚️ Ajustar velocidad con slider en tiempo real

---

## ⚙️ Configuración Técnica

El framework está configurado en [playwright.config.ts](../playwright.config.ts) para leer la variable `SLOW_MO`:

```typescript
{
  name: 'alpha',
  use: {
    launchOptions: {
      slowMo: parseInt(process.env.SLOW_MO || '0'),
    },
  }
}
```

**Valores recomendados:**
- `0` - Sin delay (velocidad normal) ⚡
- `300` - Rápido pero visible 🏃
- `500` - Observación cómoda 🚶
- `800` - Perfecto para demos 🎬
- `1000` - Muy lento, debugging profundo 🔍
- `2000` - Extremadamente lento (solo para análisis detallado) 🐌

---

## 📋 Ejemplos Prácticos

### Login Test en Modo Demo

```bash
# Terminal
SLOW_MO=800 npx playwright test login.spec.ts --project=alpha --headed
```

**Resultado:** Verás cada acción del test con pausas visibles:
1. Navegar a login (800ms)
2. Escribir usuario (800ms)
3. Escribir contraseña (800ms)
4. Click en login (800ms)
5. Esperar redirección (800ms)

### Debug de Test Fallido

```bash
# Combinar slow mode con debug
SLOW_MO=1000 npx playwright test --debug --project=alpha
```

### Test Completo Suite en Modo Lento

```bash
# Todos los tests con delay
SLOW_MO=500 npx playwright test --project=alpha --headed
```

---

## 🎬 Escenarios de Uso

### 1. Presentación para Cliente

```bash
npm run test:demo
# Velocidad perfecta para mostrar funcionalidad sin aburrir
```

### 2. Entrenamiento de Nuevo QA

```bash
npm run test:very-slow
# Permite ver claramente cada selector y acción
```

### 3. Debugging de Fallo Intermitente

```bash
SLOW_MO=1500 npx playwright test --project=alpha --headed --repeat-each=5
# Ejecuta 5 veces el mismo test lentamente para detectar race conditions
```

### 4. Captura de Video Tutorial

```bash
SLOW_MO=1000 npx playwright test --project=alpha --headed --video=on
# Genera video con pausas visibles
```

---

## ⚠️ Consideraciones Importantes

### ✅ Cuándo Usar Slow Mode

- Modo `--headed` (con interfaz gráfica)
- Desarrollo local
- Debugging
- Demos y presentaciones
- Aprendizaje

### ❌ Cuándo NO Usar Slow Mode

- CI/CD pipelines (siempre sin delay)
- Tests en modo `headless` (sin interfaz)
- Ejecución masiva de tests
- Medición de performance real

**Nota**: Los tests en CI **siempre** se ejecutan sin slow mode (`SLOW_MO=0` por defecto).

---

## 🔧 Troubleshooting

### El test sigue siendo muy rápido

**Problema**: Configuraste `SLOW_MO` pero no ves diferencia.

**Soluciones**:
1. Verifica que estés usando `--headed` (modo con interfaz gráfica)
   ```bash
   SLOW_MO=1000 npx playwright test --headed
   ```

2. Aumenta el valor:
   ```bash
   SLOW_MO=2000 npx playwright test --headed
   ```

3. Usa modo UI para control manual:
   ```bash
   npm run test:ui
   ```

### El test es demasiado lento

**Problema**: El delay hace que el test tarde mucho.

**Soluciones**:
1. Reduce el valor de `SLOW_MO`:
   ```bash
   SLOW_MO=300 npx playwright test --headed
   ```

2. Ejecuta solo el test que necesitas:
   ```bash
   SLOW_MO=500 npx playwright test login.spec.ts --headed
   ```

3. Usa el script predefinido más rápido:
   ```bash
   npm run test:slow  # 500ms en lugar de 1000ms
   ```

---

## 📊 Comparación de Velocidades

| Modo | Delay | Tiempo Login Test | Uso Ideal |
|------|-------|-------------------|-----------|
| Normal | 0ms | ~7s | CI/CD, desarrollo rápido |
| Rápido | 300ms | ~12s | Verificación visual rápida |
| Slow | 500ms | ~15s | Observación cómoda |
| Demo | 800ms | ~20s | Presentaciones |
| Very Slow | 1000ms | ~25s | Debugging, entrenamiento |
| Ultra Slow | 2000ms | ~45s | Análisis detallado |

---

## 🎓 Mejores Prácticas

1. **Usa scripts predefinidos** para consistencia:
   ```bash
   npm run test:demo
   ```

2. **Combina con test steps** para pausas naturales:
   ```typescript
   await test.step('Login', async () => {
     // El slow mode pausará aquí
   });
   ```

3. **Documenta el delay** si lo hardcodeas en CI/CD:
   ```yaml
   # .github/workflows/test.yml
   - name: Run tests (SLOW_MO disabled in CI)
     run: npm run test:alpha
     env:
       SLOW_MO: 0  # Explícito para claridad
   ```

4. **Usa modo UI** para control interactivo durante desarrollo:
   ```bash
   npm run test:ui
   ```

---

## 📚 Referencias

- **Configuración**: [playwright.config.ts](../playwright.config.ts)
- **Scripts NPM**: [package.json](../package.json)
- **Playwright Docs**: https://playwright.dev/docs/api/class-testoptions#test-options-slow-mo

---

**TL;DR**: Usa `npm run test:demo` para mostrar tests lentamente, o `SLOW_MO=500 npx playwright test --headed` para personalizar el delay.
