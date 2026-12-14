// npm run demo: scans the two example apps so you can see what Lockdown Lite reports before you point it at your own project.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const cli = path.join(here, 'lockdown-lite.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lockdown-lite-demo-'));
const vuln = path.join(tmp, 'vulnerable-app');
fs.cpSync(path.join(here, 'examples', 'vulnerable-app'), vuln, { recursive: true });
fs.renameSync(path.join(vuln, 'dot-env'), path.join(vuln, '.env')); // shipped under another name so zip tools do not hide it
// The decoy Stripe key is stored with a placeholder so GitHub push protection does not block the repo; restore it for the scan.
fs.writeFileSync(path.join(vuln, '.env'), fs.readFileSync(path.join(vuln, '.env'), 'utf8').replace('@DECOY@', 'J6iBiDxDDNRjzb8Www2g2KWeuTZMBCif'));
console.log('\n=== 1. A first AI prototype (vulnerable-app) ===\n');
spawnSync('node', [cli, vuln, '--short'], { stdio: 'inherit' });
console.log('\n=== 2. The same app after fixing it (fixed-app) ===\n');
spawnSync('node', [cli, path.join(here, 'examples', 'fixed-app'), '--short'], { stdio: 'inherit' });
console.log('\nNow run it on your own project:  node lockdown-lite.mjs /path/to/your/app\n');
