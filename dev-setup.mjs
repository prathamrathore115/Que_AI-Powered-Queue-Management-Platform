import { randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';

const file = new URL('./server/.env', import.meta.url);
if (!existsSync(file)) {
  const secrets = ['ACCESS_TOKEN_SECRET', 'REFRESH_TOKEN_SECRET', 'CSRF_SECRET']
    .map(name => name + '=' + randomBytes(48).toString('hex'));
  writeFileSync(file, ['NODE_ENV=development', 'MONGODB_URI=mongodb://127.0.0.1:27017/que', ...secrets, ''].join('\n'),
    { flag: 'wx', mode: 0o600 });
  console.log('Created server/.env for local development');
}
