<!-- AI coding config version: 2026-10-06 — sourced from biofool/starter template. Shared settings across all biofool projects; see ~/.codeium/windsurf/memories/shared_template_config.md -->

# CLAUDE.md

## Checkout paths

Sibling checkout references use PROJECTS_ROOT. Set it to the directory
containing the repositories before using the commands below. The default is
the projects directory in your home folder. Bash and Git Bash examples use
$PROJECTS_ROOT. In PowerShell, use $env:PROJECTS_ROOT and Join-Path.

Bash or Git Bash

~~~bash
export PROJECTS_ROOT="${PROJECTS_ROOT:-$HOME/projects}"
git -C "$PROJECTS_ROOT/CloudManagement" status -sb
~~~

PowerShell

~~~powershell
if (-not $env:PROJECTS_ROOT) { $env:PROJECTS_ROOT = Join-Path $HOME 'projects' }
git -C (Join-Path $env:PROJECTS_ROOT 'CloudManagement') status -sb
~~~

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Stack

Plain PHP 7.4+ landing page — no build step, no npm, no framework. Single monolithic CSS file (`assets/css/styles.css`). No JavaScript.

## Deployment

```bash
./sync.sh --remote peec.biz
```

`sync.sh` auto-detects the site name from its directory (`SITE_NAME`) and sets all remote paths accordingly — works for any site in `$PROJECTS_ROOT/<domain>/`. Uses `~/.ssh/quantumaikido_ed25519`.

## Configuration

```bash
cp config.example.php config.php
# Edit config.php with actual values (gitignored)
```

`config.php` returns a PHP array consumed by the referral pages via `require`. It is never source-controlled. The keys are: `intake_email`, `mail_from`, `mail_from_name`, `site_url`, `variant_cookie`, `variant_cookie_ttl`, `maintenance`.

## Architecture

### Request flow

```
referral/index.php (or referral/contact.php)
  → includes/head.php      # session_start, CSRF token generation, HTML <head>
  → includes/variant.php   # sticky A/B cookie assignment
  → (form submitted) → referral/submit.php
      → CSRF validation
      → honeypot check (silent success if triggered)
      → rate limit (1 submission / 60 s per session)
      → nwd_send_mail() via PHP mail()
      → redirect to referral/thank-you.php
  → includes/footer.php
```

### A/B testing (`includes/variant.php`)

`nwd_variant()` returns `'A'` or `'B'` based on a sticky cookie. `nwd_terms()` returns variant-specific word swaps (somatic vs. mind/body language). Variant is set on first visit and held for one year.

### Email (`includes/mail.php`)

- `nwd_send_mail()` — thin wrapper around PHP `mail()` with consistent headers
- `nwd_notify_visit()` — emails intake address on page visit; throttled to once per session. Controlled by `$config['notify_visits']` (default `false`).

### Security controls in `referral/submit.php`

- CSRF token (generated in `head.php`, burned on success)
- Honeypot hidden field (bot hit → silent success, no email sent)
- Session-based rate limit: one real submission per 60 seconds
- `filter_var($email, FILTER_VALIDATE_EMAIL)` on the email field

### Apache config (`.htaccess`)

- Denies direct access to `config.php` and `includes/`
- Enables HTTPS redirect (commented out; uncomment after SSL install)
- Routes unknown paths to `referral/404.php`
- Caches CSS assets for 7 days


## Global conventions (apply to every project)

- **Reply in Simplified Technical English (STE) — unless it hurts
  clarity.** Write chat replies in STE: short sentences, active voice, one
  instruction per sentence, consistent terminology, no unexplained jargon.
  If strict STE would create confusion or ambiguity, drop it and write
  whatever is briefest and clearest. Applies to chat output only — code,
  commit messages, and docs keep their normal style.

