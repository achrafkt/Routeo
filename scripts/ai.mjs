// Installe ou lance le service IA avec le Python de son venv (Windows, macOS, Linux).
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const isWindows = process.platform === 'win32';
const aiDir = fileURLToPath(new URL('../services/ai/', import.meta.url));
const venvPython = join(aiDir, '.venv', isWindows ? 'Scripts/python.exe' : 'bin/python');

function run(command, args) {
  const { status, error } = spawnSync(command, args, { cwd: aiDir, stdio: 'inherit' });
  if (error) console.error(error.message);
  if (status !== 0) process.exit(status ?? 1);
}

const action = process.argv[2];

if (action === 'setup') {
  if (!existsSync(venvPython)) run(isWindows ? 'python' : 'python3', ['-m', 'venv', '.venv']);
  run(venvPython, ['-m', 'pip', 'install', '-r', 'requirements.txt']);
} else if (action === 'dev') {
  if (!existsSync(venvPython)) {
    console.error("Environnement Python absent. Lancez d'abord : npm run setup:ai");
    process.exit(1);
  }
  const envFile = join(aiDir, '.env');
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const port = process.env.PORT ?? '8000';
  run(venvPython, ['-m', 'uvicorn', 'app.main:app', '--reload', '--port', port]);
} else {
  console.error('Usage : node scripts/ai.mjs <setup|dev>');
  process.exit(1);
}
