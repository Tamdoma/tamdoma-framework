# Plan: leftover-pairs-reach-gate

Derived from `brief.md` and the locked `design.md` (decision 1a plus the 2026-12-02 STATUS correction). No conflict between brief and design found.

## Read-first paths

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — `mergeVarietyFindings`, the blocked-row writers and the collected-halt assembly.
- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — the gate's operator-facing doc; process step 4, `## Network variety` checks 4-6 and `## Halts` all name blocked rows.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `stageReviewNetwork`, `varietyFindingsFixture`/`varietyFindingsFor`, `varietyCycle`, `reviewGateHandoff`, `captureCase` with its `--only` filter.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — the blocked imports, `writeBlockedRows`, the allowance re-check, `savedBlockedRows` in redesign `gate_reasons`, the `prep.blocked` key.
- `.claude/skills/design-satellite-homepage/test/design-prep.test.ts` and `test/repair-regressions.test.ts` — prep fixtures; `run()` captures stdout+stderr.
- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` plus `scripts/lib/state-types.ts`, `scripts/render-risk-register.ts`, `scripts/render-per-site-card.ts`, `data/network-state.schema.json` — the risks[]/warnings[] shape the variety entries must fit (no schema or version change: `risks[]` entries and `warnings[]` strings are free-form).
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` — `reset()`, `handoff()`, `runPerNetwork`/`runDryRun` assertion style; no `--only` support, whole-file runs.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `parseVarietyFindings` (throws `ReviewRecordHalt` on bad input), `varietyFindingsPath`, `VarietyPair` kind/state shape.
- `.claude/skills/_shared/libraries/homepage-design.ts` — `holdsDesignRepairAllowance` semantics.
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `assertReviewedBuilds` and its prerequisites (ledger `phase_log` output_hash, audit payload dist hash, body bindings, fresh passing review entries).
- `.claude/workflow/scripts/record-homepage-chain.ts` (lines 425, 669, 1033) and `.claude/workflow/scripts/run-satellite-live-replay.ts` (line ~1026) — the only `prep.blocked` readers.
- `.claude/workspaces/seo/satellite-network/runbook.md` line 75 — the operator doc row naming the blocked file.
- `.claude/hooks/tests/resolve-gate.test.ts` line 264 ff — the repair-entry gate-refusal evidence for criterion 3.
- `.claude/hooks/tests/phase-advance-decisions.test.ts` line 959 — "decide refuses a gate close when the bound repairs list is non-empty".

## Answers to the design's open questions

`Open for the plan: what prep does when a request names a site that no longer holds the allowance` — D5 below: print one line and emit no unit, with no state file. The line goes to stdout as `design repair ignored for <site>: allowance already spent this walk`; the request file is not consumed (it holds no state and no reader writes blocked state any more), and prep exits 0 exactly as it does today for the blocked-row path.

## Decisions

- D1 — verify merge returns requests only. `mergeVarietyFindings` returns `ReadonlyMap<string, { reasons: string[]; pairs: [string, string][]; spec_path: string }>` (the map itself, no wrapper). Deleted: `BlockedVarietyRow`, `BLOCKED_VARIETY_ROWS_SCHEMA`, the `blocked` map and every `blockSite` branch, `mergeBlockedVarietyRows`, the `design-blocked` envelope loop, the blocked file read/merge/write block, the `blocked rows for <sites>` written line. A `same_design` pair wholly outside the walk's scope or with no holding member now writes nothing anywhere; its rows stay only in `variety-findings.json`. The scope suppression, the halting-group suppression, the fold/pick rules and the holder request behavior are unchanged.
- D2 — `DESIGN_REPAIR_REQUIRED` collection. After the merge, every `designFindings` key absent from the merged requests map (exactly: a spent or non-packaged site whose own failed review carries `kind:'design'` findings — a holder's findings fold into its request by D1) pushes one `{ code: 'DESIGN_REPAIR_REQUIRED', detail }` into `collectedHalts`, detail naming the site, the finding text(s) and the route `write 00-network/homepage-design-request.json with operator_named_sites`. It rises in the same one-halt-after-merge assembly as the other classes: alone it keeps the `DESIGN_REPAIR_REQUIRED` code, combined with another class the code is `REPAIR_REQUIRED` with both classes inside the detail, and no envelope is written either way.
- D3 — design-prep drops the blocked record. Delete the verify imports, `blockedVarietyPath`, `writeBlockedRows` (both call sites), `prep.blocked`, the blocked-row pushes in the allowance re-check, and `savedBlockedRows` with its `gate_reasons` leg. The re-check keeps its other effect (the site emits no unit) and prints D5's line instead. `gate_reasons` is built from `operator_reason` plus live review reasons only. `homepage-design-prep.json` carries no `blocked` key at all.
- D4 — replay readers drop the field. `record-homepage-chain.ts` and `run-satellite-live-replay.ts` delete `blocked` from their `DesignPrep` interfaces and the two length checks in record-homepage-chain; nothing replaces them.
- D5 — prep's ignored-request line. When the allowance re-check refuses a review-request or binding repair, prep prints `design repair ignored for <site>: allowance already spent this walk` once per refused site to stdout, emits no unit and writes no state.
- D6 — STATUS variety entries. `gatherNetworkState` reads `<network_root>/08-review/variety-findings.json` beside the envelope: absent file contributes nothing (no entry, no partial, no banner); a present file that does not parse through `parseVarietyFindings` (including malformed JSON) contributes exactly one `risks[]` entry `{ class: 'variety_findings_unparsable', severity: 'attention' }` and never a `partial_render` entry (the schema's `^site-[1-9][0-9]*$` site_id pattern is why it cannot be a partial); each parsed `same_design: true` lattice row contributes one `risks[]` entry `{ class: 'same_design_pair', severity: 'attention' }` whose label names both site ids and the row's `page_kind` or `state` and whose summary carries all four aspect reasons `composition`/`type`/`colour`/`imagery`, plus one warning string with the same content appended to each member site's `warnings[]`. No renderer edits: `render-risk-register.ts` renders `risks[]` and `render-per-site-card.ts` renders `warnings[]` already. No state-model version bump.
- D7 — docs. `rendered-review-verify.md`: step 4 drops the blocked-rows wording, `## Network variety` check 5 becomes the requests-only merge, check 6 keeps only the `design-repair` entry, the halts section gains `DESIGN_REPAIR_REQUIRED`. `runbook.md` line 75 drops `(site in 00-network/homepage-design-blocked.json)`, keeping the redesign route. No other doc names the tokens (grep-verified 2026-12-02).
- D8 — tests are planner-written and committed before product code. New criterion tests T1a/T1b/T2/T3c plus the rewrites of outdated blocked-pinning cases land in one test commit; units then implement product code only.
- D9 — `rendered-pairs-test.ts` re-proof. The pooled-network proof keeps its advisory assertions and re-reads its verify leg: no design entries at all, empty `repairs` list envelope-written, no `design-review-request.json` on any site; the blocked-file artifacts list drops out of `kept`.
- D10 — scan test. `.claude/hooks/tests/no-design-blocked-surface.test.ts` (a bun test, picked up by `hooks:selftest` and runnable alone) recursively scans `.claude/` and fails when any file outside `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/recordings/` and outside itself contains the literal `homepage-design-blocked` or `design-blocked`.

## Model-choice readings

- The `same_design` verdict and its aspect reasons are the variety reviewer's model choice (standing design). Every test uses hand-written or recorded `variety-findings.json` inputs and checks mechanical behavior only (file absence, envelope contents, halt code, STATUS entries). No test holds an expected value for what the reviewer wrote, and no fresh review run is planned or needed.
- Criterion 2's "lists each ... pair" is mechanical presence of recorded input strings in output HTML, not a model choice. Criterion 5's scan is a function check (text that runs literally).

## Units and waves

Waves are parallel-safe because each unit's owned paths are disjoint, each uses only its own test resources, and no unit consumes another unit's product output. The verify/prep export edge (`mergeBlockedVarietyRows` etc.) is deleted on both sides in the same wave: neither unit's own tests load the other unit's module, so each unit's targeted proofs pass on its own worktree and the merged final state is consistent.

### Wave 1

- U1 — verify gate. Owns:
  - `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (D1, D2)
  - `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` (D7)
  - `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (no edits — planner's test commit carries them; unit only implements)
  - `.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts` (test-side adaptation per D8 planner commit; the unit touches this file only if the planner commit missed an expectation)
  - `.claude/hooks/tests/satellite-review-spine.test.ts` (same: adaptation is planner-side)
  - `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts` (D9 — this file is a proof script with expectations, adapted in the planner commit)
  - Targeted proofs: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only <case>`, `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts`, `bun test --timeout=60000 ./.claude/hooks/tests/satellite-review-spine.test.ts`, `timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`.
- U2 — design-prep lane. Owns:
  - `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (D3, D5)
  - `.claude/workflow/scripts/record-homepage-chain.ts` and `.claude/workflow/scripts/run-satellite-live-replay.ts` (D4)
  - `.claude/workspaces/seo/satellite-network/runbook.md` (D7)
  - `.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, `.claude/skills/design-satellite-homepage/test/repair-regressions.test.ts`, `.claude/skills/dev-render-satellite/test/text-gate.test.ts`, `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` (test-side adaptation per D8 planner commit)
  - Targeted proofs: `bun test --isolate --test-name-pattern <pattern> ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts` (plus the other three files).
  - Note: `record-homepage-chain.ts` and `run-satellite-live-replay.ts` are paid live-replay drivers; they are not run for this leaf (no paid run — standing design). Their change is type-level only, proven by the typecheck lane.
- U3 — status report. Owns:
  - `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` (D6)
  - `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` (test-side adaptation per D8 planner commit)
  - Targeted proof: `bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts` (whole-file; seconds).

Test files land in the planner commit, so wave workers never edit tests except where the planner commit demonstrably missed one — a miss is a mismatch returned to A, per the worker protocol. The scan test T3a/b lives in `.claude/hooks/tests/` (planner commit, product is deletion across U1+U2).

## Done-criteria proofs

### Criterion 1 — leftover pairs pass the gate and approval

- Observation: real boundary is `verifyRenderedReview` on a staged fixture network plus `assertReviewedBuilds` on the same network. State before: two packaged sites in one open update cycle, both `repairs_used: 1` stamped with the open cycle id, a `same_design` pair judged against them (no member holds the allowance; both in scope, so the pair is unserviceable). After: verify returns, `08-review/repairs.json` exists with `repairs: []`, no `00-network/homepage-design-blocked.json` exists, and `assertReviewedBuilds(networkId, ledger, config)` resolves.
- Product failure caught: the #1000 loop — a blocked `design` envelope entry holds the gate forever; the test fails today because the envelope carries two `design-blocked` entries (`SATELLITE_APPROVAL_REPAIRS_PENDING`) and the blocked file is written.
- Test T1a: new `captureCase` in `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`, staged with `stageReviewNetwork` + `varietyCycle`, manifests patched to spent, variety findings rewritten with the same-design pair; the ledger gains `site-render` `phase_log` entries with `output_hash` equal to each site's build-record `dist_tree_hash` before the approval leg.
- Command: `akrogon run-check --name c1-leftover-pairs -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "leftover pair with no holder"`. Size: minutes (staging plus comparison reruns; sibling cases measure in that range). Rerun trigger: any change to `verify-rendered-review.ts`, `resolve-gate.ts` or the satellite review records — the test is offline and deterministic, no paid or model stage; the rerun trigger for model-facing inputs does not apply since inputs are hand-written fixtures.
- Conditions checked: (a) verify succeeds — red naturally today (envelope not empty); (b) no blocked file — red naturally (file written today); (c) approval passes — red naturally (`SATELLITE_APPROVAL_REPAIRS_PENDING`). D1 is the decision whose violation (writing rows/entries for no-holder pairs) is exactly the current behavior, so the natural red is the violation; no temporary edit needed. The out-of-scope pair arm shares the no-write outcome and is pinned by the rewritten merge test in `all-kind-review.test.ts` (outside-only pair → no request); its red is natural today because a request-fold/rows exist.

### Criterion 2 — STATUS lists same_design pairs

- Observation: real boundary is `runPerNetwork`/`runDryRun` on the status fixture network. Before: `08-review/variety-findings.json` staged with one `same_design` row; after: the rendered HTML contains both site ids, the row's kind/state, and all four aspect reason strings; the risk register carries the entry; both member sites' cards carry the warning. A network with no such pair renders no variety entry. An absent file renders no variety entry and no partial-render banner. An unparsable file renders exactly one `attention` risk of class `variety_findings_unparsable` and no partial-render banner/entry.
- Test T2: new cases `VARIETY_PAIRS_LISTED`, `VARIETY_ABSENT_FILE` and `VARIETY_UNPARSABLE` in `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts`, each run through `runPerNetwork(handoff())` plus a `gatherNetworkState` read for the risks/partial assertions.
- Command: `akrogon run-check --name c2-status-variety -- bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts`. Size: seconds. Rerun trigger: any change to the status-report scripts.
- Conditions: the positive half (entries present) is red naturally today (nothing reads the findings file). For the negative halves that pass vacuously at planning — no entry on absent file, no partial on unparsable file — a temporary edit of `gather-network-state.ts` at planning pushes a `partial_render` entry for the findings file; both negative assertions go red, output recorded, edit discarded. See red evidence below.
- `VARIETY_FINDINGS_MISSING`/`VARIETY_FINDINGS_INVALID` halting verify before STATUS on two-or-more-site networks is existing behavior untouched by this leaf; the STATUS-only fixture exercises the per-network runner directly.

### Criterion 3 — holder pair still requests and still holds the gate (kept behavior)

- No new test: existing tests already prove the composition. `satellite-review-spine.test.ts` "stage 4: a same-look pair lands the operator design entry and package drift halts stale" proves the request write plus the `design-repair` envelope entry on a holding member; `phase-advance-decisions.test.ts` "decide refuses a gate close when the bound repairs list is non-empty" proves the advance refusal for a non-empty repairs list; `run-fixtures.ts` cases ("verify merges the reasons of two pairs onto one repair request" and the request cases) pin the merge. These must stay green after the change — they are the regression net, run through `akrogon verify`.
- The spine test's keep-leg red at planning: its pinned expectation is unchanged-behavior, so nothing is red at planning for criterion 3 itself; U1's regression evidence is the green rerun recorded at implement end.

### Criterion 4 — DESIGN_REPAIR_REQUIRED

- Observation: real boundary `verifyRenderedReview` on the staged fixture network. Before: site-1 packaged with spent allowance, failed review carrying one `kind:'design'` finding; after: verify halts. Alone, the halt message contains `DESIGN_REPAIR_REQUIRED`, the site id, the finding failure text, and `operator_named_sites`/`00-network/homepage-design-request.json`, and no `repairs.json` envelope exists. With an added `page_content` finding, the halt code is `REPAIR_REQUIRED` and the message still carries the `DESIGN_REPAIR_REQUIRED` class inside, proving collection beside the other classes rather than fail-fast ordering.
- Test T1b: new `captureCase` in `run-fixtures.ts` running both verify passes.
- Command: `akrogon run-check --name c4-design-repair-required -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "DESIGN_REPAIR_REQUIRED"`. Size: minutes. Rerun trigger: changes to `verify-rendered-review.ts` or `satellite-review-records.ts`.
- Conditions: red naturally today (verify returns with an envelope instead of halting). The collection-order condition (not thrown early, ahead of the merge) shares the existing collected-halt assembly; the two-class pass inside T1b covers "collected beside the other repair classes". The decision D2's violation "the halt omits the route" is covered by the string assertions, red naturally today.
- Note on placement: this case replaces the existing case `verify blocks a spent site on a design finding plus a same_design pair`, whose pinned blocked-row behavior is the outdated expectation this leaf deletes (design: tests pinning blocked rows are deleted as outdated, keeping one case per done-criterion).

### Criterion 5 — no blocked surface anywhere

- Observation part 1 (scan): state before — `.claude/` contains writers, readers, docs and fixtures naming `homepage-design-blocked`/`design-blocked`; after — none do, recorded dispatch transcripts under `fixture-network/homepage-chain/recordings/` excepted.
- Test T3a: `.claude/hooks/tests/no-design-blocked-surface.test.ts` scans `.claude/` for the two literals. Red naturally today (73+ matches across scripts, docs and tests).
- Command: `akrogon run-check --name c5-blocked-surface -- bun test --isolate ./.claude/hooks/tests/no-design-blocked-surface.test.ts`. Size: seconds. Rerun trigger: any change under `.claude/`.
- Observation part 2 (prep record): `homepage-design-prep.json` carries no `blocked` key and redesign specs' `gate_reasons` contain only the live review reasons (plus the operator reason in `redesign.operator_reason`). Test T3c: new case in `design-prep.test.ts` — a fixture network with an operator-named redesign and a pending review request asserts the prep JSON has no `blocked` key, the redesign spec's `gate_reasons` equals exactly the live review reasons, and prep prints the ignore line for a spent site. Red naturally today (`blocked` key present, blocked rows feed `gate_reasons`, no ignore line).
- Command: `akrogon run-check --name c5-prep-record -- bun test --isolate --test-name-pattern "no blocked surface" ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`. Size: seconds. Rerun trigger: changes to `design-prep.ts`.
- Conditions: D3's violation (the `blocked` key surviving in the prep record) and D5's violation (no line printed) are red naturally; the scan's violation is the current tree state. No temporary edits needed.

## Red evidence at planning

Test commit: `9c7379bc6b` on branch `leftover-pairs-reach-gate` — planner-written tests only, no product file in it.



Each row names the run command and what failed on the unmodified product code. Runs were executed in the leaf worktree on 2026-12-02. The five planned criterion proofs were re-run through `akrogon run-check`; their kept logs (all exit 1, the intended red):
- `check c1-leftover-pairs: 1 implementation/check-c1-leftover-pairs-1796209726881-3581406.log`
- `check c4-design-repair-required: 1 implementation/check-c4-design-repair-required-1796210428200-4050534.log`
- `check c2-status-variety: 1 implementation/check-c2-status-variety-1796210446359-17722.log`
- `check c5-blocked-surface: 1 implementation/check-c5-blocked-surface-1796210450721-25291.log`
- `check c5-prep-record: 1 implementation/check-c5-prep-record-1796210451653-26425.log`

1. Criterion 1 (T1a) — `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "leftover pair with no holder"`, red, every assertion of the case exercised in one run (failures collected before the raise):
   - `envelope.repairs.length !== 0`: two entries `{unit_id: site-1|site-2, path: 00-network/homepage-design-blocked.json, judgment: "design-blocked", producer: operator}`;
   - `blocked artifact in 00-network: homepage-design-blocked.json`;
   - `written envelope repairs not empty`;
   - `approval refused: SATELLITE_APPROVAL_REPAIRS_PENDING: repairs=site-1,site-2` — the #1000 reproducer: the blocked entries hold the approval forever;
   - `approval review_results not all pass`.
   Natural red, no edit: D1's violation is the current behavior.
2. Criterion 3 rescue (regression rewrite) — `... --only "verify routes a repeated verdict"`, red with `ENOENT ... site-1/05-design-system/design-review-request.json` (the fresh member never receives the pair's request today — the pair dies into blocked rows). Natural red.
3. Criterion 4 (T1b) — `... --only "DESIGN_REPAIR_REQUIRED"`, red with `verifyRenderedReview did not halt` (verify returns an envelope carrying design-blocked entries instead of halting). Natural red.
4. Merge unit contract — `bun test --isolate ./.claude/skills/test-audit-satellite-network/test/all-kind-review.test.ts`, 13 merge-routing tests red including `when no member holds, the pair writes nothing` (rows today), `a fresh member of the walk takes the pair` (pair death today) and `an outside-only pair writes nothing` (rows today). Natural red.
5. Criterion 2 (T2) — `bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts`, red: `FAIL VARIETY_PAIRS_LISTED` and `FAIL VARIETY_UNPARSABLE`; `VARIETY_NO_SAME_DESIGN_NO_ENTRY` and `VARIETY_ABSENT_FILE` pass vacuously at planning (nothing reads the file yet) — both proven non-vacuous by violation edit V: a temporary edit of `gather-network-state.ts` pushing one schema-valid `partial_render` entry for the findings file turned both FAIL; a second edit pushing one unconditional `same_design_pair` risk turned `VARIETY_NO_SAME_DESIGN_NO_ENTRY` FAIL. Both edits reverted and the baseline re-run restored the original PASS/FAIL pattern.
6. Criterion 5 scan (T3a) — `bun test --isolate ./.claude/hooks/tests/no-design-blocked-surface.test.ts`, red with 10 offenses across `design-prep.ts`, `verify-rendered-review.ts`, `rendered-review-verify.md` and `runbook.md` (tests and fixtures already clean in this commit; recordings excluded by design). Natural red.
7. Criterion 5 prep record (T3c) — `bun test --isolate --test-name-pattern "no blocked surface" ./.claude/skills/design-satellite-homepage/test/design-prep.test.ts`, red with the failures collected in one run: `prep ledger carries a blocked key` and `no ignore line in prep output: ""` (natural); the `gate_reasons` condition passes vacuously at planning and was proven non-vacuous by violation edit: injecting `'violation-injected-stale-reason'` into the `gate_reasons` assembly in `design-prep.ts` added `redesign {"replaced_revision":3,...,"gate_reasons":["violation-injected-stale-reason","hero repeats site-2's"]}` to the failure list. Edit reverted; baseline re-run red with the two natural failures only.
8. Criterion 5 prep re-checks — `bun test --isolate --test-name-pattern "rebind" .../design-prep.test.ts`, red: `a rebind emits one unit past the allowance` fails with `Expected to contain: "design repair ignored for site-1: allowance already spent this walk", Received: ""` (natural red for D5).
9. Pooled-network proof (D9) — `bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/rendered-pairs-test.ts`, red: `PAIR_REPAIRS: verify wrote envelope entries for the holder-less pooled pair` (two design-blocked entries for site-5/site-6). Natural red.
10. Kept-behavior regression net, green at planning and required green after implement: `satellite-review-spine.test.ts` stage 4 (2.4s, PASS); fixture cases `verify merges the reasons of two pairs onto one repair request`, `verify writes the design request for a failed review carrying a design finding`, `verify folds a design finding and a same_design pair into one request`, `verify writes the design request on a one-site network`, `photo convergence: a never-deployed converged network halts PHOTO_REPAIR_REQUIRED`, and `gate log stamp counts design repairs` — all PASS on unmodified product code.

The `dev-render-satellite` text-gate leg (`runDesignPrep` ignore-line assertion for site-9) is red for the same product reason as row 8 and is not re-run at planning (that lane is minutes-long); implement verifies it through `akrogon verify`.

## Docs checklist

- `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — steps 4-6, `## Network variety` checks 5-6, halts list (U1).
- `.claude/workspaces/seo/satellite-network/runbook.md` — line 75 rework-table row (U2).
- No other doc is affected: grep over `.claude` finds blocked-row mentions only in those two files plus tests/fixtures handled as code. The status-report SKILL.md and kit docs never name variety findings or the blocked file, and the state model is unchanged, so no doc edit there; AREA.md files stay under their 40-line cap and none describe the blocked path.

## Known limitations

- Criterion 2's absent/unparsable STATUS behavior is proven through the status skill's own per-network run only, per the criterion; verify's earlier `VARIETY_FINDINGS_*` halts mean the verify-integrated STATUS never sees those states on two-or-more-site networks.
- `record-homepage-chain.ts` / `run-satellite-live-replay.ts` are paid replay drivers; their `blocked`-field deletion is proven by typecheck, not by a live replay (no paid run — standing design).
- The `design-blocked` judgment disappears from the envelope entirely; operator disposition now happens at the human gate from the STATUS entries, which is the locked design intent (signpost 2a). The standing dissent (C) that the `DESIGN_REPAIR_REQUIRED` halt hides the pair list for that round is preserved in the design and unchanged here.

## Implementation notes

(corrections to named means go here during implement, dated)

- 2026-12-02, check.repair F1: include `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-variety.md` in the doc checklist. Design 1a requires deleting the blocked-path description from live docs; this dispatch prompt still described blocked rows without the retired literal names.
