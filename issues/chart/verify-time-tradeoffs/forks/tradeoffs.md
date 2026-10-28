# Trade-off removal

## Question

Q1. How are merge-verify-time's trade-offs D1 (re-record cost, stale-key red merges), D2 (machine Chrome drift unenforced) and D3 (no total-time slowdown alarm) removed or shrunk without losing the merge-time gains?

### Carries

- issues/chart/merge-verify-time/forks/chain-evidence.md Taken and its correction: machine-level tool versions are provenance only, because enforcing them turns host updates into red merges.
- Emitted contracts chain-evidence-capture, chain-recorded-audit and verify-lane-balance are not edited; this is new intake (shapes.md).

## Findings

- Intake F1-F4.
- Proof 2026-10-28 (A): `CHROME_PATH=/home/ivan/.cache/ms-playwright/chromium-1243/chrome-linux64/chrome ./node_modules/.bin/lighthouse http://127.0.0.1:43217/ --output=json --chrome-flags="--headless=new --no-sandbox"` against a static probe page served from the scratchpad; exit 0 in 9.7 s; report `lighthouseVersion` 12.8.2, user agent HeadlessChrome/153.0.0.0, while system Chrome is 156.0.8078.47. So lighthouse honours `CHROME_PATH` and runs the lockfile-pinned Chromium. Cleanup: server killed, probe files in scratchpad removed. Limits: does not prove blepsis browser choice (not needed: capture only) or the chain capture's own launch path.
- The pinned Chromium revision can be read without spawning from `node_modules/playwright-core/browsers.json`, so replay can enforce it: it changes only with the lockfile, in a leaf that re-records.

## Taken

Operator, 2026-10-28: "yes." to the full option presented:

- D1: per-package-state keys so the capture re-records only the state whose inputs changed (about 2.5 min instead of 7), and a staleness check in `framework:verify:cheap`, the leaf's own 15 s check, so a leaf learns before the merge lane.
- D2: capture runs lighthouse in the Chromium pinned by the installed playwright-core; the manifest records its revision and replay refuses on a different installed revision. Blepsis needs nothing (capture only).
- D3: file one akrogon intake for a merge-verify slowdown alarm (compare each run with the recent normal, flag a large jump, name the leaf), through seed-issue.

Foreclosed: "leaf only" (no alarm, slowdowns stay silent), "no" (keep the trade-offs).
