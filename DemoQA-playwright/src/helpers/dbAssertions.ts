import { executeQuery } from './database';

/**
 * ═══════════════════════════════════════════════════════════════
 * DB ASSERTIONS HELPER
 * ═══════════════════════════════════════════════════════════════
 * Funciones de consulta y aserción sobre la base de datos SQL.
 * Apoya los tests E2E para comparar valores UI vs DB.
 * ═══════════════════════════════════════════════════════════════
 */

export type DbEnv = 'alpha' | 'beta' | 'prod';

export interface DbAssertionResult {
  passed: boolean;
  label: string;
  expected: any;
  actual: any;
  message?: string;
}

export interface DbRowResult {
  passed: boolean;
  row: Record<string, any> | null;
  message?: string;
}

// ─────────────────────────────────────────────────────────────
// CONSULTAS
// ─────────────────────────────────────────────────────────────

/**
 * Ejecuta un query y devuelve el valor de la primera columna de la primera fila.
 * Devuelve null si no hay resultados.
 */
export async function queryDbValue(
  env: DbEnv,
  query: string,
  params?: Record<string, any>
): Promise<any> {
  try {
    const result = await executeQuery(env, query, params);
    if (result.recordset && result.recordset.length > 0) {
      const firstRow = result.recordset[0];
      return Object.values(firstRow)[0] ?? null;
    }
    return null;
  } catch (e: any) {
    console.warn(`⚠️ [DB] queryDbValue error: ${e?.message || e}`);
    return null;
  }
}

/**
 * Ejecuta un query y devuelve el primer registro como objeto.
 * Devuelve null si no hay resultados.
 */
export async function queryDbRow(
  env: DbEnv,
  query: string,
  params?: Record<string, any>
): Promise<Record<string, any> | null> {
  try {
    const result = await executeQuery(env, query, params);
    if (result.recordset && result.recordset.length > 0) {
      return result.recordset[0] as Record<string, any>;
    }
    return null;
  } catch (e: any) {
    console.warn(`⚠️ [DB] queryDbRow error: ${e?.message || e}`);
    return null;
  }
}

/**
 * Ejecuta un query y devuelve todos los registros.
 */
export async function queryDbRows(
  env: DbEnv,
  query: string,
  params?: Record<string, any>
): Promise<Record<string, any>[]> {
  try {
    const result = await executeQuery(env, query, params);
    return (result.recordset as Record<string, any>[]) ?? [];
  } catch (e: any) {
    console.warn(`⚠️ [DB] queryDbRows error: ${e?.message || e}`);
    return [];
  }
}

// ─────────────────────────────────────────────────────────────
// RETRY WRAPPERS (eventual consistency)
// ─────────────────────────────────────────────────────────────

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

/**
 * Reintenta queryDbRow hasta que devuelva una fila (o se agoten los intentos).
 */
export async function retryQueryDbRow(
  env: DbEnv,
  query: string,
  params?: Record<string, any>,
  attempts = 3,
  delayMs = 1000
): Promise<Record<string, any> | null> {
  for (let i = 1; i <= attempts; i++) {
    const row = await queryDbRow(env, query, params);
    if (row) return row;
    if (i < attempts) {
      console.log(`⏳ [DB] Intento ${i}/${attempts} sin resultados. Esperando ${delayMs}ms...`);
      await sleep(delayMs);
    }
  }
  return null;
}

/**
 * Reintenta queryDbValue hasta que devuelva un valor no nulo (o se agoten los intentos).
 */
export async function retryQueryDbValue(
  env: DbEnv,
  query: string,
  params?: Record<string, any>,
  attempts = 3,
  delayMs = 1000
): Promise<any> {
  for (let i = 1; i <= attempts; i++) {
    const val = await queryDbValue(env, query, params);
    if (val !== null && val !== undefined) return val;
    if (i < attempts) {
      console.log(`⏳ [DB] Intento ${i}/${attempts} sin valor. Esperando ${delayMs}ms...`);
      await sleep(delayMs);
    }
  }
  return null;
}

// ─────────────────────────────────────────────────────────────
// ASERCIONES
// ─────────────────────────────────────────────────────────────

/**
 * Compara dos valores string/number como iguales (string strict).
 */
export function assertDbValue(
  actual: string,
  expected: string,
  label: string
): DbAssertionResult {
  const passed = actual === expected;
  const msg = passed
    ? `✅ ${label}: "${actual}" === "${expected}"`
    : `❌ ${label}: "${actual}" !== "${expected}"`;
  console.log(msg);
  return { passed, label, expected, actual, message: msg };
}

/**
 * Compara dos valores numéricos con un margen de tolerancia.
 */
export function assertDbNumericClose(
  actual: number,
  expected: number | string,
  label: string,
  tolerance = 0.001
): DbAssertionResult {
  const numExpected = typeof expected === 'string'
    ? parseFloat(expected.replace(/[^0-9\-\.]/g, ''))
    : expected;
  const passed = Math.abs(actual - numExpected) <= tolerance;
  const msg = passed
    ? `✅ ${label}: ${actual} ≈ ${numExpected} (diff=${Math.abs(actual - numExpected)})`
    : `❌ ${label}: ${actual} ≠ ${numExpected} (diff=${Math.abs(actual - numExpected)}, tolerance=${tolerance})`;
  console.log(msg);
  return { passed, label, expected: numExpected, actual, message: msg };
}

/**
 * Verifica que una fila exista en la DB.
 */
export function assertDbRowExists(
  row: Record<string, any> | null,
  label: string
): DbAssertionResult {
  const passed = row !== null;
  const msg = passed ? `✅ ${label}: fila encontrada` : `❌ ${label}: no se encontró fila`;
  console.log(msg);
  return { passed, label, expected: 'row', actual: row, message: msg };
}

// ─────────────────────────────────────────────────────────────
// RESUMEN
// ─────────────────────────────────────────────────────────────

/**
 * Genera un resumen de todas las aserciones de DB.
 */
export function summarizeDbAssertions(results: DbAssertionResult[]): {
  total: number; passed: number; failed: number; allPassed: boolean; rows: string[];
} {
  const passed = results.filter(r => r.passed).length;
  const failed = results.length - passed;
  const rows = results.map(r =>
    `${r.passed ? '✅' : '❌'} [${r.label}]  expected=${JSON.stringify(r.expected)}  actual=${JSON.stringify(r.actual)}`
  );
  return { total: results.length, passed, failed, allPassed: failed === 0, rows };
}
