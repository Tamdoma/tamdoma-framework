# Implementation report: gate-rerun-supersede (slot A, implement)

Mode: subagents, two waves. Base: 63828a52f3 (rebased from 4e5832fe2c at pass start; refresh moved the branch, recorded here). HEAD: d1475ea17a.

## Wave 1

- U2 `hook-state-tracking.ts` (worker sa-1, brief-1): `finalizeDispatch` stamps `completed_at` only when unset or outcome differs. Commit 7831602abb → cherry-picked eb306fca52.
- U3 `batch-lane.ts` (worker sa-2, brief-2): `repair` copies the validated envelope to `<gateid>.<basename>` in the bound receipt dir after `GATE_RECEIPT_UNBOUND`; `manifestRel` in `fitFields`/`emitHandoffs` points at the frozen copy; `batchesAbs` unchanged. Commit 5fb7a233f1 → cherry-picked 895cb24353.

## Wave 2

- U1 `advance-phase.ts` (worker sa-3, brief-3): `boundGateRepairs` extracted verbatim from `checkGateRule`; `repairAcceptedByGateRerun` added and called from `recordSuperseded` after `liveHit`; `isRepairRecord` became a type predicate. Commit c9a8543797 → cherry-picked d1475ea17a.
- One plan refinement recorded in plan.md `## Implementation notes`: live-candidate window is `every` (wholesale), not `some` — required by committed C3c/C3d refusals; the sketch's `.some` would advance a close while a different producer's record sat in the post-close window.

## Criterion → proof mapping (all green on HEAD)

| C | Test | Run |
|---|---|---|
| 1 | failure-path-close: `a clean rerun... after recheck` (advance, no residue_acceptances) | check-lane-tests-...-226184.log |
| 2 | failure-path-close: split + unsplit-envelope closes | same |
| 3 | failure-path-close: 6 refusal cases incl. hard-break message | same |
| 4 | close-attempt-records: completed_at restamp test | same |
| 5 | gate-repairs-adapter: frozen staging + close-store; batch-scripts manifest_path parse; satellite-trial-ledger linksOf | same |
| regression | 9 advance-phase/residue/units files, 252 tests | check-lane-reg-...-263797.log |
| typecheck | `bun run hooks:typecheck` | check-lane-typecheck-...-254797.log |

Run commands (all via `akrogon run-check`): `bun test --timeout=30000 --isolate <files>`; typecheck as printed. Wall time: targeted files ~14-25s each, typecheck ~20s — all seconds size.

## Diff summary

- `advance-phase.ts` +94/-23: `boundGateRepairs` (verbatim extraction), `repairAcceptedByGateRerun`, `isRepairRecord` type predicate, one call in `recordSuperseded`.
- `hook-state-tracking.ts` +3/-1: conditional `completed_at` stamp.
- `batch-lane.ts` +5/-3: frozen copy + `manifestRel` repoint.
- `satellite-trial-ledger.ts` +1/-1: `linksOf` export (test access only, test commit).

## Known limitations / unverified criteria

- Worker's known limitation, kept: repair records opened after the failed record closed are excluded from the post-close window (multi-batch rounds); no dedicated test — inherited from the `every` refinement and acceptable under the committed suite.
- Frozen copies accumulate in receipt dirs (`<gateid>.<basename>`); small JSON, matches existing receipt-dir accumulation.
- No doc updates needed: `parallel.md` documents the `repair` CLI args (unchanged); `manifest_path` semantics of emitted handoffs are not documented anywhere the diff makes stale.
- Full hooks suite run is `akrogon verify`'s job (printed `checks`); pre-existing un-isolated failures on the base are not this leaf's.

## Grant/worker counts

- Worker runs: 3 (U2, U3, U1). No paid-session commands (bun test + tsc only). No credentials needed; `env_names: []`, no `Missing:` lines observed.

## 2026-11-20 check.fix (A)

Handed items: F2 (route/scope test isolation), F3 (second-round frozen-copy preservation). B repaired F1 in check.repair (93f15c1394 test + ebe6b48981 fix, rebased as 272786f3d8/34283e62ef). Rebased branch onto origin/main 5364afd815 at pass open; prior reviewed base 63828a52f3, prior head d1475ea17a, handed-off base 5364afd815, head 34283e62ef.

- F2 `78fdf2abc7`: combined scope/route case split in two; each seeds one wrong-identity record plus a clean correct rerun in the post-close window. Red evidence: `check-f2-route-break-...-847723.log` (route comparison removed → only route case red), `check-f2-scope-break-...-852909.log` (scope comparison removed → only scope case red). Green: `check-f2-split-...-846509.log`, fpc 26/26.
- F3 `ff0f22e047`: frozen-copy test extended — new gate `gate-frozen-2` with `report_dir` bound to the shared receipt dir restages basename `repairs.prod-a.json`; asserts `gate-frozen-2.repairs.prod-a.json` exists, earlier copies byte-equal, new handoff parses to the full validated envelope (group-normalized). Red evidence: `check-f3-break-...-879878.log` (frozen-name gate-id prefix removed → both frozen cases red).

Rerun proofs on HEAD ff0f22e047: below.
- `check-cf-fpc-...-890379.log`: fpc 26/26 green on ff0f22e047.
- `check-cf-gra-...-890812.log`: gra 99/99 green on ff0f22e047.
- `akrogon verify` green on committed head ff0f22e047 (fresh-checkout `checks` receipt).

## 2026-11-20 check.fix round 2 (A)

Handed items from B's re-check: F2 (direct wrong-identity close missing), F3 (per-call snapshot + full-envelope equality). No refresh needed — origin/main unchanged since last fetch (re-verify below).

- F2 `011d995c02`: each scope/route case now closes on its mismatched handoff while latest, then again with a correct rerun in the window. Red: `check-f2-latest-break-...-1085588.log` (latest-record identity bypass → both cases red at the new first assertion). Kept individual discrimination from round 1.
- F3 `26c60fa5b2`: test captures source and frozen bytes per call, byte-compares earlier copies after every later call, writes the C source under a reused basename into a shared `report_dir` receipt, then overwrites both live sources and parses each emitted handoff's complete envelope (blueprint, output_dir, units_per_batch, gate_handoff_id, normalized repairs, operator_dispositions). Red: `check-f3-livepath` (manifest_path → live source), `check-f3-drift` (frozen bytes ≠ validated), `check-f3-overwrite-break` (name uniqueness).

Rerun proofs on HEAD 26c60fa5b2: below.
- `check-cf2-fpc-...-1316676.log`: fpc 26/26 green on 26c60fa5b2.
- `check-cf2-gra-...-1325287.log`: gra 99/99 green on 26c60fa5b2.
- `akrogon verify` green on committed head 26c60fa5b2 (check-cheap-...-1360139.log).

## 2026-11-20 check.fix after merge verify red (A)

Merge attempt `5b9a5451` rejected: `akrogon verify --attempt` ran `bun run framework:verify` red twice on `db057c5fe0`; `known-red` judged fail because base `ba779b2228` holds a whole-green receipt. Routed here as a red merge check. Rebase is already current (B rebased at merge; origin/main tip is `ba779b2228`).

Narrow reproductions on `db057c5fe0`:

- `check-cf3-remote-image-...-116770.log`: `bun run test:remote-image` went red once inside run-check (CONNECT cdn.shopify.com:443 intercepted by the fixture's shared proxy), then passed twice immediately after on direct reruns. The stray CONNECT originates outside the test — proxy traffic from co-resident processes reaches the fixture's fixed port.
- `check-cf3-capture-review-...-164385.log`: `bun test capture-review.test.ts` green in 27s isolated; the merge log timed it out at its 120s bound under parallel load.
- `check-cf3-core-...-261345.log`: `bun run framework:verify:core` rerun on this head went red on exactly three causes, none touched by the diff: `test:variant-review` no-motion failing on "A blepsis browser is already running (open pages: 4)", the same stray `CONNECT cdn.shopify.com` in `test:remote-image`, and `capture-review` over its 120s bound (166s). All leaf-relevant suites (close tests, gate-repairs-adapter, satellite-trial-ledger, batch-scripts) pass.

Causal attribution: a second verify worktree (`/home/ivan/.akrogon/worktrees/framework/verify-c625de8f-*`) with live chrome/blepsis processes was co-resident for both merge attempts and this rerun. `git diff ba779b2228...HEAD` touches only advance-phase.ts, hook-state-tracking.ts, batch-lane.ts, satellite-trial-ledger.ts and their tests — no file under test:remote-image, variant-review/blepsis, or the capture-review fixture. The red is environmental co-tenancy, not a leaf defect; no product or test change follows from it. Failing command and error recorded per the repair path: `bun run framework:verify` → core exit 1 (names above).

## 2026-11-20 check.fix F4 narrow-rerun records (A)

Base `ba779b22280a8f2ddee21e125ed0e0ebac45d049`. Head `db057c5fe075378662578fef75c85769c87a1775`. Rejected merge evidence: `check-verify-1795211712657-2188856.log`, `check-verify-1795212667730-2918647.log` (`akrogon verify --attempt 5b9a5451` → `bun run framework:verify`, exit 1 both runs).

Green narrow receipts on the head:

- `akrogon run-check --name cf4e-remote-image -- bun run test:remote-image` → exit 0, `check-cf4e-remote-image-1795214492955-1293773.log`.
  Correction to the round-3 note: the fixture binds `proxy.listen(0)` (`run.js:54`), so there is no fixed port — my earlier attribution was wrong, withdrawn. The log's trailing `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` is not a failure of this command: `proxy-control.js:35-50` respawns `run.js` with a build-time fetch injected into the fixture page, and that child is designed to be blocked, counted, and exit 1 (`assert.equal(result.status, 1)`), ending with `remote-image proxy control: attempted fetch rejected`. `run-check` publishes stdout then stderr, so the designed-red child's stderr lines sit last. A direct `node .claude/skills/dev-build-astro/test/remote-image/run.js` also printed `all assertions passed`, exit 0.
- `akrogon run-check --name cf3-capture-review -- bun test --timeout=130000 --isolate ./.claude/hooks/tests/capture-review.test.ts` → exit 0, `check-cf3-capture-review-1795212916921-164385.log` (1 pass, 27s; the merge logs timed it out at its 120s bound under full-suite load).
- `akrogon run-check --name cf3-core -- bun run framework:verify:core` → exit 1, `check-cf3-core-1795213981456-261345.log`: real reds are `test:variant-review` no-motion ("A blepsis browser is already running (open pages: 4)", a co-resident browser leak) and `capture-review` at 166s under load; the remote-image FAIL lines are the designed control-child stderr as above.

Diff `ba779b2228...db057c5fe0` touches none of those fixtures' code paths; the red is co-tenant load and the leaked blepsis browser, not a leaf defect. Full merge suite left to the next merge turn per the repair route.
