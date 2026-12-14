# Lockdown Lite

**Five free security checks for apps built with Cursor, Claude Code, Lovable, Bolt, v0 and Replit.**
One file. Zero dependencies. Node 18+. Your code never leaves your machine.

```bash
node lockdown-lite.mjs ./your-app
```

![Lockdown Lite scanning a deliberately vulnerable app: three of five checks fail with file, line and fix](docs/scan-vulnerable-app.png)

*A real run against a deliberately vulnerable demo app (first 19 lines of output). Secrets are masked.*

## What it checks

| ID | Catches | Why it matters |
|---|---|---|
| SC01 | Live secret keys in code (OpenAI, Anthropic, Stripe, AWS, Google, GitHub, private keys, Supabase service role) | Bots scrape public repos and shipped JavaScript for these within minutes. |
| SC02 | Secrets behind `NEXT_PUBLIC_` / `VITE_` / `REACT_APP_` / `EXPO_PUBLIC_` | Everything with that prefix is sent to every visitor's browser. |
| SB01 | Supabase service-role key in client code | It bypasses every Row Level Security policy. |
| SB02 | Supabase tables with no Row Level Security | With RLS off, the public anon key can read and write the whole table. |
| AU01 | Write endpoints that never check who is calling | The demo works; so does anyone with `curl`. |

Each failure prints the file and line, and how to fix it. Exit code `1` means at least one check failed, so it drops straight into CI.

## Quick start

```bash
git clone https://github.com/obieelghreaw6/lockdown-lite.git
cd lockdown-lite

node lockdown-lite.mjs /path/to/your/app            # full output
node lockdown-lite.mjs /path/to/your/app --short    # one line per check
node lockdown-lite.mjs /path/to/your/app --json     # for scripts

npm run demo    # scans a vulnerable example app (5 of 5 fail) and its fixed twin (5 of 5 pass)
npm test        # runs the 10 tests
```

No install step. The keys in `examples/vulnerable-app` are made-up decoys that exist only so the scanner has something to find (the demo and tests restore the decoy Stripe key at run time, so GitHub secret scanning stays quiet).

## Keep your AI tool from doing it again

Copy [`rules/cursor-security-lite.mdc`](rules/cursor-security-lite.mdc) to `.cursor/rules/security.mdc`, or paste its five lines into your `CLAUDE.md`, `AGENTS.md` or Lovable / Bolt project knowledge. Your AI tool then follows them on every request.

[`The-5-Checks-Cheat-Sheet.pdf`](The-5-Checks-Cheat-Sheet.pdf) has the same five checks you can run by hand in a minute each, with the exact commands.

## Why these five

Vibe-coded apps tend to fail in the same few ways. A 2026 study of 200 publicly deployed vibe-coded apps ([Deng, Fan, Meng, *Understanding the (In)Security of Vibe-Coded Applications*, arXiv:2606.23130](https://arxiv.org/abs/2606.23130)) found at least one vulnerability in 91.0% of them. These five are the mistakes that are quickest to check and quickest to fix.

## Honest limits

A scanner finds known patterns. It will miss things, and it can flag something you already handled. It does not run your app and it is not a substitute for a review of your auth and payments. If a key has ever touched a public repo or an AI chat, rotate it.

Lite does **not** check webhook signatures, AI endpoints with no rate limit, SQL / NoSQL / shell injection, eval and XSS, open RLS policies, open Firebase rules, weak JWT and session secrets, admin flags trusted from the browser, CORS and TLS, cookies and security headers, sensitive files in public folders, env files in git, or dependency pinning.

## Want the full version?

Lite runs 5 of the 30 Lockdown checks.

- **[Nakhla Lockdown, $29](https://nakhlastudio.gumroad.com/l/rftkew)**: all 30 checks, a score and grade with a plain verdict, a shareable HTML report, one paste-ready prompt that tells your AI tool exactly how to fix every finding, rules files for Cursor, Claude Code, Copilot, Codex and Lovable / Bolt / v0, 12 audit prompts, a 47-point pre-launch checklist, and a GitHub Action and pre-commit hook.
- **[Site-in-a-Day Kit, $19](https://nakhlastudio.gumroad.com/l/dodybe)**: the playbook, prompts, launch checker and safe contact form for shipping an AI-built business site.
- **[Lockdown Lite on Gumroad](https://nakhlastudio.gumroad.com/l/regnu)**: the same free download, with the cheat sheet, if you prefer a zip.

## Licence

Free to use on your own projects and on projects you build for clients. You may share the unmodified download with others, free of charge, with the licence and upgrade notice intact. You may not sell it, bundle it into a paid product, or remove the licence or upgrade notice. No warranty. Full text in [`LICENSE.txt`](LICENSE.txt).

---

<sub>Nakhla Studio · [nakhlastudio.com](https://nakhlastudio.com)</sub>
