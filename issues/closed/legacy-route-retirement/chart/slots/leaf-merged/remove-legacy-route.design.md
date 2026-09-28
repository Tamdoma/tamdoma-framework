# Design: remove-legacy-route

## Binding decisions, verbatim

### Legacy route (framework chart legacy-route-retirement, operator 2026-09-28: "1a")
Stop legacy rebuilds after in-flight builds, move old networks to v2 once live-replay passes, then retire the anonymizer and the v1 blueprint. Reason: the bug class disappears with the tools. Foreclosed: repairing the legacy route (B) and freezing without migration (C). Supersedes lock Q12.
Superseded in part by retirement-steps QA-A1 below: old networks are frozen, not moved.

### Retirement steps (operator 2026-09-28)
- QA-A1 ("A1"): the old networks are frozen as deployed. No migration to v2, no move tool, no move checks. They stay live, get no new content or fixes, and can still be shut down. Reason: they do not need changes, and a move costs days plus a new look. Supersedes the "move old networks to v2 once live-replay passes" part of legacy-route Taken 1a. The rest of that Taken stands.
- QB-B1 ("B1"): both old networks (my-aesthetic-doctor-2026-q3, hoboken-nj-aesthetics-2026-q3) are already live. No in-flight legacy build needs the tools.
- Q1: delete the legacy route completely now and remove every instruction that mentions it. Operator: "The old way doesn't have to be even mentioned anymore because they won't know how to do the old work because we will completely overwrite it."
- QC-C1 ("c1"): keep only the legacy piece that decommission stage 1 needs to redeploy a frozen 0.3.0 site without its client link. Everything else of the legacy route is deleted and no instruction mentions it. Reason: a leaving client is handled by the normal shutdown tool. Foreclosed: total wipe with manual Cloudflare shutdown (C2).
- QD-O1 ("o1"): repair decommission stage 1 first, for 0.3.0 and 0.4.0 networks, proven offline with fixture adapters for external effects. The legacy deletion waits for that repair and keeps only what the repair proves it needs. Reason: new networks need a working shutdown anyway, and it makes QC-C1 true. Foreclosed: delete first and repair later (O2), and dropping shutdown for frozen networks (O3).

### Excluded decisions
- #70 (404 residue) and #73 (v2 bootstrap prompt residue) belong to chart renderer-nav-chrome.
- #85 effort items were delivered by effort-evidence-lag through #86.
- The shutdown repair itself belongs to `repair-shutdown-deploy`.

## Standing design

`/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Auth and secrets: not applicable. No credentials.
- No vanity tests: criterion 4 re-runs the real shutdown fixtures. Criterion 5 drives the real entry points. Criterion 3 is a classified search, not a pass/fail on string absence alone.
- Negative and edge cases: v1 selection and force-reset refused as unknown, 0.3.0 mutations refused, shared tools still working for their other callers.
- End to end: criterion 4's fixture run output is the artifact, saved under the OS temp directory with its path in the implementation report.

## Leaf architecture

Owned surfaces: every path named in criteria 1, 2, 5 and 6, the 0.3.0 contract branches in `_shared/libraries/build-record.ts`, `test-audit-satellite-network`, `dev-cf-pages-deploy/subroutines/validation/preflight/index.ts`, `run-network.ts`, `admin-satellite-approve/scripts/resolve-gate.ts` and `write-satellite-publish-cadence`, reduced to what criterion 4 needs, `admin-satellite-republish`, and `.claude/docs` pages that describe the legacy route.

Dependencies: blocked-by `repair-shutdown-deploy`. Its merged shutdown operation, offline proof and checked-in 0.3.0 fixture are the inputs of criteria 4 and 6.

Held disagreement: B asked that negative tests may name removed ids, and C asked that no code knows the v1 name. The merge keeps C's generic unknown-name error (criterion 5) and allows a test to pass a removed name as input to prove refusal (criterion 3).

Exclusions:
- No change to the frozen networks' consumer repos or live sites.
- No v2 behaviour change. v2 tests must pass unchanged.
- Chart and issue history under `issues/` is not edited, including live-replay `design.md:30`.
- The framework updater removes deleted paths from consumers on their next update (`admin-factory-update/scripts/run-factory-update.ts:428-446`). That is the intended effect.
