#!/usr/bin/env bash
# Every hour (api-docs-freshness.timer on the deploy host): are the live docs up, built from what Rails, the
# Python services, the MCP and gen-ui serve now, and did the last publish land? A problem is repaired first
# (publish again); one that survives the repair goes to Slack #errors (alert.py) and repeats until it is fixed.
# A good check pings the Uptime Kuma push check, so the alarm also fires when this timer or its host is dead.
set -euo pipefail
export PATH=/opt/node24/bin:$PATH
cd "$(dirname "$0")/../.."
trap 'echo "stopped on purpose"; exit 0' TERM # not a crash: no alert

published() { # ok, busy or a reason
  gen-deploy status | python3 -c '
import json, sys
t = json.load(sys.stdin)["api-docs"]
phase, last = str(t.get("phase") or "idle"), str(t.get("last_status"))
if not phase.startswith("idle"): print("busy: " + phase)
elif last == "success": print("ok")
else: print("the last publish ended " + last + " at " + str(t.get("last_sha"))[:8])'
}
check() { # sets problem (empty means healthy) and detail (what differs)
  problem=""
  local out
  if ! . scripts/deploy/keys.sh; then problem="the keys the check needs could not be read"; return; fi
  if ! out=$(node scripts/check-live.mjs 2>&1); then
    if grep -q "^exposed: " <<<"$out"; then problem="a private API is public: $(sed -n "s/^exposed: //p" <<<"$out")"; return; fi
    problem="the docs or a source cannot be read: $(tail -n 1 <<<"$out")"; return
  fi
  if [ "$(tail -n 1 <<<"$out")" != current ]; then problem="the docs are out of date ($(grep -m1 "^differs" <<<"$out" || true))"; return; fi
  out=$(published) || { problem="gen-deployd does not answer"; return; }
  case "$out" in ok|busy:*) ;; *) problem=$out ;; esac
}

check
# Publishing again cannot hide a private API that a service lists, so that alert goes out at once.
if [ -n "$problem" ] && [[ $problem != "a private API is public"* ]]; then
  echo "docs problem: $problem; publishing again"
  gen-deploy now api-docs >/dev/null || true
  # A publish takes about 5 minutes. One bad reading never alerts: it has to survive this.
  for _ in $(seq 1 "${REPAIR_CHECKS:-20}"); do
    sleep "${REPAIR_WAIT:-60}"
    check
    [ -z "$problem" ] && break
    # A request made while another publish runs is not queued: once that one is done and the docs are still wrong, ask again.
    case "$(published || true)" in busy:*) ;; *) gen-deploy now api-docs >/dev/null || true ;; esac
  done
fi
if [ -z "$problem" ]; then
  echo "docs current"
  python3 scripts/deploy/alert.py --clear
  curl -fsS -m 10 -o /dev/null "${KUMA_PUSH_URL:?}"
else
  echo "docs FAILED: $problem"
  python3 scripts/deploy/alert.py "$problem"
fi
