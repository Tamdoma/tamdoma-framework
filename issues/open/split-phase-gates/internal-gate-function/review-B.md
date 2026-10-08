# Review B: internal-gate-function

Date: 2026-10-07
Phase: check.review (initial, blind)
Base: `8f3ec3d53ab524c3430375eff6b5cc972f269eda`
Reviewed head: `01b4a0b00fdf409374c7f973def12df02d5af33b`
Verdict: **fix**

Read brief, plan, design, implementation report, configured checks and ponytail guidance before reviewing the whole diff. Debate is off, so B positions/rebuttal are absent as expected. No peer review was read.

## Fixes

### F1: The recorded page-assembly-prep route halted before its gate

Source: the actual committed Claude run at `recordings/pre-page/child-transcript.jsonl`, session `318dae00-4a1e-4c1b-a3ba-ccaeaf936929`, agent `a8c0900dd6880209b`. Its final assistant response says: “the pre-page gate did not run as a route entry.” It explicitly reports `HALT: INVALID_CONFIG` in analytics, then runs the coverage script only as a diagnostic. The driver seeds `analytics-config.yaml` with only `container.type`, which that real route rejects for missing schema/consent/tracking/security inputs. The agent also reports the missing analytics integrations file.

Consequence today: criterion 5 has no successful real pre-page-gate run. Nevertheless `scanHaltEvidence` at `.claude/workflow/scripts/run-internal-gate-function-proof.ts:448-463` recognizes only assistant lines beginning with `HALT`. This real response embeds the verdict in prose, so the run manifest records `halt_evidence: []` and `verdict: non-blocking`. Driver-side verifier success is accepted without evidence that the agent reached and completed the gate. The replay test checks verifier output, so it accepts this failed-route recording. The implementation report incorrectly claims criterion 5 is complete.

Evidence: existing `.temp/internal-gate-function-proof/stages/run-pre-page/manifest.json` and committed transcript agree on the session/agent; the manifest labels this run non-blocking. Targeted replay rerun passes all 11 tests, including this recording.

Required repair: supply valid route inputs, require evidence that the actual gate completed with a finding, reject this recorded halted route regardless of its phrasing, and capture a successful real page-assembly-prep run. Correct the report. Guard the actual observed failure in a test without requiring exact prose.

Hits brief criterion 5, plan C5/D8/D9, and the design's requirement that the agent follow the changed gate and proceed without HALT. The required new live run belongs to A under check.repair handoff rules.

### F2: Re-recording after a gate change reuses old sessions and assigns new hashes

Source: the documented re-record action emitted by the new drift tests, `bun .claude/workflow/scripts/run-internal-gate-function-proof.ts --record`, after changing a gate and committing it. Existing run manifests in this worktree are at `7a88fc89d`, while reviewed HEAD is `01b4a0b00`.

Trace: `main` rebuilds the consumer when its revision changes, but `runStageValid` at driver lines 541-548 checks only verdict and evidence-file existence. `runStage` returns those cached manifests at lines 552-553 without comparing their revision or gate identity. `writeRecordings` at lines 712-713 then labels the old transcripts/projects with the NEW consumer revision and NEW gate-text hash.

Consequence: the required gate-text re-record action can clear the drift test without running either changed prompt. Both recordings falsely claim evidence for the current text. This defeats criterion 5's ongoing proof and D7/D9's explicit re-record requirement.

Required repair: invalidate cached run evidence when the relevant source/gate identity changes and export metadata from the identity actually exercised. Verify the re-record path cannot relabel old real evidence as a new run.

### F3: Required attribute-order and ID-binding scenarios have no catching test

Source: plan C1 explicitly requires attribute-order-only success plus a named finding. C2 explicitly requires ID mismatch to fail. D6 planned separate fixtures for both. The new fixture root contains only two fidelity descriptors: class order and missing section. The live fidelity recording uses the same `data-section`, `id`, `class` attribute order as its mockup. Searching existing `*.test.ts` shows this new file is the only verifier test consumer, and it discovers only those two fidelity descriptors.

Consequence: a gate that blocks attribute-order-only changes, or a verifier that loses its ID-binding rejection, can pass the leaf's entire fidelity proof. Missing-section failure is a different outcome and does not test either. There is also no demonstrated deliberate break turning the new behavior test red in the implementation report.

Required repair: cover the two named outcomes at their real boundaries and provide the required deliberate-break evidence. Attribute-order findings are agent-level judgment per D1, so prove the report records the attribute-only difference rather than relying on an unrelated class finding.

Hits plan C1/C2/D6 and brief criteria 1/2. This is a criterion-based test gap, not a request for optional extra coverage.

### F4: The default route still instructs the gate to repair form differences

Source: real whole-build/omitted-target invocations resolve to `phases/whole-skill-default`, documented in `.claude/skills/dev-build-astro/SKILL.md`, route table at line 363. At `subroutines/phases/whole-skill-default.md:767-769`, the Phase 7B gate still instructs the agent to confirm no markup/class drift and inline a shared component whenever its markup/classes differ from the mockup.

Consequence: on this supported route, a shared component with reordered classes or equivalent markup is still ordered to be replaced before the newly changed checklist says form differences must be recorded without fixing. The gate has conflicting operational instructions and retains the form repair behavior this leaf removes.

Required repair: apply the same function/form split to these two instructions inside Phase 7B. Preserve functional failures and record form differences without forcing inlining.

Hits plan D5's duplicated-gate consistency and brief criterion 1. This finding concerns the gate's required action, not its exact wording.

## Verification and scope

- `bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts`: exit 0, 11 pass, 0 fail, 31 assertions. Rerun justified by the specific concern that the halted recording is accepted.
- Inspected both actual assistant transcripts, recorded projects, gate reports and metadata. Fidelity run records its class-order finding and passes. Pre-page run fails criterion 5 as F1 describes.
- Reviewed both verifier changes and unchanged contracts they call. Section-key/object checks, component mismatch, required content fields, canonical data, image wiring, dynamic/duplicate markers and ID rejection remain. Form demotion itself is present.
- Used implementation report evidence for configured parity/contracts/selftest and typecheck. No code changed during review, so full checks were not repeated. No new live session was needed to establish the recorded failure.
- Opened the changed gate behavior pages, whole-default sibling and unchanged `SKILL.md` route documentation. No human documentation was changed. No `AREA.md` occurs in the diff, so no changed-area path listing applies.
- `Test-Change:` trailers in the reviewed target range `8f3ec3d53ab524c3430375eff6b5cc972f269eda..HEAD`: **none**. Inspected the path rule in akrogon's `src/test-files.ts`. Matching fixtures/tests in this leaf diff are newly added, so no old assertion/fixture was modified or deleted and no trailer was required. Local `main` predates the supplied review base and its larger range includes earlier leaves' trailers, outside this review diff.
- No operator-only action or credential blocker found. No Nits retained. No review code commits made.

Reusable lesson recorded in the registered checkout's `learnings/history/2026-10-07-internal-gate-proof-route-completion.md` and appended to `learnings/LESSONS.md`, left for the operator to commit.

## 2026-10-07 check.repair

Read both reviews of `01b4a0b00` before repairs. Repair head: `cbe6817fe`. No plan/design edits, live launches, external mutations or merge checks.

### Repaired

- **B F2:** `948cea275` adds the reproducing test and import-safe driver entry point. `367ee3e0c` rejects cached runs from a different HEAD or with a failed/halted verdict, refuses exports whose run revision differs from the consumer, and derives exported revision/hash from the exercised run. `cbe6817fe` makes the prior-revision test independent of future re-records and includes its required `Test-Change:` trailer. Checksum updates touch only the new test entry.
- **B F4:** `e42d66181` changes the two Phase 7B introductory instructions in the default route. Before: require no markup/class drift and inline a shared component on any such difference. After: require section/content/binding presence, retain functionally matching shared components, and record markup/class differences as findings. Verified by the commit diff, with the blocking checklist retained.
- **A F1:** `c4e7c2aeb` changes the final composition checklists in `post-build-gate.md` and `whole-skill-default.md`. Before: require structured-entry counts and zero pages with zero structured entries. After: report sections present plus marker findings, and fail when a declared section or its content is missing. CUSTOM-wrapper checks remain blocking. Both copies have the same repaired instructions.

### B F2 fail-before/pass-after

Command: `bun test --isolate ./.claude/hooks/tests/internal-gate-proof-resume.test.ts`.

Before the fix, using the actual earlier recording revision:

```text
error: expect(received).toBeNull()
Received: {
  stage: "run-fidelity",
  revision: "7a88fc89d38d7fada38d387c3cd52ff847b6f31b",
  verdict: "non-blocking",
}
(fail) re-recording at a new revision rejects the earlier live run
(pass) an interrupted proof can reuse a completed run at its current revision
1 pass, 1 fail, exit 1
```

After the fix: both cases pass, exit 0. The final test uses the actual parent commit as its earlier revision, so updating the recordings to HEAD does not invalidate the regression scenario. Combined leaf replay/resume check at repair head: **13 pass, 0 fail, 33 assertions**, exit 0.

### Handed to A

- **B F1:** required successful live page-assembly-prep run, including valid analytics/route inputs, completion-evidence validation in the driver, a regression for the observed halted recording, replacement recording and corrected implementation report. This is the live-proof unit, not repaired by a diagnostic verifier pass. The existing session log has machine-readable `status: halted` and `result: "HALT: INVALID_CONFIG"`; it is available at `.temp/internal-gate-function-proof/stages/run-pre-page/evidence/session-log.md`. Use the existing structured log contract rather than expanding the fragile prose regex. Preserve evidence that the intended gate actually completed with findings.
- **B F3:** missing planned attribute-order and ID-binding proof units (D6/C1/C2), including the agent-level attribute-only finding evidence and required deliberate-break output. Missing planned units and the needed live recording belong to A. Neither is covered by the current green replay suite.

### Proof status

The targeted leaf suite exercises C1 class order, C2 missing section, C3 marker-free content and C4 missing declared section, plus recorded verifier replay/hash matching. C1 attribute-only outcome and C2 ID mismatch remain uncovered as B F3 records. C5 remains unfulfilled as B F1 records, and no live proof was launched in B's repair pass. These gaps are explicitly handed to A, not claimed complete.

Configured checks at repair head:

- `AKROGON_BASE=8f3ec3d53ab524c3430375eff6b5cc972f269eda sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`: exit 0. Parity **17 pass, 0 fail**. Contracts `contracts: ok`, with existing backlink `outputs_written` warnings. This executes the commands required by the configured `parity`, `contracts`, `test` and `test_changed` entries.
- `bun run hooks:selftest`: exit 0, **2169 pass, 0 fail, 15872 assertions, 148 files**, 98.33 seconds. Full log: `/tmp/akrogon-1000/internal-gate-functi-cd4f4dd970cf/internal-gate-repair-selftest.8i3hqv` (allocated by `mktemp` under the leaf's exported TMPDIR).
- `bun run hooks:typecheck`: exit 0.
- `git diff --check 01b4a0b00fdf409374c7f973def12df02d5af33b...HEAD`: exit 0. Worktree clean after the five repair commits.

No operator action is open. B retains no reusable Nit requiring another lesson entry. Requested destination: `check.fix` because B F1 and B F3 are handed to A.

## 2026-10-07 check.review after check.fix

Prior reviewed head: `01b4a0b00fdf409374c7f973def12df02d5af33b`.
B repair head previously verified: `cbe6817fe3bff6ff0e92806dd149951bc4e96a51`.
Reviewed head: `cdaeaf0fc6e27e196193f83389d32e330f0e526a`.
Verdict: **nits**.

Inspected A's remaining repair diff `cbe6817fe..cdaeaf0fc`, the updated implementation report and actual replacement recordings. B's earlier repairs remain as recorded above. No unrelated initial implementation was re-reviewed and no code was changed.

### Earlier findings confirmed

- **B F1 resolved:** the driver seeds complete analytics inputs and reads structured session-log status before accepting a run. Halted logs are rejected even with no matching HALT prose. Actual new pre-page session `a0030dfe-46cc-4744-9c80-d47e12365655`, child `a68480a66305f803e`, completed layouts, analytics and `phases/pre-page-gate`. The committed assistant transcript explicitly reports manual checks 1–8 passing, 2 declared sections with content and 8 marker findings. The captured session log has `status: success` and documents the gate completion. This replaces the earlier diagnostic-only halted recording.
- **B F2 resolved:** current-revision cache reuse and earlier-revision rejection both pass. Replacement metadata identifies the exercised `d31f95d95ec3294413ce3724f40c46695428afe3` revision, not the later recording-export commit. Gate hashes match the unchanged gate text.
- **B F3 resolved:** the new attribute-only fixture exits 0, and the new ID-mismatch fixture exits 1 naming the mismatch. Actual fidelity session `7e65f035-8083-4a71-9572-8da4b82e432a`, child `ac54fe432d9da18d8`, records a separate Hero attribute-order finding while Services supplies the class-order finding. The captured `fidelity_report` identifies both components and differences, with no blocking failures. The implementation report records the deliberate class-finding-to-error break, red fixture/recording tests and restored green result.
- **B F4 and A F1 remain resolved:** default fidelity instructions preserve functional shared components, and both final checklists judge section/content presence with marker findings. No repair reverted either correction.

### Verification

`bun test --isolate ./.claude/hooks/tests/internal-gate-function.test.ts ./.claude/hooks/tests/internal-gate-proof-resume.test.ts`: exit 0, **17 pass, 0 fail, 44 assertions**. Rerun specifically verifies the newly added attr/ID and halted-log cases plus the replacement recordings. Actual transcripts, recorded projects, metadata and captured session logs were inspected, rather than inferring route completion from verifier replay alone.

The updated report records full selftest **2173 pass, 0 fail, 148 files**, parity **17/0**, contracts passing and typecheck passing at repair head. No missing evidence or additional correctness concern warrants another full-suite/live run. No `AREA.md` was changed. Changed-file documentation concerns were already corrected by B.

`Test-Change:` trailer in A's repair range:

```text
Test-Change: .claude/hooks/tests/internal-gate-proof-resume.test.ts B F1 adds halted-session regression coverage; existing resume assertions unchanged
```

The cited source is the actual earlier halted pre-page run in B F1. Existing assertions remain unchanged and the added tests address that failure. Recording replacements are sourced by B F1/B F3 and the documented successful new sessions, rather than weakening the old verdict expectations. No trailer in the recording commit, which was authored by A; the skill's repair trailer requirement applies to B's own commits.

### N5: Re-recording left one recorded helper's checksum stale

Concern/reproduction: `cdaeaf0fc` adds a filename comment to the recorded fidelity `project/src/utils/inner-content-styles.ts`. Its actual SHA-256 is `c8c1e07f94357c89eedf636a7e6482f3efdeeadbf58bf6af2a3bc52844fcb08d`, while `.claude/hooks/checksums.json` still pins `ecf4792cbc827d09ad8964134c4fbeae5356317c66afa88a4d399aefb1167de9` for that file. `.claude/hooks/AREA.md` documents this registry as hook-file hashes.

Deferred because the file is recorded project evidence, replay never executes this helper, checks pass, and no active consumer of this hook registry was found that would reject the recording. This does not affect either gate outcome. Evidence that a real check/runtime integrity consumer uses this registry entry and rejects the recording would promote it to a Fix. No optional repair was made during review.

Reusable N5 recorded under registered-checkout `learnings/history/2026-10-07-recording-helper-checksum-refresh.md` with one LESSONS entry, left for the operator to commit. No operator actions or remaining Fixes. Requested destination: merge.

## 2026-10-08 merge, solo attempt 6afcb0c9-e31a-412e-9ed7-2785f2c98344

Prior reviewed head: `cdaeaf0fc6e27e196193f83389d32e330f0e526a`. Old base: `8f3ec3d53ab524c3430375eff6b5cc972f269eda`. Fetched origin and rebased onto `90b1701f7b0f3c46e2dcb9b060424bf42c877716` (origin/main). Resolved head: `23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0`. Refreshed AKROGON_BASE from config to the rebase target.

Three conflicts were successive updates to `.claude/hooks/checksums.json` at the end of the registry. Kept all true remote entries and the leaf's new/resume-test hashes at each replayed commit. No code, tests or recordings changed in conflict resolution. Parsed registry and scoped test evidence are checked by the subsequent runs.

Range comparison command: `git range-diff 8f3ec3d53ab524c3430375eff6b5cc972f269eda..cdaeaf0fc6e27e196193f83389d32e330f0e526a 90b1701f7b0f3c46e2dcb9b060424bf42c877716..23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0`. Full output: `merge-range-diff.txt` beside this review. All substantive patches are unchanged; differences are checksum insertion/update context on the new main.

`bun install --frozen-lockfile`: exit 0, 610 installs checked, no changes. Configured checks running on the resolved head before merge checks.

Configured checks passed on rebased head `23a062d5a`: parity, contracts, their configured `test` and `test_changed` composite commands, then hooks:selftest. Selftest: 2325 pass, 0 fail, 16372 assertions across 158 files, 101.82 seconds. Command exit 0. Log: `/tmp/akrogon-1000/internal-gate-functi-cd4f4dd970cf/internal-gate-merge-checks.WzGk0e`. `bun run framework:verify` is the sole configured merge check and runs after those checks.

Completion-owner context gathered: `split-phase-gates/ISSUE.md` and all three leaf briefs (`gate-route-binding`, `deferred-gates-enable`, `internal-gate-function`). Other leaves are still open (`implement` and `plan.synthesis`), so this leaf alone cannot complete the epic. Broadcast will run only if the command prints a completion line.

`bun run framework:verify`: exit 0. Core lane completed in 1788.89 seconds; all configured merge checks passed. Full log: `/tmp/akrogon-1000/internal-gate-functi-cd4f4dd970cf/internal-gate-merge-verify.ksPgiX`. Intermediate `[FAIL]` layout/visibility/scenario lines in variant-parity were intentional negative fixtures, each accepted with `[PASS] fixture ... (expected failure ...)`, not red checks. The final aggregate status is 0. No source changes followed this successful run.

Initial `merged --check` was refused because framework verification generated an untracked Python bytecode cache. Removed only `verify-canonical-pull-fixture.cpython-314.pyc` and its now-empty `__pycache__` directory, restoring the previously clean worktree; no source/integration change and no rerun needed. Repeated `merged --check --attempt 6afcb0c9-e31a-412e-9ed7-2785f2c98344`: `ok`. Tested head `23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0` accepted.

Final `akrogon phase internal-gate-function merged --slot B --attempt 6afcb0c9-e31a-412e-9ed7-2785f2c98344`: exit 0, `moved merged`. The command owns the push; no manual git push ran. No `issue complete` or `epic complete` line was printed, so no broadcast was sent.
