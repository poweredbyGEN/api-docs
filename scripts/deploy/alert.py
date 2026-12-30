#!/usr/bin/env python3
"""Tell Slack #errors that the API docs are broken: alert.py "<what is wrong>", or --clear once they are fine.

Uses the shared alert policy and sender on the deploy host. Repeats every 3 hours while the problem lasts.
"""
import glob
import os
import pathlib
import subprocess
import sys

sys.path.insert(0, "/usr/local/bin")
from alert_policy import DECISION_NO_SAFE_FIX, AlertPolicy  # noqa: E402

STATE = pathlib.Path(os.environ.get("DOCS_ALERT_STATE", "/var/lib/api-docs-alert"))
MAV = "<@U08FXS95H24>"
SENDER = os.environ.get("DOCS_ALERT_SENDER", "/usr/local/bin/gen-slack-post")


def last_publish():
    logs = sorted(glob.glob("/var/log/gen-deployd/api-docs/*.log"), key=os.path.getmtime)
    return (logs[-1], "\n".join(pathlib.Path(logs[-1]).read_text(errors="replace").splitlines()[-25:])) if logs else ("none", "")


def main(problem):
    policy = AlertPolicy(STATE, cadence_seconds=3 * 3600 - 300)
    saved = policy.store.state_file
    if problem == "--clear":
        saved.unlink(missing_ok=True)
        return 0
    before = saved.read_text() if saved.exists() else None
    post, reason = policy.should_post("api-docs", policy.fingerprint("api-docs", "live and current"), severity="critical")
    if not post:
        print(f"already in #errors ({reason})")
        return 0
    path, tail = last_publish()
    cause = policy.llm_rca({"service": "GEN public API docs", "problem": problem, "last_publish_log": tail})
    leak = problem.startswith("a private API is public")
    text = "\n".join([
        (f":rotating_light: {MAV} {problem[0].upper()}{problem[1:]}" if leak else f":rotating_light: {MAV} API docs are broken: {problem}")[:300], "",
        *(["*Affected:* anyone can read its name and fields; the service that lists it must hide it",
           "*Fix:* set `include_in_schema=False` on the route, or take the action's name out of the MCP text"] if leak else
          ["*Affected:* everyone reading https://gen.pro/docs/api and https://api.gen.pro/openapi.yaml",
           "*Tried:* published again and checked for 20 minutes; it did not help"]),
        f"*Likely cause:* {cause.removeprefix('llm_rca=')[:900]}",
        f"*Publish log:* `day-box:{path}`",
        "*Try again:* `ssh day-box gen-deploy now api-docs`",
        policy.post_decision(DECISION_NO_SAFE_FIX, "the automatic repair failed; someone has to look"),
        policy.footer("day-box", "api-docs scripts/deploy/freshness.sh", "journalctl -u api-docs-freshness").strip(),
    ])
    sent = subprocess.run([SENDER, "errors"], input=text, text=True, capture_output=True, timeout=60)
    print(f"#errors: {sent.stdout.strip()[:200]} {sent.stderr.strip()[:200]}")
    if sent.returncode:  # not delivered: forget it, so the next run tries again
        saved.unlink(missing_ok=True) if before is None else saved.write_text(before)
    return sent.returncode


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
