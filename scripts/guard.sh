#!/usr/bin/env bash
# Portfolio guardrails. Runs on every push (GitHub Actions) and locally:
#   bash scripts/guard.sh
# Fails if a secret, an unsafe pattern or a broken script would be published.
set -u
cd "$(dirname "$0")/.."
fail=0
say() { printf '%s\n' "$*"; }
bad() { say "FAIL: $*"; fail=1; }

FILES=$(git ls-files 2>/dev/null || find . -type f -not -path './.git/*' -not -path './_old-react-portfolio/*')

# 1. Secret-looking strings
PATTERNS='AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,}|sk-[A-Za-z0-9_-]{20,}|sk_live_[A-Za-z0-9]{10,}|xox[abpr]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{35}|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJhbGciOi[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}'
hits=$(printf '%s\n' "$FILES" | grep -vE '^scripts/guard\.sh$|\.(png|jpe?g|gif|webp|ico)$' | xargs -r grep -nIE "$PATTERNS" 2>/dev/null)
[ -n "$hits" ] && bad "possible secret committed:
$hits"

# 2. Secret files that should never be tracked
printf '%s\n' "$FILES" | grep -E '(^|/)\.env($|\.)|\.pem$|\.key$|id_rsa|credentials.*\.json$' | grep -v '\.env\.example$' | while read -r f; do bad "secret file tracked: $f"; done

# 3. Page must keep its Content-Security-Policy and stay script-clean
grep -q 'http-equiv="Content-Security-Policy"' index.html || bad "Content-Security-Policy meta tag missing from index.html"
grep -q "script-src 'self'" index.html || bad "CSP must restrict scripts to 'self'"
grep -nE '<script>|<script [^>]*>[^<]+</script>' index.html && bad "inline <script> found (blocked by CSP; move it to a .js file)"
grep -nE '<script[^>]+src="https?://' index.html && bad "third-party script found; scripts must be served from this site"
grep -nE ' on[a-z]+="' index.html && bad "inline event handler found (onclick= etc.)"
grep -n 'target="_blank"' index.html | grep -v 'rel="noopener' && bad 'target="_blank" link without rel="noopener"'

# 4. JavaScript must parse
if command -v node >/dev/null 2>&1; then
  for f in js/*.js; do node --check "$f" || bad "syntax error in $f"; done
fi

# 5. Every local image referenced in data.js must exist
grep -oE 'assets/images/[A-Za-z0-9_./-]+' js/data.js | sort -u | while read -r img; do [ -f "$img" ] || say "FAIL: missing image $img"; done | grep -q FAIL && bad "missing images referenced in js/data.js"

if [ "$fail" -eq 0 ]; then say "guard: all checks passed"; else exit 1; fi
