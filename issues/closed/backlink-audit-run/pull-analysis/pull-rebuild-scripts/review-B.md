# Review B: pull-rebuild-scripts

Date: 2026-10-13
Phase: check.review (initial blind review)
Base: d09a6f323f6fd3d36db9597d9adc1625ebd13cc5
Reviewed head: 4f2ffaf455cd9e2dde20d4818029fb872da69996
Verdict: fix

## Fixes

### F1. Rebuild output omits the documented classified_anchors input

Source: the real analysis dispatch in `subroutines/phases/whole-skill-analysis.md:47-54` rebuilds once, skips the classifier dispatch because classified rows are declared attached, then invokes `analysis/patent-branded-share`. That consumer requires `classified_anchors` and HALTs when it is absent (`subroutines/analysis/patent-branded-share.md:13,56`). The rewritten `analysis/anchor-classification.md` likewise directs consumers to `RebuildResult`'s `classified_anchors`, and `data/csv-normalise.md` documents both arrays on each pull.

Defect: `scripts/lib/pull-rebuild.ts:699-708` nests classification inside clustering and returns only `clustered_anchors`. It never returns `classified_anchors` on target or competitors. Replaying the production entry against the unchanged scrubbed real pull slice gives fields `manifest, anchors, referring_domains, links, clustered_anchors` on both scopes. See `implementation/review-B-boundary.log`.

Consequence today: a caller following the declared classifier output contract has no value to pass to branded-share and stops at `MISSING_INPUT: classified_anchors`. Clustered rows contain the classification data, but the current instructions do not map those rows to the missing input and explicitly promise a separate attached field. This is a writer/reader contract defect, not a request to reconcile the excluded branded-share metric.

Gap hit: design's shared writer/reader schema requirement and the changed analysis handoff. The 10 rebuild tests do not assert this documented field. Repair the production output or explicitly reconcile the documented reader mapping, without a second classification implementation, and prove the actual consumer input at the entry boundary.

### F2. Required real Claude Code stage proof is missing

Source: this leaf changes agent-executed pull, analysis, classification, clustering, normalization, and discovery instructions and their output shapes. The design's Standing design explicitly requires one real Claude Code call of changed agent instructions through its consumer, saved with source, revision, date and command under `kit/fixtures/recordings/<leaf>/`, replayed by a blocking leaf check. This leaf is expressly landing before the spine and must use the existing `launchSkillSession` / `createReplayConsumer` route.

Evidence: the reviewed diff adds no session capture or replay. `rg --files .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings` reports that the directory does not exist. The implementation report lists script and fixture checks only and declares no unverified criteria. The pull-slice provenance expressly limits its evidence to provider-shaped script inputs.

Consequence today: no proof checks whether Claude Code actually follows the rewritten calls and supplies the consumer inputs. F1 and F3 show concrete gaps the passing script tests miss. Script tests and fixture bytes cannot establish the changed agent handoff.

Gap hit: explicit design proof requirement. This needs A's required live stage run and saved consumer replay, rather than B inventing a recording or repairing instructions without the required run. No operator-only permission or missing credential was observed. Existing capture machinery is named in the design, so this is a missing required run, not a proven absence of machinery.

### F3. Discovery's new literal input path is relative to the wrong directory

Source: `subroutines/analysis/competitor-discovery.md:147` now tells Claude Code to invoke the runner **from the project root** with `--clustered-anchors-json analysis/clustered-anchors.json`. `whole-skill-pull.md:6` dispatches that subroutine after rebuild. The real writer places the file at `<run_root>/analysis/clustered-anchors.json` (`writeTargetOutputs`), not `<project_root>/analysis/clustered-anchors.json`.

Trace: rebuild the unmodified pull-slice into a temporary run, then call the production `runOperation` with the documented literal argument and the existing env-runner fetch double. The run file exists, the project-root path does not, and the runner exits with `ENOENT: no such file or directory, open 'analysis/clustered-anchors.json'`; the fetch double records zero requests. See `implementation/review-B-boundary.log`. The temporary run was removed after the probe.

Consequence today: API-mode pull stops before discovery and competitor pulls when the new documented command is followed. Before this change the command accepted the caller's `<clustered_anchors_json>` path rather than hardcoding an unrelated project-root path.

Gap hit: criterion 5's discovery flow and the declared run-path writer/reader contract. Pass the actual run-root path derived from manifest_path in the literal command and keep the invocation cwd consistent.

## Verification

- Read brief, design, plan including notes, implementation report, ponytail guidance, reference index, affected subroutines, unchanged branded-share reader, stripping and run-diff contracts before reaching the verdict. Debate is off, so no positions/rebuttal files are expected. No peer review was read and no peer was contacted.
- Worktree was clean before and after probes. No product files were edited and no commits were created.
- Dependency prerequisite: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` completed successfully with no dependency changes.
- Current-head proof: `bun test ./.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts ./.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` exited 0, 39 pass, 0 fail, 210 assertions. This rerun confirms the latest tests but does not catch F1 or F3.
- Production-boundary probes use the unchanged committed slice and the existing fetch double, with no paid pull or outside request. Detailed observed output is saved in `implementation/review-B-boundary.log`.
- Reused completed check evidence: `check-test-changed-final.log` ends `EXIT=0`; `check-selftest-final.log` records 3732 pass and 0 fail; `check-cheap-final.log` completes the configured cheap stages. Report associates these with 672d47437, f50f53d69, and ea4c7a0b7 respectively. Later changes affect sidecar fixture metadata and commit trailers, and test_changed's final run covers the final content. No failing review check requires retry or base comparison.
- Criteria 1-4 and 6 have passing entry-level cases. Criterion 5's runner case is green, with the report recording the pre-fix two-SERP failure. The literal agent invocation still fails under F3. The new-entry red-before evidence demonstrates the absent writer but the report does not record a deliberate break of the completed implementation; the required current agent-consumer proof remains open under F2.
- Documentation behavior changed and is reviewed above. No AREA.md changed, so no changed-area path listing is required. No lesson was removed. New proof is wired into framework:verify:rest-b and selected by test_changed, rather than reachable only through merge_checks.

## Test-Change trailers

Reviewed trailers in d09a6f323f6fd3d36db9597d9adc1625ebd13cc5..HEAD using the installed akrogon `src/test-files.ts` path rule:

- 6e7a34a9e: `.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` — new no-cluster SERP case. Brief criterion 5 supplies the outcome; the existing expectations stay unchanged. Accepted.
- f50f53d69 and 4f2ffaf45: `.claude/hooks/tests/validate-handoff-schema.test.ts` — catalogs updated for removed backlink_pull/backlink_pull_result inputs and new manifest_path requirements. The changed live manifests substantiate these catalog changes. Accepted.
- 4f2ffaf45: `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/INDEX.md` — documents the two sidecar paths. Both paths exist. Accepted.
- 4f2ffaf45: `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/competitors/acme-services-test/manifest.json` — target_url added for plan D5's identity resolution without changing existing brand tokens. Accepted.
- 4f2ffaf45: `.claude/skills/test-audit-backlink-portfolio/kit/fixtures/canonical-pull/raw/competitors/northside-services-test/manifest.json` — new sidecar with target_url for D5. Accepted; new files do not require an old-expectation source.
- 4f2ffaf45: `package.json` — new test:backlink-pull-rebuild command and its framework verification wiring. Existing test commands and assertions remain intact. Accepted.

## Nits and operator actions

None. No reusable deferred Nit requires a lesson entry.

## check.repair — 2026-10-13

Reviewed both initial reviews for head `4f2ffaf455cd9e2dde20d4818029fb872da69996`. Repair head remains unchanged. No code, tests, plan, or design were edited and no repair commits were created.

The check-issue skill requires required live runs and plan corrections to go to A, and expressly says a proven product defect whose repair needs a live rerun is still handed to A. The binding design requires a real Claude Code call through the consumer whenever agent instructions or output shape change. All open Fixes fall within that exception. No evidence established that the existing capture machinery is absent, and no operator-only action is open.

### Handed to A

- B/F1: Reconcile the missing `classified_anchors` writer/reader contract. The repair changes the output consumed by the agent stage and requires the standing-design live consumer run. Existing boundary evidence: `implementation/review-B-boundary.log`; the entry returns only `clustered_anchors` while the classifier contract promises `classified_anchors`.
- B/F2 and A/F1 (same finding): Supply the required real Claude Code stage capture, consumer outputs, provenance and blocking replay. This is a required live run and a missing plan step, since the plan's proof map omitted the binding pre-spine recording requirement. A owns the plan correction and live run.
- B/F3: Correct the discovery command to pass the clustered file inside the manifest's run folder. This repairs agent instructions and requires the same standing-design live run. Existing boundary evidence: `implementation/review-B-boundary.log`; the literal project-root-relative path produces ENOENT with zero API requests.

### Verification and routing

The branch and product working tree remain unchanged from the reviewed head. Initial current-head evidence remains applicable: 39 rebuild/runner tests passed; completed configured-check evidence is recorded above. No repaired code exists to trigger another check run, and no merge_checks command was run. No temporary probe files remain. The peer's Nits are deferred findings and are not repair scope.

Destination requested: `check.fix`, because all open Fixes require A's live run or plan correction. No claim of repaired behavior or completed live proof is made.

## Re-check 1 — 2026-10-13

Prior reviewed base: d09a6f323f6fd3d36db9597d9adc1625ebd13cc5
Prior reviewed head: 4f2ffaf455cd9e2dde20d4818029fb872da69996
Repair head: 2c5ee88158e84b3f35d048b0997c5f8780c5e722
Scope: only `4f2ffaf45..2c5ee8815` and confirmation of the earlier findings. No refresh is recorded for this repair; the original reviewed head remains an ancestor, so no range-diff is needed. Repair notes are in `implementation/repair-1.md`; the original report was not updated, but the separate repair artifact supplies the changes and check evidence. This is not a re-check after a red merge.
Verdict: fix

### Earlier findings

- **F1 resolved:** `RebuiltPull` now declares `classified_anchors`; `buildPull` computes classification once, exposes it and passes the same array to clustering. The production entry returns 45 target classified rows and 30 competitor classified rows on the unchanged pull-slice. Current tests check both scopes and their pre-cluster row shape. The documented consumer input now exists.
- **F3 resolved:** the discovery command now takes `<run_root>/analysis/clustered-anchors.json` from project-root cwd. Running the production `runOperation` with that actual writer path and the existing fetch double completes with five recorded requests and exit 0. No live API call was made. Before/after evidence is in `implementation/review-B-boundary.log` and `implementation/review-B-recheck-1.log`.
- **F2 remains open (also A/F1):** the repair includes a genuine, useful live csv-normalise session, but only for that subroutine. It does not exercise the changed pull/analysis handoffs or competitor-discovery instructions through their consumer. The standing design requires a live call of the changed agent stage, not a representative stage pattern chosen by the implementation. `README.md` claims csv-normalise is the sole production subroutine of the entry-invocation pattern, but the changed anchor-classification and anchor-cluster-keywords procedures also invoke the entry, as does whole-skill-analysis. The new route explicitly bypasses the production phase handoffs. Plan correction C3 narrows the proof to this invented route and does not meet the binding design requirement.

F2 source and consequence remain those of the initial review: the actual changed agent handoffs, including discovery's repaired command, have no captured consumer execution or blocking replay. A normalizer-only capture cannot establish whether the agent correctly passes the rebuilt classifier input or run-root discovery path in those stages. The transcript confirms only data/csv-normalise: its tools inspect the seeded run, invoke the rebuild entry, summarize the result, write a csv-normalise log, and clean up. There is no discovery or phase dispatch in that session. Full integrated audit completion remains excluded and belongs to the spine; this finding requires the scoped changed-stage consumer proofs already required by this leaf's standing design, not a paid pull or the integrated spine.

Required disposition: A must correct the narrowed proof plan and provide the remaining affected-stage live consumer evidence and blocking replay, or obtain an explicit operator change to the binding design. Existing launch/capture machinery works, so this is an unresolved required run and plan correction, not absent machinery or an operator-only blocker. No new blocking product defect was found in the repair diff.

### Verification

- Worktree clean; no code edited and no commits created during re-check.
- Dependency prerequisite completed successfully under the install lock with no dependency changes.
- Current-head command `bun test ./.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts ./.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`: exit 0, 40 pass, 0 fail, 388 assertions. Includes the new classified-array assertions and byte-equal recording replay.
- Current-head production-boundary probe saved as `implementation/review-B-recheck-1.log`; temporary workspace removed after the probe. Existing fetch double intercepts all API requests.
- Examined capture.ts, recording provenance, session, actual child tool calls, committed outputs and replay assertions. Provenance revision `57d538c1474e206667ae679b030c025f7d441f77` contains the repaired core; later capture commits add recording bytes and trailer metadata. The live recording is accepted as evidence for csv-normalise specifically.
- Reused post-repair checks in `implementation/repair-1.md`: pull-rebuild and runner proofs, fixture/smoke regressions, cheap, selftest and completed test_changed (`repair-check-test-changed2.log` ends EXIT=0). Current rerun supplies evidence after the latest changed test/recording bytes. No red review check requires retry or base comparison.
- Test-Change trailers in the repair commits cite review corrections C1/C3. The old pull-rebuild test gains assertions rather than deleting or weakening existing ones. Remaining changed fixture paths are new capture/provenance/input/output artifacts, and trailers describe the live recording and capture-driver iterations. Accepted against the required live-stage proof source, while its scope remains insufficient under F2.
- No AREA.md or lesson removal in the repair diff. No reusable Nit is held and no operator action was observed.

Requested destination: check.repair with verdict fix, because F2 is still unresolved. That repair seat must hand the repeated missing live-run/plan-correction item to A under the skill's repair exceptions.

## check.repair 2 — 2026-10-13

Latest reviewed and current head: `2c5ee88158e84b3f35d048b0997c5f8780c5e722`. The latest re-check has only F2 open. F1 and F3 remain resolved.

### Handed to A

- **F2 (also initial A/F1):** correct the repeated proof-plan gap and capture the changed agent stages through their consumers with blocking replay. The first repair captured csv-normalise alone and narrowed plan correction C3 to a representative entry-invocation pattern, while the standing design requires execution of the changed stage. The missing step is live consumer proof for the changed phase handoffs and discovery instructions (including their repaired field/path mapping), rather than another direct normalizer-only run. This is a repeated finding, a plan correction and a required live run, each expressly assigned to A by check-issue's check.repair rules. Keep the accepted csv-normalise recording. Full integrated audit completion remains the spine's scope.

### Evidence and routing

No code or tests were edited and no commits were made. The working tree is clean and HEAD is unchanged. Current-head evidence from Re-check 1 remains valid: 40 tests pass and the corrected discovery invocation completes against the existing fetch double. No repaired code exists to trigger another check run. No merge_checks command was run. No operator-only action is open and the available capture machinery is proven to work.

Move to `check.fix` for A's plan correction and required live consumer evidence. F2 remains unresolved.

## Re-check 2 — 2026-10-13

Prior reviewed base: d09a6f323f6fd3d36db9597d9adc1625ebd13cc5
Prior reviewed head: 2c5ee88158e84b3f35d048b0997c5f8780c5e722
Reviewed repair head: a6a59be72a99e8248905fda399d40bd1fa22961b
Scope: only `2c5ee8815..a6a59be72` and earlier findings. No branch refresh or red-merge repair is recorded; prior head is an ancestor, so no range-diff or rejected-merge replay evidence is required.
Verdict: fix

### Earlier findings

F1 and F3 remain resolved. Production rebuild code is unchanged in this round; discovery's manifest input type changes to the supported `array` vocabulary and its corrected run-root command remains intact.

F2 is substantially repaired: all six changed stages now have actual Claude Code sessions, handoffs, child transcripts, captures, input trees and provenance. I inspected the actual tool calls. Classification and clustering consume their respective stdout fields; the CSV pull phase invokes `--record-pulled-at`; the analysis phase rebuilds without that flag and consumes target/competitor fields. Those scoped executions are accepted, without requiring the excluded integrated audit. Discovery invokes the corrected run-root path and records a real missing-credential HALT before any API request. No additional live stage capture is requested by this re-check.

**F2 remains open only for discovery's missing blocking replay.** The new stage table in `test/pull-rebuild.test.ts:286` sets discovery's `entryOwned` to `[]`. At line 323 the test returns before copying any recorded inputs or executing any production script. For this stage it checks file presence, recording metadata, and two substring tokens in the old transcript only. Its name says the stage replays, but it performs no replay. The other five stages actually spawn the rebuild entry and compare its outputs.

Source: the blocking `test:backlink-pull-rebuild` command now selects this recorded discovery case as the claimed repair of F2. Consequence today: discovery passes without executing the captured consumer invocation at all; changes to discovery's runner behavior cannot fail this purported replay. Existing standalone runner tests and the previous manual path probe remain useful evidence, but neither consumes this stage's recorded invocation/input. This leaves the original standing-design requirement that the stage recording be replayed by the leaf's own check unmet. This is confirmation of the original F2, not an additional acceptance criterion or a new unrelated finding.

Required repair: make the discovery case execute the recorded runner invocation against its recorded run inputs, with path rebinding to a temporary workspace and a functional assertion of its observed outcome. The recording honestly captures a credential refusal, so a scoped replay of that HALT and unchanged manifest is valid; successful paid discovery is not required. The existing env-runner fetch double is also available for a no-paid-call consumer proof. Preserve the accepted stage recordings. No extra real Claude Code calls or credentials are required merely to add the missing replay check.

The README/plan claim that the credential-free invocation opens the clustered file before halting is stronger than the evidence: the child's own log says SecretHalt occurs while building the client. The accepted live property is correct invocation/path selection plus credential refusal, not successful file consumption or discovery completion. Keep assertions and proof claims at that observed scope.

### Verification

- Dependency prerequisite ran under the install lock and completed without changes.
- Current command: `bun test ./.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts ./.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts` exited 0, 45 pass, 0 fail, 512 assertions. The discovery recording case passed in 0.33 ms because it executes only the metadata assertions described above.
- Examined all six stage transcripts' actual tool calls, capture driver seeding/check logic, README, plan round-2 corrections, SKILL routes, discovery input type and the complete changed replay test.
- Reused post-repair check logs: `repair2-check-test-changed.log` ends EXIT=0; `repair2-check-selftest.log` records 3732 pass, 0 fail; `repair2-check-cheap.log` reaches its final stages. The current run confirms the latest test and recording bytes. No failing review check requires retry or base comparison.
- Test-Change trailers reviewed on this repair range: the existing test's old csv-normalise output assertions remain covered by its stage table; re-recorded csv-normalise artifacts cite the live recapture, and new stage artifacts cite the standing-design C3 correction. Added routes and array input match the live consumer dispatch. The recording recaptures themselves are accepted. The claimed discovery replay remains incomplete under F2.
- No AREA.md or lesson removal changed. No new product defect, reusable Nit or operator-only action found. Worktree clean, no code edited or commits made by B.

Requested destination: check.repair with verdict fix, limited to F2's discovery replay omission.

## check.repair 3 — 2026-10-13

Latest reviewed and current head: `a6a59be72a99e8248905fda399d40bd1fa22961b`. Only F2's discovery replay omission remains open; F1 and F3 are resolved, and all six live recordings are accepted.

### Handed to A

- **F2:** correct the repeated plan/proof gap: discovery's blocking recording case must execute its captured runner invocation against the recorded run inputs instead of returning at `stage.entryOwned.length === 0`. Round-2 plan C3 promises replay for each changed stage, but the discovery case currently checks metadata/transcript tokens only. This repeats the earlier missing stage replay problem, so check-issue assigns it to A as a plan correction. Rebind the recorded paths into a temporary workspace, run the production runner and assert the recorded credential HALT plus unchanged manifest. Preserve the accepted recordings. Correct proof claims that the credential HALT occurs after the clustered-file read; it occurs while creating the client. No new live capture, credential or paid call is required.

### Evidence and routing

No product or test files were edited and no commits were created. Working tree clean; HEAD unchanged. Re-check 2's current-head evidence remains applicable: 45 tests pass, with the discovery case performing no script execution. Capture/session machinery, the production runner, existing test runner and fetch double already exist and work; this is an omitted proof step rather than absent evidence infrastructure. No operator-only action is open. No repaired code exists to trigger another check run, and no merge_checks command was run.

Move to `check.fix` for A's repeated plan/proof correction. F2 remains unresolved.

## Re-check 3 — 2026-10-13

Prior reviewed base: d09a6f323f6fd3d36db9597d9adc1625ebd13cc5
Prior reviewed head: a6a59be72a99e8248905fda399d40bd1fa22961b
Reviewed repair head: 5870a83d16328d25fd878834351dea6dce837eb6
Scope: only `a6a59be72..5870a83d1` and confirmation of F2. One repair commit changes the replay test and recording README; no refresh or red-merge repair is recorded, so no range-diff or rejected-merge replay applies.
Verdict: ready

### Findings closed

F2 resolved. The discovery case extracts the actual run-ahrefs.ts command from the recorded child's tool-use transcript, copies the stage's recorded input tree into a temporary run, rebinds and verifies both manifest and clustered-file paths, and invokes the real runner with AHREFS_API_KEY removed from the subprocess environment. It observes the recorded credential refusal and verifies byte-identical manifest content afterward. This executes the recorded stage invocation rather than returning after metadata assertions. The scoped refusal replay is the outcome accepted in Re-check 2 and makes no paid request.

README and plan now correctly state that the credential refusal occurs during client creation, before the clustered file is opened. All six live captures remain accepted. F1 and F3 remain resolved and their product code did not change in this repair. No new blocking defect or deferred Nit is held.

### Verification

- Install prerequisite under the dependency lock completed successfully with no changes.
- Current-head command `bun test ./.claude/skills/test-audit-backlink-portfolio/test/pull-rebuild.test.ts ./.claude/skills/test-audit-backlink-portfolio/scripts/test/ahrefs-runner.test.ts`: exit 0, 45 pass, 0 fail, 525 assertions. Discovery's replay now runs its subprocess and passes in 9.06 ms.
- Completed configured test_changed evidence: `implementation/repair3-check-test-changed2.log` ends EXIT=0 and includes the changed replay suite. Previous round's cheap/selftest and regression evidence remains applicable to unchanged production, configuration and fixture files; no runner configuration or planned test was disabled or filtered. Current tests ran after the latest replay test edit. No failing check requires comparison or retry.
- Repair Test-Change trailers cite standing-design C3 / review F2 for the old test change and README correction. The old metadata checks remain, and the prior early-return branch is replaced by actual subprocess replay. No assertion or fixture expectation was weakened.
- No AREA.md or lesson removal changed. No reusable Nit remains to record as a lesson, and no operator-only action is open.
- Worktree clean; B edited no product files, ran no merge_checks, and created no commits.

All initial Fixes are now resolved within the leaf's scoped requirements. Request merge with verdict ready.

## Merge — 2026-10-13

Attempt: 47cb4f5c-7c13-4c20-bd7e-bfeec972d0c1
Batch base: d09a6f323f6fd3d36db9597d9adc1625ebd13cc5
Tested top: 5870a83d16328d25fd878834351dea6dce837eb6
Applied batch members: none.

Ran the configured merge_checks.verify command on the supplied applied top, without fetching, rebasing or committing:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''flock /home/ivan/.akrogon/framework-tests.lock bun run framework:verify'\'''
```

Terminal result: exit 0. Complete output: `implementation/merge-verify-47cb4f5c.log`. Configured merge_covers includes test_changed, selftest and cheap, so no separate checks were required. No advisory commands are configured. No red-check comparison is needed.

The test-created untracked scripts/__pycache__ directory was removed after the green run. HEAD remains exactly the recorded top. No product edits or commits were made. The pull-analysis owner has other open leaves (competitor-brand-names and prior-pack-diff); the epic also has other open leaves, so this single-leaf batch cannot close either owner. No completion-owner broadcast is expected.

Merge validation: `akrogon phase pull-rebuild-scripts merged --slot B --check --attempt 47cb4f5c-7c13-4c20-bd7e-bfeec972d0c1` returned `ok`, stamping the tested top.

Push/phase result: `akrogon phase pull-rebuild-scripts merged --slot B --attempt 47cb4f5c-7c13-4c20-bd7e-bfeec972d0c1` exited 0 and printed `moved merged` and `deployed d09a6f323f6f..5870a83d1632`. No issue complete or epic complete line was printed, so no broadcast was due.
