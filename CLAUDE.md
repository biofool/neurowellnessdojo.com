<!-- AI coding config version: 2026-10-06 — sourced from biofool/starter template. Shared settings across all biofool projects; see ~/.codeium/windsurf/memories/shared_template_config.md -->

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Stack

Neuro Wellness Dojo — neurowellness home (`/`), topic pages (`/tinnitus/`) and apps such as the Tinnitus Tone Lab (`/tinnitus/tinnitus_tonelab`). Plain PHP 8 + one vanilla JS file (Web Audio API). No build step, no npm, no framework.
One codebase serves two domains; the request host picks the brand:

| Host | Brand | Locale |
|---|---|---|
| neurowellnessdojo.com | Neuro Wellness Dojo (slate/violet) | en-US |
| neuroherodojo.co.nz | Neuro Hero Dojo (Oceania: Pacific navy, pounamu, kowhai) | en-NZ |

The former Dr. Clemans referral landing page is archived at tag `archive/referral-landing-2026-11-23`
(branch `archive/referral-landing`). Live server copy: `peecbiz@peec.biz:~/archive/neurowellnessdojo.com-live-2026-11-23.tgz`.

## Layout

```
index.php            Neurowellness home: blurbs + links to topic pages
tinnitus/index.php   Tinnitus topic page (/tinnitus/)
tinnitus/tinnitus_tonelab.php  Tone Lab page, served at /tinnitus/tinnitus_tonelab (.htaccess rewrite)
privacy.php, 404.php
robots.php, sitemap.php   per-host; .htaccess rewrites robots.txt / sitemap.xml to them
includes/brand.php   NWD_BRANDS table, nwd_brand() host lookup, nwd_url(), e()
includes/head.php    <head>, canonical + hreflang, header
includes/footer.php  footer, cross-link to the other region
includes/help.php    "When to get help" card (topic + app pages)
assets/css/styles.css  brand tokens on html[data-brand], tool styles
assets/js/tonelab.js   audio engine + tabs; sound-name overrides come from #tt-brand JSON
```

- Add or change brand text in `includes/brand.php` only.
- New topic: `<topic>/index.php`; new app: `<topic>/<app>.php` plus a clean-URL rewrite in `.htaccess`, and add both to `sitemap.php`.
- `?brand=nz` previews the NZ brand on localhost; production hosts ignore it.
- User data stays in browser localStorage. There are no forms, no email, no config.php.

## Deployment

Both domains share the docroot `public_html/neurowellnessdojo.com/` on peec.biz (cPanel addon domains).

```bash
./sync.sh --remote peec.biz
```

## Tests

`pytest` — starts `php -S`, checks both brands via the Host header, robots/sitemap, and a Playwright smoke test.

## Global conventions (apply to every project)

- **Waiting on a job — never `pgrep -f` / `ps | grep`.** The pattern
  matches the waiting shell itself, so the loop never ends. Use the
  `run_in_background` notification, or wait on a PID (`wait "$pid"`,
  `timeout 1800 tail --pid="$pid" -f /dev/null`), or a done-marker file.
  `pgrep -x <name>` only if a name match is unavoidable. Always a timeout.
- **Reply in Simplified Technical English (STE) — unless it hurts
  clarity.** Write chat replies in STE: short sentences, active voice, one
  instruction per sentence, consistent terminology, no unexplained jargon.
  If strict STE would create confusion or ambiguity, drop it and write
  whatever is briefest and clearest. Applies to chat output only — code,
  commit messages, and docs keep their normal style.

