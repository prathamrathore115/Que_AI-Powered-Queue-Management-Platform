import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('./ml-service/', import.meta.url));
const python = cwd + (process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python');
const child = spawn(existsSync(python) ? python : 'python', [
  '-m', 'uvicorn', 'app.main:app', '--reload', '--port', '8000',
], { cwd, stdio: 'inherit' });
child.on('exit', code => { process.exitCode = code ?? 1; });
