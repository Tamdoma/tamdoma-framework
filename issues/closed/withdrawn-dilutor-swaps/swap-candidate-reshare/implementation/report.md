# Implementation report — swap-candidate-reshare

Mode: delegated (`implement: subagents`), waves [U1] then [U2 ∥ U3], three workers.
Base: `654ed8b6a2` → refreshed `da9092d74c`. Head: `07588e4bf8`.

## Changed files and reasons

- `test/predeploy-dilutor-swap.test.ts`, `test/rebalance-dilutors.test.ts` — criterion tests + stale-expectation rewrites, committed red-first at `0e4f2dd662` (planning pass).
- `scripts/dilutor-opener.ts` — U1: `SwapCandidateIdea.pending`, `collectPendingSwapIdeas`/`PendingSwapPlan`, `singleBlockers`, `coveredCitingSlugs(coveringIds)`, `byIndex` lists, `recordSwapIdeas` `rewrites` opt + `reshared`/`written` receipt, two-stage Dinic for mutable stored-first picks.
- `lib/update-cycle.ts` — `setIdeaCandidates` in-place rewrite (identity return = no-op gate).
- `scripts/dilutor-contract.ts` — `projectedDilutorTally` `omit` set keyed `site\u0000idea_id`.
- `scripts/predeploy-dilutor-swap.ts` — U2: shared `citingPagesFor`, mutable-first selector input under `plan.tally`, fixed-only `pendingBySite`, `mutableIds` coverage, `blocked_by=` halt naming, rewrites to `recordSwapIdeas`, no-op early-return widened.
- `scripts/rebalance-dilutors.ts` — U3: same wiring shape.
- `runbook.md` — one re-share sentence in the `rebalance_dilutors` paragraph.

## Deviations from plan as written

- Interface shapes: `coveredCitingSlugs` kept its existing signature and gained `coveringIds` (idea_id set); `selectSwapCandidates` gained `byIndex` beside `lists`; `setIdeaCandidates` takes (ledger, cycle, site, idea_id, urls) and returns the ledger — all inside the plan's needed-interfaces intent.
- U3 judgment call, recorded in its return: `citingPagesFor` for a slugs-less pending falls back to the site's full `dilutors.json` row set, required by the frozen disjointness fixture (pending `NEW_X` on a `U`-only site must reach `[U, U_PEND]`).

## Repairs during implement

- A1 fix `32cd8d0152`: `passOneMatching` sized `level`/`it` before stage-2 deferred edges added nodes; stage-2 matches were unreachable (worker mismatch M1, reproduced by the `REBALANCE_SAME_CANDIDATES` rewrite test). Regrow inside `bfs`/`block`.
- Test corrections (allowed, cited): `63cda39638`/`2ad2e39258` aged the seeded choice via page-body edit (valid choice made the no-op criterion self-contradictory); `8bb3a69bea`/`32cd8d0152` hashed the parsed body in judged_sources; `256ec9631`/`0910bcc327` expected `[U, NEW_C]` since site-4 carries U (carrier reuse).

## Refresh

- `git fetch origin && git rebase origin/main`: base `654ed8b6a2` → `da9092d74c`; one conflict in `runbook.md` (main added a `verify-network` paragraph; kept both, dropped the stale duplicate rebalance paragraph in `07588e4bf8`).

## Commands run and results

| Command | Commit | Result |
|---|---|---|
| `bun test` 3 changed test files (`check final-tests`) | `07588e4bf8` | 57 pass / 0 fail — `check-final-tests-1794152549310-1443518.log` |
| `akrogon verify` (fresh checkout, all `checks` commands) | `07588e4bf8` | green — `verify leaf 07588e4bf86155cfe2fb5b97f291345b9df6cf13: green` |
| `bun run hooks:typecheck` (worker U2) | worker head | `check typecheck: 0` |
| `bun test predeploy` after U2 pick (`check wave2-predeploy`) | `b0c9d30827`+fix | 24/0 — `check-wave2-predeploy-1794152490659-1406539.log` |
| `bun test rebalance` (`check wave2-rebalance2`) | `71902c0062` | 24/0 — `check-wave2-rebalance2-1794152516721-1422858.log` |

Wall time: `akrogon verify` ≈ 5 min; each `bun test` file run < 1 s; worker waves ≈ 25 min + 16 min.

## Criterion → evidence

- C1 disjoint/cap/nonempty: `a second same-site withdrawal leaves every pending group nonempty, disjoint and inside the cap` + `criterion 3 same-site disjointness` (rebalance) — pass in `final-tests`.
- C2 move-to-remaining-candidate: `a second same-site withdrawal moves the pending idea to its remaining candidate` — pass.
- C3 fixed keeps list + `blocked_by=<site>/<idea_id>`: `a pending idea holding a valid choice keeps its list and choice bytes, and blocks a new idea by name` — pass.
- C4 cross-site give-up keeps guaranteed candidate: `a pending idea on another site gives up its last cap slot...` — pass.
- C5 byte-identical no-op: `an unchanged rerun writes nothing and touches no choice file` + `full pending coverage` fixed arms — pass.
- C6 completed/closed entries untouched + rejected-list rewrite refusal: `completed and closed entries are never rewritten` + `a rewrite proposing a rejected list is refused with REBALANCE_SAME_CANDIDATES` — pass.

## Known limitations / unverified criteria

None. All planned tests green; verify receipt green on the committed head.

## check.fix — 2026-11-08 (head 3158bc1603, base da9092d74c)

B's check.repair repaired F2 (drained-reshared idea suppressing new same-site groups, `f72b557420`) and F3 (equal-list rerun still writing the ledger via `writeJsonAtomic`, `747ff85191`), each with its reproduction test committed first.

A repaired the two handed items:

- F1: restored one-extension-per-idea-per-round over the full takeable pool in `selectSwapCandidates` pass 2 (`3158bc1603`), removing the mutable drain and contested gate. Expectation corrections in the same commit: `criterion 3` second run now `[A,C]`/`[B,D]` (D joins the newer idea's round-2 turn, not the pending's), `moves the pending idea to its remaining candidate` `[B,C]`, the unchanged-rerun final lists `[B,C]`/`[A]`, and T-P4 back to `[M1]`/`[X]` (the joint assignment displaces the stored X to site-2 — the designed give-up outcome the test name states).
- F3 fixture: `criterion 5: full pending coverage` seeds open entries for sites 1-3 so the fixed-pending run is a true no-op under D7's missing-entry write.

Evidence: `check checkfix-all2: 0` — 59/0 across the three planned files including B's F2/F3 reproductions (`check-checkfix-all2-1794153401135-2468069.log`); `akrogon verify` green on `3158bc16035edaaf84f0bbfb0933830b5da39cae`. No refresh needed (branch already at origin/main tip).

## check.fix after red merge — 2026-11-08

Rejected run: `akrogon verify --attempt 302a7199-61af-4064-9bb3-ff9a4bb93f29` (rerun `e8108046-4163-44c0-b502-0fd7bb2b7fb9`, exit 1). Rejected base `737a3c5c43`, head `b9b9fcf422`. Recorded command `bun run framework:verify`; failing unit `test:satellite-network` → `chain-recorded-audit.test.ts` `a one-byte chrome.json change refuses before the audited render` — `CHAIN_TEST_FAILED ... exit null` after the 12 s child bound (timeout kill). Earlier red units (`remote-image`, `sb-hero-first-paint`) passed on the rerun.

Reproducing command (narrowest, on the rejected head in the leaf worktree):

- `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-recorded-audit.test.ts -t 'a one-byte chrome.json change refuses before the audited render'` — `check repro-audit: 0` (1746 ms) and `check repro-audit2: 0` (1759 ms), `check-repro-audit-1794154751596-3932239.log`, `check-repro-audit2-1794154756635-3935826.log`. Green on the rejected head `b9b9fcf422` — no repair needed; the merge-timeout red did not reproduce under the narrow command.

Rerun proof on `b9b9fcf422` (no product change this pass): `check checkfix2-tests: 0` — 59/0 across the three planned files (`check-checkfix2-tests-1794154759906-3939006.log`); `akrogon verify` on the committed head green — `verify leaf b9b9fcf4227f25919b24ddbbf300a72c31426c18: green`. Correction (B re-check): the leaf-scope `verify` receipt covers `framework:verify:cheap` only, not the full suite; the earlier wording overstated it. The narrow green rerun classifies that case as inconsistent; a fresh green full merge receipt remains required. Diagnosis (plausible, unproven): contention inside the merge attempt's parallel check set; the leaf's diff shares no file with that test.

## check.fix after red merge — attempt c441b002, 2026-11-08

Rejected run: `akrogon verify --attempt c441b002-290f-405f-8ef4-ad05082d9d5f` (rerun `6b55114c-93dd-4bde-8fbf-8da938acf8fe`, exit 1). Rejected base `e051323b1f`, head `cbc1a8d3ba`. Recorded command `bun run framework:verify`; failing unit `test:variant-parity` (`bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`) — `fixture fail-fallback-never-runs` got an unexpected `native:scenario:tail/reveal` failure (`opacity end: expected 1, got 0`). The rerun's earlier discard reds cleared on the same unchanged head.

Reproducing command on the rejected head (current worktree):

- `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test` — `check repro-parity: 0` and `check repro-parity2: 0` (`check-repro-parity-1794156233483-1233661.log`, `check-repro-parity2-1794156293045-1280482.log`). The fixture's `native:scenario:tail/reveal` passed and the unit exited 0 twice on `cbc1a8d3ba`. Inconsistent narrow rerun: no product repair; the merge red did not reproduce.

Rerun proof on `cbc1a8d3ba` (no product change this pass): `check checkfix3-tests: 0` — 59/0 across the three planned files (`check-checkfix3-tests-1794156296638-1319347.log`); `akrogon verify` (leaf scope = `framework:verify:cheap`) green — `verify leaf cbc1a8d3ba61ae7c2d192c956dbf83361eff210c: green`. A fresh green full merge receipt is still required; nothing here replaces it.
