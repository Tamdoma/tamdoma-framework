# Review B: landing-composition

Date: 2026-10-18
Phase: check.review
Base: d1dcc899d144c39107fa4f3b06c7fadd003696a6
Reviewed head: 4606bbb7153ac98afea48f69cf3129a2a86c88c8
Verdict: fix

Reviewed independently without opening the peer review. Debate is disabled, so no positions-B.md or rebuttal-B.md applies. No code changes or commits made.

## Fixes

### F1: The live proof substitutes an authored component contract for the required producer output

Location: `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts`, `COMPONENT_MAP_SOURCE`; `.claude/hooks/tests/fixtures/composition-spine/landing-inputs/component-library/_component-map.json`; `recordings/landing/`.

Actual source: the required `declared-surfaces/recordings/components/output/_component-map.json` producer recording and the fresh `client-voice-spine/landing/happy` copy. The driver instead stages a new map that adds `comp-section-form` and changes the existing `comp-section-cta` notes to declare an action prop. The captured composition uses the added `comp-section-form`.

Consequence today: the accepted composition references a component absent from the specified producer output, so it cannot satisfy Gate 2's component-reference check against that output. The green recording therefore does not establish the required producer-to-reader good case. This is material to done-criterion 2, design system rules 1 and 3, and the standing design's explicit real-input choice and prohibition on editing the recorded map. The report itself identifies the map substitution as the response to capture-5's action failure. A synthetic combination of two recorded inputs was permitted, an authored replacement for one of them was not.

Evidence: `check review-b-map-proof: 0 implementation/check-review-b-map-proof-1792298654936-2475746.log`, read back with `akrogon log`. Its comparison reports:

```json
{"added":["comp-section-form"],"modified":["comp-section-cta"],"compositionComponentsAbsentFromProducer":["comp-section-form"]}
```

Required repair: stage the specified unchanged producer map, make the composition procedure work with its actual contract, and recapture the walk through the existing driver. Do not hand-edit the recording or add another fixture-only component contract. If the producer itself must change, that needs the design/producer ownership decision rather than disguising it as a fixture adjustment.

### F2: Gate 13 still instructs landing consumers to run the website-only invocation

Location: `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md:357-362`.

Actual source: the committed landing composition and fresh recorded copy, passed to the documented Gate 13 CLI. Gate 12 adds a landing invocation with `--landing-census` and `--offer-slug`, but Gate 13's executable command still requires the absent `content_path` and `ia_path` and omits both census flags.

Consequence today: even after substituting the available landing copy directory for `content_path`, passing `-` for IA, and omitting the legitimately unbound component root, the documented Gate 13 command exits 1 on this leaf's green composition. It reports unresolved `hero`, `problem`, `form` and other sources plus blank shown props. Adding the two census flags to the identical call exits 0, with only the permitted delivery-unverified record. Following Gate 13's command therefore halts valid landing output. This breaks the validator procedure's requirement to run all gates on the new landing route.

Evidence: `check review-b-gate13-probe: 0 implementation/check-review-b-gate13-probe-1792298635014-2449335.log`, read back with `akrogon log`. The wrapper records both actual child exits (website invocation 1, census invocation 0). It uses the committed recording and producer copy directly, with no handcrafted content. The omitted component-root option is valid here because every map entry is unbuilt.

Required repair: make Gate 13 reuse the selected Gate 12 input shape and census flags, then add its action flags. Verify that documented landing invocation against the recorded output. Keep the website invocation intact.

## Verification

- Read the brief, design, complete plan, implementation report, ponytail reference, reference index and affected skill/workflow area entries. Opened the planner, validator, composer and extraction procedures describing the changed behavior. No AREA.md is changed, so no changed-area pointer listing applies. No lesson removal is in the diff.
- The shared route calculation preserves the prior reservation arrays. The family adapter feeds the same resolver, and the checker uses the census for landing section identities and offer routes. Website logic remains on its existing input path.
- Read back `check lc-final-tests: 0 implementation/check-lc-final-tests-1792298496826-2346176.log`: 105 tests pass across landing-composition and composition-spine, including website composition/extraction replay. This is current after the last substantive test/helper/fixture changes. Later commits add trailer citations or recording documentation.
- Read back `check lc-capture12: 0 implementation/check-lc-capture12-1792298466275-2247816.log`: three real sessions, valid handoffs, one completed batch, cleanup absence proved. Accept the run as genuine, but its input substitution is F1.
- Read back `check cheap: 0 implementation/check-cheap-1792298529680-2346868.log`, produced by the reported `akrogon verify` on 22532e1b3. Subsequent commits only supply trailer citations. No configured check is skipped, filtered or disabled by the diff. No full-suite rerun was needed for this review.
- The reported `lc-regress` log ran only three family files, omitting the plan's secondary-conflict file. Filled this evidence gap through the exact planned four-file command after the configured setup under the install lock: `check review-b-regress: 0 implementation/check-review-b-regress-1792298654792-2470885.log`, read back with `akrogon log`. All 46 family tests and all action-check fixtures pass. This gap is resolved, not an additional Fix.
- F2's probe is an expected negative/positive comparison, not an unrelated failing check. Inspection wrappers whose final search/diff returns 1 are not test failures. No known-red or inconsistent-check disposition applies.

| Criterion | Assessment |
|---|---|
| 1: drafts admit without IA/writer manifest | Proven by the current CLI/admission tests and captured draft reports |
| 2: real composition from specified inputs | Blocked by F1 |
| 3: known links/fragments resolve, broken ones fail | Proven by census CLI tests |
| 4: extraction family assignment from census | Proven at the shared family CLI boundary |
| 5: named missing base/sequence halt | Proven by CLI tests |
| 6: reservation routes unchanged | Shared extraction matches the original implementation and reservation fixtures remain green |
| 7: website composition/extraction unchanged | Current spine replay and completed family/action regression evidence pass |

## Test-Change assessment

The appendix lists every Test-Change trailer in base..HEAD, using the installed `src/test-files.ts` path rule, which includes fixture trees and README files under them.

- `27de37876`: new criterion tests and landing replay assertions have the brief as their source. Existing website assertions remain intact.
- `d5d527411`, `fd61a0ce2`: the passing synthetic link/fragment case needs a body claim and a real target heading. The cited CLI failures explain those fixture corrections without weakening the required broken-link/fragment results.
- `cd58e578e`: the added trailing-metadata reproduction cites the real writer output and capture-3 failure. The report records red-before/green-after behavior.
- `cc01feed0`: bare blueprint names match enter-blueprint and the captured handoff. The import addition repairs the new assertion's execution.
- `a83625e78`: the nested plan assertion follows the actual producer's `plan:` document, rather than weakening a valid old expectation.
- `d90e1c134`, `de8c90235`, `fa5b653b7`, `70d44e16e`: genuine capture/recapture provenance is supported by sessions and transcripts. Their claimed criterion-2 sufficiency is rejected under F1 because of the staged map.
- `1f779f425`: recording README change describes the driver and capture tree. No old expectation is removed.
- `4606bbb71`: accurately discloses an authored fixture, but its asserted source does not authorize replacing the specified producer contract. F1 applies.

No deferred Nits or operator-only actions.

## Test-Change trailers, verbatim

```text
Test-Change: .claude/hooks/tests/fixtures/composition-spine/landing-inputs/component-library/_component-map.json authored fixture map (declared-surfaces recording + comp-section-form) added since the plan.synthesis record
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/captures/posttool-toolu_01CBptoyd3y8aczww3EoCxgr.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/captures/pretool-toolu_01CBptoyd3y8aczww3EoCxgr.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/captures/subagentstop-a1b235239c9ef487f.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/claude-result.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/handoff.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/output/_batch-assignments.yaml captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/output/_composition-plan.yaml captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/output/custom/landing-page.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/output/manifest.yaml captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/output/unit-outcomes.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/output/unit-outcomes.json.lock captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/session.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/compose/transcript-child.jsonl captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/captures/posttool-toolu_01MuBw3dwqfnAmY3WGU9LCyM.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/captures/pretool-toolu_01MuBw3dwqfnAmY3WGU9LCyM.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/captures/subagentstop-ac2b9cf7777a7fd17.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/claude-result.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/draft-report.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/handoff.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/operator-values.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/output/_batch-assignments.yaml captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/output/_composition-notes.md captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/output/_composition-plan.yaml captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/output/_vocabulary-manifest.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/output/custom/landing-page.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/output/manifest.yaml captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/output/unit-outcomes.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/output/unit-outcomes.json.lock captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/session.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/finalize/transcript-child.jsonl captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/meta.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/captures/posttool-toolu_01VsNYytpmttUYzMnL7sSDqq.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/captures/pretool-toolu_01VsNYytpmttUYzMnL7sSDqq.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/captures/subagentstop-a19996903af08cd17.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/claude-result.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/draft-report.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/handoff.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/operator-values.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/output/_batch-assignments.yaml captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/output/_composition-plan.yaml captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/output/manifest.yaml captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/session.json captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/transcript-child.jsonl captured by capture-landing-composition.ts (criterion 2 evidence, added since the plan.synthesis record)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/prep/transcript-child.jsonl re-captured under the corrected bare-name variant contract (superseded capture-8 recording)
Test-Change: .claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts new capture driver added since the plan.synthesis record
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/README.md documents the new landing recording tree and its recapture command (doc change only, no expectation changed)
Test-Change: .claude/hooks/tests/composition-spine.test.ts landing prep assertion reads plan.custom_pages inside the recorded _composition-plan.yaml's plan: document
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/ recording re-captured under the corrected variant names
Test-Change: .claude/hooks/tests/fixtures/composition-spine/recordings/landing/ recording tree added
Test-Change: .claude/hooks/tests/landing-composition.test.ts seeds the bare blueprint name and qualifies it only for parseBlueprintPhases; composition-spine.test.ts gains the js-yaml import its landing plan assertion needs
Test-Change: .claude/hooks/tests/landing-composition.test.ts new census-mode case appending two metadata H2 blocks after the census sections, asserting the composition still binds
Test-Change: .claude/hooks/tests/composition-spine.test.ts landing prep assertion reads _composition-plan.yaml (the convention the recorded website walk wrote)
Test-Change: .claude/hooks/tests/landing-composition.test.ts synthetic landing copy gains '## Form (CTA)' and its sequence entry after observed unresolved-ref on #form-cta
Test-Change: .claude/hooks/tests/landing-composition.test.ts census-mode passing case binds body {ref:'hero'} after observed unbound-unit findings (check lc-u3-landing-composition log)
Test-Change: .claude/hooks/tests/composition-spine.test.ts landing describe asserts the recorded composition walk's consumed copy, plan and gate results
```

## 2026-10-18 check.repair

Starting head: 4606bbb7153ac98afea48f69cf3129a2a86c88c8.
Repaired head: 6f43a9a601fdcd38c2cefe0046192e888f887a3f.
Read all available reviews. `review-A.md` is absent. This pass repairs both Fixes in review-B; no brief or design decision changed.

### F1 repaired

- `468ff36cb`: added the single reproduction test, comparing the real recorded landing composition's component IDs with the specified declared-surfaces producer map. `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1792298791384-2539918.log` proves the former capture references absent `comp-section-form`.
- `71320ad3a`: stages the unchanged producer map directly, deletes the authored map, and updates the capture input description. No composer rule or producer contract needed changing.
- `6f43a9a60`: replaces the recording only by running the existing planned phase-capture driver. `check repair-b-capture: 0 implementation/check-repair-b-capture-1792299070191-2541910.log`. The base is CUSTOM at `/offer-a`; disclaimer and privacy-policy are SECONDARY. Gates 0, 12 and 13 pass. The composition uses only comp-hero-home, comp-section-content, comp-section-stats and comp-section-cta.
- `check repair-b-capture-progress: 0 implementation/check-repair-b-capture-progress-1792298885485-2577751.log` proves the actual staged map matched the producer bytes during the session. `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1792299143989-2658604.log` proves the same reproduction test now passes. Both red and green logs were read back with `akrogon log`.

The planned proof was not written by B: the existing three-stage driver ran unchanged apart from restoring its specified input path, and its existing validator outcome checks passed. The capture retains its original copy recording name, real session traces and raw outputs. Its source revision is 71320ad3a16ab1439f8953bfdaec493f6c011cf4. Cost was $1.7836152 and elapsed time 257984 ms (`check repair-b-capture-summary: 0 implementation/check-repair-b-capture-summary-1792299173704-2672568.log`, read back).

Capture authorization remains plan D8's exact existing command, offer-a target, phase-capture identity and existing cleanup. No network mutation or widened live action was added. Cleanup proves case directory absent, evidence root absent, and zero trust entries under the consumer root.

The raw capture also reports `batch-lane sync: 1 pending`: the worker did not write its completion log, and unit-outcomes records `log missing`. The recording preserves this result. The passing composition gates prove the specified output, not completed batch bookkeeping. No completed-batch claim is made for this capture.

### F2 repaired

`2b1bfcca1` makes Gate 13 explicitly reuse Gate 12's selected shape, adds the census-mode landing command and retains the website command. Before: the review's `review-b-gate13-probe` records exit 1 without census flags on the real landing output. After: `check repair-b-f2-command: 0 implementation/check-repair-b-f2-command-1792298778612-2534990.log`, read back, executes the documented landing invocation and returns only the permitted delivery-unverified record. The subsequent planned capture consumes this procedure and records the census-mode checker invocation and passing action checks.

### Verification and disposition

- `check repair-b-criteria: 0 implementation/check-repair-b-criteria-1792298815916-2544176.log`, read back: all 11 tests for criteria 1 and 3-6 pass.
- `check repair-b-replay: 1 implementation/check-repair-b-replay-1792299116453-2649340.log`, read back: 94 pass, one failure in the existing exact-object plan assertion. The new producer-map regression and captured gate assertions pass. See H1 below. This failure comes directly from the recapture, so the unrelated-red retry rule does not apply.
- `akrogon verify` on committed 05cd46a758b1bceedd98c85f90449b735097a520 passed: `verify cheap: 0 implementation/check-cheap-1792299172983-2658721.log`, read back. After amending only Test-Change trailers for renamed capture files, `akrogon verify` on 6f43a9a601fdcd38c2cefe0046192e888f887a3f reused receipt 192a4f99-a29b-4615-a697-f5b3b1a125f9 for unchanged tree e321b59e797e0ad14d8842fa30df1f2e76c934b8. No merge checks ran.
- The previous green family/action regression evidence remains valid: no family resolver, checker, website fixture, dependency file or family-test input changed in this pass. Website composition/extraction replay tests also pass in the current spine run.
- Worktree is clean and `git diff --check` passes. Commits contain exact-path Test-Change trailers for changed old test/fixture files, including removed and renamed captures. No temporary helper or commit-message file remains.

### Handed to A

H1: Correct the existing plan expectation at `.claude/hooks/tests/composition-spine.test.ts:1534`, then rerun the planned full spine command. The actual valid `_composition-plan.yaml` custom page now additionally carries `content_sources` from the census. The assertion uses exact equality on the entire page object and rejects that additional field, although the required slug, offer route and content_file are correct. Preserve those required outcomes and accept the actual producer shape. This meets the skill's explicit exception, "any correction of a test expectation". B did not change the assertion or hand-edit the recording. Evidence is the current `repair-b-replay` failure and the raw prep recording from the existing capture driver.

No operator actions or deferred reusable Nits. Required next phase: check.fix, because H1 remains. The configured cheap check is green, but the planned full spine proof is still red and this leaf is not ready for merge.

## 2026-10-18 check.review after check.fix

Base: d1dcc899d144c39107fa4f3b06c7fadd003696a6.
Initial reviewed head: 4606bbb7153ac98afea48f69cf3129a2a86c88c8.
B repair handoff: 6f43a9a601fdcd38c2cefe0046192e888f887a3f.
Reviewed head: fa3db99985954a8b75fc3e117ee1a215daca0adc.
Verdict: ready.

Resumed from the completed B repair evidence above and reviewed the sole additional A commit, fa3db9998. No branch refresh occurred, so no range-diff was required. `check recheck-b-diff: 0 implementation/check-recheck-b-diff-1792299320169-2710223.log` records the exact diff, trailer, clean worktree and current head.

H1 is resolved: the existing assertion now includes the actual census-derived `content_sources` list from the real prep recording. It still requires one landing page, slug landing-page, route /offer-a, content file landing-page.md, zero template types and the two legal pages. This corrects the expectation using its real producer source, without changing the recording, removing an outcome or disabling a test. No documented behavior changed in A's repair.

Test-Change trailer in the additional repair commit:

```text
Test-Change: .claude/hooks/tests/composition-spine.test.ts landing prep assertion accepts the additional content_sources field the producer now writes; required slug, route and content_file outcomes unchanged (review-B H1)
```

Accepted against the unchanged raw prep recording and H1's earlier red replay. F1 remains repaired: the driver stages the unchanged declared-surfaces producer map, its authored substitute is deleted, the real recapture uses only producer component IDs, and the regression passes. F2 remains repaired: the validator explicitly carries census flags into Gate 13. Neither surface changed during A's repair.

Read back current evidence with `akrogon log`:

- `check lc-fix-replay: 0 implementation/check-lc-fix-replay-1792299268176-2700081.log`: all 95 spine tests pass after the latest assertion change, including landing planning, producer-map regression, captured gates, website composition and extraction. No helper or fixture changed after this run.
- `verify cheap: 0 implementation/check-cheap-1792299298542-2700865.log`: configured checks pass on committed fa3db9998, as recorded by A's `akrogon verify` receipt.

The prior criteria 1 and 3-6 proofs, completed family/action regression and unchanged-input real capture remain valid. No rerun was needed for the one-line expectation correction. The raw capture's pending completion-log observation remains disclosed above and is not represented as completed batch bookkeeping. All brief output criteria and required checks now have passing evidence.

No new defects, unresolved Fixes, operator actions or deferred reusable Nits. No code edits or commits in this review. Request merge with verdict ready.

## 2026-10-18 merge: stacked attempt rejected

Attempt: bf2ee20d-5bf9-4d2c-9690-aea760857ef4.
Built on origin/main: fc4baf7c30122d3aaa475819c06d53def3f5beb0.
Tested top: 22ef581a25580b3a4d1bcbbd9e685adc6cc34676.
Holder's pre-stack reviewed head: fa3db99985954a8b75fc3e117ee1a215daca0adc.
Members: upgrade-replay, dilutor-liveness, cadence-inputs, admin-csp, extracted-entries, pages-replay, frozen-assignment, frozen-status-read, inventory-projection, launch-inputs, image-delivery, media-range.

The command had already applied the stack. Verified the clean worktree and exact requested top before running checks. No fetch, rebase, code edit or commit was performed by B. Gathered the completion owners' leaf briefs for the holder and members before any possible completion.

Ran `akrogon verify --attempt bf2ee20d-5bf9-4d2c-9690-aea760857ef4`. Result: `verify merge 22ef581a25580b3a4d1bcbbd9e685adc6cc34676: red`.

Failing configured command, including its arguments:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Receipt: `verify verify: 1 implementation/check-verify-1792300355253-3104306.log`. Read the original log through `akrogon log`; `check merge-failure-trace: 0 implementation/check-merge-failure-trace-1792300391503-3154467.log` retains the selected failure context.

The hook suite reports 4226 passing tests and 20 failures. Concrete failures include:

- F3: the manifest consistency check reports new conflict `dev-build-astro/prep/compute-content-batch-assignments:ia_path`. This is an input contract changed by the holder.
- F4: all six website composition draft cases and the route-override case fail in receiving-contract-draft. For example, website/local-business-website prep receives undefined ia_path instead of its recorded IA path. The stack changes the composition manifests from unconditional IA/content requirements to blueprint variants, so this has a plausible direct cause in the tested diff and hits the holder's unchanged-website requirement.
- F5: the single-entry manifest test expects network_root on write-satellite-publish-cadence/phases/dry-run, but receives only network_id, matching a manifest changed by cadence-inputs.
- F6: the Pages test-command coverage test reports missing wrangler-replay.test.ts from the configured test command. That test file is added by pages-replay in this stack.

The same failing suite also names the proof-extraction recorded pair, satellite-update/rendered-review snapshot and outcome replays, and the authored no-evidence blueprint shape check. Their full failure traces remain in the original verify log. The check is not treated as an unrelated baseline failure: at least the manifest, receiving-contract and Pages failures have direct causes in the stack's changed surfaces. Therefore no unchanged-head retry or known-red waiver applies.

Because this attempt has members, the skill prohibits repair commits on its top. No merged --check or push was attempted, and no completion broadcast applies. Requesting check.fix with this attempt ID records the rejected stack and restarts the holder alone under command ownership.

Actual phase result: `stack red; holder turn restarts alone`. The stack was rejected rather than moving the holder to check.fix. Nothing was pushed. End of this attempt.

## 2026-10-18 merge: holder-only attempt rejected

Attempt: 719aa707-7296-4d8f-8120-a16b6069aa40.
Built on origin/main: fc4baf7c30122d3aaa475819c06d53def3f5beb0.
Tested head/top: 9dc3d51f202ad899fbbc420159f24d9f56cea486.
Prior reviewed head: fa3db99985954a8b75fc3e117ee1a215daca0adc.
Prior reviewed base: d1dcc899d144c39107fa4f3b06c7fadd003696a6.
Members: none. The command had mechanically applied the holder on the current base. B verified the exact requested top and clean worktree and did not fetch, rebase or commit.

Ran `akrogon verify --attempt 719aa707-7296-4d8f-8120-a16b6069aa40`. Result: `verify merge 9dc3d51f202ad899fbbc420159f24d9f56cea486: red`.

Failing configured command exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Receipt: `verify verify: 1 implementation/check-verify-1792300524947-3161000.log`. Read the original log through `akrogon log`; `check merge-alone-failure-trace: 0 implementation/check-merge-alone-failure-trace-1792300533827-3212701.log` retains the relevant failure context. Hook results: 4229 pass, 9 fail across 285 files.

Remaining failures on the isolated holder:

- F3 remains: validate-handoff-schema.test.ts reports the added required/optional conflict `dev-build-astro/prep/compute-content-batch-assignments:ia_path`. The leaf changes that manifest. Resolve the actual receiving-contract consistency rather than ignoring the check.
- F4 remains: receiving-contract-draft.test.ts fails six website prep/finalize cases plus the route-override case. The former receive undefined ia_path where the recorded architecture path is required; the latter drafts only component_map and omits ia_path. The leaf moves website IA/content keys into variants with bare blueprint names, while these cases identify package-qualified website blueprints. Preserve the website producer-to-reader requirement when repairing this boundary. The prior cheap/spine-only proof did not cover these cases.
- F7: parallel-execution-mandate.test.ts:608 expects the former composition-maps phase in the authored no-evidence unit-skill shape. The actual landing blueprint now has composition-maps-prep and composition-maps-finalize. This phase split is required by plan D1. A must correct the outdated test expectation against that real blueprint source, keeping the other required phase outcomes.

These nine failures correspond to surfaces changed by this leaf, so the unrelated-red retry/known-red rule does not apply. This is not a generator, lint, schema/version bump or recording-only mechanical repair: F4 requires contract behavior judgment and F7 requires a test expectation correction. The merge skill explicitly excludes test expectation correction from B's memberless repair. No repair commit was made at merge.

A's check.fix must record the reproducing merge command and its arguments, rejected base fc4baf7c30122d3aaa475819c06d53def3f5beb0 and head 9dc3d51f202ad899fbbc420159f24d9f56cea486, rerun base/head and green rerun evidence as required for a red-merge handoff. Changes to procedure inputs must also rerun the affected planned proofs. No merged --check, push, GitHub closure or broadcast was attempted.

Actual phase result: `moved check.fix`. A owns the repair. End of this merge attempt.

## 2026-10-18 check.review after red-merge check.fix

Prior reviewed/rejected merge head: 9dc3d51f202ad899fbbc420159f24d9f56cea486.
Rejected merge base and current base: fc4baf7c30122d3aaa475819c06d53def3f5beb0.
Reviewed head: 90497b389fb33b997b8f70f23a15e37244ae2450.
Verdict: fix.

Reviewed only the additional repair commit 90497b389. The branch was not refreshed during this check.fix, so no range-diff is needed. `check recheck-b2-diff: 0 implementation/check-recheck-b2-diff-1792300766958-3381611.log` records its full diff, trailers and clean worktree.

### Repair assessment

F4's contract repair accepts both supported spellings in the three owning manifests. `resolveBlueprint` accepts package-qualified references, while `variantConditionMatches` compares the handoff value literally, so adding the exact qualified aliases fixes the demonstrated missing-key path without changing the bare-name path or the shared resolver. F7's expected phase list now follows the real plan D1 blueprint split while preserving the remaining phase assertions. F3's one-entry conflict catalogue change records the actual website-only ia_path requirement against the skill-level optional declaration; route-required inputs remain enforced by admission, and the contract tests still exercise their required keys. No additional defect is established by these changes.

The two new Test-Change trailers are accepted against their cited real sources:

```text
Test-Change: .claude/hooks/tests/parallel-execution-mandate.test.ts landing expected phases gain composition-maps-prep/finalize per the D1 blueprint split; design-compose-batch's composition-maps stays out of the unit-execution catalog
Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts lists the new subroutine-required ia_path against dev-build-astro's optional-level declaration
```

Read back `check lc-fix-fails2: 0 implementation/check-lc-fix-fails2-1792300712189-3341818.log`: 546 tests pass across the three affected test files after the latest changes. Read back `check lc-fix-full-tests: 0 implementation/check-lc-fix-full-tests-1792300750615-3371756.log`: 106 tests pass across landing-composition and composition-spine. Read back `verify cheap: 0 implementation/check-cheap-1792300743698-3343087.log`: configured leaf checks pass. No skip, filter or runner change was introduced in this repair. The raw recording and its existing disclosed batch-log limitation are unchanged. No documented behavior changed beyond accepting the additional supported blueprint spelling.

### F8: Required red-merge rerun evidence is missing

Actual source: this leaf's rejected holder-only merge attempt 719aa707-7296-4d8f-8120-a16b6069aa40. Its configured `framework:verify` command failed on head 9dc3d51f202ad899fbbc420159f24d9f56cea486, base fc4baf7c30122d3aaa475819c06d53def3f5beb0, as recorded above.

Consequence today: the re-check cannot establish that the command which blocked merge passes on the repair. The new report records only a three-file targeted run and the cheap leaf check, not the required full reproducing command and green result. Its purported red reproduction `lc-fix-fails` ran after the contract changes were already in the working tree and therefore does not demonstrate the original failures on the rejected head. This is a material verification gap under the check-issue rule specifically requiring red-merge rerun evidence in implementation/report.md.

The report also omits the exact reproducing command/arguments and complete rerun base/head identities. `check recheck-b2-evidence-audit: 0 implementation/check-recheck-b2-evidence-audit-1792300804773-3392442.log` records the recent evidence inventory: the newest full merge verify log remains the rejected red run, followed only by targeted tests and cheap checks. The logs were read through `akrogon log`.

Required repair: A's check.fix must run the rejected configured merge command with its original arguments on the repaired head through the prescribed runner, then record its kept green log, exact command, rejected base/head and rerun base/head in implementation/report.md. Cite the existing original merge log for the red-on-rejected-head result, rather than describing a partially repaired targeted run as that reproduction. The earlier merge entry contains the exact shell invocation and original red log. B does not run merge_checks during check.review or check.repair; this evidence belongs to A's red-merge check.fix pass.

No new product defect, operator action or deferred reusable Nit. F1, F2 and H1 remain resolved. F3, F4 and F7 pass their targeted checks, but F8 blocks a ready verdict. No code edits, commits or repeated tests in this review.

## 2026-10-18 check.repair: F8 handoff

Head remains 90497b389fb33b997b8f70f23a15e37244ae2450 with a clean worktree. The latest review contains only F8 as an unresolved Fix. No product repair, test change or live action is needed in B's seat, and previous passing leaf checks remain valid because their inputs have not changed.

### Handed to A

F8: Supply the red-merge rerun proof and complete implementation/report.md. The existing runner and configured merge command are present. This is missing proof using existing machinery, not missing machinery. The check-issue skill states, "B runs no merge_checks" and assigns the red-merge reproducing command to "A's check.fix pass after a red merge ending". B therefore cannot produce this particular proof in check.repair.

Run the exact failing configured command recorded in the previous merge entry, including its original arguments, on the current committed repair head. Keep the result through akrogon run-check and read back its log. Record the original full command and red log (implementation/check-verify-1792300524947-3161000.log), rejected base fc4baf7c30122d3aaa475819c06d53def3f5beb0 and rejected head 9dc3d51f202ad899fbbc420159f24d9f56cea486, plus rerun base, rerun head and green full result. The old red merge log already establishes the failures on the rejected head. Correct the description of lc-fix-fails, which ran against partially repaired working files. Targeted green tests and the cheap leaf receipt do not replace this full rerun.

No other doable Fix, operator action or deferred Nit remains in B's seat. No code edit, commit or repeated check in this pass. Request check.fix for F8.

## 2026-10-18 check.review: F8 resolved

Base: fc4baf7c30122d3aaa475819c06d53def3f5beb0.
Prior and current reviewed head: 90497b389fb33b997b8f70f23a15e37244ae2450.
Verdict: ready.

This was an evidence-only check.fix. `check recheck-f8-state: 0 implementation/check-recheck-f8-state-1792301922681-139349.log` confirms the unchanged head, empty additional diff/commit range and clean worktree. No new Test-Change trailers or range-diff apply. Prior repair assessments remain valid; no documented behavior changed in this pass.

Implementation/report.md now records the original command with its arguments, original rejected base/head and red log, rerun base/head, and the green full result. It also corrects the description of the earlier partially repaired targeted run. F8 is resolved.

Read back `check lc-merge-verify-rerun: 0 implementation/check-lc-merge-verify-rerun-1792301896911-3715515.log` with `akrogon log`. It runs the configured install/own-modules/framework:verify shell command on repaired head 90497b389fb33b997b8f70f23a15e37244ae2450, base fc4baf7c30122d3aaa475819c06d53def3f5beb0. The actual hook suite logs 4238 pass and 0 fail across 285 files, replacing the rejected head's nine failures. The rest-a and rest-b groups also complete, with the last group completing in 707.41 seconds. This is the full rerun, not the earlier three-file proof or cheap check.

Original red evidence remains implementation/check-verify-1792300524947-3161000.log on rejected head 9dc3d51f202ad899fbbc420159f24d9f56cea486. The new report now names these complete identities and its distinct green rerun. No test, helper, fixture or configuration changed after that successful run.

All earlier leaf proof and receipt evidence remains current. No unresolved leaf Fix, operator action or reusable Nit remains. No tests rerun, code edits or commits by B. Request merge with verdict ready; the merge seat still owns its next attempt's receipt and push.

## 2026-10-18 merge: attempt 94b75bf0 rejected

Attempt: 94b75bf0-0d76-4a44-8d87-e9458e9da0eb.
Built on origin/main: b703f5c1a602a9eb2aa79081063c5a048a40995c.
Tested top: 540cc561c9200a6fdd7629f5ff6f10a36b647754.
Holder's pre-stack reviewed head: 90497b389fb33b997b8f70f23a15e37244ae2450.
Members: dilutor-liveness, cadence-inputs, admin-csp, extracted-entries, pages-replay, frozen-assignment, frozen-status-read, inventory-projection, launch-inputs, image-delivery, media-range.

The command had applied the stack. Verified the clean worktree and exact top before running `akrogon verify --attempt 94b75bf0-0d76-4a44-8d87-e9458e9da0eb`. No fetch, rebase or commit by B.

Failing configured command, exactly as invoked:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: `verify merge 540cc561c9200a6fdd7629f5ff6f10a36b647754: red`.
Receipt: `verify verify: 1 implementation/check-verify-1792302328910-242641.log`.
Read the original log with `akrogon log`; `check merge3-failure-trace: 0 implementation/check-merge3-failure-trace-1792302368816-310727.log` retains selected failure context. Hooks report 4235 pass and 11 fail across 286 files.

Failing outcomes on this stack:

- F5 remains: the manifest test requires network_root for write-satellite-publish-cadence/phases/dry-run but reads only network_id. cadence-inputs changes that manifest in the tested range.
- F6 remains: the Pages merge-test command does not include wrangler-replay.test.ts, a file added by pages-replay in the tested range.
- F9: writer-proof's recorded extraction pair now fails on water-heater-plans pricing-tiers with unresolved headings Essential: $9/mo and Complete: $19/mo. extracted-entries changes the checker in this stack.
- F10: eight satellite-update/rendered-review replay checks fail because the seeded satellite-network-config.json bytes no longer match their recorded hashes. The affected cases name u7-update-net and u7-review-net. Their full traces are preserved in the original log.

The holder's previous nine failures are absent from this run's failure summary. The stack has direct plausible causes for the current red, including its changed cadence manifest, added Pages test and extraction checker. No unrelated-red retry or known-red waiver applies. Because members are recorded, B may not repair or commit on this top. No merged --check or push was attempted, and no completion broadcast applies.

Request check.fix with this attempt ID to reject the stack and restart the holder alone under command ownership.

Actual phase result: `stack red; holder turn restarts alone`. Nothing was pushed. End of attempt 94b75bf0.

## 2026-10-18 merge: holder-only attempt 4ba91eed

Attempt: 4ba91eed-f452-4d52-a2e6-309884604378.
Built on origin/main: b703f5c1a602a9eb2aa79081063c5a048a40995c.
Tested head/top: 10aa51d8823b0d7b5a25b71d376d23b5a5221832.
Pre-stack reviewed head: 90497b389fb33b997b8f70f23a15e37244ae2450.
Members: none.

Confirmed the command's applied top and clean worktree. No fetch, rebase, code change or commit by B. Gathered all blueprint-walk completion-owner briefs. producer-walk-check remains in plan.synthesis, so this leaf alone cannot complete the epic.

Ran `akrogon verify --attempt 4ba91eed-f452-4d52-a2e6-309884604378`. Result: `verify merge 10aa51d8823b0d7b5a25b71d376d23b5a5221832: green`.
Receipt: `verify verify: 0 implementation/check-verify-1792303186259-323194.log`, read through `akrogon log`. The configured full framework:verify command, including install and own-modules guard, passes. The final remaining verification group completes in 691.88 seconds. No advisory failures, unrelated-red waiver or repair was needed.

Proceeding to the command-owned merged --check eligibility/citation gate and push of this tested head.

`akrogon phase landing-composition merged --slot B --check --attempt 4ba91eed-f452-4d52-a2e6-309884604378` returned `ok`. The subsequent merged call returned `moved merged` and `deployed b703f5c1a602..10aa51d8823b`. The tested head was pushed and the leaf is merged. No issue complete or epic complete line was printed, so no broadcast applies. End of this merge pass.
