#!/usr/bin/env bash
# Publish the API docs. gen-deployd (target api-docs) runs this from its checkout:
#   build from live Rails, MCP and gen-ui -> Cloudflare Pages -> prove it is live
#   on gen.pro/docs/api -> put the api.gen.pro router in step with this commit.
set -euo pipefail
export PATH=/opt/node24/bin:$PATH
. scripts/deploy/keys.sh
export CLOUDFLARE_API_KEY="${GEN_DEPLOYD_CF_GLOBAL_API_KEY:?}" CLOUDFLARE_EMAIL="${GEN_DEPLOYD_CF_ACCOUNT_EMAIL:?}" CLOUDFLARE_ACCOUNT_ID="${GEN_DEPLOYD_CF_ACCOUNT_ID:?}"
SITE=https://gen.pro/docs/api

npm ci --no-audit --no-fund
npm run build
npm test
BUILT=$(node -p 'const c = JSON.parse(require("fs").readFileSync("dist/docs/api/contract.json", "utf8")); [c.version, c.functions, c.theme].join()')

npx --yes wrangler@4 pages deploy ./dist --project-name gen-api-docs --branch main --commit-dirty=true

for attempt in $(seq 1 20); do
  LIVE=$(curl -fsS -m 20 "$SITE/contract.json?t=$(date +%s)" | node -p 'const c = JSON.parse(require("fs").readFileSync(0, "utf8")); [c.version, c.functions, c.theme].join()' 2>/dev/null || true)
  if [ "$LIVE" = "$BUILT" ]; then
    echo "[api-docs] live: $BUILT"
    exec node scripts/deploy/router.mjs
  fi
  sleep 10
done
echo "DOCS_NOT_LIVE built $BUILT, $SITE serves ${LIVE:-nothing}" >&2
exit 1
