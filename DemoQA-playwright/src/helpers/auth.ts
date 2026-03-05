import * as dotenv from 'dotenv';
import { getEnvVars } from './config';

// Cargar variables de entorno
dotenv.config();

/**
 * Interface para credenciales de usuario
 */
export interface Credentials {
  email: string;
  password: string;
  baseUrl: string;
}

/**
 * Obtiene las credenciales del ambiente especificado desde variables de entorno
 * 
 * Usa el helper genérico getEnvVars para obtener las variables siguiendo
 * el patrón {ENV}_{VARIABLE} del framework.
 * 
 * @param projectName - Nombre del proyecto/ambiente (alpha, beta, prod)
 * @returns Credenciales del ambiente
 * @throws Error si faltan variables de entorno
 */
export function getCredentials(projectName: string): Credentials {
  const environment = projectName.toLowerCase() as 'alpha' | 'beta' | 'prod';
  
  return getEnvVars(environment, {
    email: 'USER',
    password: 'PASS',
    baseUrl: 'URL'
  }) as unknown as Credentials;
}

/**
 * Valida que todas las variables de entorno necesarias estén configuradas
 * @param projectName - Nombre del proyecto a validar
 * @returns true si todo está configurado correctamente
 */
export function validateEnvironment(projectName: string): boolean {
  try {
    getCredentials(projectName);
    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}
