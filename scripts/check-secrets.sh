#!/usr/bin/env bash
# Blocks commits that contain real env files or obvious secrets.
# Install once:  git config core.hooksPath .githooks
set -euo pipefail

staged=$(git diff --cached --name-only --diff-filter=ACMR || true)
[ -z "$staged" ] && exit 0

fail=0

# 1) Real env / key files must never be staged
while IFS= read -r f; do
  case "$f" in
    *.env.example|*/.env.example) ;;
    .env|*/.env|.env.*|*/.env.*|*.pem|*.key|*.p12|*.pfx|*.log)
      echo "BLOCKED: '$f' must not be committed."; fail=1 ;;
  esac
done <<< "$staged"

# 2) Scan staged content for secret-looking strings
patterns='(mongodb(\+srv)?://[^:/[:space:]]+:[^@[:space:]<$][^@[:space:]]*@|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(JWT_SECRET|API_SECRET|API_KEY|PASSWORD)[[:space:]]*[=:][[:space:]]*["'"'"']?[A-Za-z0-9/+_-]{16,})'
while IFS= read -r f; do
  case "$f" in *.env.example|*/.env.example|*.md|*.test.js|*/package-lock.json) continue ;; esac
  if git show ":$f" 2>/dev/null | grep -Eq "$patterns"; then
    echo "BLOCKED: possible secret in '$f'. Move it to .env."; fail=1
  fi
done <<< "$staged"

exit $fail
