# Review B: hook-replays

Base: `3f0cf70f7985a0e2685fbdd174220f32b6006aa9`
Reviewed head: `c75c0f1773b311b2f84c3213ef850381e8615171`
Verdict: **fix**

Initial blind review. Debate is off, so positions-B.md and rebuttal-B.md are absent as expected. No peer review was read. No code was changed and no commits were made.

## Findings

### F1 — Fix: deleted inputs still have retained capture-script readers

Source: the documented recapture commands in `.claude/hooks/tests/fixtures/client-voice-spine/local/README.md:40-41` invoke `capture-local.ts --case local|sab`. Its seed paths at `capture-local.ts:248,262` still copy `local/inputs` and `local/sab-inputs/business`. `capture-research.ts:64,272` still seeds `research/empty-business` for its documented empty case. `capture-stage-4-pitch.ts:80-84,219` still copies the agency business, prospect notes, outline and source manifest.

The leaf deletes those inputs while retaining the drivers and their commands. Consequence today: recapture fails during filesystem seeding before its model stage, so these recorded tests cannot be refreshed by their existing driver. The report itself calls these manual recapture inputs, which are live readers, not unread fixtures. This violates plan D8 (surviving tests **and scripts**) and the standing requirement that recordings remain re-recordable.

Live listing from the repository root:

```text
.claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/service.md: exists=False
.claude/hooks/tests/fixtures/client-voice-spine/local/sab-inputs/business/business/info.md: exists=False
.claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/business/info.md: exists=False
.claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/business/business/info.md: exists=False
.claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/prospect/notes.md: exists=False
.claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/pitch-outline.json: exists=False
.claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/source-manifest.json: exists=False
```

Repair: restore deleted inputs consumed by retained scripts. Preserve fixture deletion only for files with no surviving reader. This needs no live model call or operator action.

### F2 — Fix: TaskStop evidence outcomes were deleted without replacement

Criterion 1 requires every existing error code and state transition to remain asserted. At the base, `subagent-stop-completion.test.ts:1636-1693` contains `effort-i` and `effort-j`. They assert:

- Derived TaskStop transcript produces `verified`, source `taskstop`, the derived transcript path, slot release, window close and progression.
- Missing derived transcript produces `unverified` / `missing-transcript`, source `taskstop`, no effort failure, no deferred progression, slot release and no step commit.

Both cases are deleted. The surviving TaskStop tests at `subagent-stop-completion.test.ts:466,497` assert ordinary completion and unknown-task no-op, not either evidence outcome. The new handler suite exercises SubagentStop and has no TaskStop source/path assertions. Repository search `rg -l 'posttool-taskstop|runTaskstop|source.*taskstop' .claude/hooks/tests -g '*.test.ts'` returns only `hook-syntax.test.ts` and `subagent-stop-completion.test.ts`. Generic syntax smoke does not assert these outcomes.

Real source: the configured PostToolUse TaskStop hook calls `deriveAgentTranscriptPath` and supplies `evidenceSource: 'taskstop'` to `completeDispatch` at `posttool-taskstop-skill.ts:177-205`. Consequence today: changing that hook's transcript derivation or evidence source is no longer caught by the removed assertions. Direct SubagentStop tests supply their own transcript path and cannot catch this wiring regression. Criterion 1 and the plan's effort-a..o retained inventory are unmet.

Repair: restore these outcome assertions at the actual TaskStop boundary or identify an existing runnable test asserting all of them. The missing coverage belongs to the leaf's own done-criteria and must be routed to A under the test-proof rules.

### F3 — Fix: required coverage map and deliberate-break evidence are not delivered

`implementation/report.md:30` promises per-commit coverage tables in worker returns, but the leaf has no worker-return artifacts. The six `implementation/brief-*.md` files are assignments with proof obligations and blank report templates, not completion reports or coverage tables. The report provides a short class summary instead of each error/transition and its covering test, required by criterion 1 and plan D7. F2 demonstrates why this missing map matters.

`implementation/report.md:32,46` likewise claims capture modes were proven red in worker returns and points to those briefs. They contain instructions to plant breaks, not the actual break, command, red result and revert. The saved check logs contain green selftest/timing runs and synthesis seed runs. No recorded capture caller/default deliberate-break result is supplied. The synthesis seed failures predate the new cases and cannot prove the later rewritten outcome groups.

Consequence today: criterion 3's explicit red-on-break outcome is unverified, as are plan D9's retained real runs and the testing guide's cheaper-proof rule for moved checks. A green run cannot demonstrate that the rewritten test still catches the removed failure. This is a material proof gap, not a request for wording or format.

Repair: save the actual worker completion evidence and the complete outcome-to-test map in the leaf/report, or execute and record the missing deliberate-break proofs with the existing tests, reverting every break. Include the exact command, planted defect, failing result, revert and current green result. No new proof machinery is required.

## Verification evidence

- Inspected the product seam diffs, retained spawned cases, new in-process suites, fixture reader paths and test reductions against brief/design/plan.
- Read `.claude/hooks/AREA.md`, `.claude/workflow/AREA.md`, `.claude/guides/testing.md`, the standing design and the retained local fixture README. No AREA.md changed in the diff. No documented hook runtime behavior changed. The fixture README's recapture/input claims are broken by F1.
- Saved `implementation/check-selftest-1792013347177-3177721.log`: 3715 pass, 0 fail, 263 files, 26.96s. Report records this on `affd74731`.
- Saved `implementation/check-cheap-1792013373767-3224785.log` and report record a green `akrogon verify` cheap run on `affd74731`. Earlier lint failure was fixed by `2119c2881` / `520c84b14` before the current green proof.
- Independently parsed `/var/tmp/akr-1000/6855/dcc65a03/run.eLxWCG/junit.xml`. Summing the owned original files plus all three new in-process suites gives **31.769928168s**, below 40s. The report's 37.229s is conservative relative to that XML. Recorded load is 1.9–3.5. This proof was after the last test/helper changes in `520c84b14`; later commits update timing data and citations only.
- Current head differs from the saved green head only by the trailer-only commit `c75c0f177`. No implementation input changed, so those green checks remain usable. Checks were not rerun without a code change or a check-specific concern.
- Worktree status was clean. No .env files were opened. No live mutation or model call was attempted.

## Test-Change trailers

Read the changed-file rule in `/home/ivan/Work/infra/akrogon/src/test-files.ts`. It matches tests, fixtures and selftest timing data. Trailers cite the approved conversion plan and its implementation notes. Conversion and timing citations are relevant. The fixture-deletion citations claim no remaining readers, contradicted by F1. The subagent-stop conversion citation cannot justify the unmapped loss in F2. Synthesis adds new files and needs no prior-expectation citation. The later trailer-only commit supplies explicit paths for the deleted fixture batch.

All trailers in base..reviewed-head:

- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/contact.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/home.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/location.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/service.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/sab-inputs/business/business/info.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/sab-inputs/ia.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/sab-inputs/meta-mapping.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/sab-inputs/wireframes/service-area.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/sab-inputs/wireframes/service.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/brand/voice.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/business/info.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/customers/testimonials.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/goals/audience.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/services/glimmerfold-recalibration.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/business/brand/voice.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/business/business/info.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/README.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/pitch-outline-missing-noun.json hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/pitch-outline.json hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/source-manifest.json hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/prospect/notes.md hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/subagent-stop-completion/activate-pretool.json hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/subagent-stop-completion/run-a2-posttool.json hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/subagent-stop-completion/run-a2-pretool.json hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/subagent-stop-completion/run-a2-subagentstop.json hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/subagent-stop-completion/run-b-posttool-failure.json hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/subagent-stop-completion/run-b-pretool.json hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/subagent-stop-completion/run-d-posttool.json hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/subagent-stop-completion/run-d-pretool.json hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `c75c0f177` Test-Change: .claude/hooks/tests/fixtures/subagent-stop-completion/run-d-taskstop.json hook-replays plan W3-U7 (fixture file no remaining test reads; census /tmp/hr-cvs-census.md)
- `affd74731` Test-Change: .claude/hooks/selftest-timings.json hook-replays plan W3-U7 (timings refresh; no assertion changed)
- `520c84b14` Test-Change: .claude/hooks/tests/subagent-stop-handler.test.ts hook-replays plan implementation-notes (bound fork wait; no expectation changed)
- `520c84b14` Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts hook-replays plan implementation-notes (two tests merged to run variants concurrently; all assertions kept)
- `2119c2881` Test-Change: .claude/hooks/tests/client-voice-spine.test.ts hook-replays plan W2-U6 repair (lint fix; no expectation changed)
- `eaa57dead` Test-Change: .claude/hooks/selftest-timings.json hook-replays plan W3-U7 (timings refresh; no assertion changed)
- `b7603e191` Test-Change: .claude/hooks/tests/session-lease-replay.test.ts hook-replays plan W2-U4
- `aa0451c5d` Test-Change: .claude/hooks/tests/check-satellite-live-replay.test.ts hook-replays plan W2-U6
- `aa0451c5d` Test-Change: .claude/hooks/tests/gate-receipts-live-replay.test.ts hook-replays plan W2-U6
- `aa0451c5d` Test-Change: .claude/hooks/tests/gate-route-binding-replay.test.ts hook-replays plan W2-U6
- `aa0451c5d` Test-Change: .claude/hooks/tests/writer-proof.test.ts hook-replays plan W2-U6
- `24f644a86` Test-Change: .claude/hooks/tests/client-voice-spine.test.ts hook-replays plan W2-U6
- `34162b810` Test-Change: .claude/hooks/tests/media-intake-spine.test.ts hook-replays plan W2-U5
- `34162b810` Test-Change: .claude/hooks/tests/composition-spine.test.ts hook-replays plan W2-U5
- `f63737dde` Test-Change: .claude/hooks/tests/capture-failure-mode.test.ts hook-replays plan W1-U3
- `f63737dde` Test-Change: .claude/hooks/tests/capture-failure-layouts.test.ts hook-replays plan W1-U3
- `f63737dde` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-landing.ts hook-replays plan W1-U3
- `f63737dde` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts hook-replays plan W1-U3
- `f63737dde` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-research.ts hook-replays plan W1-U3
- `f63737dde` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-review.ts hook-replays plan W1-U3
- `f63737dde` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-stage-4-pitch.ts hook-replays plan W1-U3
- `f63737dde` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-website.ts hook-replays plan W1-U3
- `8970198d0` Test-Change: .claude/hooks/tests/subagent-stop-completion.test.ts hook-replays plan W1-U2
- `8970198d0` Test-Change: .claude/hooks/tests/subagent-stop-handler.test.ts hook-replays plan W1-U2
- `13389676b` Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts hook-replays plan W1-U1
- `13389676b` Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts hook-replays plan W1-U1

## Nits

None recorded separately.

## Operator actions

None. All findings can be handled in the existing worktree and proof tooling.


## check.repair — 2026-10-14

Starting head: `c75c0f1773b311b2f84c3213ef850381e8615171`.
Repaired head: `33d6a19325e14a4abf93d8ef3f1ae405d10bf078`.
Read both initial review files. No locked brief/design decision changed, no test expectation was edited and no operator action is open.

### Repairs completed

- **B F1**: commit `33d6a1932` restores the 21 original client-voice-spine seed input files consumed by retained capture scripts. This repairs the broken recapture command inputs. Before listing: all 21 absent. After listing: all 21 present. `git diff 3f0cf70f7 HEAD -- <restored paths>` is empty, proving byte-for-byte base restoration. The nine unread subagent-stop payloads remain deleted. `implementation/repair-fixture-scan.md` records the reader trace and the remaining deletion scan. The commit includes one source-citing Test-Change trailer per restored fixture.
- **A F1 / B F3 artifact work**: saved actual completion reports as `implementation/worker-return-1.md` through `worker-return-6.md`, and historical command/failure output as `worker-failures-1.md` through `worker-failures-6.md`. `implementation/report.md` now has named current outcome/test tables and explicit uncovered rows. It no longer substitutes task briefs for completion evidence or claims TaskStop evidence coverage that was dropped. A must finish the missing rows after its F2 expectation corrections.
- **B F3 break proof**: current-head deliberate breaks now have direct exit-status evidence in `implementation/repair-break-evidence.md` and its linked run-check logs. Missing caller error evidence produces exit 1. Skipping cleanup only for owned/default roots passes caller assertions then fails the default assertion at line 223, exit 1. Skipping stop holding fails handler 2e, exit 1. Skipping research recording fails its layout test, exit 1. Target-specific exit-contract breaks in posttool receipt, failure, TaskStop, userprompt and SubagentStop hooks make all eight retained completion cases red at their target process calls. All defects are reverted byte-for-byte. Earlier shared-exit and both-modes cleanup probes are labelled diagnostic, not misrepresented as default/target-hook proof.

The recovered worker-2 return explicitly admits missing effort-i/j evidence-status-via-TaskStop assertions and effort-h's early-stop source stamp. It also calls out removal of the spaced/fuzzy TaskStop variant. Those facts supplement the F2 handoff and contradict the original blanket retained-coverage claim. They are recorded as open map rows, not hidden under a green aggregate.

### Verification

- Setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, exit 0 before dependency-using proofs.
- Planned existing proof B did not write: `akrogon run-check --name repair-selftest -- bun run hooks:selftest`, run `a286ae84-a055-47a2-a85b-bc3062dd7999`, exit 0, **3715 pass / 0 fail**, 263 files, 30.71s. Saved `implementation/check-repair-selftest-*.log`.
- Separate criterion-5 proof: `akrogon run-check --name repair-timing -- bun run -- bun test --timeout=30000 --isolate --parallel=8 --reporter=junit --reporter-outfile=/home/ivan/Work/infra/tamdoma/framework/issues/open/test-cpu/hooks-selftest/hook-replays/implementation/repair-junit.xml ./.claude/hooks/tests`, run `97ce9e94-a074-4f25-9b30-9b37f02ae87b`, exit 0, 3715 pass / 0 fail, 28.10s wall. Owned original files plus new suites total **29.926600391s**, cap 40s. 1-minute load 4.1665 before / 7.9043 after. Full per-file totals are in `implementation/repair-timings.md`.
- All mutations were local stub/proof runs. No live model call or external resource mutation. No .env file was opened or printed. Capture-verify's original H index flag is restored. Worktree clean after the fixture repair commit and probe reversions. No temporary script/helper file was created.
- No `akrogon verify` or `merge_checks` ran in this repair phase, per the skill. Green proof inputs were rerun because the restored fixture tree is included in consumer builds; earlier unchanged cheap evidence remains recorded for merge's receipt gate.

### Handed to A

- **B F2** — exception: correction of test expectations and the leaf's own done-criterion proof. Restore `effort-i`/`effort-j` outcome assertions at the real TaskStop boundary, including derived path, source, evidence status/reason, slot/window release, progression/no-progression and no deferred/failure state. When completing the coverage map, reconcile worker-2's admitted lost early-stop source stamp and spaced/fuzzy TaskStop variant against criterion 1 and the retained inventory. Update the open report rows to actual covering tests, show corrected expectations red on appropriate product breaks, then green on the final head. This uses existing hook/test machinery and requires no operator action or widened live grant.

No reusable Nit is held by B. No operator action remains. Next destination requested: `check.fix`, slot A, for the test-expectation exception.


## check.review re-check — 2026-10-14

Verdict: **ready**.
Prior reviewed base/head: `3f0cf70f7985a0e2685fbdd174220f32b6006aa9` / `c75c0f1773b311b2f84c3213ef850381e8615171`.
B repair handoff head before refresh: `33d6a19325e14a4abf93d8ef3f1ae405d10bf078`.
Refreshed base/reviewed head: `f0396432282574bca9d210b57be2fa0bb33f8144` / `54346de070245fd18c283240838c9833ed3d6ca5`.

### Repair scope and findings disposition

Computed `git range-diff 3f0cf70f7985a0e2685fbdd174220f32b6006aa9..c75c0f1773b311b2f84c3213ef850381e8615171 f0396432282574bca9d210b57be2fa0bb33f8144..54346de070245fd18c283240838c9833ed3d6ca5`. All 14 original commits compare equal. Only `f4e497f39` (B's fixture restoration, rebased from 33d6a1932) and `54346de07` (A's assertion restoration, rebased from f507ccb93) are added. Saved output: `implementation/recheck-range-diff.txt`. No altered original commit or conflict-resolution diff is present. Main's commits were not reviewed as repair.

- **F1 resolved**: all 21 restored capture-script inputs remain byte-identical to the original base. No fixture-reader regression was introduced by the refresh.
- **F2 resolved**: `effort-i`, `effort-j` and `taskstop-space` match the original base tests verbatim at the actual spawned TaskStop boundary. The needed deferred-progressions read helper is restored. Spawned `2c` now asserts no evidence while held, then exactly one verified record with source early-stop and the bound dispatch id after receipt drain. These assertions cover the formerly dropped outcomes without extra product exports or behavior changes.
- **F3 / A F1 resolved**: the saved coverage map, worker returns, historical evidence and B's current capture/handler/layout/entrypoint proof artifacts remain available. A updated the formerly open coverage rows. Its saved full selftest and timing runs include the restored cases after their latest edits. The re-check supplies the missing current deliberate-break evidence for the restored expectations in `implementation/recheck-proof.md`: wrong TaskStop path turns effort-i red; wrong TaskStop source turns effort-i/j red; wrong early-stop source turns 2c red; omitted whitespace matching turns taskstop-space red. All source mutations were reverted and all 11 completion tests then passed.

No new Fix or Nit was found in the repair. No operator action remains. No reusable Nit is held by B.

### Verification

- Read fresh skill/references, brief/design/plan including implementation notes and the refreshed report before inspecting the repair diff. Debate remains off. The existing testing guide's cheaper-proof rule still applies. No documented runtime behavior changed and no AREA.md changed in either repair commit.
- A's saved `check-fix-selftest-1792014494231-3855506.log`: 3665 pass / 0 fail, 261 files, 24.09s on `54346de070245fd18c283240838c9833ed3d6ca5`. The reduction from the earlier total is on the refreshed main base, not a repair deletion or test filter.
- A records `akrogon verify` cheap green on `54346de070245fd18c283240838c9833ed3d6ca5`, saved `check-cheap-1792014569123-3957075.log`. Its full planned selftest and junit commands remained unfiltered.
- Independently parsed A's fresh junit `/var/tmp/akr-1000/6855/dcc65a03/run.qnKu0X/junit.xml`: owned original files plus all three new suites sum **29.327240059s**, cap 40s. Completion suite contributes 1.827133156s. The report's 34.790s figure is conservative; both are under cap. Recorded load 5.6–6.9.
- Setup completed before dependency-using probes via the config's frozen-lockfile flock command. Direct re-check runs captured their own exit codes. Four deliberate breaks each returned exit 1, then `recheck-completion-green` returned exit 0, **11 pass / 0 fail**, 1.76s. Exact commands, defects, run IDs and log paths are in `implementation/recheck-proof.md`.
- Broader green checks were reused because all probe mutations were reverted byte-for-byte, current proofs postdate the test edits and the worktree is clean. No .env file was opened, no live mutation was performed and no review commit was made.

### Repair Test-Change trailers

Reviewed against `src/test-files.ts`. The fixture trailers cite retained script seed readers and the assertion trailer cites B F2 plus the worker-admitted missing outcomes. Both sources support the repairs. Original trailers compare unchanged across the refresh and were assessed in the earlier review.

- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/contact.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/home.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/location.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/inputs/wireframes/service.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/sab-inputs/business/business/info.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/sab-inputs/ia.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/sab-inputs/meta-mapping.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/sab-inputs/wireframes/service-area.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/local/sab-inputs/wireframes/service.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/brand/voice.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/business/info.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/customers/testimonials.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/goals/audience.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/research/empty-business/services/glimmerfold-recalibration.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/business/brand/voice.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/business/business/info.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/README.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/pitch-outline-missing-noun.json review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/pitch-outline.json review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/inputs/source-manifest.json review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `f4e497f39` Test-Change: .claude/hooks/tests/fixtures/client-voice-spine/stage-4-pitch/prospect/notes.md review-B F1: retained capture-local, capture-research and capture-stage-4-pitch seed readers require this original input
- `54346de07` Test-Change: .claude/hooks/tests/subagent-stop-completion.test.ts hook-replays review B F2 + worker-2 admitted losses (restored effort-i/effort-j/taskstop-space verbatim; 2c extended with the drained-evidence assertions)

All prior blocking findings are closed. Requested next phase: merge, slot B.


## merge — 2026-10-14

Attempt: `d2b007d2-c676-4ffc-9efe-232d308ed35e`. Prompt top / tested head: `54346de070245fd18c283240838c9833ed3d6ca5`. Base: `f0396432282574bca9d210b57be2fa0bb33f8144`. Worktree is clean and HEAD matches the reviewed top. No fetch, rebase or code change was needed.

`akrogon verify --attempt d2b007d2-c676-4ffc-9efe-232d308ed35e` returned exit 0 and `verify merge 54346de070245fd18c283240838c9833ed3d6ca5: green`. It tested a fresh checkout, ran configured setup and the full framework verify; cheap is covered by the merge command under merge_covers. Run IDs: `79ac9cb9-c412-40ee-a2e4-d38371cd592b` and nested configured verify `05ddd087-2689-45b0-a2e8-7f3c5ce5e8ed`. Saved output: `/home/ivan/Work/infra/tamdoma/framework/issues/open/test-cpu/hooks-selftest/hook-replays/implementation/check-verify-1792015083802-4080745.log`. No advisory commands are configured. No repair was required.

Read the test-cpu epic index, hooks-selftest issue index and every leaf brief under the epic to gather completion-owner context before landing. No external action other than the command-owned authorized push is added to this merge pass.
