# Security

This is a static portfolio: no backend, no database, no forms, no cookies, no analytics.

## Protections in place
- **Content-Security-Policy** (meta tag in `index.html`): scripts only from this site, no plugins, no outside connections, no form posts, `base-uri` locked.
- **Referrer policy** `strict-origin-when-cross-origin`.
- **Clickjacking guard**: the page refuses to run inside another site's frame.
- **Safe links**: every link and image from `js/data.js` is checked; only `https:`, `mailto:`, `#` and local `assets/` are allowed. All text is HTML-escaped before rendering.
- **Content frozen** at load so other code can't rewrite it.
- **Email** is stored in two parts so simple scrapers don't harvest it.
- **External links** open with `rel="noopener"`.
- **Guardrail check** (`scripts/guard.sh`, run by GitHub Actions on every push): blocks committed secrets and key files, inline scripts, third-party scripts, inline event handlers, a missing CSP, JS syntax errors and missing images.
- `.gitignore` blocks `.env`, keys and credential files.

## Limits (GitHub Pages)
GitHub Pages can't send custom HTTP headers, so `X-Frame-Options`, `Permissions-Policy` and HSTS preload can't be set. HTTPS is provided by GitHub; tick **Enforce HTTPS** in the repo's Pages settings.

## Reporting a problem
Email the address in [`/.well-known/security.txt`](.well-known/security.txt). Please don't open a public issue for security problems.
