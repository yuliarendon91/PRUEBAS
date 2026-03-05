#!/usr/bin/env ts-node

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * SCRIPT: Configuración de Base de Datos para Tests de Landed Cost
 * ═══════════════════════════════════════════════════════════════════════════
 * 
 * 🎯 PROPÓSITO:
 * Configura la base de datos antes de ejecutar tests que requieren Landed Cost,
 * específicamente actualiza MarginOperationEnabled al valor especificado.
 * 
 * 📋 USO:
 * ```bash
 * # Configurar para Alpha con entity ID = 2
 * npx ts-node scripts/config-landed-cost.ts --env=alpha --entity-id=2
 * 
 * # Configurar para Beta con entity ID por defecto (2)
 * npx ts-node scripts/config-landed-cost.ts --env=beta
 * 
 * # Ver ayuda
 * npx ts-node scripts/config-landed-cost.ts --help
 * ```
 * 
 * 🔧 PARÁMETROS:
 * --env        Ambiente objetivo (alpha, beta, prod) [REQUERIDO]
 * --entity-id  Valor de MarginOperationEnabled (default: 2)
 * --help       Mostrar ayuda
 * 
 * ⚙️ VARIABLES DE ENTORNO REQUERIDAS:
 * {ENV}_SERVIDOR_BD - Servidor SQL
 * {ENV}_BD          - Nombre de base de datos
 * {ENV}_USER_BD     - Usuario de BD
 * {ENV}_PASS_BD     - Password de BD
 * 
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { enableMarginPhase1, validateMarginConfig, testConnection } from '../src/helpers/database';
import * as dotenv from 'dotenv';

// Cargar variables de entorno
dotenv.config();

interface CliArgs {
  environment?: 'alpha' | 'beta' | 'prod';
  entityId: number;
  help: boolean;
}

/**
 * Parsea argumentos de línea de comandos
 */
function parseArgs(): CliArgs {
  const args: CliArgs = {
    entityId: 2, // Valor por defecto
    help: false
  };

  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];

    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg.startsWith('--env=')) {
      const env = arg.split('=')[1].toLowerCase();
      if (env === 'alpha' || env === 'beta' || env === 'prod') {
        args.environment = env;
      } else {
        console.error(`❌ Ambiente inválido: ${env}`);
        console.error('   Ambientes válidos: alpha, beta, prod');
        process.exit(1);
      }
    } else if (arg.startsWith('--entity-id=')) {
      const id = parseInt(arg.split('=')[1]);
      if (isNaN(id)) {
        console.error(`❌ Entity ID inválido: ${arg.split('=')[1]}`);
        console.error('   Debe ser un número entero');
        process.exit(1);
      }
      args.entityId = id;
    } else {
      console.error(`❌ Argumento desconocido: ${arg}`);
      process.exit(1);
    }
  }

  return args;
}

/**
 * Muestra ayuda de uso
 */
function showHelp(): void {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║   🛠️  CONFIG LANDED COST - DATABASE SETUP                    ║
╚═══════════════════════════════════════════════════════════════╝

📋 USO:
  npx ts-node scripts/config-landed-cost.ts --env=<ambiente> [--entity-id=<valor>]

🔧 PARÁMETROS:
  --env=<ambiente>       Ambiente objetivo [REQUERIDO]
                         Valores: alpha, beta, prod

  --entity-id=<valor>    Valor de MarginOperationEnabled
                         Default: 2

  --help, -h             Mostrar esta ayuda

📝 EJEMPLOS:
  # Configurar Alpha con entity ID = 2 (default)
  npx ts-node scripts/config-landed-cost.ts --env=alpha

  # Configurar Beta con entity ID específico
  npx ts-node scripts/config-landed-cost.ts --env=beta --entity-id=3

⚙️  VARIABLES DE ENTORNO REQUERIDAS:
  {ENV}_SERVIDOR_BD    Servidor SQL
  {ENV}_BD             Nombre de base de datos
  {ENV}_USER_BD        Usuario de BD
  {ENV}_PASS_BD        Password de BD

  Donde {ENV} = ALPHA, BETA, o PROD

📁 ARCHIVO:
  Las variables deben estar definidas en: .env

═══════════════════════════════════════════════════════════════
`);
}

/**
 * Función principal del script
 */
async function main() {
  const args = parseArgs();

  // Mostrar ayuda si se solicita
  if (args.help) {
    showHelp();
    process.exit(0);
  }

  // Validar que se especificó el ambiente
  if (!args.environment) {
    console.error('❌ Error: Debes especificar el ambiente con --env=<ambiente>\n');
    console.error('Ejecuta con --help para ver ejemplos de uso\n');
    process.exit(1);
  }

  const { environment, entityId } = args;

  console.log('\n╔═══════════════════════════════════════════════════════════════╗');
  console.log('║   🔧 CONFIG LANDED COST - DATABASE SETUP                     ║');
  console.log('╚═══════════════════════════════════════════════════════════════╝\n');
  console.log(`📌 Ambiente:  ${environment.toUpperCase()}`);
  console.log(`📌 Entity ID: ${entityId}`);
  console.log('');

  try {
    // PASO 1: Test de conexión
    console.log('📌 PASO 1/3: Probando conexión a base de datos...\n');
    const connected = await testConnection(environment);
    
    if (!connected) {
      throw new Error(`No se pudo conectar a la BD ${environment}`);
    }
    
    console.log('   ✅ Conexión establecida exitosamente\n');

    // PASO 2: Activar Margin Phase con entity ID especificado
    console.log(`📌 PASO 2/3: Actualizando MarginOperationEnabled = ${entityId}...\n`);
    console.log(`   → Query: UPDATE dbo.[Settings.Inventory] SET MarginOperationEnabled = ${entityId}\n`);
    
    await enableMarginPhase1(environment);
    
    console.log(`   ✅ MarginOperationEnabled actualizado a ${entityId}\n`);

    // PASO 3: Validar configuración
    console.log('📌 PASO 3/3: Validando configuración...\n');
    
    const isValid = await validateMarginConfig(environment, entityId);
    
    if (!isValid) {
      throw new Error(`Validación falló - MarginOperationEnabled != ${entityId}`);
    }
    
    console.log(`   ✅ Configuración validada (MarginOperationEnabled = ${entityId})\n`);

    // Resumen final
    console.log('╔═══════════════════════════════════════════════════════════════╗');
    console.log('║   ✅ SETUP COMPLETADO EXITOSAMENTE                           ║');
    console.log('╚═══════════════════════════════════════════════════════════════╝\n');
    console.log('🎯 Próximo paso: Ejecutar test de Landed Cost\n');
    console.log(`   npx playwright test new-po-product-with-landed-cost.spec.ts --project=${environment}\n`);
    
    process.exit(0);

  } catch (error: any) {
    console.error('\n❌ SETUP FALLÓ\n');
    console.error('═══════════════════════════════════════════════════════════════\n');
    console.error(`Error: ${error.message}\n`);
    
    if (error.message.includes('Configuración incompleta')) {
      console.error('💡 SOLUCIÓN:');
      console.error(`   Verifica que el archivo .env contenga las variables:`);
      console.error(`   - ${environment.toUpperCase()}_SERVIDOR_BD`);
      console.error(`   - ${environment.toUpperCase()}_BD`);
      console.error(`   - ${environment.toUpperCase()}_USER_BD`);
      console.error(`   - ${environment.toUpperCase()}_PASS_BD\n`);
    } else if (error.message.includes('Login failed')) {
      console.error('💡 SOLUCIÓN:');
      console.error('   Verifica las credenciales de base de datos en el archivo .env\n');
    } else if (error.message.includes('connect')) {
      console.error('💡 SOLUCIÓN:');
      console.error('   1. Verifica que el servidor SQL esté accesible');
      console.error('   2. Revisa las reglas de firewall');
      console.error('   3. Confirma que el nombre del servidor sea correcto\n');
    }
    
    console.error('═══════════════════════════════════════════════════════════════\n');
    process.exit(1);
  }
}

// Ejecutar script
main();
