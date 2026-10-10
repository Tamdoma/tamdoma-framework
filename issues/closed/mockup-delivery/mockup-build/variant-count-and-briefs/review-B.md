# Review B: variant-count-and-briefs

Date: 2026-10-08
Phase: check.review (initial, blind)
Base: `0b980618412a2ebfcf487598b5076bba53050d0c`
Reviewed head: `713afb3876b4ad65c9cdcd27e11eeb39b49fa75e`
Verdict: **fix**

## Findings

### F1 — Supplied-brief validation accepts non-files and does not establish readability

Fix. `.claude/hooks/validation/validate-handoff-schema.ts:860-867` checks existence and stat size but neither file type nor readability for `nonempty: true` paths. Source: an operator-supplied path in `inputs.supplied_briefs`, passed by the orchestrator into the real variant-planner handoff. An existing directory passes and cannot be read as a brief. A file with no read permission similarly passes stat. The planner trusts this validation (Step 1.7) and may begin writing before discovering the bad input. This violates brief/plan criterion 2, which requires unreadable briefs to be refused before planning writes.

Concrete boundary probe: called `validateHandoffSchema` with the same direct variant-planner handoff shape used by the new schema tests, `variant_count: 1`, `verified_inputs: ["supplied_briefs"]`, and `supplied_briefs: [".claude/skills/design-create-mockup"]` (a real existing directory). Result: `{"valid":true,"errors":[]}` plus ordinary output-path warnings. No planner was dispatched and no files were written. Existing tests cover missing and zero-byte files, not existing non-files or unreadable files. Fix the generic nonempty-file boundary without changing ordinary directory-valued path inputs, and add boundary tests.

### F2 — Shared targeted skeleton applies mockup verification to Astro edits

Fix. `.claude/skills/_shared/subroutines/targeted/apply-change.md:53-59` unconditionally requires mockup content coverage and rendered-variant review for every parent skill. Source: a real `dev-build-astro` targeted edit to an existing Astro component. Its wrapper at `subroutines/targeted/apply-change.md:32` explicitly consumes this skeleton, declares `output_path`/`project_name`, and at :52 disallows requiring mockup/writer inputs. The new shared obligations direct its caller into mockup-only verification after a valid bounded code edit. The coverage contract reads a design-create-mockup producer handoff, writer manifest and mockup HTML; an Astro-only edit has none of those obligations or required artifacts. This introduces an unrelated halt or unnecessary mockup work into an existing route, violating this leaf's design scope and the Astro targeted contract today.

Keep the requested post-edit obligations in the design-create-mockup wrapper, or explicitly scope them to that parent's mockup artifacts. Preserve the shared skeleton's other callers. Before/after instruction evidence is sufficient for this docs Fix.

### F3 — Required supplied-brief conflict outcome has no proof

Fix (missing acceptance proof). Brief/plan criterion 3 expressly requires a conflict between a supplied brief and hard requirements to be reported in the assignments and prep log. The sole supplied recording uses a compatible dark-editorial brief with direction `Keep the order-online CTA visible`; its assignments contain no conflicts. Neither proof runner/checker, replay test nor variant-plan fixtures contain a conflict scenario or assertion. The checker at `check-variant-count-proofs.ts:262-275` only proves supplied bytes and hash. Removing Step 9's conflict-report instruction would leave every supplied-brief proof green.

Source/scenario: operator supplies a brief requiring no CTA while client direction requires the order-online CTA. Consequence: the specifically required conflict-report outcome is unverified and can disappear without a blocking check noticing. Criterion 3 itself is the blocking outcome, not a requirement for a particular test filename. Record a real contradictory supplied-brief planner run, verify the named requirement/variant conflict in both assignments and prep log, and show a deliberate break makes that proof fail. A hand-edited recording or a text-presence test of the instructions does not establish the behavior. This required live recording belongs with A under the repair skill's handoff rule.

## Verification and scope

- Read authoritative brief, design, full plan and implementation report (including pass-3 completion), skill ponytail guidance, changed implementation/tests/instructions and committed walk evidence. `debate: no`; positions-B/rebuttal-B are absent as expected. No peer review read.
- Grounded changed behavior in planner, mini-blueprint, targeted wrapper/shared skeleton, the existing mini-blueprint runbook, handoff-schema, mockup kit contracts, coverage contract and Astro targeted wrapper. No AREA.md changes in the reviewed diff, so no changed-area path listing applies.
- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'` succeeded, no dependency changes.
- Recorded replay: `bun .claude/workflow/scripts/check-variant-count-proofs.ts --recording .claude/workflow/scripts/recordings/variant-count-proofs` — PASS one-design, mini-blueprint, targeted, exit 0.
- `bun run test:variant-plan` — 23 fixture outcomes expected (8 pass, 15 refusal), 5 runner/freshness tests pass, exit 0.
- Concern-directed tests: `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema-variant-inputs.test.ts ./.claude/hooks/tests/variant-count-proofs.test.ts ./.claude/hooks/tests/batch-assignment-staging.test.ts ./.claude/hooks/tests/batch-scripts.test.ts` — 72 pass, 0 fail, exit 0. Initial invocation without `./` matched no tests; corrected. An intermediate run without configured `--isolate` produced 9 workspace-path failures from shared process state; the proper isolated harness passed all 72. No claim of a base defect is made.
- Existing report at reviewed head records hooks:selftest 2454 pass/0 fail, hooks:parity 23 pass and contracts:verify success. No code change was made in review; those checks are not repeated. Findings explain the acceptance gaps despite green checks.
- Criterion assessment: 1 recorded; 2 incomplete (F1); 3 verbatim/provenance recorded, conflict outcome unproven (F3); 4 phase walk with real blueprint recorded; 5 no-reference edit recorded and missing target refused; 6 mockup obligations documented but shared scope regresses another caller (F2); 7 removed fields eliminated from examples, contract verification reported green.
- No live mutation, grant use, env-file read, commit or code edit. No operator-only action is open. No Nits held.

## Test-Change trailers

The path rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts` includes test/test-fixture paths. All existing-file changes here add fields/cases rather than delete or relax prior expectations. The 18 fixture citations refer to plan D3's required count_source/provenance outcome and preserve prior expected pass/refusal codes. The three existing test-file citations point to real planner Write and batch dispatch failures/canonical identity integration described in the report and reproduced by the new cases. The new schema-test trailer cites a new file, which needs no prior-source justification. No uncited existing expectation change found.

```text
Test-Change: .claude/hooks/tests/batch-scripts.test.ts added path-manifest normalization case, no existing expectation changed
Test-Change: .claude/hooks/tests/batch-assignment-staging.test.ts added variant-assignments and markdown-brief lane cases with malformed-name guards, no existing expectation changed
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/explore-freely/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-count-0/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-dangling-spec/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-empty-brief/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-landing-empty-field/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-landing-forbidden-variants/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-landing-missing-copy/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-landing-unreadable-copy/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-missing-brief/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-missing-requirement/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-undeclared-requirement/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/fail-unit-missing-key/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/landing-pass/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/pass-count-1/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/pass-count-12/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/reskin-bound/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/shared-structure/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/skills/design-create-mockup/test/variant-plan-fixtures/with-direction/_variant-assignments.yaml design D3 requires count_source/provenance; added required fields, original pass/fail behavior kept
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts added canonical-identity cases proving path/qualified acceptance and preserved refusals, no existing expectation changed
Test-Change: .claude/hooks/tests/validate-handoff-schema-variant-inputs.test.ts added; new test file asserting variant_count/supplied_briefs boundary rules and targeted no-reference acceptance, no existing expectation changed
```


## check.repair — 2026-10-08, slot B

Repair base: `713afb3876b4ad65c9cdcd27e11eeb39b49fa75e`.
Repair head: `9d5cffccdffdb9a86afb68878d84bbc4b13d3984`.

### Repairs

- B F1: test commit `6bacd567c`, fix commits `593f4ca81` and `9affbb256`. Real schema boundary tests pass an existing directory and a nonempty chmod-000 file as supplied briefs. Before fix: 12 pass, 2 fail, both failures `Expected false / Received true`, exit 1. After fix: 14 pass, 0 fail, exit 0. The generic nonempty-file path now requires a regular file, read access and nonzero size. Ordinary path inputs still accept directories. Access errors retain the underlying filesystem reason plus input/path. Test temporary files are removed in finally. Existing assertions are unchanged; the test commit carries the Test-Change source/criterion trailer.
- B F2: docs commits `4fda7598f` and `9d5cffccd` (extra trailing blank line removed). Before: shared targeted Step 7 unconditionally requires mockup content coverage and rendered review. After: the shared skeleton has no mockup post-edit obligations, and the design-create-mockup targeted wrapper contains those same obligations under Post-Edit Obligations. The real Astro wrapper still consumes the generic skeleton without mockup-specific acceptance work. No wording check of prose was added.
- A F1 (criterion-7 examples): test commit `698e31fa4`. Added `variant-handoff-examples.test.ts`, inspecting JSON/YAML fenced examples for the literal removed field keys `subroutines` and `deliverable_path`. This checks executable contract names, not prose wording, and preserves legal `deliverable_paths`. Baseline: 2 pass. Deliberate breaks: inject a `subroutines` JSON field in the planner example, then independently a `deliverable_path` YAML field in mini-blueprint guidance. Each run: 1 pass, 1 fail, exit 1, failing the matching document test. Both files restored byte-for-byte in finally. Final: 2 pass, 0 fail, exit 0. No existing test expectations changed.

### Handed to A

- B F3: required live planner run for a supplied brief contradicting a hard requirement, recording the reported conflict in both assignments and prep log, plus a blocking replay check and deliberate-break evidence. The check.repair skill assigns required live runs to A. Existing compatible recordings prove neither this conflict outcome nor its regression detection.
- B F2 remaining proof: refresh the no-reference targeted recording after moving its post-edit instructions into the owning wrapper. Design's recording contract requires a new recording after targeted-instruction changes. Effective mockup obligations are preserved, and old evidence still replays successfully, but a new live recording is left to A rather than presented as fresh evidence.

### Verification

- Old committed recordings replay PASS one-design / mini-blueprint / targeted, exit 0. No evidence was edited or fabricated.
- Selection-fields and selection-import tests: 17 pass, 0 fail, exit 0. Selection writer itself unchanged.
- `bun run hooks:typecheck`: exit 0 at `9affbb256`.
- Full configured checks and variant-plan proof: results appended after completion below.
- Criteria 1/4/5: existing real walk/targeted recording replay; targeted recording freshness handed to A above. Criteria 2: real handoff boundary cases including both new refusals. Criterion 3: existing provenance/verbatim evidence passes; conflict proof remains handed to A. Criterion 6: obligations scoped to mockups, unchanged selection checks pass. Criterion 7: example regression tests pass and deliberate breaks fail.
- No operator-only actions, no code changes beyond these findings, no Nits held by B. A's Nits were read but not expanded into repair work.


### Completed check results

All configured `checks` commands ran with the printed flock/setup prefix and `AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c`: parity, contracts, test, test_changed and selftest exited 0. Final logs:

- `/tmp/akrogon-1000/variant-count-and-br-25a349863f80/vcb-final-checks-mrhgg0ow/parity.log`: 23 pass, 0 fail.
- `/tmp/akrogon-1000/variant-count-and-br-25a349863f80/vcb-final-checks-mrhgg0ow/contracts.log`: contracts ok, existing backlink-portfolio warnings.
- `/tmp/akrogon-1000/variant-count-and-br-25a349863f80/vcb-final-checks-mrhgg0ow/test.log`: parity/contract checks exit 0.
- `/tmp/akrogon-1000/variant-count-and-br-25a349863f80/vcb-final-checks-mrhgg0ow/test_changed.log`: base-required parity/contract checks exit 0.
- `/tmp/akrogon-1000/variant-count-and-br-25a349863f80/vcb-final-checks-mrhgg0ow/selftest.log`: 2458 pass, 2 todo, 0 fail, 106.72s.
- Variant-plan proof: 23 expected fixture outcomes, 5 tests pass, exit 0. Log: `/tmp/akrogon-1000/variant-count-and-br-25a349863f80/vcb-repair-checks-t4xq7ymb/variant-plan.log`.

The first complete check run passed too; the final run repeats checks after the filesystem-error diagnostic follow-up. The only subsequent change is removing the extra trailing blank line created while moving the targeted instructions; no functional instructions or code changed. `git diff --check 713afb387...HEAD` exits 0, worktree is clean. No merge_checks run. Required live acceptance proof remains with A as listed above, so the requested next phase is check.fix, not merge.


## check.review re-check — 2026-10-08, slot B

Prior reviewed head: `713afb3876b4ad65c9cdcd27e11eeb39b49fa75e`.
B repair head: `9d5cffccdffdb9a86afb68878d84bbc4b13d3984`.
Reviewed head: `e051a51072a69fba2186d74d575dace21eca307a`.
Verdict: **ready**.

Scope: confirmed B's repairs and reviewed A's two repair commits (`9f011faa8`, `e051a5107`) from the B repair head. No original-diff review reopened. No AREA.md changes. A's changes add proof behavior, not a change to the documented mockup behavior. Existing planner/targeted contracts already read remain the governing contracts.

### Findings closed

- B F1 closed by B's readable/non-file boundary repair. Both regression cases pass in this re-check, together with the existing zero/empty/missing/oversupplied refusals.
- B F2 closed. The mockup wrapper owns post-edit checks, shared targeted callers remain generic, and A refreshed the targeted recording against revision `9f011faa8` after the instruction move. The recorded edited HTML hashes to `mockup_after_sha256`, that same hash appears in the selection state, and reference inputs are absent. Transcript shows the actual Edit and execution-log Write.
- B F3 closed. The new real planner run reads a supplied brief forbidding all CTAs while req-1 requires a visible order-online CTA. Assignments report `variant-01`/`req-1` with the contradictory statements; prep log reports the same conflict; source bytes remain verbatim with matching sha provenance and the requirement appendix. Assignments and prep-log snapshots each occur verbatim in the archived child's Bash write commands and equal evidence.json's snapshots. The child's session, handoff and Sonnet model are recorded. A prep-only run is sufficient for this planner outcome; the separate one-design walk continues proving build/review.
- A F1 closed by the supported-field example tests, which pass again. The earlier deliberate-break evidence stands.

No defect introduced by the repair, no open Fix, no B Nit and no operator action.

### Verification

- Printed setup command with flock succeeded, no dependency changes.
- `bun .claude/workflow/scripts/check-variant-count-proofs.ts --recording .claude/workflow/scripts/recordings/variant-count-proofs`: PASS one-design, mini-blueprint, targeted, conflict, exit 0.
- `bun test --isolate ./.claude/hooks/tests/variant-count-proofs.test.ts ./.claude/hooks/tests/validate-handoff-schema-variant-inputs.test.ts ./.claude/hooks/tests/variant-handoff-examples.test.ts`: 19 pass, 0 fail, 47 assertions, exit 0. Includes the stripped-assignments conflict negative.
- Independent scratch-copy deliberate break: replace conflict prep-log.md with `req-1` alone. Replay exits 1 with `FAIL conflict: conflict: prep log reports no conflict`; other three cases pass. TemporaryDirectory removes the scratch copy. Initial probe's output-prefix assertion was too strict (checker repeats the case prefix); the corrected assertion verifies the failure reason and exit code. Committed evidence unchanged.
- A reports full checks at reviewed head: hooks:selftest 2459 pass/0 fail, parity 23 pass, contracts ok, variant-plan and test_changed green. No missing check evidence or specific remaining concern justifies repeating the full suite.
- `git diff --check 9d5cffccd...HEAD` exits 0. Worktree clean. No code edit, commit, env-file read or live mutation in re-check.

### New Test-Change trailer

`Test-Change: .claude/hooks/tests/variant-count-proofs.test.ts B F3 criterion-3 conflict proof: added conflict replay plus stripped-report negative, no existing expectation changed`

Accepted: cites the required conflict outcome. It adds the fourth replay outcome and a negative check, preserving every previous expected pass/refusal. New recording outputs are actual child writes, not modified old expectations. Earlier B repair test trailer was already recorded in the repair entry.


## merge attempt — 2026-10-08, slot B

Attempt: `c8ac1776-8e1c-4c1e-8ad4-3a95e59f0b40`.
Configured/refreshed AKROGON_BASE and built-on target: `ea4671142400c5f1d30e3d72f19343e4426684ef`.
Recorded stack top and worktree HEAD: `a8313c13bc28961c029e327a405a98120a71eed1`.
Holder's saved rebased head: `855ff326e3b0b9c1b9550a7a6a3c9771ae864bce`.
Carried member: deferred-gates-enable, saved head `4a48372d725088ac4790266237e8a09feb0edfec`, applied tip `0684b9595f4eb584c5dc2b96dd51c0875c865357`.

Confirmed clean worktree and exact recorded top. In accordance with attempt-top mode: no fetch, rebase, commit, direct push or live fixture mutation. Prior plan/report/reviews read in this session; all review Fixes closed. Fresh configured checks and merge_checks run on the applied stack with the printed setup/flock commands and refreshed base. Logs under `/tmp/akrogon-1000/variant-count-and-br-25a349863f80/vcb-merge-checks-uj2ujjxq/`. Results appended below after completion.

Completion context gathered: split-phase-gates ISSUE and all three leaf briefs (gate-route-binding, internal-gate-function, deferred-gates-enable). The first two leaves already have merged state; this carried member is the last open leaf. Its completed outcomes are route-bound post-build checks, required-input validation before launch, functional fidelity/pre-page checks, and enabled architecture/sitemap/consent/schema gates against the completed build. mockup-delivery has other open leaves, so this holder alone does not complete that epic.


### Merge interruption and stale applied top — 2026-10-08

The operator interrupted the running merge pass to rebase onto the checksum-deletion main update. The prior run's parity/contracts/test/test_changed passed and selftest finished with 2743 pass, 13 todo, 0 fail. Its framework:verify was interrupted with SIGINT before a terminal result, and supplies no completed merge proof. No --check, push or phase transition occurred.

Operator-authorized rebase retained deletion of checksums.json and dropped the two checksum-only commits from the combined stack. Current clean branch HEAD is `2d6585cc31ccf6009661ec254e7a41c8de7fb350`.

The repeated merge prompt and live akrogon status still record attempt `c8ac1776-8e1c-4c1e-8ad4-3a95e59f0b40`, top `a8313c13bc28961c029e327a405a98120a71eed1`, built_on `ea4671142400c5f1d30e3d72f19343e4426684ef`. Current HEAD differs from that top. Reviewed akrogon's merge guide and phase.ts: batchCheck rejects a head unequal to record.top, and merge push has the same equality requirement. No supported CLI refresh was found for an applied batch whose holder was manually rebased; restack is reached through non-fast-forward handling after the matching tested-top gate. Running all checks on current HEAD cannot satisfy this stale record.

Pass stopped with no checks rerun, no git mutation, no direct push, no phase command and no batch/state edits. The rebased branch is preserved. Required next step: rebuild the applied merge batch and provide the refreshed attempt/top. This is an attempt-state mismatch, not a code defect or a claimed failed check.


## merge attempt 36691abb — 2026-10-08, slot B

Attempt: `36691abb-28c6-42fd-881d-fdb38e909872`.
Built-on/refreshed AKROGON_BASE: `bab13dc378a44f619af80c0b908851084f540746`.
Recorded applied top and clean HEAD: `ea488d0240587a1afa46f57e196b80e4d9fd074d`.
Carried members: excluded-worker-stop, motion-coverage-probes, deferred-gates-enable, landing-writing-brief, finished-site-review, csp-effective-policy-check.

This refreshed attempt resolves the prior mismatch. No fetch/rebase/commit in attempt-top mode. Every printed checks command and merge_checks.verify runs with the printed flock/setup prefix and the refreshed base. Log directory: `/tmp/akrogon-1000/variant-count-and-br-25a349863f80/vcb-merge-36691-wf7id6gw/`.

Completion-owner context gathered: split-phase-gates ISSUE and its gate-route-binding/internal-gate-function/deferred-gates-enable briefs; csp-authority ISSUE and both csp-contribution-compiler/csp-effective-policy-check briefs. In each owner, all leaves besides its carried final leaf have merged state. Other carried members' owners retain open leaves, including mockup-delivery, phase-outcomes, composition-contract and client-voice-writing. No live fixture mutation is required by this merge pass; prior grants/cleanup evidence belongs to the completed implementation proofs.


### Completed merge checks: red

Tested HEAD: `ea488d0240587a1afa46f57e196b80e4d9fd074d`. Rebase target/built-on base: `bab13dc378a44f619af80c0b908851084f540746`.

Configured parity, contracts, test, test_changed and selftest all exited 0. Selftest: 2857 pass, 9 todo, 0 fail across 195 files. Required merge_verify (`bun run framework:verify`, with configured setup) finished with exit 1.

F4: lint exited 1 with one error; the diagnostics limit hid 12921 diagnostics.
F5: library coverage rejects `targeted/rendered-review` for dev-build-astro and write-content.
F6: both operator-dispositions tests fail with GATE_RECEIPT_UNBOUND at operator-dispositions.test.ts:54 (expected 0, received 1).
F7: schema-version-bumps rejects batch.schema.yaml content changes without a top-level version bump.

Failing output:

```text
framework:verify:fast | lint                               | Diagnostics not shown: 12921.
framework:verify:fast | lint                               | Found 1 error.
framework:verify:fast | lint                               | Exited with code 1
framework:verify:core | framework:verify:rest-a      | hooks:verify-libraries                         | FAIL [library-target-uncovered] .claude/skills/dev-build-astro/SKILL.md -> targeted/rendered-review
framework:verify:core | framework:verify:rest-a      | hooks:verify-libraries                         | FAIL [library-target-uncovered] .claude/skills/write-content/SKILL.md -> targeted/rendered-review
framework:verify:core | framework:verify:rest-a      | hooks:verify-libraries                         | Found 2 context-loading failures
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | error: batch-lane: GATE_RECEIPT_UNBOUND:/tmp/akrogon-1000/variant-count-and-br-25a349863f80/site-review-disposition-MTI6L6/run:/tmp/akrogon-1000/variant-count-and-br-25a349863f80/site-review-disposition-MTI6L6/run/fsr-test-verify
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | Expected: 0
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | Received: 1
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | (fail) operator dispositions survive operator-only pass without batch staging [47.53ms]
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | error: batch-lane: GATE_RECEIPT_UNBOUND:/tmp/akrogon-1000/variant-count-and-br-25a349863f80/site-review-disposition-xGl3Zo/run:/tmp/akrogon-1000/variant-count-and-br-25a349863f80/site-review-disposition-xGl3Zo/run/fsr-test-verify
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | Expected: 0
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | Received: 1
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | (fail) operator dispositions survive mixed fail without batch staging [49.67ms]
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | (fail) operator dispositions survive operator-only pass without batch staging [47.53ms]
framework:verify:core | framework:verify:rest-b      | test:meta-content-coverage            | (fail) operator dispositions survive mixed fail without batch staging [49.67ms]
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |   "error": "SchemaVersionBumpRequired",
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |   "message": "Schema content changed without a top-level version bump.",
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |       ".claude/schemas/batch.schema.yaml"
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |       "Bump the top-level version: field in .claude/schemas/batch.schema.yaml."
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      | Exited with code 1
```

No code changes or commits made on the applied top. Removed only the generated context-loading coverage report change and Python bytecode produced by this run. Routing this red applied batch through check.fix for automatic splitting; no merged gate, push or broadcast occurred.

Observed phase command result (exit 0): `batch split, holder keeps 3 of 6 members`. This pass ends at the split. The holder retains the merge turn pending the fresh merge prompt.


## merge attempt 2edf61f3 — 2026-10-08, slot B

Attempt: `2edf61f3-0e07-45c0-94c2-e05411b76338`. Applied top and clean HEAD: `b23fbf89a1b67ad7b621a3555c8ac27f10eeafb8`. Refreshed AKROGON_BASE/built-on: `bab13dc378a44f619af80c0b908851084f540746`. Members: excluded-worker-stop, motion-coverage-probes, deferred-gates-enable. No fetch, rebase or commit in applied-top mode. Every configured check and merge check runs fresh. Logs: `/tmp/akrogon-1000/variant-count-and-br-25a349863f80/vcb-merge-2edf-mqbd8nsc`.

Completed command results:

- parity: exit 0, 1.84s.
- contracts: exit 0, 5.55s.
- test: exit 0, 7.34s.
- test_changed: exit 0, 7.32s.
- selftest: exit 0, 161.66s.
- merge_verify: exit 1, 612.66s.

### Completed merge checks: red

Tested HEAD: `b23fbf89a1b67ad7b621a3555c8ac27f10eeafb8`. Rebase target/built-on: `bab13dc378a44f619af80c0b908851084f540746`. All configured checks passed; selftest: 2775 pass, 12 todo, 0 fail. Required merge verification completed with exit 1 after 612.66s. F7 persists: batch.schema.yaml content changed without a top-level version bump. No other failing check appeared in the completed log. Previous F4–F6 do not reproduce on this reduced stack.

Failing output:

```text
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      | {
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |   "error": "SchemaVersionBumpRequired",
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |   "message": "Schema content changed without a top-level version bump.",
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |   "context": {
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |     "unbumped_paths": [
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |       ".claude/schemas/batch.schema.yaml"
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |     ],
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |     "repairs": [
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |       "Bump the top-level version: field in .claude/schemas/batch.schema.yaml."
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |     ]
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      |   }
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      | }
framework:verify:core | framework:verify:rest-a      | test:schema-version-bumps                      | Exited with code 1
```

No code changes or commits. Removed only generated Python bytecode from verification. No merged gate, push or broadcast. Routing red applied batch through check.fix.

Observed phase result (exit 0): `batch split, holder keeps 1 of 3 members`. Pass ends at the split, awaiting the fresh merge prompt.


## merge attempt 2be3cd50 — 2026-10-09, slot B

Attempt: `2be3cd50-3d89-46a2-bb9a-d96d62a9c3f3`. Applied top and clean HEAD: `130dcd5ce05d7a408e7e717527a4e9bbe5292d44`. Refreshed AKROGON_BASE/built-on: `ad30b42a0c78d6f07dd3038982d7bdeeffa7dbbd`. Member: excluded-worker-stop. No fetch, rebase or commit in applied-top mode. Every configured check and merge check runs fresh. Logs: `/tmp/akrogon-1000/variant-count-and-br-25a349863f80/vcb-merge-2be3-nf63kvnl`.

Completed command results:

- parity: exit 0, 1.85s.
- contracts: exit 0, 5.44s.
- test: exit 0, 7.33s.
- test_changed: exit 0, 7.3s.
- selftest: exit 0, 163.13s.
- merge_verify: exit 0, 628.13s.

### Completed merge checks: green

All configured checks and merge_checks.verify exited 0 on `130dcd5ce05d7a408e7e717527a4e9bbe5292d44`, base `ad30b42a0c78d6f07dd3038982d7bdeeffa7dbbd`. Selftest: 2742 pass, 12 todo, 0 fail. Full verification completed in 628.13s. F7 does not reproduce on this refreshed base/stack. Existing contract warnings remain advisory. Removed only generated Python bytecode. No code changes or commits.

Merged --check returned `ok` for attempt 2be3cd50. Completion-owner inspection: no issue/epic closes in this batch. phase-outcomes retains residue-triage and phase-close-obligations; mockup-delivery retains motion-coverage-probes and other open leaves. No completion broadcast is expected.
