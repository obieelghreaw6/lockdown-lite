# Nakhla Lockdown Lite: start here

Five security checks for apps built with Cursor, Claude Code, Lovable, Bolt, v0 or Replit. Free. Runs on your machine; your code is never uploaded. You need Node 18 or newer. Nothing to install.

## 1. Scan (30 seconds)

```bash
node lockdown-lite.mjs /path/to/your/app
node lockdown-lite.mjs /path/to/your/app --short     # one line per check
node lockdown-lite.mjs /path/to/your/app --json      # for scripts
```

Exit code 1 means at least one check failed.

Not sure what it will say? `npm run demo` scans a vulnerable example app and its fixed twin.

## The five checks

| ID | Catches | Why it matters |
|---|---|---|
| SC01 | Live secret keys in code (OpenAI, Anthropic, Stripe, AWS, Google, GitHub, private keys, Supabase service role) | Bots scrape public repos and shipped JavaScript for these within minutes. |
| SC02 | Secrets behind NEXT_PUBLIC_ / VITE_ / REACT_APP_ / EXPO_PUBLIC_ | Everything with that prefix is sent to every visitor's browser. |
| SB01 | Supabase service-role key in client code | It bypasses every Row Level Security policy. |
| SB02 | Supabase tables with no Row Level Security | With RLS off, the public anon key can read and write the whole table. |
| AU01 | Write endpoints that never check who is calling | The demo works; so does anyone with curl. |

Each failure prints the file and line, and how to fix it. Secrets are masked in the output.

## 2. Keep it from happening again

Copy `rules/cursor-security-lite.mdc` to `.cursor/rules/security.mdc`, or paste its five lines into your `CLAUDE.md`, `AGENTS.md` or Lovable / Bolt project knowledge. Your AI tool then follows them on every request.

## 3. Also read

`The-5-Checks-Cheat-Sheet.pdf`: the same five checks you can run by hand in a minute each, with the exact commands.

## What Lite does not check

Lite runs 5 of the 30 Lockdown checks. It does not look at webhook signatures, AI endpoints with no rate limit, SQL and shell injection, eval and XSS, open RLS policies, open Firebase rules, weak JWT and session secrets, admin flags trusted from the browser, CORS and TLS, cookies and security headers, sensitive files in public folders, env files in git, or dependency pinning.

## Want the other 25?

**Nakhla Lockdown** ($29) adds: all 30 checks, a score and grade with a plain verdict, a shareable HTML report, one paste-ready prompt that tells your AI tool exactly how to fix every finding, rules files for Cursor, Claude Code, Copilot, Codex and Lovable / Bolt / v0, 12 audit prompts, a 47-point pre-launch checklist and a GitHub Action and pre-commit hook.

https://nakhlastudio.gumroad.com/l/rftkew

*Honest limit: a scanner finds known patterns. If a key has ever touched a public repo or an AI chat, rotate it.*

Made by Nakhla Studio · nakhlastudio.com
