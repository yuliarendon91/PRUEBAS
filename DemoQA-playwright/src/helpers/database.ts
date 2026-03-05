import * as sql from 'mssql';
import * as dotenv from 'dotenv';
import { getEnvVars } from './config';

dotenv.config();

/**
 * ═════════════════════════════════════════════════════════════════
 * DATABASE HELPER - SQL SERVER CONNECTION
 * ═════════════════════════════════════════════════════════════════
 * 
 * 🎯 PROPÓSITO:
 * - Ejecutar queries de setup antes de los tests (ej: Activar Margin)
 * - Limpiar datos de test después de ejecución
 * - Validar configuración de base de datos
 * 
 * 📋 USO:
 * ```typescript
 * import { enableMarginPhase1, executeQuery } from '../helpers/database';
 * 
 * test.beforeAll(async () => {
 *   await enableMarginPhase1('beta');
 * });
 * ```
 * 
 * ⚠️ PREREQUISITOS:
 * - Instalar: npm install mssql
 * - Variables en .env configuradas para el ambiente
 * 
 * ═════════════════════════════════════════════════════════════════
 */

interface DbConfig {
  server: string;
  database: string;
  user: string;
  password: string;
  options: {
    encrypt: boolean;
    trustServerCertificate: boolean;
    enableArithAbort: boolean;
    connectionTimeout: number;
    requestTimeout: number;
  };
}

/**
 * Obtiene configuración de BD según el ambiente
 * 
 * Usa el helper genérico getEnvVars para obtener las credenciales
 * siguiendo el patrón {ENV}_{VARIABLE} del framework.
 */
function getDbConfig(environment: 'alpha' | 'beta' | 'prod'): DbConfig {
  const dbVars = getEnvVars<{
    server: string;
    database: string;
    user: string;
    password: string;
  }>(environment, {
    server: 'SERVIDOR_BD',
    database: 'BD',
    user: 'USER_BD',
    password: 'PASS_BD'
  });

  return {
    ...dbVars,
    options: {
      encrypt: true,
      trustServerCertificate: true,
      enableArithAbort: true,
      connectionTimeout: 30000, // 30 segundos
      requestTimeout: 30000
    }
  };
}

/**
 * Ejecuta un query SQL en el ambiente especificado
 * 
 * @param environment - 'alpha' | 'beta' | 'prod'
 * @param query - Query SQL a ejecutar
 * @param params - Parámetros opcionales para el query (prepared statement)
 * @returns Resultado del query
 * 
 * @example
 * ```typescript
 * // Query simple
 * await executeQuery('beta', 'SELECT * FROM Settings.Inventory');
 * 
 * // Query con parámetros
 * await executeQuery('beta', 
 *   'UPDATE Users SET Active = @active WHERE Email = @email',
 *   { active: 1, email: 'test@example.com' }
 * );
 * ```
 */
export async function executeQuery<T = any>(
  environment: 'alpha' | 'beta' | 'prod',
  query: string,
  params?: Record<string, any>
): Promise<sql.IResult<T>> {
  const config = getDbConfig(environment);
  let pool: sql.ConnectionPool | null = null;

  try {
    console.log(`\n🔌 Conectando a BD: ${config.database} en ${config.server}...`);
    const start = Date.now();
    pool = await sql.connect(config);
    console.log('✅ Conexión exitosa');

    const request = pool.request();

    // Agregar parámetros si existen
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        request.input(key, value);
      }
    }

    console.log(`📝 Ejecutando query: ${query.substring(0, 100)}${query.length > 100 ? '...' : ''}`);
    const qStart = Date.now();
    const result = await request.query<T>(query);
    const qDuration = Date.now() - qStart;
    console.log(`✅ Query ejecutado en ${qDuration}ms. Filas afectadas: ${result.rowsAffected[0] || 0}`);

    // Record DB metric to perfCollector if available
    try {
      // Lazy import to avoid cycles
      const perfCollector = await import('./perfCollector').then(m => m.default).catch(() => null);
      if (perfCollector) {
        perfCollector.recordDbQuery({
          query: query.substring(0, 1000),
          durationMs: qDuration,
          rowsAffected: result.rowsAffected[0] || 0,
          timestamp: new Date().toISOString()
        });
      }
    } catch (e) { }

    return result;
  } catch (error: any) {
    console.error('❌ Error ejecutando query:', error.message);
    throw new Error(`Database query failed: ${error.message}`);
  } finally {
    if (pool) {
      await pool.close();
      console.log('🔌 Conexión cerrada\n');
    }
  }
}

/**
 * Activa la Fase 1 de Margin en Webflowers
 * 
 * IMPORTANTE: Este query debe ejecutarse ANTES de crear POs con Landed Cost
 * 
 * @param environment - Ambiente donde ejecutar el query
 * 
 * @example
 * ```typescript
 * test.beforeAll(async () => {
 *   await enableMarginPhase1('beta');
 * });
 * ```
 */
export async function enableMarginPhase1(environment: 'alpha' | 'beta' | 'prod'): Promise<void> {
  console.log('\n🎯 SETUP: Activando Margin Phase 1...');
  
  const query = `
    UPDATE dbo.[Settings.Inventory] 
    SET MarginOperationEnabled = 2
    WHERE MarginOperationEnabled != 2;
  `;

  try {
    const result = await executeQuery(environment, query);
    
    if (result.rowsAffected[0] > 0) {
      console.log('✅ Margin Phase 1 activado');
    } else {
      console.log('ℹ️  Margin Phase 1 ya estaba activado');
    }
  } catch (error: any) {
    console.error('❌ Error activando Margin Phase 1:', error.message);
    throw error;
  }
}

/**
 * Desactiva la Fase 1 de Margin (cleanup después de tests)
 */
export async function disableMarginPhase1(environment: 'alpha' | 'beta' | 'prod'): Promise<void> {
  console.log('\n🧹 CLEANUP: Desactivando Margin Phase 1...');
  
  const query = `
    UPDATE dbo.[Settings.Inventory] 
    SET MarginOperationEnabled = 0
    WHERE MarginOperationEnabled = 2;
  `;

  try {
    await executeQuery(environment, query);
    console.log('✅ Margin Phase 1 desactivado');
  } catch (error: any) {
    console.warn('⚠️  Error desactivando Margin Phase 1 (puede ser esperado):', error.message);
  }
}

/**
 * Valida que la configuración de MarginOperationEnabled sea la esperada
 */
export async function validateMarginConfig(
  environment: 'alpha' | 'beta' | 'prod',
  expectedValue: number = 2
): Promise<boolean> {
  const query = 'SELECT MarginOperationEnabled FROM dbo.[Settings.Inventory]';
  
  try {
    const result = await executeQuery<{ MarginOperationEnabled: number }>(environment, query);
    
    if (result.recordset.length === 0) {
      console.error('❌ No se encontró configuración de Margin');
      return false;
    }

    const currentValue = result.recordset[0].MarginOperationEnabled;
    const isValid = currentValue === expectedValue;
    
    if (isValid) {
      console.log(`✅ Margin configurado correctamente: ${currentValue}`);
    } else {
      console.warn(`⚠️  Margin con valor inesperado: ${currentValue} (esperado: ${expectedValue})`);
    }
    
    return isValid;
  } catch (error: any) {
    console.error('❌ Error validando configuración:', error.message);
    return false;
  }
}

/**
 * Helper para limpiar datos de test (POs de prueba)
 * 
 * USAR CON PRECAUCIÓN: Solo en ambientes de testing
 */
export async function cleanupTestPOs(
  environment: 'alpha' | 'beta' | 'prod',
  referencePattern: string = 'Pruebas QA'
): Promise<void> {
  if (environment === 'prod') {
    throw new Error('❌ No se permite cleanup automático en PRODUCCIÓN');
  }

  console.log(`\n🧹 Limpiando POs de prueba (Reference LIKE '${referencePattern}')...`);
  
  // Query de ejemplo - AJUSTAR según estructura real de BD
  const query = `
    -- IMPORTANTE: Validar estructura de tablas antes de usar
    -- DELETE FROM PurchaseOrders 
    -- WHERE Reference LIKE @pattern
    -- AND CreatedDate > DATEADD(day, -7, GETDATE());
    
    SELECT COUNT(*) as TestPOCount
    FROM PurchaseOrders 
    WHERE Reference LIKE @pattern
    AND CreatedDate > DATEADD(day, -7, GETDATE());
  `;

  try {
    const result = await executeQuery(environment, query, { pattern: `%${referencePattern}%` });
    console.log(`ℹ️  POs de prueba encontrados: ${result.recordset[0]?.TestPOCount || 0}`);
    console.log('⚠️  Cleanup deshabilitado - descomentar query DELETE si es necesario');
  } catch (error: any) {
    console.error('❌ Error en cleanup:', error.message);
  }
}

/**
 * Test de conexión a BD (útil para debugging)
 */
export async function testConnection(environment: 'alpha' | 'beta' | 'prod'): Promise<boolean> {
  console.log(`\n🧪 Probando conexión a BD ${environment.toUpperCase()}...`);
  
  try {
    const result = await executeQuery(environment, 'SELECT @@VERSION as Version, GETDATE() as CurrentDate');
    console.log('✅ Conexión exitosa');
    console.log(`   SQL Server: ${result.recordset[0]?.Version?.substring(0, 100)}...`);
    console.log(`   Fecha/Hora: ${result.recordset[0]?.CurrentDate}`);
    return true;
  } catch (error: any) {
    console.error('❌ Conexión fallida:', error.message);
    return false;
  }
}

// Exportar tipos para uso externo
export type { DbConfig };
export { sql };
