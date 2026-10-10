# Review A: spawn-deadlines

Base: `279180f213b6dbc46d3f8a6a0244da05ec670098` (origin/main at review)
Head: `0baff8780` — `test(verify): add per-suite --timeout floors and deploy-core dry-run deadline (spawn-deadlines)`

Scope note: the earlier C8 commit (`ac0349c33`) was dropped on rebase — upstream `ffaa233f4` landed a stronger isolated-spec-root fix for the same defect. Reviewed diff is exactly two files, 4 insertions / 4 deletions.

## Diff vs plan

- `package.json` :8 `hooks:selftest` → `bun test --timeout=30000 --isolate ./.claude/hooks/tests` — matches D3 equals form; `--isolate` preserved.
- :48 `test:cf-workers-deploy` → `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/` — matches.
- :194 `test:render-satellite` → `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` — `--parallel=4` preserved.
- `deploy-core.test.ts:1381` — test closing becomes `}, 120_000);` positional deadline, matching the file's existing `15_000`/`300_000` convention.
- Design exclusions held: `test:audit-design-impeccable` (:30) untouched (not in diff), bunfig.toml untouched, no other scripts flagged, no global raise, no retries, no file-level deadline text check.

## Done-criteria

1. **Flags sized from measured runs** — `implementation/measurements.jsonl` records two runs per script on Bun `620b50f6a` (pinned devDependency resolution), per-run `/proc/loadavg` and `/proc/pressure/cpu`, untimed per-test maxima (2.07 s / 0.06 s / 0.93 s under load 17–85) and the floor rule `max(30000, 3×max)` → 30_000. Sizing source recorded as required. Verified: `grep -n 'test --timeout' package.json` = exactly lines 8, 48, 194.
2. **deploy-core two-dry-run test inside sized deadline** — `(pass) [1502.84ms]` on `-t "pinned Wrangler"`; both spawns ran including the expected refusal; halves measured 635+645 ms (`deploy-core-spawns.jsonl`); deadline 120_000 per D6 floor. Suite green under the flag inside the post-rebase `framework:verify` (cfdeploy lane 453 s).
3. **apply-change-routes re-run, child times recorded, none failed** — three legs under the PATH shim on the pinned runtime: 9 children each, 15–59 ms, all rc ∈ {0,1} as expected by the tests; zero timeouts. `apply-change-children-{standalone,load,final}.jsonl`. No test change needed — the "none failed" branch; the record satisfies the criterion verbatim.

## Checks and proofs rerun

- `hooks:parity && contracts:verify` at head: exit 0 (contracts warnings pre-existing at base, unrelated).
- `hooks:selftest` at head under `--timeout=30000`: 3491 pass / 0 fail, 274 s.
- `bun test --timeout=1 --isolate apply-change-routes.test.ts` deliberately killed 10 spawn tests — floor is enforced (report's fail-first equivalent).
- `framework:verify` at head: exit 0, ~15.4 min; verify-evidence2.md records revision, loadavg, pressure per design 5a.
- `test:motion-probe` at head: exit 0 (upstream `4584cf7cb` fixed the prior base-red).

## Findings

None. The diff is minimal, evidence files exist and match the report's claims, and every design exclusion holds. Flag form verified against `bunTestPathArgs` (equals form is required; used). `--timeout` composes correctly with `--isolate` and `--parallel=4` (green runs prove both).

Docs: no documented behavior changed — diff touches two script bodies' flags and one test deadline; no doc page names these command lines' flag sets.

## Verdict

`ready`
