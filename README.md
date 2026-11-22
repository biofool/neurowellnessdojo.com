# Tinnitus Tone Lab

A free browser tool to find which sounds ease your tinnitus: pitch match, sound explorer,
frequency scan, residual-inhibition test, blind A/B comparison and results log.

Served on two domains from one codebase:

- https://neurowellnessdojo.com — Neuro Wellness Dojo (US)
- https://neuroherodojo.co.nz — Neuro Hero Dojo (Aotearoa New Zealand: NZ English, GP/Healthline guidance, Oceania theme)

Plain PHP + one JS file. No build step. All sound is generated in the browser with the Web Audio API.
Ratings stay in the visitor's localStorage.

```bash
php -S localhost:8000          # http://localhost:8000/?brand=nz for the NZ brand
pytest                          # tests
./sync.sh --remote peec.biz     # deploy
```

See `CLAUDE.md` for layout and brand configuration. The previous referral landing page is archived
at tag `archive/referral-landing-2026-11-23`.
