#!/usr/bin/env node
// Lockdown Lite: the 5 security checks that catch the most damaging mistakes in AI-built apps.
// Free. Zero dependencies. Node 18+. Your code never leaves your machine.
// Nakhla Studio. The full kit has 30 checks, an HTML report, fix prompts and rules files: https://nakhlastudio.gumroad.com/l/rftkew
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const VERSION = '1.0.0';
export const UPGRADE_URL = 'https://nakhlastudio.gumroad.com/l/rftkew';
const SKIP_DIRS = new Set(['node_modules', '.git', '.next', '.nuxt', '.svelte-kit', 'dist', 'build', 'out', 'coverage', '.venv', 'venv', '__pycache__', 'vendor', '.turbo', '.vercel', '.cache', '.wrangler', 'target']);
const CODE_EXT = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.vue', '.svelte', '.astro', '.py', '.php', '.rb', '.go']);
const CFG_EXT = new Set(['.json', '.toml', '.yaml', '.yml', '.sql', '.html', '.htm', '.env', '.txt', '.sh', '.conf', '.ini']);
const MAX_BYTES = 1024 * 1024;

export const CHECKS = {
  SC01: { title: 'Live secret key in source code', fix: 'Delete the key from the code, rotate it at the provider (assume it is already copied), and load it from an environment variable on the server.' },
  SC02: { title: 'Secret exposed to the browser through a public env prefix', fix: 'Variables starting NEXT_PUBLIC_, VITE_, REACT_APP_ or EXPO_PUBLIC_ are shipped to every visitor. Rename it without the prefix, call the provider from a server route, and rotate the key.' },
  SB01: { title: 'Supabase service-role key in client code', fix: 'The service-role key bypasses all Row Level Security. Use the anon key in the browser, keep the service-role key on the server only, and rotate it.' },
  SB02: { title: 'Table has no Row Level Security', fix: 'Run ALTER TABLE <name> ENABLE ROW LEVEL SECURITY; then add policies for who may read and write each row.' },
  AU01: { title: 'Write endpoint with no sign-in check', fix: 'Check the session or token at the top of the handler and return 401 if missing. Never trust a user id sent in the request body.' },
};
const NOT_CHECKED = ['webhook signatures', 'AI endpoints with no rate limit', 'SQL / NoSQL / shell injection', 'eval and XSS', 'open RLS policies (using true)', 'open Firebase rules', 'weak JWT and session secrets', 'admin flags trusted from the browser', 'CORS and TLS', 'cookies and security headers', 'sensitive files in public folders', 'env files committed to git', 'dependency pinning and source maps'];

const PLACEHOLDER = /(your[_-]?|xxx+|example|placeholder|changeme|change-me|replace|dummy|sample|<[^>]+>|\.\.\.|todo|insert|\*{3,}|fake|test_?key|redacted)/i;
const mask = (s) => (s.length <= 10 ? s.slice(0, 2) + '…' : s.slice(0, 6) + '…' + s.slice(-2));
const isTestPath = (rel) => /(^|\/)(tests?|__tests__|spec|e2e|fixtures?|mocks?|examples?)(\/|$)|\.(test|spec)\.[a-z]+$/.test(rel);
const isExampleEnv = (name) => /\.(example|sample|template|dist)$/.test(name);
const SECRETS = [
  ['OpenAI key', /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/g], ['Anthropic key', /\bsk-ant-[A-Za-z0-9_-]{24,}\b/g],
  ['Stripe live secret', /\b(?:sk|rk)_live_[A-Za-z0-9]{16,}\b/g], ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/g],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/g], ['GitHub token', /\bgh[pousr]_[A-Za-z0-9]{36,}\b/g],
  ['Private key block', /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/g],
  ['Supabase service-role JWT', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g],
];
const jwtRole = (tok) => { try { return JSON.parse(Buffer.from(tok.split('.')[1], 'base64url').toString('utf8')).role || ''; } catch { return ''; } };
const AUTH_WORDS = /(getServerSession|getSession|getUser\b|auth\(\)|currentUser|requireAuth|requireUser|verifyToken|verifyJWT|jwt\.verify|jwtVerify|isAuthenticated|authenticate|authorization|bearer|clerk|supabase\.auth|auth\.getUser|withAuth|protectedProcedure|session\b|x-api-key|passport|lucia|nextauth|better-auth|cookies\(\))/i;

export function walk(root) {
  const files = []; const stack = [root];
  while (stack.length) {
    const dir = stack.pop(); let es = [];
    try { es = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of es) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) stack.push(full); continue; }
      if (!e.isFile()) continue;
      const ext = path.extname(e.name).toLowerCase(); const isEnv = e.name === '.env' || e.name.startsWith('.env.');
      if (/(lock\.json|\.lock|lockb?)$/.test(e.name) || /\.min\.(js|css)$/.test(e.name)) continue;
      if (!(CODE_EXT.has(ext) || CFG_EXT.has(ext) || isEnv)) continue;
      let st; try { st = fs.statSync(full); } catch { continue; } if (st.size > MAX_BYTES) continue;
      let text; try { text = fs.readFileSync(full, 'utf8'); } catch { continue; }
      files.push({ rel: path.relative(root, full).split(path.sep).join('/'), name: e.name, ext, isEnv, text, lines: text.split('\n') });
    }
  }
  return files.sort((a, b) => a.rel.localeCompare(b.rel));
}

export function scanFiles(files) {
  const out = []; const add = (id, f, line, evidence = '') => out.push({ ruleId: id, title: CHECKS[id].title, fix: CHECKS[id].fix, file: f.rel, line, evidence });
  const pkg = files.find((f) => f.rel === 'package.json');
  for (const f of files) {
    const test = isTestPath(f.rel); const exEnv = f.isEnv && isExampleEnv(f.name); const L = f.lines;
    if (!test && !exEnv) for (let i = 0; i < L.length; i++) {
      if (L[i].length > 2000) continue;
      for (const [label, re] of SECRETS) {
        re.lastIndex = 0; let m;
        while ((m = re.exec(L[i]))) {
          const v = m[0]; if (PLACEHOLDER.test(L[i].slice(Math.max(0, m.index - 20), m.index + v.length + 20)) && label !== 'Private key block') continue;
          if (label === 'Supabase service-role JWT') { if (jwtRole(v) !== 'service_role') continue; add('SC01', f, i + 1, 'Supabase service_role JWT ' + mask(v)); if (!f.isEnv && /use client|components\/|src\/(pages|app)\/|public\//.test(f.text.slice(0, 200) + f.rel)) add('SB01', f, i + 1, 'service_role JWT'); continue; }
          add('SC01', f, i + 1, label + ' ' + mask(v));
        }
      }
    }
    const pub = /\b((?:NEXT_PUBLIC|VITE|REACT_APP|EXPO_PUBLIC|PUBLIC|NUXT_PUBLIC|GATSBY)_[A-Z0-9_]*(?:SECRET|SERVICE_ROLE|PRIVATE|OPENAI|ANTHROPIC|STRIPE_SK|WEBHOOK|PASSWORD|DB_URL|DATABASE_URL|ADMIN_KEY|API_SECRET)[A-Z0-9_]*)\b/;
    if (!exEnv) for (let i = 0; i < L.length; i++) { const m = pub.exec(L[i]); if (m && !/PUBLISHABLE|ANON|PUBLIC_KEY/.test(m[1])) add('SC02', f, i + 1, m[1]); }
    if (CODE_EXT.has(f.ext) && !test && !f.isEnv) {
      const client = /^\s*['"]use client['"]/m.test(f.text) || /(^|\/)(components|public|client|islands)\//.test(f.rel) || (/(^|\/)(src\/)?pages\//.test(f.rel) && !/pages\/api\//.test(f.rel));
      if (client) for (let i = 0; i < L.length; i++) if (/service[_-]?role/i.test(L[i]) && !/^\s*(\/\/|\*)/.test(L[i])) { add('SB01', f, i + 1, L[i].trim().slice(0, 80)); break; }
      const api = /(^|\/)(app|src\/app)\/.*route\.(t|j)sx?$/.test(f.rel) || /(^|\/)(pages|src\/pages)\/api\//.test(f.rel) || /(^|\/)(api|server|routes|functions|netlify\/functions|supabase\/functions)\//.test(f.rel);
      if (api && !/(^|\/)(auth|login|logout|signin|signup|register|webhooks?|health|cron|callback|oauth|public)(\/|\.|-)/i.test(f.rel)) {
        const m = /(export\s+(?:async\s+)?function\s+(POST|PUT|PATCH|DELETE)\b|export\s+const\s+(POST|PUT|PATCH|DELETE)\b|\b(?:app|router|server)\.(post|put|patch|delete)\s*\()/.exec(f.text);
        const touches = /(supabase|prisma|db\.|sql|query\(|\.insert|\.update|\.delete|\.upsert|mongoose|firestore|drizzle|knex|openai|anthropic|sendMail|resend|stripe)/i.test(f.text);
        if (m && touches && !AUTH_WORDS.test(f.text)) add('AU01', f, f.text.slice(0, m.index).split('\n').length, m[0].trim().slice(0, 60));
      }
    }
  }
  const sql = files.filter((f) => f.ext === '.sql' && !isTestPath(f.rel));
  const pg = files.some((f) => f.rel.startsWith('supabase/')) || (!!pkg && /supabase/i.test(pkg.text)) || sql.some((f) => /(auth\.uid\(\)|auth\.users|to\s+authenticated|to\s+anon)/i.test(f.text));
  if (sql.length && pg) {
    const all = sql.map((f) => f.text).join('\n'); const on = new Set();
    for (const m of all.matchAll(/alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?(?:"?public"?\.)?"?([a-z0-9_]+)"?\s+enable\s+row\s+level\s+security/gi)) on.add(m[1].toLowerCase());
    for (const f of sql) for (const m of f.text.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(?:"?public"?\.)?"?([a-z0-9_]+)"?/gi)) { const n = m[1].toLowerCase(); if (on.has(n) || /^(schema_migrations|_prisma_migrations|migrations)$/.test(n)) continue; add('SB02', f, f.text.slice(0, m.index).split('\n').length, n); }
  }
  return out;
}

export function scanDir(dir) { const root = path.resolve(dir); const files = walk(root); const findings = scanFiles(files); const failed = new Set(findings.map((f) => f.ruleId)); return { root, fileCount: files.length, findings, failedChecks: Object.keys(CHECKS).filter((k) => failed.has(k)) }; }

const wrap = (t, w = 100, ind = '') => { const out = []; let cur = ''; for (const word of t.split(' ')) { if ((cur + ' ' + word).trim().length > w) { out.push(cur); cur = word; } else cur = (cur + ' ' + word).trim(); } out.push(cur); return out.map((x, i) => (i ? ind : '') + x).join('\n'); };
const C = (on) => ({ r: on ? '\x1b[0m' : '', b: on ? '\x1b[1m' : '', d: on ? '\x1b[2m' : '', red: on ? '\x1b[31m' : '', grn: on ? '\x1b[32m' : '', cyn: on ? '\x1b[36m' : '', org: on ? '\x1b[38;5;202m' : '' });
export function render(res, color = true, short = false) {
  const c = C(color); const L = [c.org + c.b + '◆ LOCKDOWN LITE' + c.r + c.d + '  v' + VERSION + '  ·  5 of 30 checks  ·  ' + res.fileCount + ' files' + c.r, ''];
  for (const k of Object.keys(CHECKS)) {
    const hits = res.findings.filter((f) => f.ruleId === k);
    if (!hits.length) { L.push(c.grn + 'PASS ' + c.r + c.d + k + c.r + '  ' + CHECKS[k].title); continue; }
    L.push(c.red + c.b + 'FAIL ' + c.r + c.d + k + c.r + '  ' + c.b + CHECKS[k].title + c.r + (hits.length > 1 ? c.d + ' ×' + hits.length + c.r : ''));
    if (!short) { for (const h of hits.slice(0, 6)) L.push('        ' + c.cyn + h.file + ':' + h.line + c.r + (h.evidence ? c.d + '  ' + (h.evidence.length > 70 ? h.evidence.slice(0, 69) + '…' : h.evidence) + c.r : '')); if (hits.length > 6) L.push('        ' + c.d + '… and ' + (hits.length - 6) + ' more' + c.r); L.push('        ' + c.d + 'Fix: ' + c.r + wrap(CHECKS[k].fix, 92, '             '), ''); }
  }
  const n = res.failedChecks.length;
  L.push('', c.b + (n ? n + ' of 5 checks failed. Fix these before you share the link.' : 'All 5 checks passed. That is 5 of the 30 checks in the full kit.') + c.r);
  L.push(c.d + wrap('Not checked in Lite: ' + NOT_CHECKED.slice(0, 7).join(', ') + ' and more.', 100, '') + c.r);
  L.push(c.org + 'Full kit: 30 checks, score and grade, HTML report, fix prompts, rules files, CI hook' + c.r, c.org + UPGRADE_URL + c.r);
  return L.join('\n');
}

function main(argv) {
  const args = argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) { console.log('Lockdown Lite v' + VERSION + '\nUsage: node lockdown-lite.mjs [path] [--short] [--json] [--no-color]\n\nFull kit (30 checks, HTML report, fix prompts, rules files): ' + UPGRADE_URL); return 0; }
  const dir = args.find((a) => !a.startsWith('--')) || '.';
  if (!fs.existsSync(dir)) { console.error('Path not found: ' + dir); return 2; }
  const res = scanDir(dir);
  if (args.includes('--json')) console.log(JSON.stringify({ version: VERSION, edition: 'lite', files: res.fileCount, failedChecks: res.failedChecks, findings: res.findings, upgrade: UPGRADE_URL }, null, 2));
  else console.log(render(res, !args.includes('--no-color') && !process.env.NO_COLOR && (process.stdout.isTTY === true || !!process.env.FORCE_COLOR), args.includes('--short')));
  return res.findings.length ? 1 : 0;
}
const isMain = process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
if (isMain) process.exit(main(process.argv));
