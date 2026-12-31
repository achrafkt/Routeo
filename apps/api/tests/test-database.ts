import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Identifie la base visée, sans tenir compte des identifiants ni du pooler de Neon.
function target(url: string): string {
  const { hostname, port, pathname, searchParams } = new URL(url);
  const host = hostname.replace('-pooler', '');
  return `${host}:${port || '5432'}${pathname}#${searchParams.get('schema') ?? 'public'}`;
}

/** URL de la base de test. Échoue si elle est absente ou identique à la base de développement. */
export function testDatabaseUrl(): string {
  const envFile = fileURLToPath(new URL('../.env', import.meta.url));
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const { DATABASE_URL_TEST: testUrl, DATABASE_URL: devUrl } = process.env;
  if (!testUrl) {
    throw new Error('DATABASE_URL_TEST est requis pour les tests (voir apps/api/.env.example).');
  }
  if (devUrl && devUrl !== testUrl && target(devUrl) === target(testUrl)) {
    throw new Error('DATABASE_URL_TEST vise la base de développement : les tests la videraient.');
  }
  return testUrl;
}
