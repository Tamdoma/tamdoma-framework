# Review A: execute-entry

Base: `d8815709c00bdb0d42c238ba16195219f9d12aff` · Reviewed head: `ac386d87d`

## Evidence

- `check cheap: 0` + `akrogon verify` → `verify leaf 54216a8b5...: green` (receipt, implement end; the three trailer commits after it touch only commit metadata).
- `check execute-branch-live: 0` — declined case: `verify-analytics-apply.js` exit 0 (`gtm-container-import: ok`), import file present, no googleapis URL in any tool input, no `AskUserQuestion`; apply case: `DESIRED_STATE_MISMATCH` in transcript, same clean scans (`fixtures/execute-branch/{declined,apply}/receipt.json`).
- C1 red→green: `check c1-execute-handoff: 1` on base (union demands `desired_state`/`workspace_path`/`container_path`) → 5/5 pass inside cheap on the head.
- Criterion↔test mapping: C1 = contracts test (green post-change); C2/C3 = committed live receipts judged on the fixed runner (`ef86ee34c` ran before the receipts — in-order).
- `resolveRouteEntries` route: `['apply/execute-run']`; `FORBIDDEN_EXECUTE_TARGETS` keeps `api/resolve-target`/`api/fetch-docs`/`output/write-deliverables`/`apply/declined-import` out of the route.
- Report: complete, check lines cited, slow-run record present (in-branch fix ef86ee34c + rerun).

## Findings

### F1 — Fix: `kit/contracts.md:332` still places `apply/declined-import` on the execute route

The Declined GTM Import Matrix row reads: "Written by `scripts/serialize-gtm-import.js` (`apply/declined-import` on the execute route, ...)". The route is now `[apply/execute-run]`; `declined-import` runs inside it. Realistic source: this leaf's own route change made the claim stale (it was true at base). Consequence today: the skill's contract doc tells any reader deriving route membership that `declined-import` is still a route entry — the exact pre-fix union #180 encoded; sibling `declared-type-binding` work that consults this table would carry the wrong owner. Gap: the doc the diff makes stale was not updated (`kit/contracts.md` is the skill's contract doc; SKILL.md, catalog, `When to Use`, blueprints and coverage doc were all updated consistently). Repair: reword to `apply/declined-import` inside `apply/execute-run` on the execute route.

## Verdict

`fix` (F1). Everything else — procedure contract, guard order, seeded fixtures, receipts, trailer citations — is consistent with plan D1–D10 and the brief.
