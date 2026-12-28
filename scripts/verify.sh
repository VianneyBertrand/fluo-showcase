#!/usr/bin/env bash
# Checks Fluo in a real browser. No account, no key, no real answer: the server runs on a throwaway folder.
#
#   bash scripts/verify.sh setup               once, on a new machine or in the cloud
#   bash scripts/verify.sh quick [screen ...]  the screens named (home by default), on a computer and a phone
#   bash scripts/verify.sh full                every screen, every component of Storybook, the journeys, the tests, the build for Cloudflare
#   bash scripts/verify.sh serve               run the app, to look at it (login links are printed here)
#   bash scripts/verify.sh link                after a push: wait for the preview link of the branch, print it
#
# Screens: home words exercise card gaps gap-card learned learn learn-question learn-phrase phrases situation family
#          intention frames frame sounds tests tests-c1 test-set test-end visitor login login-link privacy
# Results go to a temporary folder, printed at the end (or $VERIFY_OUT).
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
MODE="${1:-quick}"
shift || true
ROOMY_MB=6000 # enough memory to run everything at once

fail() {
  echo "✗ $*" >&2
  exit 1
}

if [[ "$MODE" == setup ]]; then
  npm ci --no-audit --no-fund
  # Claude Code in the cloud ships its own Chrome (CHROME_PATH) and blocks this download.
  [[ -n "${CHROME_PATH:-}" ]] || npx playwright install chromium
  echo "✓ Ready: bash scripts/verify.sh quick"
  exit 0
fi
[[ "$MODE" =~ ^(quick|full|serve|link)$ ]] || fail "Unknown mode: $MODE (setup, quick, full, serve or link)"
[[ -d node_modules/playwright ]] || fail "Missing dependencies: bash scripts/verify.sh setup"
node --no-warnings -e 'require("node:sqlite")' 2>/dev/null || fail "Fluo needs Node 22.13 or later (this is $(node -v))."

export VERIFY_OUT="${VERIFY_OUT:-$(mktemp -d "${TMPDIR:-/tmp}/fluo-verify.XXXXXX")}"
export NODE_NO_WARNINGS=1 WRANGLER_SEND_METRICS=false
mkdir -p "$VERIFY_OUT"

# The local server serves the interface once built.
[[ "$MODE" == link ]] || npm run -s build:web >"$VERIFY_OUT/web.log" 2>&1 || fail "The interface does not build: $VERIFY_OUT/web.log"
[[ "$MODE" != serve ]] || npm run -s build:storybook >"$VERIFY_OUT/storybook.log" 2>&1 || fail "Storybook does not build: $VERIFY_OUT/storybook.log"

if [[ "$MODE" == serve ]]; then
  export PORT="${PORT:-4330}" FLUO_LOCAL_DIR="$VERIFY_OUT/data"
  echo "http://localhost:$PORT/?demo is filled, http://localhost:$PORT is empty (stop with Ctrl+C)"
  exec node server.js
fi

if [[ "$MODE" == link ]]; then
  branch=$(git branch --show-current)
  [[ -n "$branch" && "$branch" != main ]] || fail "The link belongs to a branch, not to main."
  [[ -z "$(git status --porcelain)" ]] || fail "Commit and push first: the link shows what is on GitHub."
  [[ "$(git ls-remote origin "refs/heads/$branch" | cut -f1)" == "$(git rev-parse HEAD)" ]] || fail "Push the branch first."
  npm run -s build >/dev/null
  # version.json is a digest of every file of the site: the same one online means this very version is served.
  SITE="https://$(tr 'A-Z' 'a-z' <<<"$branch" | sed 's/[^a-z0-9-]/-/g').previews.fluo.day"
  until curl -fsS -m 20 "$SITE/version.json" 2>"$VERIFY_OUT/link.log" | cmp -s - dist/version.json &&
    curl -fsS -m 20 "$SITE/" 2>>"$VERIFY_OUT/link.log" | cmp -s - dist/index.html; do
    ((SECONDS < 300)) || {
      cat "$VERIFY_OUT/link.log" >&2
      fail "Not online after 5 minutes. Read the Cloudflare check of the commit on GitHub; if the address is refused, it is missing from the allowed domains of this environment."
    }
    sleep 5
  done
  # A preview must never reach the accounts: it says "signed out" to everyone and refuses the rest.
  [[ "$(curl -s -m 20 -o /dev/null -w '%{http_code}' "$SITE/api/progress")" == 503 ]] || fail "This preview answers like the real site: stop, and check \"previews\" in wrangler.jsonc."
  echo "✓ online after ${SECONDS}s: $SITE/?demo (filled) and $SITE (empty, as a visitor)"
  exit 0
fi

ROOMY=false
export VERIFY_WORKERS=2
if [[ -r /proc/meminfo ]] && (($(awk '/MemAvailable/ { print int($2 / 1024) }' /proc/meminfo) >= ROOMY_MB)); then
  ROOMY=true VERIFY_WORKERS=5
fi

check() { # check <name> <command>
  local name=$1 start=$SECONDS
  shift
  if "$@" >"$VERIFY_OUT/$name.log" 2>&1; then
    echo "✓ $name ($((SECONDS - start))s)"
  else
    echo "✗ $name ($((SECONDS - start))s): $VERIFY_OUT/$name.log"
    return 1
  fi
}
FAILED=()
PENDING=()
run() { # at once when there is room, one after the other when there is not
  if $ROOMY; then
    check "$@" &
    PENDING+=("$1:$!")
  else
    check "$@" || FAILED+=("$1")
  fi
}

if [[ "$MODE" == full ]]; then
  run screens node scripts/verify/look.mjs --all
  run journeys node scripts/verify/journeys.mjs
  run tests npm test
  # Builds the site, Storybook and the Worker as Cloudflare would, without sending anything; then opens that Storybook: at the
  # same time, its files would disappear while they are read.
  worker_then_components() {
    npx wrangler deploy --dry-run --outdir "$VERIFY_OUT/worker" && node scripts/verify/stories.mjs
  }
  run worker-components worker_then_components
else
  run screens node scripts/verify/look.mjs "$@"
fi
for job in ${PENDING[@]+"${PENDING[@]}"}; do
  wait "${job#*:}" || FAILED+=("${job%%:*}")
done

echo "Captures and logs: $VERIFY_OUT"
((${#FAILED[@]} == 0)) || {
  for name in "${FAILED[@]}"; do
    grep -E -A3 '^✗|^not ok|Error|ERROR' "$VERIFY_OUT/$name.log" | head -30 >&2 || true
  done
  fail "Failed: ${FAILED[*]}"
}
echo "✓ $MODE check passed in ${SECONDS}s"
