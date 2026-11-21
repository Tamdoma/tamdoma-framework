# Plan: apply-change-rerecord

Base `b68bc3273`. Test commit `2e61f15a2` on the leaf branch. Serial-solo: every wave holds one unit, so A implements with no workers.

## Read first

- `.claude/workflow/scripts/run-apply-change-proof.ts`: capture driver, case list at :46-51, handoffs at :67-96.
- `.claude/workflow/scripts/lib/apply-change-diff.ts`: case union at :13, one-changed-file rule at :139-150.
- `.claude/workflow/scripts/check-apply-change-proof.ts`: `CASE_NAMES` at :42, `--record` at :274-297.
- `.claude/hooks/tests/apply-change-recordings.test.ts`: new criterion tests, from `2e61f15a2`.
- `.claude/hooks/tests/apply-change-routes.test.ts:322,337`: recording case lists.
- `.claude/skills/_shared/subroutines/targeted/apply-change.md`: Step 4 no-change rule and Step 6 log.
- `.claude/hooks/infrastructure/log-facts.ts`: `parseLogFacts` and `contextFromHandoff`.
- `.claude/hooks/posttool/subagentstop-skill.ts:180-196` and `skill-completion.ts:193`: the completion the replay drives.
- `.claude/hooks/tests/subagent-stop-completion.test.ts:150-300`: the hook-spawn pattern the replay copies.
- Lessons in `learnings/LESSONS.md`: :173 (child model needs the child transcript), :176 (seed the workspace sentinel and conform handoff paths), :266 (read only `user` and `assistant` transcript lines).
- `docs/reference-index.md` has no apply-change entry. No gap is invented.

## Decisions

- **D1 No-change case.** The case is named `write-content-no-change`. It uses skill `write-content`, route `apply-change`, the same `content_path`, the same `deliverable_dir` and target dir `.temp/apply-change-proof/writing`, and `log_path` `.temp/apply-change-proof/logs/write-content-no-change.log.md`. Its objective is: `In drain-cleaning.md make sure the first paragraph's sentence about drain clearing speed reads "Our licensed plumbers clear drains fast." Change only that passage.` The fixture already says that, so no change is needed.
- **D2 Diff rule.** `ApplyChangeCase` gains `'write-content-no-change'`. `assertDiffTouchesOnlyTarget` requires zero changed paths for that case and throws naming the paths otherwise. The other two cases keep the exactly-one-path rule unchanged.
- **D3 Checker.** `CASE_NAMES` and the `case must be ...` message gain the new case. `--record` then requires and writes all three cases. No other checker change.
- **D4 Capture order.** Commit D1-D3 first, because the driver refuses a dirty worktree and builds the consumer from HEAD. Then run one `--case` at a time into the default evidence dir: `compositions`, then `write-content`, then `write-content-no-change`. Then run `check-apply-change-proof.ts --evidence-dir <dir> --record`. A case the checker refuses is re-captured alone, into the same dir.
- **D5 Real-hook proof for criterion 1.** `apply-change-recordings.test.ts` replays each recording through the real hooks in a scratch root: `pretool-skill.ts` admission, the forked `posttool-skill.ts` receipt, a `lifecycle-posttool.ts` handback when the transcript made one, and `subagentstop-skill.ts`. It asserts `completion_outcome: passed` in the workspace hook-state. The scratch `.claude` links the checkout, except the case's skill folder, which is copied with its model line set to `meta.model`. That is the same rewrite `pinWorkerModel` makes in the consumer. This is test-local setup, not machinery.
- **D6 Whole replacement.** Recordings are written only by `check-apply-change-proof.ts --record`, never hand-edited. Each case's five files are overwritten together.
- **D7 Test lists.** In `apply-change-routes.test.ts` the two design-owned lists gain the new name, and nothing else changes there. The new test file reads case folders from disk.
- **D8 Commits.** U1 code commit, then one commit holding all three recordings.

Note for review: the design's owned-path list does not name the new test file `.claude/hooks/tests/apply-change-recordings.test.ts`. It is a test file only, and every product path stays inside the design list. The design has no `Open for the plan:` items.

## Units and waves

1. **Wave 1, U1: driver, diff and checker code.** Owns `run-apply-change-proof.ts` (D1), `lib/apply-change-diff.ts` (D2) and `check-apply-change-proof.ts` (D3). Needs test commit `2e61f15a2`. Shared resource: none. Gate: `bun run hooks:typecheck` and `bun test --isolate ./.claude/hooks/tests/apply-change-proof.test.ts` green. Commit.
2. **Wave 2, U2: paid captures.** Owns `.temp/apply-change-proof/evidence/` (scratch). Needs U1 committed. Shared test resource: the consumer at `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer`, which other proof drivers rebuild. Before each launch, check `pgrep -af 'run-context-acceptance|run-apply-change-proof'` and run no case while a sibling driver is running. Grant N1 in `readiness.yaml`.
3. **Wave 3, U3: record and commit.** Owns `.claude/hooks/tests/fixtures/apply-change-routes/recordings/{compositions,write-content,write-content-no-change}/`. Needs U2 checker-green evidence. Run the criterion tests, then commit.

Docs: no agent or human doc is affected. The fixtures README lists fixture inputs, not recordings, and the no-change case reuses `drain-cleaning.md`. No doc names the capture driver.

## Grant and count lines

Grant N1 is in `readiness.yaml` `grants[0]`. Bound: at most 2 capture sessions per case, 6 in all, counting every session the driver launches, whatever its outcome. Prior use from earlier leaf artifacts is 0: charting launched no session (`charting-proofs.md:12-13`).

The implementing seat writes one count line here before each launch and completes it after. Format: `N1 | case <name> | bound 2/case | used before: <n> | unit: session` then `outcome, session_id, cost`. Count lines:

- none yet

## Criteria

Labels in the commands below are kept through `akrogon run-check --name <label> -- <cmd>`.

### 1. Re-recorded worker log parses DONE/complete, and completion through the real hook passes

- **Boundary.** `parseLogFacts` with `contextFromHandoff(handoff, skill)` on each recorded `worker.log.md`. Then the real hook chain, per D5.
- **State.** Before: the old logs have no facts frontmatter, and old transcripts are on Claude Code 2.1.292. After: every case log has `result: DONE` and `coverage: complete`, and the hook-state dispatch shows `completion_outcome: passed`.
- **Catches.** A worker that skips the log or its facts header. A log the completer refuses (`LOG_FACTS_UNRESOLVED`, `LOG_RESIDUE`, `NO_LOG`). A no-change log with an empty Affected Files list that verification refuses.
- **Command.** `bun test --isolate ./.claude/hooks/tests/apply-change-recordings.test.ts`, label `c1-c3-recordings`. Takes seconds.
- **Red at planning.** `check red-recordings: 1 .../implementation/check-red-recordings-1795164107058-1483293.log`.
  - Facts test: `UnresolvedLogFacts: log is in neither the facts format nor the old Coverage-line format` for both cases.
  - Hook test: pretool exits 2 with `host-version-below-floor running version 2.1.292`.
  - Planning experiment, discarded before the test commit: a copy of the old write-content recording with its version bumped to 2.1.329 gave `Skill write-content blocked: LOG_FACTS_UNRESOLVED`. The same copy with a facts frontmatter added gave `Skill write-content passed`. So the replay reaches the log check, and it can go green.
- **Conditions checked.**
  - The log must be written after admission. Pretool blocks `log-collision` on a DONE log that already exists. The replay writes the log between the receipt and the stop, matching the live order.
  - The effort pin comes from SKILL frontmatter. The replay uses the same frontmatter as the consumer: write-content is `claude-sonnet-5-5/high`, and compositions is rewritten to `meta.model`.
- **Rerun trigger.** Any model-facing input change re-records all three cases. That covers: context-build output for these routes, either skill's SKILL.md or its apply-change wrapper, the shared skeleton, `renderLogFactsContract`, `PROOF_PIN`, the fixtures, a handoff objective, or the Claude Code version.
- **Model-facing inputs and recording.** The handoffs are D1 and the driver's handoffs. The recording is `recordings/<case>/`, and the real consumer that replays it is the test above.

### 2. No-change worker writes its log and changes no file

- **Boundary.** The recorded `changed-files.json`, built by the driver's before and after snapshots of the target dir. The log is covered by criterion 1's per-case tests on the same folder.
- **State.** Before: no recording. After: `{}`.
- **Catches.** A worker that edits anyway, or one that ends without a log.
- **Command.** Same as criterion 1, test `criterion 2: the no-change worker changed no file`.
- **Red at planning.** Same log: `Expected to contain: "write-content-no-change"`.
- **Condition traced.** D2's diff rule cannot make this criterion pass wrongly. The test reads `changed-files.json` itself and expects `{}`, independent of `assertDiffTouchesOnlyTarget`.
- **Reading.** "Changes no file" has one right answer: the fixture already holds the objective's sentence. It is not a model-choice reading.

### 3. Recorded child transcripts show the shared skeleton in the first prompt

- **Boundary.** The first `user` entry of each `child-transcript.jsonl`. The live first prompt holds all 10 pages concatenated, as verified on the old recording.
- **State.** Before: no `## Shared subroutine: targeted/apply-change` heading. After: the heading is present with `Step 6: Write the Standard Log` after it.
- **Catches.** A recording made on a pre-skeleton context, or a context that drops the skeleton.
- **Command.** Same as criterion 1, test `criterion 3: ...`.
- **Red at planning.** Same log: `shared skeleton section in the first prompt Expected: >= 0 Received: -1` for both cases.

### 4. Existing replay test passes on the new recordings

- **Boundary.** `apply-change-routes.test.ts` replay: the handoff validates, `assertDiffTouchesOnlyTarget` holds, and the child models equal `meta.model`.
- **State.** The case list includes the no-change case. Its diff rule is D2.
- **Command.** `bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts`, label `c4-routes`. Takes seconds.
- **Red at planning.** `check red-routes: 1 .../implementation/check-red-routes-1795164108808-1483488.log`. It shows `ENOENT .../write-content-no-change/worker.log.md`, the replay `toEqual` mismatch, and 29 pass, 2 fail.
- **Gate.** The checker's own gate, `check-apply-change-proof.ts --evidence-dir .temp/apply-change-proof/evidence`, label `c4-checker`, re-checks the evidence before `--record`.

### Whole-repo check

The configured `cheap` check runs at implement end, as `checks` requires. No whole-suite requirement is added.

## Verification order

1. After U1: `hooks:typecheck` green. `apply-change-proof.test.ts` green. It stages two of the two old case names, and the checker still exits 1 when a required case is missing. That file is outside the design's owned paths and stays unchanged.
2. After each U2 capture: the driver prints `case <name>: DONE`. Read `evidence.json` and the copied log.
3. U3: `c4-checker` with `--record`, then `c1-c3-recordings`, then `c4-routes`, then commit.

## Restart boundaries

Each case capture is one boundary. Evidence persists under `.temp/apply-change-proof/evidence/cases/<case>/`, so a restart re-captures only the missing or refused case. The recording commit is the last boundary.

## Failure paths

- A refused case is re-captured once within the bound. A launch past the bound follows the lifecycle repeat-count warning.
- A completion block in the replay that a product fault causes, for example verification refusing an empty deliverable set, follows the standing in-branch fix rule. That needs a fail-first test in the owning code's tests, with no locked decision changed. Otherwise the pass ends `failed`.
- The host permission classifier refused `claude -p` on 2026-11-19 (`readiness.yaml` proofs[0].limits). If it refuses again, it is an operator blocker under the `failed` stop.

## Open limitation

Three passing runs do not prove the 3-in-6 skip rate is gone. Whether each worker reads or skips any step is the model's choice. It is read in the transcripts and not tested.
