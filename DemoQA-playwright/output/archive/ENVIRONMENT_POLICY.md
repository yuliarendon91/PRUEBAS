# 🌐 Política de Ambientes - Ejecución de Tests

> **Documento de Política**: Define las reglas de ejecución de tests por ambiente

---

## 🎯 Regla Principal

### **ALPHA es el ambiente PREDETERMINADO**

- ✅ **SIEMPRE** ejecutar tests en Alpha por defecto
- ⚠️ **NUNCA** ejecutar en Beta o Prod sin solicitud explícita
- 🔒 Beta y Prod requieren autorización específica

---

## 📊 Matriz de Ambientes

| Ambiente | URL | Uso | Ejecución |
|----------|-----|-----|-----------|
| **🎯 Alpha** | webflowersalphambb2.azurewebsites.net | Desarrollo y QA diario | ✅ **PREDETERMINADO** |
| **Beta** | betambb.ghtcorptest.com | Staging, validación pre-producción | ⚠️ **SOLO BAJO SOLICITUD** |
| **Prod** | (URL producción) | Producción real | 🔒 **SOLO BAJO SOLICITUD Y AUTORIZACIÓN** |

---

## 🛠️ Comandos de Ejecución

### Alpha (Predeterminado) ✅

```bash
# Forma recomendada - Simple y directo
npm test

# Equivalente explícito
npm run test:alpha

# Con archivo específico
npm test tests/webflowers-simple.spec.ts

# Scripts PowerShell (ahora ejecutan Alpha por defecto)
.\run-test.ps1
.\run-newpo-test.ps1
.\run-landed-cost-test.ps1
```

### Beta (Solo bajo solicitud) ⚠️

```bash
# NPM
npm run test:beta

# Playwright directo
npx playwright test --project=beta

# Scripts PowerShell con parámetro explícito
.\run-test.ps1 -Environment beta
.\run-newpo-test.ps1 -Environment beta
.\run-landed-cost-test.ps1 beta
```

### Prod (Solo bajo solicitud y autorización) 🔒

```bash
# NPM
npm run test:prod

# Playwright directo
npx playwright test --project=prod

# Scripts PowerShell con parámetro explícito
.\run-test.ps1 -Environment prod
.\run-newpo-test.ps1 -Environment prod
.\run-landed-cost-test.ps1 prod
```

---

## ✅ Checklist de Validación

Antes de ejecutar un test, verifica:

- [ ] ¿Estoy usando el comando correcto?
- [ ] ¿Necesito explícitamente usar Beta o Prod?
- [ ] Si no especifico ambiente, ¿sé que se ejecutará en Alpha?
- [ ] ¿Tengo autorización para ejecutar en Prod?

---

## 🚨 Razones para Esta Política

1. **Seguridad**: Evitar ejecuciones accidentales en Prod
2. **Estabilidad**: Alpha es el ambiente más estable para QA
3. **Costos**: Reducir carga innecesaria en Beta/Prod
4. **Consistencia**: Todo el equipo usa el mismo ambiente por defecto
5. **Debugging**: Alpha tiene mejor acceso a logs y debugging

---

## 📚 Documentos Relacionados

- [QUICK_START.md](../QUICK_START.md) - Guía rápida de ejecución
- [README.md](../README.md) - Documentación principal
- [EXECUTION_LOG.md](EXECUTION_LOG.md) - Log de cambios ejecutados

---

**Última Actualización:** 7 de febrero de 2026  
**Responsable:** QA Team  
**Versión:** 1.0
