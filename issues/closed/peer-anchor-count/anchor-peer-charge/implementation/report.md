# Report: anchor-peer-charge

Serial-solo implement run (plan.md names one wave holding one unit; no workers, no sub-briefs). The leaf's tests were committed fail-first during plan.synthesis; this pass committed the product diff and ran the full proof set on the committed head.

## Base and head

- AKROGON_BASE / base: `f6d78babaae90643224328b13a5a95ee9bab769d`
- Reviewed head: `74100030397016249d5cb937e8e6c0f1c4bf9e5e`
- Committed head after check.fix: `3f5aac995d3e688a8ca265435717bb6f222ad3c8`
- Refresh: `git fetch origin` + `git rebase origin/main` — branch already on origin/main tip; no movement.

## Changed files and reasons

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (commit `74100030`): deleted the `peerCapacity` subtractions in `poolLeft`/`brandedLeft`/`partialLeft` — the second peer charge behind #631; kept `peerCapacity.home === 0` in the partial-match home halt; appended the recovery (`change anchor_distribution or the affected set`) to the rank and footer exhaustion halts; rewrote the stale function/inline comments.
- `.claude/skills/arch-plan-satellite-network/anchor-allocation.md` (commit `74100030`): step 2 now says peers' recorded `anchor_summary` subtracts once, placements never charged; partial deficit placeable with any network home site; exhaustion halts name the recovery.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (commit `b84733180`, fail-first with `Test-Change` trailer): four new cases + one rewritten case + one e2e case per plan.md checklist.

## Criterion → proof results (committed head `74100030` unless noted)

- C1 (`#631` shape: branded deficit 1 free, affected rank plans): `the #631 shape: drawn peers leave one branded, and an affected rank site takes it`. Fixture corrected under review-B F1 (commit `f2b3286a1`): five fully drawn peers — `usedSoFar {branded:3, partial_match:2}` against desired `{4,1,1}` — leave branded deficit exactly 1. Red on the pre-fix allocator: `needed {branded:1,naked:1} "reason":"rank sites need branded"` (check `t1-red-deficit1-v2`, exit 1). Green: `t1-green-fixed`, `anchor-criteria-checkfix`, exit 0.
- C2 (exhausted-branded rank halt names the recovery): `peers holding every desired branded halt the affected rank naming anchor_distribution`. Red on base — halt fired without `anchor_distribution` (check `anchor-criteria-red`, exit 1). Green: `anchor-criteria-head`, exit 0.
- C3 (peer-home partial plans; no-home halts): `a partial_match deficit with a peer home but no affected home plans; with no home anywhere it halts`. Red on base via the same double charge (footer halt; check `anchor-criteria-red`) and red under the isolated clause violation (clause deleted with fix applied → `partial_match needs a home site`; check `partial-home-clause-break`, exit 1). Green: `anchor-criteria-head`, exit 0.
- C4 (fresh parity, spent-peers totals, placeable-only, suite green): `spent peers leave the deficit for affected sites` + `anchor mix` cases. Red on base — fixture A produced `[branded,partial_match,naked,branded]` under the double charge (check `anchor-criteria-red`, exit 1). Green: `anchor-criteria-head` exit 0; whole skill suite `bun test --isolate --timeout=30000 ./.claude/skills/arch-plan-satellite-network/test/` → 290 pass / 0 fail, 13 files (check `skill-suite-head`, exit 0; wall ~97s; earlier identical run `skill-suite` on uncommitted identical code also green).
- Design open question (PLAN_DRIFT): `an update replan halts PLAN_DRIFT on a snapshot-covered link-plan whose recorded anchor differs`. Green on base and head documenting unchanged drift semantics (`plan-drift-q1-base` exit 0); deliberate break red — skipping the link-plan drift compare made the replan complete (`plan-drift-q1-break`, exit 1). Head green: `anchor-criteria-head`, exit 0.

## Checks

- `akrogon verify` on head `74100030`: green (fresh-checkout run of the configured `cheap` check: install + guard + `framework:verify:cheap` incl. `skills:typecheck`; receipt printed `verify leaf 74100030...: green`). Wall ~4 min.
- Temporary edits run for condition reds were reverted before commits; discarded by design.
- An early `run-check` with a mis-escaped `-t` filter matched 0 tests (check `anchor-criteria-red` run 1); rerun with the corrected filter — discarded, no recovery needed (the check line printed).

## Notes

- The `checks` command `cheap` does not include this skill's suite; the suite ran separately through `akrogon run-check` (labels above).
- The T1 fixture was adjusted once post-red: the first shape lacked any home site, so the open partial deficit halted on its own rule; the committed fixture adds a peer home and its red was re-verified (`t1-red-reverified`).

## check.fix repair (2026-11-18)

- Finding: review-B F1 — criterion 1's fixture left branded deficit 2 and let five peers draw only two anchors, contradicting the one-anchor-per-site `anchor_summary` contract.
- Repair: `13520255e` corrected `usedSoFar` to fully drawn peers; `f2b3286a1` corrected the split to `{branded:3, partial_match:2}` after the first fix left deficit 0 (desired on 6 sites is `{4,1,1}`). Product code unchanged — the repair diff vs reviewed head `74100030` touches only the test file.
- Evidence: red `t1-red-deficit1-v2` (exit 1, `needed {branded:1,naked:1}`, on the pre-fix tree reached via a temporary revert pair `4c3447f3`/`3f5aac99`); green `t1-green-fixed` and `anchor-criteria-checkfix` (exit 0); suite `skill-suite-checkfix` 290 pass / 0 fail; `akrogon verify` green on `3f5aac99`.
- plan.md's C1 checklist line and proof record updated to the committed fixture.

## Known limitations

- PLAN_DRIFT: a deployed network whose recorded plans carry a double-charged anchor halts `PLAN_DRIFT` on `04-content/link-plan.json` on its first update cycle over the affected site (snapshot-covered sites only; uncovered sites update silently). Recovery is operator-side — the planner keeps drift-locked values (lesson 2026-10-29). Proven on a fixture only; no client network was touched.
- `merge_checks` not run (merge turn owns them).
- No grants, no env, no paid or live operations; no count lines needed. No criteria left unverified.
