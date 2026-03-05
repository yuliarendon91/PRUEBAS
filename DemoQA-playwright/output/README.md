# 📁 Output - Sistema de Tracking de Implementaciones

## 🎯 Propósito

Esta carpeta contiene **documentación de salida (output)** de cada implementación realizada en el framework de automatización. A diferencia de `docs/` (que define cómo funciona el framework y el agente), `output/` documenta **qué se ha implementado** y **cómo fue el proceso**.

---

## 📝 Sistema de Numeración

Cada implementación recibe un número secuencial de 3 dígitos:

```
000 - Primera implementación (Login Flow) - Retroactiva
001 - Segunda implementación (Hardgoods Integration)
002 - Tercera implementación
...
099 - Implementación 100
```

### Formato de Nombre de Archivo

```
[NNN]-[nombre-descriptivo].md
```

**Ejemplos**:
- `000-login-flow.md` - Flujo de autenticación
- `001-hardgoods-integration.md` - Integración de Hardgoods
- `002-dashboard-metrics.md` - Métricas en Dashboard
- `003-api-orders-test.md` - Tests de API de órdenes

---

## 🏗️ Estructura de Cada Documento

Cada archivo `NNN-nombre.md` sigue el template [TEMPLATE.md](TEMPLATE.md) e incluye:

### 📋 Secciones Obligatorias

1. **Metadatos Header**
   - Número de tracking, tipo, estado, fechas, ambientes
   
2. **📋 Descripción**
   - Qué, Por qué, Para quién, Contexto técnico

3. **🎯 Objetivos**
   - Objetivo principal y secundarios

4. **✅ Criterios de Aceptación**
   - Checkboxes GFM (`- [ ]`) para marcar progreso

5. **📊 Plan de Implementación**
   - 6 fases con checkboxes:
     1. Análisis y Preparación
     2. Datos de Prueba
     3. Page Objects
     4. Tests
     5. Validación
     6. Documentación

6. **📦 Artefactos Generados**
   - Tabla con archivos creados (Data JSON, Page Objects, Tests)

7. **📝 LOG de Implementación**
   - Registro cronológico de acciones, decisiones y aprendizajes

8. **🐛 Problemas y Soluciones**
   - Tabla de issues encontrados y cómo se resolvieron

9. **📊 Métricas de Performance**
   - Datos capturados con `setupPerformanceMonitoring()`

10. **🎓 Lecciones Aprendidas**
    - Qué funcionó, qué mejorar, recomendaciones

---

## 🔄 Flujo de Trabajo

### 1️⃣ Al Iniciar Nueva Implementación

```bash
# 1. Crear nuevo documento desde template
cp output/TEMPLATE.md output/NNN-nombre-feature.md

# 2. Editar metadatos y descripción
# 3. Definir criterios de aceptación
# 4. Actualizar docs/EXECUTION_LOG.md tabla de features
```

### 2️⃣ Durante la Implementación

- ✅ Marcar checkboxes del Plan de Implementación a medida que avanzas
- 📝 Agregar entradas al LOG con timestamps y decisiones
- 🐛 Documentar problemas en tabla de Problemas y Soluciones
- 📸 Registrar capturas de pantalla críticas

### 3️⃣ Al Finalizar

- ✅ Verificar que todos los Criterios de Aceptación estén cumplidos
- 📊 Capturar métricas finales de performance
- 🎓 Escribir Lecciones Aprendidas
- 🟢 Cambiar estado header a `🟢 Completado`
- 📋 Actualizar `docs/EXECUTION_LOG.md` con estado final

---

## 🎨 Estados Visuales

Usamos emojis para identificar rápidamente el estado:

| Emoji | Estado | Significado |
|-------|--------|-------------|
| ⚪ | Pendiente | No iniciado |
| 🟡 | En Progreso | Trabajo activo |
| 🟢 | Completado | Finalizado y funcional |
| 🔴 | Bloqueado | Impedimento técnico o externo |
| ⚫ | Archivado | Ya no relevante (movido a archive/) |

---

## 📂 Subcarpetas

### `archive/`
Documentos que ya no son relevantes pero se mantienen por historial:
- Análisis one-time (como `PROPUESTAS_MEJORA.md`)
- Implementaciones obsoletas reemplazadas por nuevas versiones
- Documentación legacy pre-reorganización

**Criterio de archivo**: Si no se necesita consultar en los próximos 6 meses, archivar.

---

## 🔗 Relación con `docs/`

| Carpeta | Propósito | Audiencia | Frecuencia de Cambio |
|---------|-----------|-----------|----------------------|
| **docs/** | Define **cómo** funciona el framework | AI Agent + Desarrolladores | Baja (cambios en arquitectura) |
| **output/** | Documenta **qué** se implementó | QA + Project Managers | Alta (cada implementación) |

**Analogía**:
- `docs/` = Manual del fabricante del auto (cómo funciona el motor)
- `output/` = Bitácora de viajes (dónde fuiste, qué pasó en el camino)

---

## 📊 Índice Maestro

El archivo `docs/EXECUTION_LOG.md` mantiene una **tabla maestra** de todas las implementaciones:

| # | Feature | Estado | Archivo | Última Act. |
|---|---------|--------|---------|-------------|
| 000 | Login Flow | 🟢 Completado | [000-login-flow.md](000-login-flow.md) | 2026-02-06 |
| 001 | Hardgoods Integration | 🟡 En Progreso | [001-hardgoods-integration.md](001-hardgoods-integration.md) | 2026-02-09 |
| ... | ... | ... | ... | ... |

---

## 💡 Mejores Prácticas

### ✅ DO (Hacer)

1. **Actualizar el LOG en tiempo real** - No esperar al final
2. **Ser específico en decisiones** - "Usé getByRole porque..." no "Cambié selector"
3. **Documentar workarounds temporales** - Para revisitar después
4. **Incluir métricas** - Performance es parte de "completado"
5. **Marcar checkboxes progresivamente** - Visibilidad del avance

### ❌ DON'T (Evitar)

1. **No mezclar múltiples features en un documento** - 1 feature = 1 archivo
2. **No hardcodear datos sensibles** - Ni en ejemplos del LOG
3. **No copiar/pegar el template sin adaptar** - Personalizar cada sección
4. **No olvidar actualizar estado final** - Si completaste, cambia a 🟢
5. **No dejar secciones vacías** - Poner "N/A" o eliminar si no aplica

---

## 🚀 Comandos Rápidos

```bash
# Ver lista de implementaciones
ls -1 output/*.md | grep -E "^[0-9]{3}-"

# Buscar features bloqueadas
grep -r "🔴 Bloqueado" output/*.md

# Contar features completadas
grep -c "🟢 Completado" output/*.md

# Buscar por keyword en LOGs
grep -r "frame" output/*.md
```

---

## 📚 Referencias

- **Template**: [TEMPLATE.md](TEMPLATE.md)
- **Índice Maestro**: [docs/EXECUTION_LOG.md](../docs/EXECUTION_LOG.md)
- **Arquitectura**: [docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md)
- **Estándares**: [docs/STANDARDS.md](../docs/STANDARDS.md)

---

**Creado**: 2026-02-09  
**Mantenedor**: QA Team  
**Versión**: 1.0
