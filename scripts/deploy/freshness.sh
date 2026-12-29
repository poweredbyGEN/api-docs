#!/usr/bin/env bash
# Every 15 minutes (api-docs-freshness.timer on the deploy host): are the live docs built from
# what Rails, the MCP and gen-ui serve now? Current pings the Uptime Kuma push check; stale
# asks gen-deployd to publish. The alarm is the missing ping, so it also fires when this
# timer, the deploy or a source is broken.
set -euo pipefail
export PATH=/opt/node24/bin:$PATH
cd "$(dirname "$0")/../.."
. scripts/deploy/keys.sh
state=$(node scripts/check-live.mjs)
echo "docs $state"
if [ "$state" = current ]; then
  curl -fsS -m 10 -o /dev/null "${KUMA_PUSH_URL:?}"
else
  gen-deploy now api-docs
fi
