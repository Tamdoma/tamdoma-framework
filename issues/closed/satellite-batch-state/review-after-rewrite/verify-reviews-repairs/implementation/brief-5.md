# Sub-brief 5: U5 harness skip-seals + six test files (wave 3)

Worktree: /home/ivan/.akrogon/worktrees/framework/verify-reviews-repairs-u5
Creation commit: 20bf5ed93dcd4e4d20c97083a0406b9e82f4ace2
Owned paths (edit nothing else): `.claude/workflow/scripts/run-satellite-update-replay.ts`, `.claude/workflow/scripts/run-satellite-cadence-capture.ts`, `.claude/workflow/scripts/record-fixture-weave.ts`, `.claude/workflow/scripts/record-satellite-write-stage.ts`, and the six test files named in section 4.
PREREQUISITE: U4's helper `.claude/workflow/scripts/lib/skipped-review-seal.ts` must exist in your creation commit — verify it exists before starting; if missing, stop and return a mismatch.

## 1. Goal

Implement plan decisions D10 (the insertion half) and D14: every scripted network that cannot carry a real review seals its skipped review through the helper, and the six prep-then-verify test files seal between prep and verify. Done-criteria 5 and 6.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` passes fully, including the red test: the recorder run exits 0 and its stdout contains `COPY_REVIEW_SEALED <n>` with n ≥ 1.
2. `bun test ./.claude/skills/write-satellite-content/test/satellite-copy-refresh.test.ts` passes fully.
3. `bun test ./.claude/skills/write-satellite-content/test/client-voice-spine.test.ts` passes fully.
4. `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` passes fully.
5. `bun test ./.claude/skills/write-satellite-content/test/run-satellite-write-stage.test.ts` passes fully.
6. `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts` passes fully.
7. `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` passes fully.
8. `bun test ./.claude/skills/write-satellite-content/test/verify-repair-loop.test.ts` passes fully.
NOTE: criteria 6-8 depend on U2's verify-network halt and U4's render halt being present in your creation commit — wave 3 starts only after they cherry-pick in. If a test fails because those pieces are absent, stop and return a mismatch.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (reread before editing)
- `.claude/workflow/scripts/lib/skipped-review-seal.ts` — the helper you call; read its exact exported signature.
- `.claude/workflow/scripts/run-satellite-update-replay.ts` — both legs' finalize→verify order (search for `finalizeRun`/`verify` spawns).
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` — the update leg's finalize/verify order.
- `.claude/workflow/scripts/record-fixture-weave.ts` — the two `advanceChecked` skip sites (~lines 435 and 786-817) and the batch loop.
- `.claude/workflow/scripts/record-satellite-write-stage.ts` — the two `advanceOrdinary('content-verify')` sites (~lines 593 and 1101).
- The six test files, at the insertion points the plan names (section 4 below). Note the plan's exact insertion descriptions — find each by the named anchor lines.
- `.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` final test — the recorder proof; read it to see exactly what it asserts.

## 4. Change list and needed interfaces

Insertion points (from the plan, verbatim):

Harnesses:
- `run-satellite-update-replay.ts`: both legs, after finalize, before verify.
- `run-satellite-cadence-capture.ts`: update leg, after finalize, before verify.
- `record-fixture-weave.ts`: both `advanceChecked` sites — insert `await sealSkippedReview(...)` immediately before each.
- `record-satellite-write-stage.ts`: between the finalize/verify steps and the `advanceOrdinary('content-verify')` calls.
- `run-satellite-live-replay.ts` gets NO skip seal — never touch it.

Test files (each insertion seals between prep and verify, using the consumer/network root the test builds):
- `satellite-copy-refresh.test.ts`: after `writeCopyCycle(consumer, 'empty')` at line 102, before the first run.
- `client-voice-spine.test.ts`: after the copy-cycle setup at line 640, before `runVerify`.
- `prepare-briefs.test.ts`: in `boundary carry-forward`, after line 723, before `runVerify` at 730.
- `run-satellite-write-stage.test.ts`: after the copy-cycle setup at line 350, before `runVerify` at 354.
- `run-render-sites.test.ts`: after line 87 before runRender; after line 266 before runRender.
- `verify-network.test.ts`: after line 87 before runVerify; in `copy cycle bound` after line 779 before the first run; after line 912 before `runVerifyAllSites` at 916.
- `verify-repair-loop.test.ts`: after the verdict write at line 266, before `rerunVerify` at 270.

Seal invocation shape: `sealSkippedReview({ networkRoot: <the network's artifact/control root the helper expects — READ the helper's signature for what `networkRoot` means: the consumer checkout root or network root>, label: <unique per call site, e.g. file-name-plus-leg>, cwd: <the cwd the harness/test spawns from> })`. The helper forwards `COPY_REVIEW_SEALED <n>`/`COPY_REVIEW_NO_RECORD` to stdout — leave that output visible, never swallow it.

IMPORTANT semantic: the seal skips the review for exactly the pages in scope at that point. The helper fixes scope internally (read it). Your insertions never pass unit lists unless the helper's signature requires them.

In test files you may only INSERT seal calls — no expectation changes, no refactors. This is a test-file edit: your commit must carry `Test-Change: <path> inserted skip-seal call(s) per leaf verify-reviews-repairs plan D14; no existing expectation changed` trailer lines, one per test file touched.

## 5. Do-not, reasons and exceptions

- Do not modify the helper — U4 owns it. If the helper's signature makes an insertion impossible, return a mismatch. Exception: none.
- Do not touch `run-satellite-live-replay.ts` — it carries the real review session. Exception: none.
- Do not change any test expectation, fixture data, or assertion — insertions only. Exception: none.
- Do not seal in the verify-network `copy cycle bound` R1/R2/R3 tests (the review-due describe) — those tests exercise the record themselves and the plan names insertion points OUTSIDE them; check you are editing only the named lines. Exception: none.
- Never run any `git stash` subcommand. To set work aside, commit as WIP and before returning `git reset --soft <creation commit>` and make the unit's one commit. No exceptions.
- Restated: return a mismatch with evidence instead of changing scope or an interface; the only exception is a revised brief from A.

## 6. Ordered steps

Advisory size: about 11 files, under 60 turns.

1. Verify the helper exists and read its signature. Insert into `record-fixture-weave.ts` (both sites). Run `akrogon run-check --name u5-recorder -- bun test ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts` (criterion 1) — this is the runtime proof of the whole chain: real record creation at prep, the skip seal writing entries, verify passing through the sealed hashes.
2. Insert into `run-satellite-update-replay.ts` (both legs), `run-satellite-cadence-capture.ts` (update leg), `record-satellite-write-stage.ts` (both sites). No direct test proves these in-wave; `bun run hooks:typecheck` must pass: `akrogon run-check --name u5-typecheck -- bun run hooks:typecheck`.
3. Insert into the six test files at the named points. Run each file's command from section 7 (criteria 2-8).
4. Make the unit's single commit with the `Test-Change:` trailers and return.

## 7. Commands

Setup first (once): `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`
- `akrogon run-check --name u5-recorder -- bun test ./.claude/hooks/tests/fixture-weave-recorder-repair.test.ts`
- `akrogon run-check --name u5-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u5-refresh -- bun test ./.claude/skills/write-satellite-content/test/satellite-copy-refresh.test.ts`
- `akrogon run-check --name u5-spine -- bun test ./.claude/skills/write-satellite-content/test/client-voice-spine.test.ts`
- `akrogon run-check --name u5-prep -- bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`
- `akrogon run-check --name u5-stage -- bun test ./.claude/skills/write-satellite-content/test/run-satellite-write-stage.test.ts`
- `akrogon run-check --name u5-render -- bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts`
- `akrogon run-check --name u5-verify -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `akrogon run-check --name u5-loop -- bun test ./.claude/skills/write-satellite-content/test/verify-repair-loop.test.ts`

Cite the `check <label>: <exit> <path>` lines. Never run `akrogon verify` or the full suite.

## 8. Done-when, evidence and report

All eight criteria green with cited check lines. One commit with Test-Change trailers. Report the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
