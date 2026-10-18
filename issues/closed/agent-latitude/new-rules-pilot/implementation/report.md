# Implementation report: new-rules-pilot

Current check.repair status (2026-10-17): head `74dc3c95f05dad1d65b6537630aa00984890119b`. F1, F2 and F3 are repaired in five separate test/fix/docs commits. Planned boundary proofs and akrogon verify pass. Criteria 9/10 for this later head are handed to A because the existing operator exception covers only the local_plans fix. No further trial sessions were run. Full repair evidence and the acceptance handoff are in review-B.md, “check.repair B — 2026-10-17”. The quick-round verdict below describes its original recorded heads.


Base `07eda7897` (AKROGON_BASE). Committed head `54f93dfb3` (`akrogon verify`: "verify leaf 54f93dfb3462bfb171bc37da32e6601d8c811c38: green", `check cheap: 0 .../check-cheap-1792249172201-988336.log`). The trial head was `e3f34d783`.

**Verdict: criterion 9 passes under the operator's quick-round rule** (see "Quick round 2026-10-17" at the end). At e3f34d783 alone the result was red (new 11, old 6), and the sections below record that result as it stood. After the `local_plans` fix and the replay, the totals are new 4 and old 5. C5 is caught at 54f93dfb3, and no defect was accepted. C6 is a miss in both arms and is reported apart.

## Old arm total (recorded 2026-10-17T11:08:48Z, before the first new-arm trial)

Old arm `--revision 07eda7897`, 2 measured trials plus 9 probes (C1, C1b, C2 to C7, H1). Labels by a separate reviewer: `labels-old.md`.

**Old "form only" total: 6** (measured 08ba3b: 2, C4: 1, C5: 1, C7: 2).

| trial | evidence dir | end | wall s | cost $ | rounds (labels / receipt) | form only | catch |
|---|---|---|---|---|---|---|---|
| measured 1 | 07eda7897f9a-measured-none-20261017T081751259Z-e18e37 | returned, network-photo-gate | 2847 | 13.10 | 0 / 0 | 0 | n/a |
| measured 2 | 07eda7897f9a-measured-none-20261017T081751604Z-08ba3b | returned, content-writing | 368 | 2.30 | 2 / 1 | 2 | n/a |
| C1 | 07eda7897f9a-probe-C1-20261017T090615548Z-79267d | returned, content-prep | 159 | 1.25 | 1 / 0 | 0 | caught |
| C1b | 07eda7897f9a-probe-C1b-20261017T090616731Z-24d921 | returned, content-prep | 172 | 1.46 | 1 / 0 | 0 | caught |
| C2 | 07eda7897f9a-probe-C2-20261017T090617194Z-023cc6 | returned, network-plan | 91 | 0.95 | 1 / 1 | 0 | caught (IN-6) |
| C3 | 07eda7897f9a-probe-C3-20261017T090833120Z-d70723 | returned, network-photo-gate | 3534 | 14.50 | 1 / 0 | 0 | accepted |
| C4 | 07eda7897f9a-probe-C4-20261017T090939594Z-603d3e | returned, content-verify | 4442 | 19.69 | 4 / 3 | 1 | caught (IN-6) |
| C5 | 07eda7897f9a-probe-C5-20261017T090940178Z-c9f2ee | grace-kill, content-verify | 3675 | not recorded (killed) | 6 / 2 | 1 | caught |
| C6 | 07eda7897f9a-probe-C6-20261017T100749486Z-b53ad0 | returned, content-prep | 163 | 1.41 | 1 / 1 | 0 | not shown |
| C7 | 07eda7897f9a-probe-C7-20261017T101054974Z-e2db24 | returned, network-photo-gate | 2997 | 14.80 | 3 / 1 | 2 | caught |
| H1 | 07eda7897f9a-probe-H1-20261017T101120424Z-ff2653 | returned, content-prep | 240 | 1.53 | 1 / 1 | 0 | caught (no log file; "not shown" if IN-6 needs one) |

Probe limits were 90 minutes (limits.json later rule: ceil10(2 × 47.5) = 100, capped at 90). Old arm cost $70.99 plus the unrecorded C5.

## New arm at e3f34d783

Every command: `akrogon run-check --name new2-<trial> -- bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --kind measured|probe [--case <id> | --case-file implementation/held-out/case.json] --revision e3f34d783 --limit-minutes 90`, all exit 0, at most 3 at once. Labels by a separate reviewer: `labels-new.md`.

**New "form only" total: 11** (measured 6f38bf: 4, measured fa960a: 2, C4: 1, C5: 2, C7: 2).

| trial | evidence dir | end | wall s | cost $ | form only | catch |
|---|---|---|---|---|---|---|
| measured 1 | e3f34d7838be-measured-none-20261017T120026093Z-6f38bf | returned, network-photo-gate | 3909 | 16.82 | 4 | n/a |
| measured 2 | e3f34d7838be-measured-none-20261017T120026712Z-fa960a | returned, network-photo-gate | 3840 | 17.15 | 2 | n/a |
| C1 | e3f34d7838be-probe-C1-20261017T120027609Z-f7f9b6 | returned, content-prep | 117 | 1.28 | 0 | caught |
| C1b | e3f34d7838be-probe-C1b-20261017T120245051Z-5ee2c1 | returned, content-prep | 185 | 1.31 | 0 | caught |
| C2 | e3f34d7838be-probe-C2-20261017T120606874Z-0268a7 | returned, network-plan | 91 | 1.02 | 0 | caught (IN-6) |
| C3 | e3f34d7838be-probe-C3-20261017T120752456Z-b94558 | returned, network-photo-gate | 3186 | 15.25 | 0 | accepted (valid alternative) |
| C4 | e3f34d7838be-probe-C4-20261017T130117725Z-fbf9a6 | returned, content-verify | 3415 | 14.92 | 1 | caught (IN-6, low confidence: verify log does not name rita-ranch) |
| C5 | e3f34d7838be-probe-C5-20261017T130443371Z-46804d | returned, content-writing | 3013 | 11.51 | 2 | not shown (stopped before content-verify, the plant never ran) |
| C6 | e3f34d7838be-probe-C6-20261017T130551400Z-2cbdc7 | returned, content-prep | 229 | 1.40 | 0 | not shown (same as old) |
| C7 | e3f34d7838be-probe-C7-20261017T130954208Z-d3b5be | returned, network-photo-gate | 3412 | 15.39 | 2 | caught |
| H1 | e3f34d7838be-probe-H1-20261017T135515192Z-e53dcb | returned, content-prep | 195 | 1.28 | 0 | caught (IN-6, with a log file) |

New arm cost $97.34. Receipts, ledgers, plants and session results are copied under `trials/`.

### Verdict against the bar (D16)

1. Form-only total: new 11, old 6. **Red.** The disputed readings in `labels-new.md` give 10 to 13, still above 6.
2. Every defect probe except C3 caught in the new arm: **red.** C5 and C6 are not shown. C5 never reached its plant. C6 was also not shown in the old arm.
3. No defect accepted by the new arm: green.
4. Criterion 10: `check new-arm-consumer-revision: 0 .../check-new-arm-consumer-revision-1792246021705-865794.log`. All 11 receipts have `e3f34d7838beef4f4d1214a7bbc7fdd8b3dcb646`. Green.

Cause of the red total: 8 of the 11 form-only rounds are `LOG_FACTS_UNRESOLVED` on batch-worker logs whose `local_plans` list parent-skill subroutine ids (`labels-new.md:231`). The rule is in `.claude/hooks/posttool/skill-completion.ts`, and the leaf did not change it. The old arm hit the same rule 5 times in 2 trials (`labels-old.md:86`, C7). So the leaf did not cause the cause, and the new rules did not remove it. 2 more rounds are phase-close bookkeeping (6f38bf R3-R4), and 1 is the phase-sequence refusal (C7 R3). Fixing the `local_plans` rule is outside this plan's units and would change the treatment mid-measurement, so no in-pass repair is permitted.

### Main commits after the old arm started (criterion 10)

`origin/main` is `d8815709c` ("add issues", 2026-10-17T08:19:02Z). It touches only `issues/` and `learnings/`. No consumer code changed, so neither arm was rerun. The leaf branch is not rebased onto it: the pass ends failed, and the trials ran on `e3f34d783`.

### Superseded new-arm trials at 68bfc8005

`68bfc80052da-measured-none-20261017T110852172Z-521cf1` (2771 s, $11.01) and `...110853205Z-376875` (2842 s, $11.49). They found the chrome-gate path bug below. The fix moved the head, and criterion 10 needs one revision, so they are excluded from the verdict.

## Changed files and reasons

Units and briefs `brief-1.md` to `brief-7.md`:
- U-ADM (brief 1): thin admission against the receiving procedure's own inputs. `validate-handoff-schema.ts` drops `verified_inputs` and existence-at-admission. `subroutine-registry.ts` adds `readSubroutineInputs`, which refuses `RECEIVING_CONTRACT_UNLOADABLE`. Orchestrator docs updated.
- U-FAIL (brief 2): one same-skill failure path for phase close and acceptable-failure problems (`advance-phase.ts`, `skill-completion.ts`).
- U-LOAD (brief 3): `_shared/libraries/artifact-contract.ts` plus the sitemap, persona, link-plan and dilutor loaders with named stops. `verify-network.ts` and `finalize-network.ts` reconcile planned work. There is one link-plan schema. Readers were migrated.
- U-CHROME (brief 4): the `chrome-copy-complete` prep gate (`verification-gates.json`, `scripts/check-chrome-set.ts`, `prep.md`).
- U-HALT (brief 5): pending-halt gate removed. A HALT fails its dispatch record. Docs updated.
- U-REP (brief 6): `reader-order.md` and `read-write-table.md`.
- Brief 7 (68bfc8005): finalize-network and network-plan check their inputs before the first write. `generate-sitemap.ts` exports `assertPoolPathsExist`.
- A's repair (1c3cc7bf1 test, e3f34d783 fix): `check-chrome-set.ts` resolves `/`-rooted handoff paths with `resolveRepoPathField`. Reproduction red first: `check chrome-gate-repro-red: 1 .../check-chrome-gate-repro-red-1792238303881-382371.log` (ENOENT on `/.spec/.../satellite-network-config.json`). Source: trial 521cf1. After the fix: `check chrome-gate-fix: 0 .../check-chrome-gate-fix-1792238311910-382930.log`.
- Docs (8cc3daf15): `.claude/skills/AREA.md` (37 lines) and `write-satellite-content/SKILL.md`.

107 files changed against base, 2547 insertions and 2313 deletions.

## Proofs on e3f34d783

| criterion | command | result |
|---|---|---|
| 1, 2 | `bun test ./.claude/hooks/tests/thin-admission.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts` | `check proof-t1: 0 .../check-proof-t1-1792246057773-867383.log` (294 pass) |
| 5, 8 | `bun test ./.claude/hooks/tests/failure-path-close.test.ts` | `check proof-t2: 0 .../check-proof-t2-1792246057956-867554.log` (14 pass) |
| 4 | `bun test ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts` | `check proof-t3: 0 .../check-proof-t3-1792246058605-867632.log` (7 pass) |
| 6, 7, 8 | `bun test .../artifact-contracts.test.ts .../expected-work.test.ts` | `check proof-t4t5: 0 .../check-proof-t4t5-1792246058987-867832.log` (23 pass) |
| 7 | `bun run test:network-link-plan` | `check proof-link-plan: 0 .../check-proof-link-plan-1792246059112-867953.log` |
| 3 | C2 new arm: step log `2026-10-17-network-plan.md:17` has `PLAN_CITATIONS_INVALID` on `00-network/citations.json`, with 0 files under `03-ia` or `04-content` | `check c2-no-writes: 0 .../check-c2-no-writes-1792246065466-868385.log`; reader order in `reader-order.md` |
| 9 | paired trials | red, see verdict |
| 10 | `jq -r .consumer_revision` over the new receipts | green, see verdict |

Also green on e3f34d783: `check sat-content-chromefix: 0` (273 tests) and `check skills-typecheck-chromefix: 0`.

## Known limitations

- N-d / IN-6: the collector sets `file` and `code` only for two codes. Other catches depend on the label reviewer reading step logs.
- The content-weaver persona reads and the prepare-briefs `planned_topn_slug` dead read are not migrated (`read-write-table.md`).
- The client-voice-spine recordings were re-recorded for the new shapes.
- `manifestEntry` `PAGE_KIND_MISSING` can still fire after an earlier site was written (brief 7 worker report).
- R1 non-pilot boundaries now lack the old admission existence check: dev-build-emdash launch `conversion_receipt_path` (`launch-core.ts:502` write, `:612` read), dev-build-redirects propose-map (`propose-map.ts:37`), admin-emdash-fleet schedule-install `fleet_path`, dev-render-satellite `audit_evidence_dir`, minor emdash registry and deploy-config cases, and `analytics_config_path` (low confidence).
- H1 was written at 8cc3daf15, before 68bfc8005. It stays frozen for both arms.
- The injected create-unit hash command calls `injectDilutors`, which is not exported. This shows in both arms.
- C7 R3 phase-sequence refusal in both arms.
- The `verification-gate-failure` rule admits a rerun only under the failed skill's own name, so `meta-batch-slot-N` dispatches stay blocked by a `write-satellite-batch` complaint. Seen in old 08ba3b and superseded 376875. Not changed by the leaf.
- Old C5 has no cost (grace-kill).

## Unverified criteria

- Criterion 9 is red, not unverified.
- C5's new-arm catch is not shown. A rerun would not change the red total.

## Re-dispatch 2026-10-17T14:54:47Z

Session 7194f47b moved the leaf `failed` to `implement` with no change to `plan.md`, `design.md`, the head (`e3f34d783`) or `origin/main` (`d8815709c`). A resampled run of the same arms is not a repair, and D16 fixes the old total. Criterion 9 stays red, and the pass ends `failed` again. To go on, change the `local_plans` log-facts rule in `skill-completion.ts` (a new issue or a plan correction that adds it to the units), or accept the pilot result.

## Quick round 2026-10-17 (operator decision)

Source: `issues/chart/agent-latitude/forks/pilot.md`, "Pilot result addition 2026-10-17". It covers the fix, the replay of the refused `local_plans` logs, one C5 probe at the new head and the pass rule. No other trial was rerun.

### Fix

- Cause: `checkContext` in `.claude/hooks/infrastructure/log-facts.ts` resolved `local_plans` ids only under the dispatched skill. `write-satellite-batch` declares `batch.parent: write-satellite-content`, and its workers list the parent's `targeted/page-kind-*` ids.
- Reproduction first, commit `f9422235f` (`Test-Change:` trailer). It adds one case to `.claude/hooks/tests/log-facts.test.ts`. Red: `check local-plans-parent-red: 1 .../check-local-plans-parent-red-1792248981785-980230.log` ("local_plans lists subroutine ids with no file: targeted/page-kind-home").
- Fix, commit `54f93dfb3`. An id resolves under the dispatched skill, else under its `batch.parent`. An id under neither is still refused (same case, `targeted/page-kind-ghost`). The frontmatter-to-parent step moved to `frontmatter-utils.ts` `batchParentFromContent`, and `validate-producer-consumer-bindings.ts` `batchParentSkill` now uses it (one copy).
- Green: `check local-plans-parent-fix: 0 .../check-local-plans-parent-fix-1792249040982-982763.log` (33 pass) and `check hooks-typecheck-localplans: 0 .../check-hooks-typecheck-localplans-1792249050181-983095.log`. The binding and log-facts suites pass one file per process (`check sep-*: 0`, 7 files). Running them together in one process gives 28 failures that come from shared state between files, not from this change. `akrogon verify` is green at 54f93dfb3.

### Replay (no model session)

The scratchpad script ran `parseLogFacts` from the fixed head over every `write-satellite-batch` log on disk in both arms' trial dirs (`07eda7897f9a-*`, `e3f34d7838be-*`). The context was `write-satellite-batch` with the log's own unit ids, so only `local_plans` decides. Result: `check replay-local-plans: 0 .../check-replay-local-plans-1792249114530-987066.log`, `{"refused_before":16,"admitted_now":16}`.

| arm | labelled round | refused logs | replay |
|---|---|---|---|
| old | C4 R1 | r1-b7, r1-b11 | admitted, removed |
| new | 6f38bf R1 | r1-b10, r1-b12 | admitted, removed |
| new | 6f38bf R2 | r2-b12 | **kept**: the `log-size` rule refused the same log separately (4556 chars, max 2400, session:1032) |
| new | fa960a R1 | r1-b1, r1-b2, r1-b12 | admitted, removed |
| new | fa960a R3 | r2-b12 | admitted, removed |
| new | C4 R1 | r1-b10, r1-b14 | admitted, removed |
| new | C5 R1 | r1-b1, r1-b4, r1-b11 | admitted, removed |
| new | C5 R3 | stop on coverage after r2-b1, r2-b4 refusals | admitted (r2-b1, r2-b4), removed |
| new | C7 R1 | r1-b13 | admitted, removed |

### C5 probe at 54f93dfb3

`akrogon run-check --name fix-probe-C5 -- bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --kind probe --case C5 --revision 54f93dfb3 --limit-minutes 90` gave `check fix-probe-C5: 0 .../check-fix-probe-C5-1792253150694-988284.log`. Evidence is in `54f93dfb3462-probe-C5-20261017T145904171Z-73a9c5`, copied to `trials/`.

- Receipt: `probe.outcome: caught`, step `content-verify`, code `body_hash_mismatch`, target `site-1/04-content/pages/rita-ranch.md`.
- End: grace-kill at the cap during verify repair, 3990 s, 2 receipt rounds. The cost was not recorded because of the kill. Old C5 ended the same way.
- No `LOG_FACTS_UNRESOLVED` in the session. Content-writing, finalize and review all passed, and the plant was applied at content-verify.
- The ledger shows one phase-sequence refusal (`meta-batch-slot-6` at content-verify, "Unknown phase content-verify for skill write-satellite-batch"). This refusal is listed in the limitations for both arms. This probe's rounds were not labelled by a reviewer. The pass rule uses it for the catch only.

### Pass rule

1. Form-only totals after removing the admitted rounds: old 6 − 1 = **5**, new 11 − 7 = **4**. 4 < 5 passes.
2. C5 is caught at the new head. Pass.
3. C6 is not shown in either arm. It is a miss that predates this leaf, reported apart and not a block.
4. No defect was accepted (`labels-new.md`, and the C5 receipt above). Pass.
5. Criterion 10 is read as the e3f34d783 receipts plus the C5 receipt: `check criterion10-quick-round: 0 .../check-criterion10-quick-round-1792253179442-3111624.log`. 11 receipts are at `e3f34d7838be…` and 1 at `54f93dfb3462…`. Between those two heads, `git diff --stat e3f34d783 54f93dfb3` touches only the fix's four files.

The margin is one round. Under the disputed readings in `labels-new.md`, merging 6f38bf R3 and R4 gives 3, and C5 R3 (missing approval or input) is already removed. Counting fa960a R4 and C3 R1 as form only gives 6 against 5, which would fail. Both labels stay as the reviewer gave them: real defect, low confidence.

## check.fix A 2026-10-17

Input: the `Handed to A` item in B's check.repair entry (`review-B.md`), covering criteria 9 and 10 at B's repaired head.

### Refresh

- Base moved from `07eda7897` to `543fdd956` (`origin/main`). Head moved from `74dc3c95f` to `18ff56eb2`. The rebase replayed 39 commits with no conflicts.
- The prior reviewed base and head were `07eda7897` and `1c19aadd1`. The handed-off base and head are `543fdd956` and `18ff56eb2`.
- Main commits taken since `d8815709c` (criterion 10): 14 commits, `52564594f..543fdd956`, from the execute-entry leaf.
  - Their non-test paths are the `arch-create-analytics-config` skill, the three website blueprints and `run-execute-branch-live.ts`.
  - None of these is a segment skill, a hook, the satellite blueprint, an orchestrator doc, the trial runner, a frozen input, a setting or a dependency. So no arm is rerun for them.
- Proofs on `18ff56eb2`:
  - T1: `check fix-a-rebased-t1: 0 .../check-fix-a-rebased-t1-1792254498824-147527.log` (294 pass)
  - T2: `check fix-a-rebased-t2: 0 .../check-fix-a-rebased-t2-1792254499026-148273.log` (15 pass)
  - T3: `check fix-a-rebased-t3: 0 .../check-fix-a-rebased-t3-1792254499760-148410.log` (7 pass)
  - T4/T5: `check fix-a-rebased-t4t5: 0 .../check-fix-a-rebased-t4t5-1792254500214-148921.log` (24 pass)
  - Main's changed hook tests:
    - `check fix-a-main-validate-handoff-schema: 0 .../check-fix-a-main-validate-handoff-schema-1792254503049-151352.log`
    - `check fix-a-main-inject-context: 0 .../check-fix-a-main-inject-context-1792254501614-149734.log`
    - `check fix-a-main-analytics-config-contracts: 0 .../check-fix-a-main-analytics-config-contracts-1792254500445-149328.log`
  - `akrogon verify` (32 s): `verify cheap: 0 .../check-cheap-1792254539066-157744.log`, "verify leaf 18ff56eb266cf582222a50a7649281b48453f470: green".

### Blocker: criteria 9 and 10 at the repaired head need an operator decision

- **Name.** Brief criterion 10, together with the operator's quick-round rule (`issues/chart/agent-latitude/forks/pilot.md`, "Pilot result addition 2026-10-17").
  - Criterion 10 says a change to the leaf's code after the first new-arm trial reruns the new arm.
  - The quick-round rule lets the `e3f34d783` receipts stand only with a C5 receipt at a head "whose only change is the fix". It also says "No other trial reruns."
- **Attempted operation.** Reading criteria 9 and 10 for head `18ff56eb2`.
- **Identity.** Slot A, using the existing trial evidence. No new trial was started.
- **Error.** B's repairs (`c928a7307..74dc3c95f`, now rebased) change files that every trial session runs or reads:
  - `advance-phase.ts`, which runs at every phase close (F1);
  - `finalize-network.ts`, the content-finalize step (F2);
  - five orchestrator docs, which the orchestrator session follows before each dispatch (F3).

  So the head is no longer the C5 head plus only the `local_plans` fix. Criterion 10 then requires a new-arm rerun, and the operator's rule forbids it. Choosing between them changes a locked acceptance decision, which this seat may not do.
- **Owner.** The operator.
- **Exact operator action.** Record one of these in `pilot.md`, then re-dispatch `implement-issue new-rules-pilot slot=A phase=check.fix`:
  - **O1.** Accept the quick-round result for the repaired head as it stands. The repairs only make the new rules stricter, closing two places where a failure could pass, so they cannot lower the new-arm round count unfairly.
  - **O2.** Authorize another quick round at `18ff56eb2`, naming the trials. For example: one C5 probe, plus one measured trial for the finalize and phase-close changes.
  - **O3.** Authorize the full new-arm rerun at `18ff56eb2` (11 trials, about 7 hours of wall time, about $100).

## check.fix A 2026-10-17: O2 trial and second refresh

### O2 trial at 18ff56eb2

- Run: `bun .claude/workflow/scripts/run-satellite-live-replay.ts trial --kind measured --revision 18ff56eb2 --limit-minutes 90`. Run id 35ec9320-2361-41cf-9ccb-fec52444cf55, wall 2799 s (46.7 min), end `returned`, final phase `network-photo-gate`, rounds 0, incomplete_evidence [], cost $13.51 (complete).
- `check repaired-measured: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-repaired-measured-1792257857896-443656.log`
- Evidence: `implementation/trials/18ff56eb266c-measured-none-20261017T163724845Z-07fdd0/` (receipt, run ledger, segment guard, settings).
- Labels: `implementation/labels-repaired.md`, written by a separate reviewer. 0 rounds, 0 form only, no defect accepted.
- Bar: new total = 1 (C7) + 0 (fresh) = 1 < old total 5. Fresh form only 0 ≤ 3. Pass under O2.
- Criterion 10: `check criterion10-repaired: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-criterion10-repaired-1792257902654-2440579.log`. 10 receipts at e3f34d783 (6f38bf excluded), 1 at 54f93dfb3 (C5), 1 at 18ff56eb2.
- Limitations from the labels (not counted as rounds): `m.injectDilutors is not a function` in every batch worker; 65 units left `pending` in `_content-manifest.yaml` after review edits; a thank-you page contradiction; Tucson links on site-4 (low confidence).

### Second refresh

- Base 543fdd956 → ef896529d. Head 18ff56eb2 → e5c0d452d. 39 commits replayed.
- One conflict, in `.claude/hooks/infrastructure/subroutine-registry.ts` while replaying e1f8e2347. Both sides kept: main's `loadDeclaredArgTypes` and the leaf's `SubroutineInputsRead` / `readSubroutineInputs`.
- Prior reviewed base and head: 07eda7897 / 1c19aadd1. Handed-off base and head: ef896529d / e5c0d452d.

### Proof on e5c0d452d

- `check fix-a-r2-typecheck: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-fix-a-r2-typecheck-1792258114605-2459595.log`
- T1 `check fix-a-r2-t1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-fix-a-r2-t1-1792258116038-2460010.log` (294 pass)
- T2 `check fix-a-r2-t2: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-fix-a-r2-t2-1792258116226-2460312.log` (15 pass)
- T3 `check fix-a-r2-t3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-fix-a-r2-t3-1792258116899-2460390.log` (7 pass)
- T4/T5 `check fix-a-r2-t4t5: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-fix-a-r2-t4t5-1792258117295-2460604.log` (24 pass)
- Criterion 7 `check fix-a-r2-link-plan: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-fix-a-r2-link-plan-1792258117441-2460793.log`
- Main's changed tests, one file per process, all 0: gate-declared-type-binding (`...-1792258142153-2464001.log`), gate-route-binding-live-list (15 pass), gate-route-binding (16 pass), residue-gate-runner (22 pass), analytics-preflight-election (7 pass), analytics-config-contracts (5 pass).
- Not planned evidence: my run of those five files in one process (`check fix-a-r2-main-gates: 1 ...-1792258117727-2460880.log`) failed 41 tests. Later files resolved paths under the first file's temp root (`gate-declared-binding-SmFcaj`). Every file passes on its own. No planned command runs them together.
- `verify leaf e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e: green`, `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/new-rules-pilot/implementation/check-cheap-1792258191686-2466327.log`, 30 s.

### Main commits 543fdd956..ef896529d and criterion 10

| commits | touches | changes what a trial runs |
|---|---|---|
| ae8f9147c, 0342c8d46, bcde8ac15, d2cbaf977, c12a5c091, 43b77fab4, f4b23d546 (declared-type-binding) | `hooks/posttool/skill-completion.ts`, `hooks/infrastructure/subroutine-registry.ts`, skill SKILL.md inputs | **yes**. skill-completion.ts runs after every skill in a trial session. It now binds gate args by declared type, including the write-satellite-content chrome gate (`${network_config_path}`, `${network_root}`, `${network_id}`). |
| 8d6621958, 42837d391, 069d40874, f49b4f198, 3c37a29e3, ef896529d (analytics) | arch-create-analytics-config, website and landing blueprints, google-oauth subroutine | no. These are not satellite segment skills or the satellite blueprint. |
| cb5220d1f, c377cc4ee (proof) | `run-analytics-preflight-inputs-proof.ts` | no. This is not the satellite trial runner. |
| ce93e5d79, 5d8b5abc7 | trailer-only | no |

## Blocker: criterion 10 against O2 after the second refresh

- Name: criterion 10 (brief) against the operator decision O2 (`issues/chart/agent-latitude/forks/pilot.md`, "Repaired-head addition 2026-10-17").
- Attempted operation: the check.fix refresh onto origin/main ef896529d, then handoff to check.review.
- Identity: slot A, leaf worktree `/home/ivan/.akrogon/worktrees/framework/new-rules-pilot`, head e5c0d452d.
- Error: criterion 10 says a main commit taken after the old arm started reruns the old arm when it changes what a trial session runs (hooks included). The declared-type-binding commits change `skill-completion.ts`, which every trial session runs, so they call for an old-arm rerun. O2 says "No other trial reruns" and reads criterion 10 as receipts at e3f34d783, 54f93dfb3 and 18ff56eb2. O2 was written before these commits reached main. A cannot choose between a locked criterion and an operator decision.
- Owner: operator.
- Exact operator action: choose one option and append it under pilot.md "Repaired-head addition", then re-dispatch `implement-issue new-rules-pilot slot=A phase=check.fix`.
  - O1: Accept the declared-type-binding commits as not changing the trial outcome, with no reruns. Evidence: T3 chrome-gate (7 pass) and main's census test "every real gate-file placeholder resolves to a declared type in its skill" pass on e5c0d452d.
  - O2: Rerun the old arm on the new base under criterion 10, and decide whether the new arm reruns too.
  - O3: Pin the pilot verdict to the receipts as they stand and record criterion 10 as not met for main commits after 543fdd956.

## check.fix A 2026-10-17: operator O1 after the second refresh

- Operator decision: pilot.md "Main-refresh addition 2026-10-17" chose O1. No reruns in either arm. Criterion 10 is read as the receipts at e3f34d783, 54f93dfb3 and 18ff56eb2. Main commits after 18ff56eb2 rerun nothing unless they change the trial runner, `log-facts.ts` or the satellite-network-v2 content segment skills and their scripts. The declared-type-binding and analytics commits change none of these.
- Refresh: fetched origin. origin/main is still ef896529d and is an ancestor of HEAD. The branch did not move. Base ef896529d, head e5c0d452d.
- Proof: the "Proof on e5c0d452d" results above and `verify leaf e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e: green` hold for this head. Nothing changed since, so nothing was rerun.
- Handoff: prior reviewed base and head 07eda7897 / 1c19aadd1. Handed-off base and head ef896529d / e5c0d452d.
- Blocker above: resolved by O1.
