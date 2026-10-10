# Review B: residue-triage

Date: 2026-10-08
Phase: check.review, initial blind review
Base: `af72f4f4e746dfa52c9b81c1da2358737ad86911`
Reviewed head: `8100a036a8440c4a63a05262388a19effd5e1ecd`
Verdict: **fix**

Read brief, design, plan including implementation notes, implementation report, check-issue skill and ponytail reference. Debate is disabled, so positions/rebuttal files are not expected. No peer review was read. Reviewed all 37 changed paths and the affected live contracts. No AREA.md changed.

## Fixes

### F1. Acceptance does not satisfy the actual close predicates

Source: a completed parallel batch whose verification gate fails, followed by the operator's good-enough answer and the documented `advance-phase.ts --from <phase> --manifest <manifest>` action. Completion records failure_evidence for checker complaints and residue (`skill-completion.ts:214-220`). Acceptance deletes the pending finding but leaves that failure unchanged. `checkManifestRule` still requires a later failure-free dispatch for its units (`advance-phase.ts:266-279`), and `checkGateRule` rejects any failure evidence (`:313-314`). Both execute before the disposition backstop (`:573-585`). Neither consults acceptance.

Consequence today: accepting the only complaint still traps close and requires a repair/rerun the operator did not choose. This violates criterion 3 and D7. The parallel runbook's accepted-or-resolved close guidance is consequently false for this source.

Evidence: the probe exercised real PreToolUse admission, fork receipt, SubagentStop completion, acceptance CLI and close CLI through the existing phase-advance replay harness. Acceptance recorded `90b203f725bd7f7f`, but close exited 1 with `failed record .spec/orchestrator/handoffs/h-1-units.json is not superseded for phase units: uncovered units: u1`. Its only failure was `verification gate failed: pricing-check`. See F1 in `implementation/review-B-probes.log`.

Repair: apply scoped disposition within the actual close predicates without making an accepted checker pass or bypassing genuine failures. Add a full CLI lifecycle test rather than checking only pendingRefusals/triageRefusals.

### F2. Freshness checks evidence text instead of the accepted work

Source: edit a deliverable after accepting a checker complaint, or edit a reviewed unit after accepting worker findings. `failGate` saves a 16-character checker-output hash and a pseudo-path (`skill-completion.ts:753-768`). `recordLeftoverProblems` saves the log path and log hash for every unit (`:294-316`). `artifactCurrent` checks only location against evidence_revision, allowing opaque revisions without an existing file (`residue-triage.ts:251-267`). Neither writer captures the unit evaluator's artifact revisions, request/attempt or requirements currency.

Consequence today: changed deliverable bytes remain covered by old acceptance while checker output or log stays unchanged. Required-gate coverage records only a timestamp and cannot establish execution against the accepted artifact revision. This violates criteria 6 and 8 and D6's artifact/attempt/requirements freshness contract.

Evidence: after F1's real checker acceptance, the probe changed `u1.txt`. The real disposition returned `{status:"accepted",current:true}`. Location was `checker:pricing-check:a01a040c313bac61`, revision `a01a040c313bac61`. See F2 in the probe log. Existing freshness tests manufacture an artifact-located problem and do not exercise either production writer.

Repair: bind production problems to their named obligations and real artifact/request/attempt/requirements evidence, then recheck that evidence at the state boundary. Keep finding identity separate from artifact currency.

### F3. Phase re-entry voids close acceptance but leaves admission open

Source: re-enter a phase after accepting a checker through the real CLI. The CLI deletes its pending finding (`record-residue-acceptance.ts:147-149`). Admission inspects only pending findings (`verification-gate-failure.ts:27-33`), so it never revisits accepted problems whose entries were removed. Even with a retained finding, admission and reconciliation call disposition without current entry evidence. Close supplies it.

Consequence today: the same problem becomes void at close but admits further Skill work after re-entry. It does not return to the admission gate. This violates criteria 6 and 7. The report's admission limitation is a failed criterion, not an exclusion. readEffectivePhaseSnapshot already provides current phase information to the CLI.

Evidence: following F1's real CLI acceptance, the probe changed phase entry time, invoked the real admission rule for another skill, and evaluated the real close backstop. Admission returned zero blocks. Close named the checker with `disposition: void`. See F3 in the probe log.

Repair: preserve enough finding state to enforce voided acceptance and use the same current entry evidence in all three readers. Test re-entry after the real CLI transition, not only recordAnswer without gate removal.

### F4. Reconciliation does not evaluate checker problems

Source: a checker complaint from the real completion flow associated with a reconciled dispatch. `reconcileBlocked` checks effort and problems whose location equals the log path (`effort-evidence-reconcile.ts:152-173`). Checker locations are `checker:<gate>:<finding>` and cannot match. Live reconciliation uses this verdict at `:284-290`.

Consequence today: reconciliation's residue gate returns unblocked for an open or rejected checker, while admission and close block it. It admits the completion replay without the required checker disposition decision. completeDispatch subsequently has its own gate rerun, so this finding does not claim every replay advances or ships unchecked. The shared verdict outcome is explicitly required by criterion 7 and D7.

Evidence: the probe used F1's real generated checker, removed its acceptance and marked its answer fix. The real reconcileBlocked returned null for that dispatch and log. See F4 in the probe log. Existing same-verdict tests cover admission and close only. Reconcile tests use log leftovers only.

Repair: evaluate all applicable problems scoped to the dispatch, including checker findings, through the shared disposition. Test accepted, rejected and open checker state across all three readers.

### F5. A later fix answer leaves the earlier acceptance active

Source: the operator reruns the supported answer CLI for a listed problem, changing good enough to fix. `applyAnswerToState` updates the answer and returns routed (`residue-triage.ts:178-181`) without removing the acceptance. `residueDisposition` gives acceptance precedence over the fix answer (`:284-296`).

Consequence today: the CLI reports repair routing while readers still treat the problem as accepted-current. This violates criterion 2's fix routing and criterion 7's rejected-problem verdict.

Evidence: the probe ran the real CLI twice against F1's checker. The second run reported `routed:["90b203f725bd7f7f"]`, state answer was fix, and disposition was still accepted-current. See F5 in the probe log.

Repair: revoke prior acceptance in the same mutation when the latest explicit answer is fix. Preserve the finding needed to block work. Add the accept-then-fix CLI sequence.

### F6. Applicable checks skipped on residue disappear from triage

Source: a worker returns Coverage residue while its skill has an enabled blocking gate applicable to the invocation. `completeDispatch` skips the entire runner when logFailureEvidence exists (`skill-completion.ts:210-213`) and records no unknown problems for those checks. The unknown writer covers runner exceptions only. Close coverage is separate, excludes route-bound gates, and does not create these triage records.

Consequence today: --print-report lists residue but omits the required check that did not run. The operator cannot see the complete step status required by criterion 5 and D4. This is distinct from an inapplicable binding-skipped gate, correctly excluded by the plan correction.

Evidence: the existing completeDispatch runner harness configured an applicable enabled blocking script and returned a residue log. The script marker and gate_runs were absent. Triage contained only `{kind:"leftover",obligation:"sidebar missing"}` with zero unknowns. See F6 in the probe log. Existing skipped-gate tests cover other-phase bindings only.

Repair: report applicable checks suppressed by terminal failure/residue as unknown, with identity and current revision. Test this production skip path.

## Nit

N1. The model recording proof requires exact Markdown headings and field labels (`residue-triage-replay.ts:83-103`, reporter fixture Work step 2). A valid plain-words report in another layout would fail mechanically. Deferred because the committed real recording matches and no real formatting failure was observed. Promote if a real run meets the content contract but fails solely on layout. Prefer judging substantive recording content and mechanically checking structured data, following the operator's function-over-form rule.

## Verification

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`, exit 0, no dependency changes.
- Missing-scenario probes used temporary copies of existing phase-advance and gate-runner harnesses with imports resolved to this head. Real hooks/CLIs ran inside temporary projects. Two probe tests, 12 assertions, exit 0, confirming defective current results rather than approving them. Evidence: `implementation/review-B-probes.log`. Temporary probe scripts/projects removed.
- `bun test --isolate` over residue-triage, residue-gate-runner, residue-disposition-branches, residue-hard-break, check-residue-acceptance, check-residue-triage-proof and unit-outcome-spine: 64 pass, 2 todo, 0 fail, 292 assertions, exit 0. Evidence: `implementation/review-B-tests.log`. Retained todos belong to stages 7-8.
- `bun run hooks:typecheck`: exit 0.
- Reused the implementation report's completed parity, contracts and full selftest evidence. No code changed or concern required repeating them. Focused probes cover missing scenarios. No merge_checks run.
- Inspected recorded model/date/source revision/capture command and replayed the recording through standalone checker and spine.
- No credentials, external mutations or operator-only actions needed. No code edited or committed.

## Test-Change trailers

All four changed old test files have cited trailers in base..HEAD. The installed `akrogon/src/test-files.ts` path rule matches them. New test/fixture files need no trailer.

1. `1837bf250`: `.claude/hooks/tests/dispatch-outcome.test.ts` — criterion 3, singleton field replaced by per-finding map. Valid shape update.
2. `ab82d8a2d`: `.claude/hooks/tests/unit-outcome-spine.test.ts` — criterion 10, stages 5-6 added and their stand-ins removed. Valid planned change.
3. `670aebf86`: `.claude/hooks/tests/effort-failures.test.ts` — criterion 3, blocking message identifies finding. The assertion still checks the gate refusal. Valid update.
4. `670aebf86`: `.claude/hooks/tests/phase-advance-replays.test.ts` — criterion 3, singleton field replaced by per-finding map. Valid shape update.

## Documentation

Read the new triage runbook, changed verification/startup/parallel/orchestrator guidance, unchanged close contract and affected AREA/index entry points. No changed AREA.md requires path inventory. The new runbook and its pointers exist. The accepted close promise's contradiction is included in F1, not duplicated.

## Operator actions

None.


## check.repair — 2026-10-08, slot B

Repair base: `8100a036a8440c4a63a05262388a19effd5e1ecd`.
Repair head: `a39a71fc6546f82665b53a648f0c04f68e087146`.
Read both initial reviews for the reviewed head. No plan/design edits, live external mutations, operator-only actions, or recording changes.

### Repaired

- **A-F1** (review-A): stable effort break identity excludes the random evidence record_id in both writer and ID reader. Repeated mismatch records now produce one fact/problem, and genuine effort resolution clears that problem. Test commit `79ab8352b`, fix `4359a60b3`. Before: expected one fact, got two. After: one regression passed, three assertions. Evidence: `implementation/repair-A-F1-before.log`, `implementation/repair-A-F1-after.log`.
- **B-F5**: a fix answer deletes the earlier acceptance in the same state mutation. The real CLI accept-then-fix regression now yields disposition fix and no acceptance. Test `12a8381fe`, fix `57d70564d`. Before: expected fix, got accepted. After: eight CLI tests passed. Evidence: `implementation/repair-B-F5-before.log`, `implementation/repair-B-F5-after.log`.
- **B-F3**: admission evaluates saved checker problems even after the CLI removes their pending finding. Admission, halt and reconciliation supply current entry evidence through readResidueFreshness. Same-skill recovery remains allowed, and a genuinely passing rerun clears retained checker problems/acceptances even when their pending gate is gone. Tests `a8b5caa00`, `633fe2fd3`, fix `fb36c7072`. Before: re-entered admission returned zero blocks, and passing rerun left the old problem. After: 22 tests passed across CLI, repair and disposition suites. Evidence: `implementation/repair-B-F3-before.log`, `implementation/repair-B-F3-after.log`. Artifact/request/requirements currency is still the separate B-F2 handoff below.
- **B-F4**: reconciliation receives the actual skill/phase context and evaluates checker dispositions alongside effort and log problems. Fork replay uses its recorded worker identity when present. The inline path evaluates blockers before taking the pending completion, so blocked work remains available for the operator's acceptance and later reconciliation. Tests `662eef44d`, `40623ac7c`, fixes `aa95de04f`, `a39a71fc6`. Before: an open checker yielded null, and the blocked inline CLI run lost its pending entry. After: 14 repair/disposition tests and all nine reconciliation CLI tests passed. Evidence: `implementation/repair-B-F4-before.log`, `implementation/repair-B-F4-after.log`, `implementation/repair-B-F4-inline-before.log`, `implementation/repair-B-F4-inline-after.log`. The first inline fixture used the wrong writer name, corrected in the test commit before recording the meaningful missing-entry failure. Precise request/attempt scope still belongs to B-F2.

Each behavior repair has test commits showing failure before its fix commits. Updated checksums only for affected hook files. Existing-test changes carry cited Test-Change trailers. No unrelated changes.

### Handed to A

- **B-F1**: the planned accepted branch is missing from the actual manifest/gate close predicates, not just the added triage backstop. Repair must connect scoped acceptance to both predicates and completion progression without weakening required coverage or genuine failure checks. This is too large for B's pass and needs A's implementation across the existing phase-close contracts.
- **B-F2**: the planned evidence scope is missing artifact/request/attempt/requirements bindings and revision-bound gate runs. Adding those requires coordinated state shapes, evaluator evidence, problem writers, acceptance and all freshness readers. This missing planned unit is too large for B's pass.
- **B-F6**: applicable checks suppressed by residue/terminal failures still lack the planned unknown records. A must integrate the missing runner path with shared applicability, route prevalidation, recording and rerun resolution. Handed to A as a missing planned runner unit, rather than duplicating gate selection in this repair.

The leaf remains unready: B-F1, B-F2 and B-F6 are open. Their criterion outcomes remain unsatisfied despite passing existing proof commands. In particular, accepted close, artifact freshness, skipped-check triage and revision-bound check coverage still require repair. No findings are handed off for operator access.

### Verification after repairs

- All ten criteria's designated proof surfaces rerun with actual pinned paths, plus repair and reconciliation regressions: `bun test --isolate` over nine files, **78 pass, 2 todo, 0 fail, 378 assertions**, exit 0. Evidence: `implementation/repair-criteria.log`. Retained todos are stages 7-8. The open handoffs above explain why passing these tests does not establish every criterion outcome.
- `bun run hooks:typecheck`: exit 0.
- Every configured checks command rerun with its installation lock and frozen install: parity, contracts, test, test_changed and selftest. AKROGON_BASE remained `af72f4f4e746dfa52c9b81c1da2358737ad86911`. Logs: `implementation/repair-check-{parity,contracts,test,test_changed,selftest}.log`.
- parity, contracts, test and test_changed: exit 0. Parity: 23 pass. Contracts: ok with the previously documented backlink warnings.
- Final full selftest: **2575 pass, 4 todo, 0 fail, 17588 assertions across 183 files**, exit 0, 114.93 seconds. Evidence: `implementation/repair-check-selftest.log`.
- `git diff --check` passed. Worktree clean after repair commits. No iteration-created helper scripts remain. No merge_checks run. Nits remain deferred for the later re-check.

Requested next phase: check.fix for the three Handed to A items.


## check.review re-check — 2026-10-08, slot B

Repair base: `a39a71fc6546f82665b53a648f0c04f68e087146`.
Reviewed head: `4938ea267af442d5117b95a2fd8a1f55faf2a806`.
Scope: A's three check.fix commits and their implementation notes. No source edits or commits. Verdict: **fix**.

### Earlier findings

- **B-F1 confirmed repaired**: manifest and gate failure predicates now consult scoped accepted-current problems; plain completed phases can close through the actual CLI. The three added real completion/acceptance/advance lifecycle tests pass. File-presence and unfinished-dispatch refusals remain enforced.
- **B-F6 confirmed repaired**: terminal residue/failure and killed-run skip paths record applicable checks as unknown. Runner tests confirm residue and killed-run recording, rerun clearing, and exclusion of inapplicable bindings.
- **B-F2 remains open**: artifact freshness is not preserved across reruns and does not cover build artifacts outside unit outcomes. The cases below fail criterion 6's outcome, changed artifact voids acceptance, and D6's revision scope. A-F1 and B-F3/B-F4/B-F5 regression tests still pass.

### B-F2 remaining cases

1. **Identical checker output moves an old acceptance onto new bytes.** Source: the normal worker repair/rerun path changes a declared unit artifact but its checker reports the same complaint. `failGate` (`.claude/hooks/posttool/skill-completion.ts:985-1010`) still identifies the problem only by checker output; it now records new artifact/attempt bindings. `saveTriageProblems` (`.claude/hooks/infrastructure/residue-triage.ts:147-156`) overwrites the old bindings while preserving its answer, and leaves `residue_acceptances` unchanged. Live completeDispatch probe: accept complaint for artifact v1, change artifact to v2, observe void, rerun the same failing checker, observe accepted/current with the original operator words and date. The stored artifact hash changes from `3bfc2695…` to `fb04dcb6…`, while problem ID `65ee623516db5fb4` and acceptance remain unchanged. Consequence: a new artifact revision becomes accepted without a new operator answer. Criterion 6 requires the changed bytes to void that acceptance. Bind the acceptance itself to the accepted revision and preserve that scope when re-recording the same complaint. Add the real runner regression, not only a manually seeded disposition test.

2. **Non-unit build artifacts have no recorded revision.** Source: dev-build-astro build-verify uses project_path and a dispatch-published dist_root (`.claude/skills/dev-build-astro/verification-gates.json:10`, build-verify subroutine inputs/outputs at lines 99-155). These gates inspect a build, independently of unit work items or an outcome-store manifest. `unitArtifactPaths` / `problemRecordContext` (`skill-completion.ts:335-425`) collect only unit outcome artifact keys and work item paths. Neither the resolved build nor other checker-bound artifact inputs are included. Live completeDispatch probe with a unit-less build handoff records `bindings.artifacts: {}`; after accepting the checker complaint, editing the built index.html leaves disposition accepted/current. This is a direct criterion 6 scenario. The corresponding gate run also has an empty artifact map, so `runArtifactsCurrent` cannot establish revision-bound coverage. Consequence: old operator acceptance and check coverage remain current for changed build output. Bind the actual artifacts inspected by applicable gates, including the published build revision, rather than treating an empty unit artifact set as complete evidence.

These are remaining manifestations of B-F2, not additional scope. The first is exposed by A's newly mutable bindings. Required request/attempt/requirements scope remains part of B-F2 and should be verified with the real evaluator evidence when repairing it.

### Verification

- Locked frozen install completed, exit 0, no dependency changes.
- Two observation probes used temporary copies of the existing runner harness, calling the real completeDispatch and disposition paths. Both confirmed the incorrect states above, 2 pass, 4 assertions, exit 0. Passing probe assertions describe the bug, not criterion success. Evidence: `implementation/recheck-B-probes.log`. Probe fixture projects and temporary helper directory removed.
- Focused `bun test --isolate` over residue-triage, residue-gate-runner, residue-disposition-branches, residue-repair, phase-advance-replays, residue-hard-break, effort-evidence-reconcile, and check-residue-acceptance: **114 pass, 0 fail, 730 assertions**, exit 0. Evidence: `implementation/recheck-B-tests.log`.
- Reused A's completed reviewed-head parity, contracts, test, test_changed, typecheck and selftest evidence in implementation/report.md: full selftest 2587 pass, 4 todo, 0 fail across 183 files. No merge_checks run.
- `git diff --check` passed; source worktree clean at the reviewed head. No external resources or operator actions needed.

### Test-Change trailers and documentation

Repair-range trailer: `61c59feaa`, `.claude/hooks/tests/phase-advance-replays.test.ts`, brief criterion 3, added manifest/plain/gate acceptance lifecycle cases with no existing expectation changed. The cited criterion supports the added scenarios. Other repair test edits add scenarios only.

Reviewed the live triage/close promises and the build checker inputs. No AREA.md changed. No instruction or recorded-proof changes occurred. The freshness contradiction is B-F2 above. Earlier N1 remains deferred because no real content-valid recording failed solely on layout.

Requested next phase: check.repair for B-F2.


## check.repair — 2026-10-08, slot B, B-F2 re-check repair

Repair base: `4938ea267af442d5117b95a2fd8a1f55faf2a806`.
Repair head: `e174b4beee9d637815d2efe8c0d0a5e194c4cd29`.
Read the latest re-check findings. No plan/design edits, external mutations, operator-only actions or recording changes.

### Repaired

**B-F2 case 1, acceptance rebound:** acceptance now records a SHA-256 of the problem's canonical evidence bindings at the operator answer. Disposition compares that immutable acceptance scope with the current problem bindings before trusting live currency. A repeated checker complaint may retain its stable ID, but new artifact/attempt/manifest bindings cannot inherit acceptance. An older acceptance without a binding hash is void for a bound problem and needs a new answer.

Test commit `a645a37d4e09fd58acb3acf52cffcd7091a410b1`; fix commit `e174b4beee9d637815d2efe8c0d0a5e194c4cd29`. The real completeDispatch regression accepts v1, changes bytes, reruns the identical failure, confirms the same problem remains void, then confirms a fresh operator answer accepts v2. Before: expected void after rerun, received accepted (exit 1). After: one test, five assertions, exit 0. Evidence: `implementation/repair-B-F2-rebind-before.log` and `implementation/repair-B-F2-rebind-after.log`. The existing-test change carries a cited Test-Change trailer. Checksums updated only for the affected source/test files. No unrelated cleanup.

### Handed to A

**B-F2 case 2 and remaining evidence scope:** the runner still collects unit artifact paths only. Binding real checker inputs, the dispatch-published build and required request/attempt/requirements revisions is a missing planned integration unit too large for this B pass. It needs coordinated evidence from the existing build resolver and unit outcome evaluator, persisted for both problems and gate coverage, with currency checked by the shared reader. `readOutcomes` already computes current request and input/artifact currency (`unit-outcomes.ts:563-606`), but problemRecordContext extracts artifact keys and hashes present files instead of recording that scope. A should use those authoritative producers rather than infer all dependencies by scanning project directories. Add real runner/build revision tests, including a unit-less published build whose bytes change after acceptance, and required-check coverage against that revision. The re-check's `implementation/recheck-B-probes.log` remains evidence of the unresolved empty-artifact binding case.

This handoff follows check-issue's exception for missing planned units and work too large for B's pass. B-F2 remains open. The immutable acceptance repair fixes rebound only and does not establish criterion 6 or D6 for artifact dependencies that were never bound. All other earlier Fixes remain repaired.

### Verification after repair

- Every criterion's designated proof surface rerun with the pinned workflow test paths, plus lifecycle/repair regressions: **133 pass, 2 todo, 0 fail, 759 assertions across nine files**, exit 0. Evidence: `implementation/repair-B-F2-criteria.log`. The two todos are stages 7-8. Recorded proof and real CLI/spine stages 5-6 pass. No instruction edits required a new model recording.
- `bun run hooks:typecheck`: exit 0. Evidence: `implementation/repair-B-F2-typecheck.log`.
- All five configured checks rerun with locked frozen installs: parity, contracts, test, test_changed and selftest, all exit 0. AKROGON_BASE `af72f4f4e746dfa52c9b81c1da2358737ad86911`. Evidence: `implementation/repair-B-F2-check-{parity,contracts,test,test_changed,selftest}.log`.
- Full selftest: **2588 pass, 4 todo, 0 fail, 17660 assertions across 183 files**, exit 0, 106.92 seconds.
- `git diff --check` passed. Worktree clean. No temporary scripts created in this pass and no merge_checks run. No operator action remains.

Requested next phase: check.fix for the remaining B-F2 planned evidence integration.


## check.review re-check round 2 — 2026-10-08, slot B

Repair base: `e174b4beee9d637815d2efe8c0d0a5e194c4cd29`.
Reviewed head: `6b35798c6cc6354cd184630e11805eb5b6889cae`.
Scope: A's latest B-F2 case-2 repair only. Verdict: **fix**. No source edits or commits.

### Earlier findings

B-F2's published-build case is repaired for gates inspecting dist_root: the runner records build identity and tree hash, disposition voids after output edits, and close coverage rejects edited/rebuilt revisions. Script and evidence gate tests pass. The prior acceptance-binding snapshot remains enforced by its runner regression. Earlier B-F1/B-F3/B-F4/B-F5/B-F6 and A-F1 regressions remain green in the focused suites.

**B-F2 remains open for requirements currency on failed or unresolved unit outcomes.**

Source: dev-extract-batch explicitly consumes spec_path/context_paths and records FAIL as result: failed (`.claude/skills/dev-extract-batch/SKILL.md:22-24,53-55`). The batch evaluator records that attempt's input_revision from the spec/context bytes (`unit-outcomes.ts:264-278,458`). After the operator accepts the unit's leftover, an ordinary spec edit changes those required inputs while the manifest still names the same path. The new `evaluatorCurrent` trusts `request.units[unitId].current` (`residue-triage.ts:327-356`). In the existing evaluator that flag means a live request for non-complete records: `record.disposition !== 'complete' || revisionsMatch(...)` (`unit-outcomes.ts:599-601`). Therefore failed/unresolved units never compare the required-input revision. Triage's own handoff hash covers path strings, not the bytes behind them.

Consequence today: the operator's acceptance of residue under the original requirements remains accepted/current after those requirements change. D6 explicitly requires attempt/requirements currency. The request/unit identity check added by this repair does not establish it. This is the remaining B-F2 evidence-scope failure, not a new unrelated finding.

Live proof: a temporary copy of the existing completeDispatch runner harness wrote a manifest with spec_path, a real handoff and a real failed-unit frontmatter log. completeDispatch invoked the actual evaluateAttempt writer and recorded a failed unit with input_revision `sha256:c3280548…`, plus the actual leftover and evaluator binding. The operator answer accepted it. After rewriting only requirements.txt, the shared disposition still returned `{status:"accepted",current:true}`. Manifest, handoff and artifact bindings were unchanged. Evidence: `implementation/recheck-B-scope-probe.log`, one observation probe, three assertions, exit 0. Its assertions deliberately confirm the defect. No outcome record was manually seeded.

Repair: provide revision currency for accepted failed/unresolved outcomes independently of the evaluator's completion-selection flag. Preserve the accepted attempt/input revision, and recheck its declared spec/context inputs even when the unit remains failed or unresolved. Use the evaluator's existing revision calculation instead of duplicating it. Add a real failed-unit spec/context edit regression. Keep completion-selection semantics in readOutcomes intact for ordinary unfinished-unit reruns.

### Verification

- Locked frozen setup: exit 0, no dependency changes.
- Focused suites: residue-triage, residue-gate-runner, residue-disposition-branches, residue-repair, phase-advance-replays, check-residue-acceptance. **108 pass, 0 fail, 652 assertions across six files**, exit 0. Evidence: `implementation/recheck-B-round2-tests.log`.
- Reused A's completed reviewed-head typecheck/parity/contracts/test/test_changed/full-selftest evidence, including 2594 pass, 4 todo, 0 fail across 183 files and 12 checksum tests after checksum updates. No cause required repeating full selftest or recording proof. No merge_checks run.
- No Test-Change trailer in the single repair commit. The old test-file edits add scenarios and fixture setup only, without changing or deleting earlier assertions/recorded output. No cited-source violation found.
- Reviewed the live residue scope promise and batch input/result contract. No AREA.md or instructions changed. No new recording required.
- `git diff --check` passed; worktree clean. Probe fixture project/helper directory removed. No credentials or external resources needed, no operator actions. N1 remains deferred for the previously recorded reason.

Requested next phase: check.repair for remaining B-F2 requirements currency.


## check.repair — 2026-10-08, slot B, remaining B-F2 input currency

Repair base: `6b35798c6cc6354cd184630e11805eb5b6889cae`.
Repair head: `61c31856d43f2c95e39c97ec142a1723b43c1d55`.
Read the latest re-check's B-F2 finding. No plan/design edits, external resources, operator actions or recording changes.

### Repaired

**B-F2 requirements/attempt currency:** the evaluator now exposes revisions_current for all dispositions using its existing revisionsMatch calculation. Its existing current flag retains completion-selection semantics, so failed/unresolved units remain available to ordinary reruns. Triage records the obligated units' attempt_id and input_revision and requires those pinned values plus actual revision currency. Changed spec/context bytes void acceptance, and a later evaluator attempt cannot restore an acceptance scoped to the earlier attempt. Earlier evaluator bindings without these pinned revisions require a new recorded scope.

Test commit `7e31917a4af3fdf4785b53807c48c28224aede55`; fix commit `61c31856d43f2c95e39c97ec142a1723b43c1d55`. The real completeDispatch/evaluateAttempt regressions cover both failed and not_run outcomes. Each accepts the original inputs, edits spec bytes and observes void, restores bytes and observes accepted, edits context bytes and observes void, then evaluates a new attempt and confirms the old acceptance stays void. Before: both tests failed, expected void but received accepted (exit 1, four assertions). After: both passed, ten assertions, exit 0. Evidence: `implementation/repair-B-F2-input-before.log` and `implementation/repair-B-F2-input-after.log`.

Two older evaluator-scope fixtures used fabricated input_revision `in`, contrary to the actual evaluateAttempt writer's hash contract. Replaced their seeded records with real failed outcomes through that writer. No expectations deleted or weakened. Both behavior/test commits have exact-path cited Test-Change trailers. Final runner suite: 20 pass, 0 fail, 92 assertions, exit 0, `implementation/repair-B-F2-runner.log`. Checksums updated for affected hook source/test files only.

### Verification after repair

- All ten criteria's proof surfaces rerun at pinned paths, plus lifecycle/repair and evaluator/consumer regressions: **165 pass, 2 todo, 0 fail, 912 assertions across 11 files**, exit 0. Evidence: `implementation/repair-B-F2-input-criteria.log`. The two todos belong to stages 7-8. Real recorded replay, acceptance CLI and spine stages 5-6 pass.
- `bun run hooks:typecheck`: exit 0. Evidence: `implementation/repair-B-F2-input-typecheck.log`.
- All five configured checks rerun with locked frozen installs: parity, contracts, test, test_changed, selftest. All exit 0. AKROGON_BASE `af72f4f4e746dfa52c9b81c1da2358737ad86911`. Evidence: `implementation/repair-B-F2-input-check-{parity,contracts,test,test_changed,selftest}.log`.
- Full selftest: **2596 pass, 4 todo, 0 fail, 17694 assertions across 183 files**, exit 0, 114.13 seconds.
- `git diff --check` passed. Source worktree clean. No temporary helper scripts created and fixture projects cleaned by their harnesses. No merge_checks run.

### Held Nit and handoff

N1 remains a Nit: the recorded proof parser couples valid content to exact Markdown headings/labels, but no real content-valid recording has failed solely on layout. Recorded its reusable mechanism and evidence in the registered checkout's `learnings/LESSONS.md` and `learnings/history/2026-10-08-residue-triage-prose-proof-layout.md`, left uncommitted for the operator as required. No instruction/proof parser changes made in this repair.

All recorded Fixes are repaired. Nothing is handed to A and no operator action is open. Requested next phase: merge.


## merge — 2026-10-09, slot B, solo attempt cc7194f0-39f9-4c3a-b46e-4ce36676c6c8

Prior rebased reviewed head: `ae3c4073f330f989bd3d8ba8e85514558306c442`. Old AKROGON_BASE: `70cb76dfccdf6258b78049efad5abfddb28667e9`. Fetched origin and rebased onto `130dcd5ce05d7a408e7e717527a4e9bbe5292d44`. Resolved head: `0728da7b276252e67e1e71800e1daa963fdc9dda`. Refreshed AKROGON_BASE to the rebase target.

Conflicts with excluded-worker-stop resolved in hook-state-tracking, skill-completion, advance-phase and unit-outcome-spine. Preserved signal-origin metadata and retirement writers with per-finding gate records, preserved termination blockers alongside triage dispositions, retained both spine stages 5-6 and stage 7, and kept stage 8 as the remaining stand-in. Stage-7 pendingRefusals calls now supply entry context required by the triage reader without changing their termination assertions. Checksums remain deleted by main.

Before checks, recorded `git range-diff 70cb76dfc..ae3c4073f 130dcd5ce..0728da7b2` in `implementation/merge-rebase.range-diff.txt`. No outstanding source changes.


### Merge check result — red, integration repair required

Attempt: `cc7194f0-39f9-4c3a-b46e-4ce36676c6c8`.
Rebase target: `130dcd5ce05d7a408e7e717527a4e9bbe5292d44`.
Full-suite tested head: `0728da7b276252e67e1e71800e1daa963fdc9dda`.
Current head after correcting the spine conflict import: `5ade655ab380a98be9d3d2e8f397b65a29d86607`.

Configured parity, contracts, test and test_changed all exited 0 with frozen installation locks. Configured selftest exited 1: 2794 pass, 10 todo, 9 fail across 194 files, 18811 assertions. Evidence: `implementation/merge-check-{parity,contracts,test,test_changed,selftest}.log`. framework:verify was not started because selftest was red. No --check, push or merged call ran.

Terminal full-suite output:

```text
9 tests failed:
(fail) excluded-only HALT retires; selected, mixed, shared, unknown keep blocking [2.09ms]
(fail) verification gates retire excluded-only and block the rest [0.63ms]
(fail) selection migrates pre-existing excluded-only signals to retired [16.99ms]
(fail) close stays refused until termination is confirmed [0.63ms]
(fail) completed excluded window still blocks another worker until confirmation [0.36ms]
(fail) unattested completion stays blocking even when forced [31.27ms]
(fail) never-forked dispatches do not block close or writes [0.37ms]
(fail) stage 7: selection retirement + confirmed termination > retirement runs real: c refused, b allowed [0.25ms]
(fail) stage 7: selection retirement + confirmed termination > termination confirms through the real path on replayed bytes [0.17ms]

 2794 pass
 10 todo
 9 fail
 18811 expect() calls
Ran 2813 tests across 194 files. [112.27s]
error: script "hooks:selftest" exited with code 1

```

The nine failures have three causes:

- Missing `spawnSync` import in the merged stage-7 spine. This was my conflict-resolution mistake, corrected in scoped commit `5ade655ab`, retaining the upstream real selection replay. Existing-test change has a cited Test-Change trailer. Before: two ReferenceErrors in selftest. After: spine 24 pass, 1 todo, 0 fail, 92 assertions. Evidence: `implementation/merge-spine-import-check.log`.
- Retirement/termination test callers still invoke pendingRefusals with two arguments, while the triage contract requires phase-entry evidence as its third argument. Five remaining failures throw on entry.enteredAt. These callers need actual entry context consistent with the unchanged termination/blocking assertions; do not weaken freshness or drop termination blockers.
- Two retirement tests still assert the obsolete pending_verification_gate singleton. Their expected field contradicts the leaf's required per-finding state. Update assertions to the finding map while preserving excluded/selected/unknown-origin semantics. The selection migration implementation (`select-mockup.ts:258-267`) also still reads/deletes the singleton, so migrate each excluded-only finding in the map with its origin metadata and retain non-excluded findings. Check the corresponding triage problem remains non-blocking after retirement without recording acceptance/pass, following excluded-worker-stop's contract.

At current head, reran only retirement-signals and stop-excluded-worker to confirm the unresolved integration: **16 pass, 7 fail, 95 assertions across two files**, exit 1, `implementation/merge-retirement-integration.log`. Cause is directly in the combined leaf/base contracts, so no detached-base run is needed. The default branch's expectation of a singleton is outdated under this leaf, not proof of a base failure.

Source worktree clean and git diff --check passed. No external mutation or operator-only action needed. Required next step is check.fix under the same merge attempt, per merge-issue's red-check ending. Remaining integration repair belongs to A; no successful merge or completion is claimed.


## check.review — 2026-10-09, slot B, merge integration re-check

Repair base: `5ade655ab380a98be9d3d2e8f397b65a29d86607`.
Reviewed head: `2c2e7ae711bff0c37486a2d06179d509a42d4bac`.
Scope: the six-file repair diff only. Verdict: **fix**.

The earlier merge failures are repaired: retirement readers now use the finding map, pendingRefusals callers supply phase-entry context, migration removes existing excluded checker problems, and a failure whose gate write observes retirement creates no triage problem. The spine import fix remains intact. One concurrency defect remains in the new integration.

### B-M1 Fix: retirement can race the separate checker-problem write

Actual source and trace: a real forked worker's SubagentStop calls completeDispatch directly (`subagentstop-skill.ts:80`), without holding the lease lock. completeDispatch runs its verification gates before the later lease-scoped progression (`skill-completion.ts:280-283,309-313`). A failing gate calls failGate, which writes its finding using setPendingVerificationGate (`skill-completion.ts:1072`), then independently writes the checker problem using saveTriageProblems (`skill-completion.ts:1098`). Each writer acquires and releases the state lock independently (`hook-state-core.ts:721-737`); saveTriageProblems has no retirement check (`residue-triage.ts:172-183`). Meanwhile the operator's real select-mockup CLI runs migration under its lease/state locks (`select-mockup.ts:368`) and the repair's migration deletes the pending finding and only those matching problems already present (`select-mockup.ts:258-282`). The SubagentStop completion does not share that outer lease lock.

Reachable ordering: (1) gate writer observes an active origin, persists the gate and returns recorded, releasing the state lock; (2) selection retires that origin and deletes the gate, finding no checker problem yet; (3) failGate resumes and saves its checker problem without rechecking retirement. The problem has no origin metadata and the gate is already gone, so subsequent migration cannot associate it with the retired work. This follows the live production callers and lock boundaries, not a fabricated input or an assumed incident.

Consequence today: the discarded worker's complaint remains an unresolved orphan checker problem. verification-gate-failure explicitly blocks unrelated Skill admission on checker problems without a pending gate (`verification-gate-failure.ts:61-75`). Selecting B while A finishes can therefore leave B blocked by A's retired complaint. This is introduced by the repair's partial migration/retired-result integration and fails the handed integration requirement that retired checker problems remain non-blocking. It also violates the combined excluded-worker-stop contract that concurrent signal retirement be decided inside its state mutation (brief criterion 6).

Repair: persist the finding and its corresponding triage problem under one checked state mutation, including the retirement decision. Keep failed run/dispatch evidence and retired signal recording, and never create acceptance/pass for retirement. Add a regression covering selection between completion's finding/problem operations through the real completion boundary. The new tests cover only selection wholly before the gate write or wholly after both writes, so neither catches this ordering.

### Verification and test changes

Locked frozen setup completed with exit 0 and no dependency changes. Focused tests using the configured isolation semantics: `bun test --isolate ./.claude/hooks/tests/retirement-signals.test.ts ./.claude/hooks/tests/stop-excluded-worker.test.ts ./.claude/hooks/tests/residue-gate-runner.test.ts ./.claude/hooks/tests/unit-outcome-spine.test.ts`: **69 pass, 1 todo, 0 fail, 315 assertions**, exit 0. Evidence: `implementation/check-review-retirement-isolated.log`. Stage 8's todo belongs to phase-close-obligations.

The initial focused invocation omitted --isolate and produced cross-file fixture/cache interference (17 runner failures, 52 pass). Its evidence is retained in `implementation/check-review-retirement-integration.log`; this was my invocation error, not the configured check or evidence of a source regression. Corrected to package.json's hooks:selftest isolation setting before reaching the verdict.

Reused A's completed typecheck/parity/contracts/test/test_changed and full selftest evidence: 2805 pass, 10 todo, 0 fail across 194 files. No merge_checks or framework:verify run. The concurrency finding is supported by the production source/lock trace above, without claiming an observed production incident.

Test-Change trailers in the single repair commit:
- `.claude/hooks/tests/retirement-signals.test.ts brief criterion 3: singleton gate assertions moved to the per-finding map with origin checks; entry context added to close verdict calls; added migration-drops-problems case`.
- `.claude/hooks/tests/stop-excluded-worker.test.ts entry context added to close verdict calls for disposition freshness; no existing expectation changed`.

Both changes preserve the existing blocking/termination outcomes and replace the obsolete singleton/entry call shapes required by the leaf and merged contract. The new runner scenario adds assertions without weakening existing ones. No cited-source violation. No AREA.md or documented behavior changed. Reviewed the live residue-triage runbook and the combined excluded-signal retirement contract. N1 stays deferred on its previously recorded evidence; no new Nit held.

`git diff --check 5ade655ab..HEAD` passed and the source worktree is clean. No source edits, commits, temporary helpers, external mutations or operator actions. Requested next phase: check.repair for B-M1.


## check.repair — 2026-10-09, slot B, B-M1 atomic retirement integration

Repair base: `2c2e7ae711bff0c37486a2d06179d509a42d4bac`.
Repair head: `7439293f05ee0d5b9805cd42170df617549337c2`.
Read the latest re-check's B-M1 Fix. No plan/design/instruction edits, external resources, operator actions or recording changes.

### Repaired B-M1

The failing gate now builds its checker problem and scope first, then gives both the finding and problem to setPendingVerificationGate. The writer checks retirement and persists both records under one state lock. Selection consequently observes either neither record (and completion retires afterward) or both records (and migration removes both). It cannot run between the two writes. A retired write still records the retired verification signal and creates no checker problem; completion retains failed dispatch/run evidence and never records acceptance/pass.

Moved the existing answer-preserving problem merge into applyTriageProblems in hook-state-core, reused by both ordinary saveTriageProblems and the gate writer. This avoids a tracking/triage import cycle and retains operator-answer semantics. Removed failGate's separate warning-only save catch because its checker problem is now part of the strict gate mutation and write failures must propagate.

Test commit: `db283911bd103fc47c3c34227139fc7be2dd4915`.
Fix commit: `7439293f05ee0d5b9805cd42170df617549337c2`.

The regression invokes real completeDispatch with a real failing gate for variant A and the real select-mockup CLI choosing B. It schedules selection at the filesystem state-lock release boundary immediately after the finding becomes visible. Only the filesystem release is instrumented; completion, gate writing, selection and migration run real. Before: selection succeeds and removes the gate, but the following triage write creates an orphan checker problem, so the empty-problem assertion fails (0 pass, 1 fail, four assertions, exit 1). After: 1 pass, 0 fail, eight assertions, exit 0. It also checks no acceptance, exactly one retired verification signal, failed dispatch evidence and the run record. Evidence: `implementation/repair-B-M1-before.log` and `implementation/repair-B-M1-after.log`. Fixture files are restored/removed and the spy restored in finally; the harness removes its owned temporary project.

The test commit has an exact-path Test-Change trailer naming B-M1's real SubagentStop/selection interleaving. Earlier assertions and fixtures remain unchanged.

### Verification after repair

- Locked frozen setup: exit 0, no dependency changes.
- All ten criteria's proof surfaces, plus lifecycle and retirement regressions: **170 pass, 1 todo, 0 fail, 964 assertions across 11 files**, exit 0. Evidence: `implementation/repair-B-M1-criteria.log`. The remaining spine stage-8 todo belongs to phase-close-obligations. Real recorded replay, acceptance CLI and stages 5-7 pass.
- Recording evidence inspected: Sonnet 5.5, 2026-10-08, source revision ab82d8a2, capture command bun .claude/workflow/scripts/run-residue-triage-proof.ts. No instruction/recording bytes changed and no new live recording required.
- hooks:typecheck: exit 0. Evidence: `implementation/repair-B-M1-typecheck.log`.
- All five configured checks ran with their frozen installation locks and AKROGON_BASE `130dcd5ce05d7a408e7e717527a4e9bbe5292d44`: parity, contracts, test, test_changed and selftest all exit 0. Evidence: `implementation/repair-B-M1-check-{parity,contracts,test,test_changed,selftest}.log`.
- Full selftest: **2806 pass, 10 todo, 0 fail, 18865 assertions across 194 files**, exit 0, 113.61 seconds.
- git diff --check passed and the source worktree is clean. No temporary helper files created. No framework:verify or other merge_checks run; no push.

N1 remains the previously recorded prose-layout Nit. Its reusable learning already exists in the registered checkout's learnings/LESSONS.md and learnings/history/2026-10-08-residue-triage-prose-proof-layout.md, left for the operator to commit. No duplicate lesson created.

B-M1 is repaired. Nothing handed to A and no operator action open. Requested next phase: merge.


## merge — 2026-10-09, slot B, applied batch cd270c15-dbe4-43a1-8e20-7421e67367ac

Recorded and tested top: `495ef81382c71efdce5e5c8152909bef77c7bf7b`.
Refreshed AKROGON_BASE / batch built_on: `e2d3cfa0bb309440ea4080ed92d4ca6802782efa`.
Carried member: pitch-writing-brief, applied tip `f19b357fbe3e91c06c93a3fd4ffb0a29d6b75a2c`.
Holder saved head: `cada1a6cf53eee2f02f0c9a0f5f5ced5e54346d1`.

The command had already applied the stack. No fetch, rebase, code edit or commit in this pass. Read current config, authoritative plan/report/reviews and batch state. The prior B-M1 repair is carried in the stack. HEAD equals the prompted top; git diff --check passes and the worktree is clean.

All configured checks ran in order with their locked frozen installation steps and refreshed AKROGON_BASE: parity, contracts, test, test_changed and selftest all exit 0. Evidence: `implementation/merge-cd270c15-{parity,contracts,test,test_changed,selftest}.log`. Selftest: **2939 pass, 6 todo, 0 fail, 19354 assertions across 200 files**, 115.20 seconds.

Then configured merge_checks verify ran: **framework:verify exit 0**. Evidence: `implementation/merge-cd270c15-verify.log`. Its deployment suite ended 352 pass, 0 fail across three files; the full core command finished successfully. No advisory commands configured. Existing N1 remains deferred on its recorded evidence.

Completion owner audit: phase-outcomes still has phase-close-obligations in plan.synthesis; writing-briefs still has website-writing-brief in plan.synthesis, and client-voice-writing has other open research/review/rewrite leaves. This batch closes neither parent issue nor epic, so there is no completion-owner brief collection or broadcast expected. The merged command's actual completion lines remain authoritative.

Requested next operations: merged --check, then command-owned push/move under this attempt. No external fixture mutation or operator action required.


Post-check cleanup correction: framework:verify generated an untracked Python __pycache__ in .claude/skills/test-audit-backlink-portfolio/scripts/. The first merged --check was refused by requireClean before trailer validation. Removed only that generated cache directory, preserving source and the tested HEAD. The earlier clean-worktree sentence describes the pre-check state; this cleanup establishes the post-check state. Checks remain valid because no source/integration changed. Retrying --check after cleanup.


Final result: merged --check returned `ok` after generated-cache cleanup. The subsequent merged call exited 0 and printed `moved merged` twice, for the carried pitch-writing-brief and holder residue-triage. The command pushed the tested top `495ef81382c71efdce5e5c8152909bef77c7bf7b` and moved both leaves. No reuse/rerun/restack response and no issue complete or epic complete line. No broadcast required or sent. Source worktree was clean at the checked push.
