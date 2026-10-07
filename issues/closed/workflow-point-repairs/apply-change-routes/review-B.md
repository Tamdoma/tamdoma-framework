# Review B: apply-change-routes

Date: 2026-10-07
Phase: check.review (initial, blind)
Base: `09f8b8047c826a5cc98d1d02b925427b3afcc062`
Reviewed head: `db3060f71cbc3912675d1a0664b8b9a1f782fd7b`
Verdict: **fix**

## Fixes

### F1 — Compositions live proof used Opus, not the required Sonnet child

Source: the actual compositions Skill launch recorded by session `6d7b2b26-2bef-42b9-b50f-859c7c14f807`. Its pretool/posttool/SubagentStop captures resolve child `a7e6615f62e70dc3e` to `/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/6d7b2b26-2bef-42b9-b50f-859c7c14f807/subagents/agent-a7e6615f62e70dc3e.jsonl`. Every observed assistant model is `claude-opus-5-5`. The current compositions skill declares that model at SKILL.md:7. The write-content child `ae5c21403db5179c5` from session `97b70eda-bbad-4e71-8fb1-08902ccc54de` does use `claude-sonnet-5-5`.

Trace: `run-apply-change-proof.ts:187-193` pins the parent CLI only. At :218 the runner writes the requested model instead of the observed child model and drops `record.dispatches`, including the child transcript path. `check-apply-change-proof` accepts this evidence and exits 0 with PASS for both cases. The report therefore incorrectly claims that criterion 4 used the required worker model.

Consequence today: criterion 4 has not been completed on Sonnet 5.5, and the persisted evidence cannot check that launch requirement. This blocks brief criterion 4 and the design's child-model launch contract. Pin the proof's worker child, retain its dispatch/transcript evidence, verify its observed model, rerun the compositions proof and regenerate its recording. Keep the production skill's ordinary model outside the proof change unless separately required. Correct the report's claim. The existing `checkChildTier` helper illustrates the repository's distinction between parent argv and child evidence.

### F2 — Record export drops the required worker logs

Source: the real successful proof output has `cases/compositions/compositions.log.md` and `cases/write-content/write-content.log.md`, but each committed `recordings/<case>/` contains only `handoff.json`, `changed-files.json`, and `meta.json`. `check-apply-change-proof.ts:195-210` exports just those files. The replay at `apply-change-routes.test.ts:274-283` never reads a worker log.

Consequence today: a clean checkout has neither recording's worker log, so the design's specified recording (dispatched handoff, worker log, resulting diff) is incomplete and cannot be replayed as specified. This is a material artifact gap in the binding design's Replay decision and plan D5/D6. Export the actual worker logs with the recordings and require their presence in the blocking replay. Do not manufacture or hand-patch logs. No new live run is needed solely to copy an existing valid log, but F1 requires a new compositions run.

### F3 — Blocking replay succeeds when a required case is removed

Scenario: criterion 6 requires both criteria 4 and 5 recordings. `apply-change-routes.test.ts:253-258` discovers whatever directories remain and only rejects an empty set. It has no independent expectation for both required cases. The checker similarly discovers existing cases instead of requiring both when exporting the complete recording set.

Trace: in a temporary detached checkout of reviewed HEAD, removed `recordings/write-content/` and ran `bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts --test-name-pattern 'recorded apply-change runs replay'`. Exit 0, 1 pass, 12 filtered out, 0 fail, 4 assertions. The detached worktree was removed afterward. The shared review worktree was untouched.

Consequence today: the blocking test cannot catch loss of the write-content replay required by criterion 6. Existing route/repair assertions do not exercise that recording. Require the two named cases independently of filesystem discovery. A deliberate removal of either required recording must make the replay red. This is a missing-test Fix under brief criterion 6, not a demand for extra cases or prose wording.

## Verification

- Read brief, plan, locked design, implementation report, grounding index, affected delegation/domain-routing docs, shared apply-change instructions and each named skill wrapper. Debate is off, so positions-B/rebuttal-B are correctly absent. No peer review was read.
- Route maps match D1; union validator and subroutine IDs remain unchanged. No AREA.md changed, so the area-path listing rule has no applicable file.
- Live `git grep` across `.claude/` finds no retired route caller for the three owned skills. Quickref's remaining `route: targeted` points to design-create-mockup, which retains that route and is explicitly excluded.
- `bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts ./.claude/hooks/tests/inject-context.test.ts`: exit 0, 50 pass, 0 fail. An initial invocation without `./` matched no files and exited 1, then was corrected to the literal path form above. It was a command-path error, not a test failure.
- `bun run hooks:parity`: exit 0, 17 pass, 0 fail.
- `bun run contracts:verify`: exit 0, contracts: ok. Existing test-audit-backlink-portfolio output warnings remain unrelated to this diff.
- Both proof scripts' `--help`: exit 0.
- `bun .claude/workflow/scripts/check-apply-change-proof.ts --evidence-dir .temp/apply-change-proof/evidence`: exit 0, PASS both cases. F1 explains why this result does not establish the child-model requirement.
- Read the actual child traces. Both edits match their named targets. Write-content reads the supplied content file and shared instructions without requesting extra content, IA or design-system input paths. Compositions used the wrong child model as detailed in F1.
- Full `bun run hooks:selftest` was rerun because the implementation report omitted this configured check: exit 0, 2,219 pass, 0 fail across 147 files, 130.58 seconds.
- No live model rerun or code mutation was performed during review. No merge checks were run.

## Test-Change trailers

In the configured `09f8b8047c826a5cc98d1d02b925427b3afcc062..HEAD` range, one trailer is present:

`f8f0452fed1fbecac43275b90e7bd835751e7250`: `Test-Change: .claude/hooks/tests/inject-context.test.ts route rename follow-up (retired targeted route key; assertion names unchanged subroutine file)`.

The path matches `src/test-files.ts`. Its two changed expectations are justified by brief criteria 1/3 and plan U4: the retired route is replaced with apply-change, while the assertion still checks the same targeted/apply-change subroutine. No regression coverage was deleted. The later replay-test edit mounts fixtures so the real recorded paths validate, justified by criterion 6. No additional Test-Change trailer appears on that implementation commit.

## Nits and operator actions

None. F1's required live rerun should follow the repair skill's handoff rule for required live runs. This review did not encounter an operator-only access blocker.

## Lesson

Recorded the parent-model/child-model evidence mechanism in the registered checkout's `learnings/LESSONS.md` and `learnings/history/2026-10-07-apply-change-routes-child-model.md`, left uncommitted for the operator.

## Phase result

`akrogon phase apply-change-routes check.repair --slot B --verdict fix` returned `recorded`. B's verdict is saved. The command is waiting for the other initial verdict and has not confirmed a phase move.

## 2026-10-07 check.repair

Prior reviewed head: `db3060f71cbc3912675d1a0664b8b9a1f782fd7b`.
Repair head: `9cc1ac7bc`.

### Repairs and evidence

- **B-F2 repaired:** test commit `486dcc489` adds checks for each recorded worker log. `bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts --test-name-pattern 'recorded worker log'` failed first: exit 1, 0 pass, 2 fail, both ENOENT for missing worker.log.md. Fix commit `a35e4ac91` requires nonempty source logs in the checker and exports their actual bytes to worker.log.md. Export used `bun .claude/workflow/scripts/check-apply-change-proof.ts --evidence-dir .temp/apply-change-proof/evidence --record`, exit 0, recorded both cases. The same log tests then passed: exit 0, 2 pass, 0 fail. Byte comparisons with the source logs passed. Compositions SHA256 `db1e288ec0fce98b201e669ce64de51f9b66991a6551bea76fc6b5966c177d20`; write-content SHA256 `237841e63bf19b5b68c4020132f333fb2f61f81d48ef5e5d95c475ce2b80cff2`. No log or prior recording was hand-patched. This archives the existing logs and does not validate the still-open compositions child-model claim.
- **B-F3 repaired:** test commit `c63f3e495` exercises the checker CLI with either required case omitted, using handoffs, diffs, log bytes and metadata derived from the real committed recordings. Before fix: exit 1, 0 pass, 2 fail because both CLI calls incorrectly returned 0. Fix commit `5b66f355c` requires the complete named case set in checker evidence and independently in blocking replay. After fix: both negative CLI tests pass. In a detached repair-head checkout, deletion of either compositions or write-content recording makes the replay test exit 1. Logs: `implementation/repair-B/missing-compositions.log` and `missing-write-content.log`. Detached checkout removed on completion. A complete two-case recording still passes.
- **A-F1 repaired:** commit `9cc1ac7bc` updates the registry after the hook test edits. `bun .claude/hooks/scripts/generate-checksums.ts` ran successfully. It also discovered unrelated registry drift already present on the reviewed base. Those unrelated entries and their original text were preserved. Only the timestamp and the leaf's three changed/new test entries were updated. Before: inject-context SHA256 `8707a4dd8accacbe4f64067e333f9c83db4338ae46c4c32e4ae5b56ecdc90910`, both apply-change tests absent. After, verified against actual bytes: inject-context `eaaa5a69a091cad0924218bd72574b95d14f91e30388accbc287070a3ec263e2`; apply-change-routes `4cf9c7f6851b418c49d317b27fe35c1df7ae2577b65badef124a3148d69b7414`; apply-change-proof `18f3c20474b4a36fbaf396e55734a0af31a5195258a9d76d58caafe86da0922e`. Later hook-tree edits by A must refresh their entries again.

### Handed to A

- **B-F1:** required live rerun and its proof instrumentation remain with A under the check.repair rule for required live runs. The compositions child currently uses its skill-frontmatter Opus model despite the parent Sonnet argv. Pin the proof worker, archive and verify its actual dispatch/transcript model, rerun compositions on Sonnet 5.5 through the authorized trusted consumer launch, regenerate the recording (now including the actual worker log), and correct the implementation report. Preserve the production skill's ordinary model. The runner/checker model field still reflects the parent's requested pin, so neither the current PASS result nor the old report establishes criterion 4. If child evidence becomes required by the checker, extend the new incomplete-case test's derived evidence to that schema too.

### Verification

- `bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts ./.claude/hooks/tests/apply-change-proof.test.ts ./.claude/hooks/tests/inject-context.test.ts`: exit 0, 54 pass, 0 fail, 203 assertions.
- Every configured check was invoked with AKROGON_BASE `09f8b8047c826a5cc98d1d02b925427b3afcc062`: parity, contracts, test and test_changed each exited 0. Logs are retained in `implementation/repair-B/{parity,contracts,test,test_changed}.log`. Full selftest result is recorded below when complete.
- `git diff --check db3060f71..HEAD`: exit 0. Code worktree is clean after commits. Plan/design unchanged, no merge checks run, no live launch performed.
- Criteria 1/2: lean-input validation, retired-route refusal and all five repair-kind dispatches remain green in the blocking suite. Required-read omission still names spec_path.
- Criterion 3: route maps/callers unchanged from reviewed head, parity/contracts green.
- Criterion 4: not complete, handed to A as B-F1.
- Criterion 5: existing write-content child trace and diff remain valid, with its real worker log now retained. No instruction or artifact edit was made to that run.
- Criterion 6: both committed handoffs and diffs replay, both logs are required, and loss of either case now fails. The compositions recording must be regenerated when B-F1 is resolved.
- Existing-test changes carry Test-Change trailers citing the locked Replay decision (486dcc489) and brief criterion 6 (5b66f355c). The new boundary test file needs no old-test trailer.

No operator action is open. No reusable Nit remains held by B in this repair pass.

Full `bun run hooks:selftest` completed with exit 0. Terminal summary:

```text
(pass) proof checker rejects evidence missing write-content [56.52ms]

 2223 pass
 0 fail
 17848 expect() calls
Ran 2223 tests across 148 files. [119.42s]
```

Final scoped hash verification passed for all three registry entries. Owned skill route maps and workflow callers contain no retired targeted route.

Phase result: `akrogon phase apply-change-routes check.fix --slot B` returned `moved check.fix`. B-F2, B-F3 and A-F1 are repaired. B-F1 remains handed to A.

## 2026-10-07 check.review after check.fix

Reviewed repair head: `510fdea6e147ddd85cbf86f4ca7fb2c6de6cebcc`.
Prior initial reviewed head: `db3060f71cbc3912675d1a0664b8b9a1f782fd7b`.
B's verified repair/handoff head: `9cc1ac7bc0e8459ce7deb9419ad9e8f078234696`.
Inspected A's three-commit delta `9cc1ac7bc..510fdea6e`; B's earlier repair proofs above cover the preceding repair commits. No unchanged implementation was re-reviewed.

### Findings confirmed

- **B-F1 resolved:** runner pins only the disposable consumer skill copy, archives the actual worker transcript, and checker/replay compare observed child assistant models with the requested pin. The production compositions model remains unchanged. New compositions session `e5451fbf-3be7-460d-80d2-c0877de1229d`, child `a02276db2b8dc23f1`, has six assistant entries, all `claude-sonnet-5-5`. New write-content session `8a2886b2-cb39-4cbe-943c-7299524aba51`, child `a397353c319107047`, has seven assistant entries, all `claude-sonnet-5-5`. Pretool/posttool/SubagentStop captures link each session's sole Skill dispatch to those source child transcripts. Both committed transcript files match those originals byte for byte: compositions SHA256 `4836d5d4bb07e47b06632bfb62749d2affa6105faa94723186922362dbd625ae`, write-content SHA256 `188eba41e5816f273b9a6fab9c4b2861d7fefdc16928e5222fda0755eddd81fc`. Model/date/argv/revision metadata and unchanged target-only diffs are retained. The report now identifies the corrected runs and acknowledges the earlier parent/child mistake.
- **B-F2/B-F3 remain resolved:** both actual worker logs and both named recordings are required by the blocking tests. Existing incomplete-case CLI regressions still pass with the extended child-evidence schema. Logs were regenerated by the real runs, not hand-patched.
- **A-F1 remains resolved:** all three leaf hook test hashes match their current file bytes. A refreshed both test entries changed by the model-evidence repair.

### Verification

- `bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts ./.claude/hooks/tests/apply-change-proof.test.ts ./.claude/hooks/tests/inject-context.test.ts`: exit 0, 54 pass, 0 fail, 220 assertions.
- Current live evidence checker: exit 0, PASS compositions and write-content.
- Real-source negative proof: replaced the archived compositions transcript in temporary evidence with the original reviewed Opus child trace. Checker exits 1 with `child-model-mismatch`. In a detached checkout of repair HEAD, the same substitution makes the blocking replay exit 1, 0 pass, 1 fail. This confirms the specific prior wrong-model proof is now refused. Logs retained under `implementation/recheck-B/old-opus-{checker,replay}.log`. Temporary evidence and detached checkout removed. Shared code worktree unchanged.
- Parity and contracts rerun for the repair code change, logs under `implementation/recheck-B/`. Full selftest result follows when complete.
- `git diff --check 9cc1ac7bc..HEAD`: exit 0. Worktree clean. No live launch and no merge checks performed by B.
- No AREA.md changed. The repair changes proof capture/verification only and does not change the documented user route behavior. Script artifact descriptions were updated for child transcript export.
- Repair commit `24f348e0f` has Test-Change trailers for both `apply-change-routes.test.ts` and `apply-change-proof.test.ts`, each citing B-F1 child-model evidence. Both match the path rule. Existing assertions remain, with stricter evidence checks and staging of the actual transcript. Sources are brief criteria 4-6 and the recorded real Opus child defect. New generated recordings in `61322580e` come from the corrected live runs.

No new blocking finding was introduced by the repair. No reusable Nit or operator action remains held by B.

Full `bun run hooks:selftest` completed with exit 0:

```text
(pass) proof checker rejects evidence missing write-content [47.92ms]

 2223 pass
 0 fail
 17865 expect() calls
Ran 2223 tests across 148 files. [115.44s]
```

Parity: 17 pass, 0 fail. Contracts: contracts: ok, with unrelated existing warnings.

Re-check verdict: **ready**. All recorded Fixes are resolved.

Phase result: `akrogon phase apply-change-routes merge --slot B --verdict ready` returned `moved merge`.

## 2026-10-07 solo merge attempt dd13efe5-9457-4c9c-adfd-ebff85b30d9b

Prior reviewed head: `510fdea6e147ddd85cbf86f4ca7fb2c6de6cebcc`.
Rebase target and refreshed AKROGON_BASE: `3e9545c2c2aece124e3846e211c80678564a7557` (`origin/main`).
Rebased/tested head: `d7d7f72a93c12cb7cffedc43bd096495e1d03cd7`.

Fetched origin and rebased the solo leaf without conflicts. All 17 commits have identical patches in the range comparison. No scoped outstanding code change existed.

```text
 1:  2f6db3598 =  1:  0ec4c509c apply-change-routes: replace targeted route key with apply-change in three skills
 2:  041e3637f =  2:  42c33f812 apply-change-routes: migrate callers to apply-change route name
 3:  6d6984dac =  3:  62e59db61 apply-change-routes: proof fixtures for compositions and write-content apply-change
 4:  c9eafe11e =  4:  c92fc019b apply-change-routes: live-proof runner, checker and diff helper
 5:  f8f0452fe =  5:  f8c876de0 apply-change-routes: blocking route/repair/replay tests
 6:  fceef4279 =  6:  2e71c3ceb apply-change-routes: re-stage fixtures inside runCase when a sibling consumer rebuild wiped them
 7:  cedd734bc =  7:  30aca8dfe apply-change-routes: pass repo-relative handoff arg to launched skill (hook resolves leading-slash paths under repo root)
 8:  6fad8aa58 =  8:  0e57b0bfa apply-change-routes: deliverable_dir in proof handoffs + release consumer lease per case
 9:  db3060f71 =  9:  b62e4aafb apply-change-routes: record live apply-change proofs; mount staged fixtures for handoff-path replay validation
10:  486dcc489 = 10:  49e50c335 test: reproduce missing apply-change worker logs
11:  a35e4ac91 = 11:  140ccad0b fix: retain actual apply-change worker logs in recordings
12:  c63f3e495 = 12:  ccc384058 test: reproduce incomplete apply-change proof acceptance
13:  5b66f355c = 13:  efeeb6ba5 fix: require both apply-change proof recordings
14:  9cc1ac7bc = 14:  ccc358212 fix: refresh checksum entries for apply-change hook tests
15:  24f348e0f = 15:  ca9a9e477 apply-change-routes: pin proof worker model, archive child transcript, verify child models
16:  61322580e = 16:  708f89fa9 apply-change-routes: regenerate recordings with pinned child model and archived child transcripts
17:  510fdea6e = 17:  d7d7f72a9 apply-change-routes: refresh checksums for child-model evidence test edits
```

Configured checks and then merge_checks are running on this head with the refreshed base. Exact command/exit results are retained in `implementation/merge-B/results.json`; logs are in the same folder. No external fixture resources or operator-only grants exist for this leaf (`grants: []`, `retained: []`).

### Rebase-exposed fixture correction

The first rebased `bun run hooks:selftest` exited 1: 2,238 pass, 1 fail. The failing case was `repair kind resolves subroutine and handoff validates: dev-extract-batch missing_fields`, with `inject-context: batch-missing-read: unit r1 mode repair missing required key context_paths`. Log: `implementation/merge-B/selftest.log`; target `3e9545c2c2aece124e3846e211c80678564a7557`, tested head `d7d7f72a93c12cb7cffedc43bd096495e1d03cd7`.

Current main's dev-extract-batch SKILL.md batch.reads.repair now requires `[spec_path, path, context_paths]`; the original valid-repair fixture omitted the newly required context. Its expectation of success contradicts that live contract and brief criterion 2's valid handoff with its own required inputs. Under merge-issue's explicit wrong-test-on-rebase rule, corrected the fixture in its own commit `ba61df71d`, adding `context_paths: [compositionMap]` and refreshing only that test's checksum. No existing assertion was weakened or removed. The commit carries a Test-Change trailer citing the current batch contract.

Before: the full selftest failure above. After: focused real injector/validator test exits 0, 1 pass, 0 fail, 3 assertions. Full checks and merge_checks rerun on `ba61df71d`; new logs/results are in `implementation/merge-B/after-context/`, preserving the first failure evidence.

### Blocking merge check

Target: `3e9545c2c2aece124e3846e211c80678564a7557`. Tested head: `ba61df71d`.

The corrected standalone `bun run hooks:selftest` is green (2,239 tests). Inside configured `bun run framework:verify`, the nested hooks:selftest failed with 47 subprocess test failures, mostly timed out after 5,000ms. Its terminal result:

```text
framework:verify:fast | hooks:selftest                     |  2192 pass
framework:verify:fast | hooks:selftest                     |  47 fail
framework:verify:fast | hooks:selftest                     | Ran 2239 tests across 150 files. [351.71s]
framework:verify:fast | hooks:selftest                     | Exited with code 1
```

Failing names and timings from the actual run:

```text
framework:verify:fast | hooks:selftest                     | (fail) default route prints always + route-mapped libraries, not targets.full [5000.46ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro default route prints exactly always + route-mapped libraries [5000.32ms]
framework:verify:fast | hooks:selftest                     | (fail) blueprint handoff on a routeless phase of a routes-less skill is exempt [5000.32ms]
framework:verify:fast | hooks:selftest                     | (fail) blueprint handoff route override beats the phase route [5000.31ms]
framework:verify:fast | hooks:selftest                     | (fail) direct handoff without route refuses, listing routes and subroutines [5000.24ms]
framework:verify:fast | hooks:selftest                     | (fail) inserted extension phase resolves its declared route [5000.32ms]
framework:verify:fast | hooks:selftest                     | (fail) inserted extension checkpoint phase resolves its declared route [5000.29ms]
framework:verify:fast | hooks:selftest                     | (fail) blueprint phase resolves its declared route over effective phases [5000.32ms]
framework:verify:fast | hooks:selftest                     | (fail) handoff route overrides the phase-declared route [5000.26ms]
framework:verify:fast | hooks:selftest                     | (fail) r0-substrate-verify resolves the substrate-coverage route [5000.30ms]
framework:verify:fast | hooks:selftest                     | (fail) blueprint resolution without state exits non-zero naming the missing state [5000.26ms]
framework:verify:fast | hooks:selftest                     | (fail) handoff blueprint that disagrees with state exits non-zero naming both [5000.22ms]
framework:verify:fast | hooks:selftest                     | (fail) direct-mode handoff carrying blueprint and phase exits non-zero naming the mode [5000.27ms]
framework:verify:fast | hooks:selftest                     | (fail) blueprint resolution uses the script root over cwd and CLAUDE_PROJECT_DIR [5000.83ms]
framework:verify:fast | hooks:selftest                     | (fail) explicit route arg overrides blueprint resolution [5000.32ms]
framework:verify:fast | hooks:selftest                     | (fail) unknown route exits non-zero naming the route [5000.27ms]
framework:verify:fast | hooks:selftest                     | (fail) unknown blueprint phase exits non-zero naming the phase and blueprint [5000.24ms]
framework:verify:fast | hooks:selftest                     | (fail) missing handoff file exits non-zero with the path [5000.26ms]
framework:verify:fast | hooks:selftest                     | (fail) malformed handoff file exits non-zero naming the path [5000.27ms]
framework:verify:fast | hooks:selftest                     | (fail) batch mode emits parent kit, libraries, and only present unit types [5000.25ms]
framework:verify:fast | hooks:selftest                     | (fail) batch mode emits repair subroutine for repair.kind present [5000.29ms]
framework:verify:fast | hooks:selftest                     | (fail) batch handoff without work.items halts naming the code [5000.27ms]
framework:verify:fast | hooks:selftest                     | (fail) batch unit with unmapped unit_type halts naming code and unit id [5000.28ms]
framework:verify:fast | hooks:selftest                     | (fail) batch repair unit with unmapped kind halts naming code and unit id [5000.22ms]
framework:verify:fast | hooks:selftest                     | (fail) batch unit missing a per-mode reads key halts naming code, unit, mode, key [5000.25ms]
framework:verify:fast | hooks:selftest                     | (fail) batch mode derivation order is repair then review_only then create [5000.24ms]
framework:verify:fast | hooks:selftest                     | (fail) batch mode injects parent docs declarations only when parent declares docs [5000.23ms]
framework:verify:fast | hooks:selftest                     | (fail) batch mode missing mapped file exits non-zero [5000.31ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro data-extraction-prep route emits its locked subroutine list [5000.25ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro component-build route emits its locked subroutine list [5000.29ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro data-extraction-finalize route emits its locked subroutine list [5000.30ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro page-assembly-prep route emits its locked subroutine list [5000.29ms]
framework:verify:fast | hooks:selftest                     | (fail) arch-create-analytics-config execute route emits its locked subroutine list [5000.30ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro page-assembly-finalize route emits its locked subroutine list [5000.28ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro page-assembly-prep analytics sections carry their functional contract tokens [5000.58ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro component-build section carries the analytics markup rule [5000.35ms]
framework:verify:fast | hooks:selftest                     | (fail) proof checker rejects evidence missing compositions [5000.53ms]
framework:verify:fast | hooks:selftest                     | (fail) proof checker rejects evidence missing write-content [5000.25ms]
framework:verify:fast | hooks:selftest                     | (fail) retired targeted route refused by schema and injector: design-create-compositions [5000.32ms]
framework:verify:fast | hooks:selftest                     | (fail) retired targeted route refused by schema and injector: write-content [5000.30ms]
framework:verify:fast | hooks:selftest                     | (fail) retired targeted route refused by schema and injector: dev-build-astro [5000.41ms]
framework:verify:fast | hooks:selftest                     | (fail) repair kind resolves subroutine and handoff validates: design-compose-batch missing_slots [5000.47ms]
framework:verify:fast | hooks:selftest                     | (fail) repair kind resolves subroutine and handoff validates: dev-extract-batch missing_fields [5000.47ms]
framework:verify:fast | hooks:selftest                     | (fail) repair kind resolves subroutine and handoff validates: dev-assemble-batch failing_checks [5000.41ms]
framework:verify:fast | hooks:selftest                     | (fail) repair kind resolves subroutine and handoff validates: write-batch missing_sections [5000.35ms]
framework:verify:fast | hooks:selftest                     | (fail) repair kind resolves subroutine and handoff validates: write-batch violations [5000.41ms]
framework:verify:fast | hooks:selftest                     | (fail) repair unit missing spec_path refused naming batch-missing-read [5000.46ms]
framework:verify:fast | hooks:selftest                     | (fail) default route prints always + route-mapped libraries, not targets.full [5000.46ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro default route prints exactly always + route-mapped libraries [5000.32ms]
framework:verify:fast | hooks:selftest                     | (fail) blueprint handoff on a routeless phase of a routes-less skill is exempt [5000.32ms]
framework:verify:fast | hooks:selftest                     | (fail) blueprint handoff route override beats the phase route [5000.31ms]
framework:verify:fast | hooks:selftest                     | (fail) direct handoff without route refuses, listing routes and subroutines [5000.24ms]
framework:verify:fast | hooks:selftest                     | (fail) inserted extension phase resolves its declared route [5000.32ms]
framework:verify:fast | hooks:selftest                     | (fail) inserted extension checkpoint phase resolves its declared route [5000.29ms]
framework:verify:fast | hooks:selftest                     | (fail) blueprint phase resolves its declared route over effective phases [5000.32ms]
framework:verify:fast | hooks:selftest                     | (fail) handoff route overrides the phase-declared route [5000.26ms]
framework:verify:fast | hooks:selftest                     | (fail) r0-substrate-verify resolves the substrate-coverage route [5000.30ms]
framework:verify:fast | hooks:selftest                     | (fail) blueprint resolution without state exits non-zero naming the missing state [5000.26ms]
framework:verify:fast | hooks:selftest                     | (fail) handoff blueprint that disagrees with state exits non-zero naming both [5000.22ms]
framework:verify:fast | hooks:selftest                     | (fail) direct-mode handoff carrying blueprint and phase exits non-zero naming the mode [5000.27ms]
framework:verify:fast | hooks:selftest                     | (fail) blueprint resolution uses the script root over cwd and CLAUDE_PROJECT_DIR [5000.83ms]
framework:verify:fast | hooks:selftest                     | (fail) explicit route arg overrides blueprint resolution [5000.32ms]
framework:verify:fast | hooks:selftest                     | (fail) unknown route exits non-zero naming the route [5000.27ms]
framework:verify:fast | hooks:selftest                     | (fail) unknown blueprint phase exits non-zero naming the phase and blueprint [5000.24ms]
framework:verify:fast | hooks:selftest                     | (fail) missing handoff file exits non-zero with the path [5000.26ms]
framework:verify:fast | hooks:selftest                     | (fail) malformed handoff file exits non-zero naming the path [5000.27ms]
framework:verify:fast | hooks:selftest                     | (fail) batch mode emits parent kit, libraries, and only present unit types [5000.25ms]
framework:verify:fast | hooks:selftest                     | (fail) batch mode emits repair subroutine for repair.kind present [5000.29ms]
framework:verify:fast | hooks:selftest                     | (fail) batch handoff without work.items halts naming the code [5000.27ms]
framework:verify:fast | hooks:selftest                     | (fail) batch unit with unmapped unit_type halts naming code and unit id [5000.28ms]
framework:verify:fast | hooks:selftest                     | (fail) batch repair unit with unmapped kind halts naming code and unit id [5000.22ms]
framework:verify:fast | hooks:selftest                     | (fail) batch unit missing a per-mode reads key halts naming code, unit, mode, key [5000.25ms]
framework:verify:fast | hooks:selftest                     | (fail) batch mode derivation order is repair then review_only then create [5000.24ms]
framework:verify:fast | hooks:selftest                     | (fail) batch mode injects parent docs declarations only when parent declares docs [5000.23ms]
framework:verify:fast | hooks:selftest                     | (fail) batch mode missing mapped file exits non-zero [5000.31ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro data-extraction-prep route emits its locked subroutine list [5000.25ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro component-build route emits its locked subroutine list [5000.29ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro data-extraction-finalize route emits its locked subroutine list [5000.30ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro page-assembly-prep route emits its locked subroutine list [5000.29ms]
framework:verify:fast | hooks:selftest                     | (fail) arch-create-analytics-config execute route emits its locked subroutine list [5000.30ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro page-assembly-finalize route emits its locked subroutine list [5000.28ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro page-assembly-prep analytics sections carry their functional contract tokens [5000.58ms]
framework:verify:fast | hooks:selftest                     | (fail) dev-build-astro component-build section carries the analytics markup rule [5000.35ms]
framework:verify:fast | hooks:selftest                     | (fail) proof checker rejects evidence missing compositions [5000.53ms]
framework:verify:fast | hooks:selftest                     | (fail) proof checker rejects evidence missing write-content [5000.25ms]
framework:verify:fast | hooks:selftest                     | (fail) retired targeted route refused by schema and injector: design-create-compositions [5000.32ms]
framework:verify:fast | hooks:selftest                     | (fail) retired targeted route refused by schema and injector: write-content [5000.30ms]
framework:verify:fast | hooks:selftest                     | (fail) retired targeted route refused by schema and injector: dev-build-astro [5000.41ms]
framework:verify:fast | hooks:selftest                     | (fail) repair kind resolves subroutine and handoff validates: design-compose-batch missing_slots [5000.47ms]
framework:verify:fast | hooks:selftest                     | (fail) repair kind resolves subroutine and handoff validates: dev-extract-batch missing_fields [5000.47ms]
framework:verify:fast | hooks:selftest                     | (fail) repair kind resolves subroutine and handoff validates: dev-assemble-batch failing_checks [5000.41ms]
framework:verify:fast | hooks:selftest                     | (fail) repair kind resolves subroutine and handoff validates: write-batch missing_sections [5000.35ms]
framework:verify:fast | hooks:selftest                     | (fail) repair kind resolves subroutine and handoff validates: write-batch violations [5000.41ms]
framework:verify:fast | hooks:selftest                     | (fail) repair unit missing spec_path refused naming batch-missing-read [5000.46ms]
```

Full failing output, including the 5,000ms timeout lines and injector assertion context, is retained in `implementation/merge-B/after-context/verify.log`. Examples include blueprint phase route resolution, explicit apply-change override, retired targeted route refusal, and repair-kind dispatch. This is a configured merge-check blocker. The cause has not been established, and the standalone green run cannot substitute for the failed configured command. No assertion or timeout was changed to mask it. The whole framework command is still completing its remaining checks; its final status follows below.

Final configured checks: parity, contracts, test, test_changed, and standalone selftest all exit 0 on `ba61df71d`. Standalone selftest: 2,239 pass, 0 fail. Exact command statuses are in `implementation/merge-B/after-context/results.json`.

Final configured merge check: `bun run framework:verify` exits 1. Nested fast hooks:selftest: 2,192 pass, 47 fail, 5,000ms subprocess timeouts, terminal exit 1. The remaining fast checks (contracts, type checks, lint, secret-environment validators) passed. framework:verify:core completed all its checks successfully (`Done in 1779.14s`), including the renderer navigation run and all 13 variant-review cases. The top-level terminal output is `error: script "framework:verify" exited with code 1`.

The command finished naturally just before an attempted stop; its process was already absent and no signal was delivered. No check was interrupted. The full log and results are retained. Generated untracked Python __pycache__ from the backlink test scripts was removed after checking it contained only untracked .pyc files. The temporary seo fixture directory had already been removed by its own tests. Code worktree is clean.

Merge is blocked on the configured verification failure. Its cause is not established. No push, tested-head approval, broadcast, or issue completion was performed. Routing to A for check.fix under this merge attempt. A's repair must address the failure under the exact configured wrapper rather than substituting the standalone green run or weakening assertions. B's merge-exposed fixture correction is already committed as `ba61df71d`. For a later review after A's repair, the last B-reviewed merge head is `ba61df71d`.

Actual phase result: `akrogon phase apply-change-routes check.fix --slot B --attempt dd13efe5-9457-4c9c-adfd-ebff85b30d9b` returned `moved check.fix`.

## 2026-10-07 check.review after merge failure disposition

Prior B-reviewed merge head and current reviewed head: `ba61df71d18a7673d2c21600eb3349268d8d95c3`.
Repair diff: empty. No code, assertion, fixture or timeout changed. No new Test-Change trailer exists in this empty repair range. The merge-exposed fixture correction and all earlier Fix resolutions remain as previously reviewed.

A's updated implementation report records a complete rerun of the exact configured `bun run framework:verify` wrapper with a green outcome on this unchanged head. Inspected `implementation/checkfix-A-framework-verify.log`: the command line matches the configured root-state guard and sequential fast/core wrapper, Bun remains v1.4.2 (744846f84), fast and core run to completion, and there are no `(fail)` lines, nonzero exit summaries or top-level framework error.

Nested hook terminal summary from that run:

```text
framework:verify:fast | hooks:selftest                     |  2239 pass
framework:verify:fast | hooks:selftest                     |  0 fail
framework:verify:fast | hooks:selftest                     | Ran 2239 tests across 150 files. [182.70s]
```

The core suite's terminal result is `framework:verify:core | Done in 1876.45s`. The previous configured-check failure is no longer reproduced on the same code and integration base. A attributes it to load-driven subprocess starvation. That causal explanation is not established by the captured log, and B relies on the actual green full-wrapper evidence rather than that explanation.

No checks were rerun by B: the diff is unchanged and the new complete evidence addresses the specific failed merge check. The preserved earlier failing run and A's green rerun remain available for comparison. No merge check was invoked during this review. No new defect was introduced, no reusable Nit is held, and no operator action is open.

Verdict: **ready**. The earlier merge-check blocker is cleared by the successful exact-command rerun. Merge must use its new attempt and current integration head under the merge skill.

Actual phase result: `akrogon phase apply-change-routes merge --slot B --verdict ready` returned `moved merge`.

## Merge attempt 83adb47c-b4c4-47cc-80ff-caffc64c07cb

Prior reviewed head: `ba61df71d18a7673d2c21600eb3349268d8d95c3`. Old base: `3e9545c2c2aece124e3846e211c80678564a7557`. Fetched rebase target: `d47a80ab85f6ab09b05f65d87ce7f6c22c1ab30b`. Resolved head: `52efcb8aea8355639ef94561ce31af95b8d687a7`. Three checksum-only conflicts resolved by retaining main's registry (including removed entries) and refreshing the leaf's actual test hashes. Main's inject-context test changes and leaf's route assertions both survive. All other code patches are identical. No assertion changed during resolution. Full required range-diff: `implementation/merge-B-83adb47c/range-diff.txt`. Integration changed, so all configured checks and merge verification will run fresh. No external fixtures or grants required.

Final fresh check results on `52efcb8aea8355639ef94561ce31af95b8d687a7` against `d47a80ab85f6ab09b05f65d87ce7f6c22c1ab30b`: parity, contracts, test, test_changed, selftest and configured framework:verify all exit 0. Standalone selftest: 2,185 pass, 0 fail across 148 files. Full framework core completed in 1849.69s; variant review completed in 466.26s. Full logs and command statuses: `implementation/merge-B-83adb47c/`. No assertion or timeout weakened. Removed only test-generated untracked .pyc files after verifying they were untracked and the directory contained nothing else. No remaining proof fixtures to clean up. Completion context gathered from workflow-point-repairs ISSUE.md and all four leaf briefs.

Tested-head approval: `akrogon phase apply-change-routes merged --slot B --check --attempt 83adb47c-b4c4-47cc-80ff-caffc64c07cb` returned `ok`.

Merge command returned `moved merged` and `issue complete workflow-point-repairs`, exit 0. Read-back of remote `refs/heads/main` is `52efcb8aea8355639ef94561ce31af95b8d687a7`, exactly the tested head. The command moved the completion owner into `issues/closed/workflow-point-repairs/`.
