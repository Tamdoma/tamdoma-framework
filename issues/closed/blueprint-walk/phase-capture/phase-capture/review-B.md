# Review B: phase-capture

Base: `4df23a318952ac59dec0a1922c55e7e4eec6666c`
Reviewed head: `a9747063b0cd0450543c89cb94500d8703df3a21`
Date: 2026-10-17
Verdict: **fix**

Initial blind review. Debate is disabled and no positions-B.md or rebuttal-B.md exists. Reviewed the full implementation diff against brief.md, design.md, plan.md, implementation/report.md, the installed standing design, the resolver, session launcher, receiving handoff contract and capture consumers. No code was changed or committed.

## Fixes

### F1: Missing durable omitted-operator-value stop case

Source and gap: design.md, Standing design, requires two distinct outcomes: a durable case whose recorded operator values omit one required ask-user value, and a one-time historical reproduction of copy-prep's missing wireframe. The only recorded stop, `landing/prep-missing/01-copy-prep/draft-report.json`, reports only `wireframe_path`. Its operator-values.json supplies all four campaign values. The real-resolver MISSING test in `.claude/hooks/tests/phase-capture.test.ts` likewise supplies those values and asserts the same historical wireframe gap. There is no independent omitted-operator-value case.

Consequence today: criterion 2's durable negative proof is absent. The stop proof depends entirely on the producer defect that landing-copy-sequence is explicitly required to remove. The existing recording proves the historical gap, not the separately required durable refusal when operator input is omitted.

Required result: retain the historical recording and add the designed case using the existing capture entry and a recorded overlay that omits a required operator input. Prove that the resolver names that missing input and no session launches. Use the existing runner and recording helpers. No new proof machinery or product change is needed. This is the explicit design outcome supporting brief criterion 2, not an extra edge case.

### F2: No behavioral deliberate-break evidence for the new machinery

Source and gap: the installed standing design requires new behavior to show one deliberate break turning its test red. Plan.md cites `phase-capture-test-red` as that evidence, but both kept red logs fail before tests run: one cannot import `js-yaml`, and the other cannot resolve the incorrect `../workflow/scripts/lib/phase-capture` import. Neither reaches a capture assertion. The report supplies green machinery runs but no deliberate behavioral break.

Consequence today: the claimed fail-first evidence does not demonstrate that the new proof detects a broken launch gate, provenance, or staging behavior. This is a material verification gap under the standing design's machinery proof and deliberate-break rules.

Required result: use an existing planned test, deliberately break the behavior it guards in a disposable copy, record its assertion failing, restore the behavior, and record the current test passing. Do not count import/setup errors as the behavioral red. No new test is required.

Evidence read with `akrogon log`:
- `check phase-capture-test-red: 1 implementation/check-phase-capture-test-red-1792271196084-1022215.log` — missing js-yaml, 0 pass, 1 error.
- `check phase-capture-test-red: 1 implementation/check-phase-capture-test-red-1792271203377-1025077.log` — incorrect module path, 0 pass, 1 error.

## Verification

- `check phase-capture-machinery: 0 implementation/check-phase-capture-machinery-1792272932606-2128970.log`: 3 pass, real resolver and validator, synthetic AMBIGUOUS clearly labelled. This run follows the latest test and helper edits.
- `check capture-prep-missing: 0 implementation/check-capture-prep-missing-1792271865263-1506288.log`: wireframe_path MISSING, no session, consumer and trust-entry absence confirmed.
- `check capture-research: 0 implementation/check-capture-research-1792272883783-2027678.log`: real research session, 371361 ms, $1.4771786000000002, cleanup absence confirmed. The committed meta identifies session `8cb4bc36-80af-4be2-836b-692e2b3fa8b9`, revision `444a7c1d158484efcbfd2ef1f296e0a39721e46e`, date, blueprint, phase, command and operator-values file. The capture implementation and overlays at that recorded revision are byte-identical to the reviewed head.
- `check cheap: 0 implementation/check-cheap-1792272961297-2129613.log`: inspected the kept full cheap gate output. The report records `akrogon verify` green at d3d52634788dcc7ba5a2b62a0c2bc6ffe332cfe7. The subsequent three commits change only commit metadata, with no tree change. No planned check or runner configuration was removed, filtered or disabled.
- `check review-B-current-replays: 0 implementation/check-review-B-current-replays-1792273164390-2249646.log`: reran the exact planned combined replay command after the shared-helper changes, following the configured locked dependency setup. 145 pass, 0 fail, 942 assertions. Read the kept log with `akrogon log`. This covers client-voice-spine, capture-failure-layouts and capture-failure-mode on the reviewed head.

The resolver report's draft is written directly as the handoff. Recorded research required inputs trace to the resolver's shared-business source. Driver overlays are recorded rather than hidden handoff literals. Staged artifacts use the shared token-replacing copy before drafting. Launch requires RESOLVED. Existing landing recordings are untouched. The session-result persistence fix is exercised by the final real capture, whose cost and result are present.

No live mutations were performed during review. Readiness has no missing environment names. No operator action is required for these findings.

## Documentation

Opened `docs/reference-index.md`, `.claude/workflow/AREA.md`, `.claude/workflow/orchestrator/handoff-schema.md` and the capture driver's changed header. No documented product behavior changed. No AREA.md appears in the reviewed diff. No lesson removal appears in the diff.

## Test-Change trailers

The changed-file rule is `/home/ivan/Work/infra/akrogon/src/test-files.ts`. It classifies capture drivers and overlays under tests/fixtures as test files. All trailers in base..HEAD are listed below.

Judgment: the two edits to the newly introduced phase-capture.test.ts correct its import depth and async invocation/setup. They do not change an established product expectation. The driver migration is required by brief criterion 3 and plan D1/D8. The shared helper movement and result-file reader correspond to D1 and the observed empty stdout/cost failure, followed by the successful recorded real capture. All other cited files are additions implementing D5/D6/D9, not edits to previous recordings or assertions. No unjustified removal or weakening of an existing assertion was found. F1 and F2 remain separate proof gaps.

```text
Test-Change: .claude/hooks/tests/phase-capture.test.ts planned test correction: captureStage is async (launch path awaits), and the copy-prep MISSING case seeds voc_research_path and output_path so the only unresolved field is the intentionally omitted wireframe_path
Test-Change: .claude/hooks/tests/phase-capture.test.ts planned test correction: workflow scripts resolve two levels up from hooks/tests, not one
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts rewritten onto the captureStage entry (plan D5-D9): driver migration required by the brief's single-capture-entry rule
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts generic helpers moved to .claude/workflow/scripts/lib/phase-capture.ts and re-exported (plan D1); runSession reads the durable result file after the session-trace fix
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/happy/copy-execution.json new recorded overlay (plan D5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/happy/copy-prep.json new recorded overlay (plan D5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/happy/copy-verify.json new recorded overlay (plan D5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/happy/research.json new recorded overlay (plan D5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/neutral/copy-prep.json new recorded overlay (plan D5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/no-voc-approved/copy-prep.json new recorded overlay (plan D5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/no-voc/copy-prep.json new recorded overlay (plan D5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/prep-missing/copy-prep.json new recorded overlay (plan D5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/research/research.json new recorded overlay (plan D5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/stop/copy-prep.json new recorded overlay (plan D5); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/prep-missing/01-copy-prep/draft-report.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/prep-missing/01-copy-prep/operator-values.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/prep-missing/01-copy-prep/stop.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/prep-missing/meta.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/captures/posttool-toolu_014xHv1LNWedvS5g4WFXkrU7.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/captures/pretool-toolu_014xHv1LNWedvS5g4WFXkrU7.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/captures/subagentstop-a38b1291ef61af635.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/claude-result.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/draft-report.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/handoff.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/operator-values.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/research-after.md new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/return.txt new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/session.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/01-research/transcript-child.jsonl new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/artifacts/workspaces/landing-pages/logs/writing/write-research-voc/2026-10-17-month-end-close-review-research-research.md new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/artifacts/workspaces/landing-pages/orchestrator/handoffs/landing-research-info-gathering-research-001.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/artifacts/workspaces/landing-pages/user/research/month-end-close-review/voc-research-draft.md new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/research/meta.json new recorded capture artifact under the resolved-draft entry (plan D6/D9); no existing expectation changed
```


## 2026-10-17 check.repair — slot B

Head remains `a9747063b0cd0450543c89cb94500d8703df3a21`, identical to the initial reviewed head. Read the current brief, design, plan, implementation report and all available review files. Only review-B.md exists. The authoritative state is check.repair.

`check repair-B-intake: 0 implementation/check-repair-B-intake-1792273285899-2327971.log` confirms the unchanged head, clean worktree, available reviews and current MISSING/AMBIGUOUS cases. Read back with `akrogon log`.

No product defects or operator actions are listed. Both Fixes concern missing proof cases or recordings that the existing runner and helpers can execute. Under check-issue's check.repair rule, these go to A. No code, test, fixture, plan or design was changed, and no commit was created. Earlier green verification remains applicable to the unchanged inputs. No checks or live captures were repeated because this pass changes only the handoff artifact and routes to check.fix rather than merge.

### Handed to A

- **F1 — brief criterion 2 and design's durable deliberate break:** use the existing `captureStage`, resolver CLI, landing capture driver and recording helpers to add and record an omitted required operator-value case that reports the omitted field MISSING and starts no session. Preserve the separate historical wireframe stop recording. Exception: missing case/capture/recording using existing machinery.
- **F2 — standing design's behavioral deliberate-break proof for criteria 1–3:** use an existing planned `phase-capture.test.ts` test and a disposable implementation copy to record a deliberate behavior break causing an assertion failure, then restore and record green on the current code. The import/setup failures do not supply this evidence. Exception: missing proof recording using the existing test runner, with no new machinery or product repair needed.

Next requested phase: check.fix, slot A. Neither finding requires a locked-decision change, new live authorization, sibling work or an operator action.


## 2026-10-17 check.review — repair re-check, slot B

Prior reviewed base: `4df23a318952ac59dec0a1922c55e7e4eec6666c`.
Prior reviewed head: `a9747063b0cd0450543c89cb94500d8703df3a21`.
Reviewed repair head: `961c33adde8eb77883b240b9ea46b8056c7413f7`.
Verdict: **ready**.

Reviewed only `a9747063b..961c33add`: commits `8fe96fe5575d280c03034069a3c67c8f2502c575` and `961c33adde8eb77883b240b9ea46b8056c7413f7`, plus the added check.fix report evidence. No check.fix branch refresh occurred, so no range-diff is needed. The worktree is clean. No code was changed or committed by B.

### Earlier findings

- **F1 resolved.** The new `prep-omitted-value` case runs through the existing capture entry, stages the recorded research, and loads a committed operator overlay without `cta_goal`. Its real resolver report names `cta_goal` MISSING and supplies an ask_user action. The stop and meta name that field, sessions is empty, and no session.json or handoff.json exists. The historical prep-missing recording and old happy recordings are unchanged. The recorded code revision matches the reviewed capture code. The wireframe gap remains visible alongside the omitted campaign value, without being the only reason for refusal.
- **F2 resolved.** Read the deliberate-break log: changing the stopped result to resolved makes both MISSING and AMBIGUOUS tests fail at `expect(result.status).toBe("stopped")`, with Expected stopped / Received resolved. Restored code passes all 3 tests. These are behavioral assertion failures, not import/setup errors. The temporary mutation is absent from the committed repair diff.

### Verification evidence

All cited evidence was read back with `akrogon log`; paths below are relative to this leaf.

- `check capture-prep-omitted-value: 0 implementation/check-capture-prep-omitted-value-1792273503107-2468557.log`: real resolver records wireframe_path and cta_goal MISSING without launching; consumer and trust-entry absence confirmed.
- `check deliberate-break-red-2: 1 implementation/check-deliberate-break-red-2-1792273456427-2445603.log`: 1 pass, 2 assertion failures under the deliberate mutation.
- `check deliberate-break-green: 0 implementation/check-deliberate-break-green-1792273467886-2453784.log`: restored implementation, 3 pass.
- `check fix-rerun: 0 implementation/check-fix-rerun-1792273558745-2479865.log`: 13 pass across phase-capture, capture-failure-layouts and capture-failure-mode after the final repair changes. Existing tests and helpers were not changed by the repair.
- `check cheap: 0 implementation/check-cheap-1792273589773-2493339.log`: current required checks; report records `verify leaf 961c33adde8eb77883b240b9ea46b8056c7413f7: green`. No check filters, skips or runner changes appear in the repair.
- `check recheck-B-artifact-proof: 0 implementation/check-recheck-B-artifact-proof-1792273637709-2521162.log`: B independently checked the committed missing-field/ask_user result, omitted overlay key, stop/meta consistency, absence of session/handoff, recording revision equality and preservation of historical recordings and machinery tests.

No missing evidence or specific concern requires another test or live capture rerun. The research entry implementation and research inputs are unchanged, so its previous live proof remains applicable. No documented product behavior changed. The updated driver header describes the added negative capture case. No AREA.md, lesson, product skill, resolver, launch gate or test assertion changed in this repair.

### Repair Test-Change trailers

All six additions/changes follow review F1 and the design's durable omitted-value outcome. The driver addition invokes existing machinery, the new overlay deliberately omits cta_goal, and the four recording files are additions. No existing expectation was changed or weakened. Literal trailers in the repair range:

```text
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts adds the prep-omitted-value case entry (review-B F1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/operator-values/prep-omitted-value/copy-prep.json new recorded overlay omitting cta_goal (review-B F1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/prep-omitted-value/01-copy-prep/draft-report.json new recorded capture artifact (review-B F1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/prep-omitted-value/01-copy-prep/operator-values.json new recorded capture artifact (review-B F1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/prep-omitted-value/01-copy-prep/stop.json new recorded capture artifact (review-B F1); no existing expectation changed
Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/landing/prep-omitted-value/meta.json new recorded capture artifact (review-B F1); no existing expectation changed
```

No remaining Fixes, operator actions or B-held Nits. Request merge.


## 2026-10-17 merge — applied stack red

Attempt: `a28ea55b-d05d-4ad6-9dd0-c995170c27e8`.
Built on/rebase target: `e8668e9fc9fceb661695d1297989c2de3748478f`.
Tested stack head: `0643c7e8ec9e70f2a9d5732ef2e6c77b777b2b1d`.
Prior reviewed phase-capture head: `961c33adde8eb77883b240b9ea46b8056c7413f7`.
Members: coverage-roles, schema-guide-types, meta-summary-table, mockup-dependency-kinds, template-faq-headings, font-variables, fidelity-wrapper-root, residue-verdicts, media-identity, motion-probe-scroll, noindex-dist-root, body-links, brand-override.

The command had already applied the stack. B confirmed HEAD equals the supplied top and the worktree is clean. B fetched nothing, rebased nothing, edited no code and made no commits. Gathered briefs and ISSUE/EPIC context for all completion owners, including the other leaves under their owner folders.

Executed `akrogon verify --attempt a28ea55b-d05d-4ad6-9dd0-c995170c27e8`. Result: `verify merge 0643c7e8ec9e70f2a9d5732ef2e6c77b777b2b1d: red`.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

`verify verify: 1 implementation/check-verify-1792273987078-2584483.log`. Read with `akrogon log`; hooks:selftest ran 3909 tests, 3907 passed and 2 failed:

1. **M1 — writer-proof integration:** `proof render > writer-generated typed payloads verify from built HTML` throws `RenderCoverageHalt: no composition_maps_path resolved from test-verify or producer handoff`, originating at render-paragraph-coverage/scripts/lib/handoff.ts:45 and writer-proof.test.ts:368. The coverage-roles stack diff introduces that required composition-map input while the existing writer proof does not supply it. This is a plausible direct cause in the applied stack, not an unrelated known-red candidate.
2. **M2 — scratch-root inventory:** `scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout` fails with `checkout-write .claude/hooks/tests/composition-spine.test.ts:1715`. The flagged write is the new writeJsonFile helper introduced by coverage-roles. This stack-added helper causes the inventory failure. The helper's actual scratch-only call flow and the inventory's interpretation need repair by its owning seat without weakening a valid expectation.

Cause trace: `check merge-B-failure-trace: 0 implementation/check-merge-B-failure-trace-1792274014595-2634123.log` shows the newly required input, the existing writer-proof caller and the stack-added composition-spine helper. No retry or known-red run: both failures have plausible causes in the stack diff. No repair is permitted on an applied stack with members. No push, merged check, completion move or broadcast occurred.

Requested `akrogon phase phase-capture check.fix --slot B --attempt a28ea55b-d05d-4ad6-9dd0-c995170c27e8`; the command's resulting disposition is recorded below.

Observed phase result: `stack red; holder turn restarts alone`. The command rejected this batch and restored the holder for a new solo merge turn. This pass ends without a push.


## 2026-10-18 merge — memberless attempt

Attempt: `4e303e19-d92f-4107-9ac6-1acb3c9622ea`.
Built on: `e8668e9fc9fceb661695d1297989c2de3748478f`.
Tested top: `edf36f8068d93091b068a5da2ed46b66cbcc8ec9`.
Members: none. The command applied the holder onto the remote base before this pass. B confirmed the supplied top and a clean worktree, made no code changes, commits, fetches or rebases, and read the completion owner's brief and ISSUE/EPIC context.

`akrogon verify --attempt 4e303e19-d92f-4107-9ac6-1acb3c9622ea` exited 0: `verify merge edf36f8068d93091b068a5da2ed46b66cbcc8ec9: green`.
`verify verify: 0 implementation/check-verify-1792274795981-2641021.log`. The full fast and core verification completed, including browser/integration checks. No advisory failures are configured.

During the run, auxiliary run-check invocations failed before execution with a ZodError rejecting top-level `reported` and `notes` keys. Neither altered the worktree or merge state. The original verification process completed successfully despite that command-layer error. The final merge check below will determine whether it affects completion.

Read the green verification log back with `akrogon log`. `merged --check --attempt 4e303e19-d92f-4107-9ac6-1acb3c9622ea` returned `ok`. The final `merged` command exited 0, printed `moved merged` and `deployed e8668e9fc9fc..edf36f8068d9`. No issue complete or epic complete line was printed, so no broadcast was triggered.
