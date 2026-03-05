/**
 * Helper genérico para obtener variables de entorno por ambiente
 * 
 * Este helper centraliza la lógica de lectura de variables de entorno
 * siguiendo el patrón {ENV}_{VARIABLE} usado en todo el framework.
 * 
 * Elimina duplicación entre auth.ts y database.ts
 */

/**
 * Obtiene variables de entorno para un ambiente específico
 * 
 * @template T - Tipo del objeto resultante con las variables
 * @param environment - Ambiente objetivo ('alpha' | 'beta' | 'prod')
 * @param requiredVars - Mapa de keys del resultado a nombres de variables (sin prefijo)
 * @returns Objeto con las variables solicitadas
 * @throws Error si alguna variable requerida no está definida
 * 
 * @example
 * ```typescript
 * // Obtener credenciales de autenticación
 * const creds = getEnvVars<{email: string, password: string}>(
 *   'alpha',
 *   { email: 'USER', password: 'PASS' }
 * );
 * // Resultado: { email: process.env.ALPHA_USER, password: process.env.ALPHA_PASS }
 * ```
 * 
 * @example
 * ```typescript
 * // Obtener configuración de base de datos
 * const dbConfig = getEnvVars<{server: string, database: string}>(
 *   'beta',
 *   { server: 'SERVIDOR_BD', database: 'BD' }
 * );
 * // Resultado: { server: process.env.BETA_SERVIDOR_BD, database: process.env.BETA_BD }
 * ```
 */
export function getEnvVars<T extends Record<string, string>>(
  environment: 'alpha' | 'beta' | 'prod',
  requiredVars: Record<keyof T, string>
): T {
  const env = environment.toUpperCase();
  const result: Record<string, string> = {};
  const missing: string[] = [];

  // Iterar sobre las variables requeridas y construir nombres con prefijo
  for (const [key, envVarName] of Object.entries(requiredVars)) {
    const fullVarName = `${env}_${envVarName}`;
    const value = process.env[fullVarName];
    
    if (!value) {
      missing.push(fullVarName);
    } else {
      result[key] = value;
    }
  }

  // Si faltan variables, lanzar error descriptivo
  if (missing.length > 0) {
    throw new Error(
      `❌ Configuración incompleta para ambiente: ${environment}\n` +
      `Faltan las siguientes variables en el archivo .env:\n` +
      `  - ${missing.join('\n  - ')}\n` +
      `\nVerifica que el archivo .env contenga todas las variables requeridas.`
    );
  }

  return result as T;
}

/**
 * Obtiene una variable de entorno opcional por ambiente
 * 
 * @param environment - Ambiente objetivo
 * @param varName - Nombre de la variable (sin prefijo)
 * @param defaultValue - Valor por defecto si la variable no existe
 * @returns Valor de la variable o el valor por defecto
 * 
 * @example
 * ```typescript
 * const timeout = getOptionalEnvVar('alpha', 'TIMEOUT', '30000');
 * // Si ALPHA_TIMEOUT existe, retorna su valor, sino retorna '30000'
 * ```
 */
export function getOptionalEnvVar(
  environment: 'alpha' | 'beta' | 'prod',
  varName: string,
  defaultValue: string
): string {
  const env = environment.toUpperCase();
  const fullVarName = `${env}_${varName}`;
  return process.env[fullVarName] || defaultValue;
}

/**
 * Valida que todas las variables de entorno requeridas existan
 * Sin retornar valores, solo valida
 * 
 * @param environment - Ambiente objetivo
 * @param requiredVarNames - Array de nombres de variables (sin prefijo)
 * @throws Error si alguna variable no está definida
 * 
 * @example
 * ```typescript
 * validateEnvVars('alpha', ['USER', 'PASS', 'URL']);
 * // Si alguna no existe, lanza error
 * ```
 */
export function validateEnvVars(
  environment: 'alpha' | 'beta' | 'prod',
  requiredVarNames: string[]
): void {
  const env = environment.toUpperCase();
  const missing: string[] = [];

  for (const varName of requiredVarNames) {
    const fullVarName = `${env}_${varName}`;
    if (!process.env[fullVarName]) {
      missing.push(fullVarName);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `❌ Variables de entorno faltantes para ${environment}:\n` +
      `  - ${missing.join('\n  - ')}\n` +
      `\nVerifica el archivo .env`
    );
  }
}
