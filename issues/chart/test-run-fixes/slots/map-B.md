# Map B: test-run-fixes

Seat B, 2026-11-19. Host: bun 1.4.4, Linux 7.2.15, `CONFIG_HZ=1000`. Every probe ran in the session scratch folder. No repo file was edited.

## Summary

- #740 has a proven cause. The test stamps `phase_entered_at` with `Date.now()` and writes the data handoff microseconds later. The file's mtime comes from the kernel's coarse clock, which can sit up to one tick behind `Date.now()`. The phase-sequence check then treats the handoff as written before the phase was entered and blocks. One framework leaf fixes the fixtures.
- #723 has nothing left to fix in the framework. The bare paths are written by seats running akrogon skills. The fix, if any, belongs in akrogon.

## #740 findings

- F1. The failing call is line 453, `completeDispatch(COMPONENT)`, the early component dispatch made while state is still on the data phase (`.claude/hooks/tests/foundation-split-acceptance.test.ts`, test 'each split check is accepted only by its own empty-envelope run, in sequence'). It passes only when the validator finds a done log for the data phase.
- F2. `currentPhaseDoneLogPath` in `.claude/hooks/validation/validate-phase-sequence.ts` skips a handoff when `handoffMtime < state.phase_entered_at`. With no done log, `validateSlotPosition` emits "Skipped phases in blueprint sequence ... expected=development-foundation-data-verify". This is the only product line that compares a file mtime with the `Date.now()` stamp (grep of `mtimeMs` under `.claude/hooks`, `.claude/workflow/scripts`, `.claude/skills/_shared/scripts`).
- F3. The test's `blueprintState` writes `phase_entered_at: Date.now()`. `completeDispatch(DATA)` calls `writeHandoff` next with no process spawn in between.
- F4. Measured: `t = Date.now()`, write a new file, `statSync().mtimeMs < t`. 20,000 iterations each: `/tmp` (tmpfs) 242 bad (1.21%), scratch (tmpfs) 226 (1.13%), `/var/tmp` (btrfs) 316 (1.58%). Largest lag 0.84 ms.
- F5. Witness. A scratch copy of the test with only the `blueprintState` stamp changed to `Date.now() + 2` fails with #740's exact output: the same BLOCK line, the same `block-ledger-write-failed` line, the same stack `completeDispatch 365:86` and `453:24`. 3 pass, 1 fail. The same copy with `Date.now() - 1000` gives 4 pass.
- F6. The freshness compare landed on 2026-11-18 (commit `2ec4eb4fa`, "walk-rewind U2: ... gate DONE log on phase_entered_at freshness"). The failure was reported on 2026-11-19.
- F7. The `block-ledger-write-failed ... not a git repository` line is a side effect, not a cause. `exitBlock` in `.claude/hooks/infrastructure/hook-logger.ts` appends a ledger line under `CLAUDE_PROJECT_DIR`, and the test's `TEMP_ROOT` is a plain temp folder. It prints on every block in this test.
- F8. This is not the #705 mechanism. Child hooks get `CLAUDE_PROJECT_DIR`, `TAMDOMA_TEST_SPEC_ROOT` and `cwd` explicitly (`childEnv`, `runHook`). F5 reproduces with the file run alone, so no other test is needed.
- F9. 18 files stamp `phase_entered_at` with `Date.now()`: 13 test files, 2 fixture runners and 3 workflow scripts. 4 of them already back-date one stamp with `Date.now() - N` (`repair-skill-admission.test.ts`, `failure-path-close.test.ts`, `session-lease-replay.test.ts`, `check-gate-run-receipts.ts` with `- 1000`). `akrogon flaky` lists `design-prep attempt identities` twice on 2026-11-18, and `design-prep.test.ts` is one of the 18. Low confidence that it is the same cause.

## #740 forks

- K1. Where the fix sits.
  - O1. Back-date the fixture stamp in tests (`Date.now() - 1000`, the form 4 files already use). The wrong state is created by the fixture, which claims the phase was entered at the same instant the handoff is written. Fits lock 3a. Cost: each new fixture can repeat the mistake.
  - O2. Change the product compare so both sides use one clock, for example the dispatch record's `opened_at` (a `Date.now()` stamp that `advance-phase.ts` already compares with `enteredAt`). Removes the class for every caller. Cost: redesigns a check that landed yesterday, and no production path is shown to write a handoff within one tick of the stamp. The orchestrator writes handoffs seconds after `advance-phase` stamps.
  - O3. Add a tolerance to the compare. Rejected: it guards the mixed-clock compare and keeps it.
  - Pick: O1. Open O2 only if K2's inventory finds a product script that stamps and writes a handoff in one process.
- K2. Scope of O1.
  - O4. Fix `foundation-split-acceptance.test.ts` only.
  - O5. Fix every file from F9 that goes red under the forced witness (stamp `+ 2`). The witness is a mechanical per-file run, so the set is decided by evidence.
  - O6. Move all 18 stamps to one harness helper. Rejected for now: a refactor across files with no proven exposure.
  - Pick: O5.
- K3. The ledger line from F7. Leave it. It is outside the report's defect. Pitfall: it made the report read like a git or cwd problem.

## #740 proof for the leaf

- P1. Red first: at base, the forced variant (F5, stamp `+ 2`) fails with #740's message. Record it through `akrogon run-check`.
- P2. After the fix, the stamp is 1,000 ms behind. The largest possible lag is one tick (10 ms at `HZ=100`), so the bad order cannot occur without a clock step.
- P3. `bun test --isolate ./.claude/hooks/tests/foundation-split-acceptance.test.ts` gives 4 pass. Repeated green runs are not proof at a 1% base rate.

## #740 evidence still missing

- M1. The failing run's host and `TMPDIR` were not inspected. The report came from the buffalo-exterminators checkout and I read no consumer file.
- M2. The rate under `--isolate --parallel=8` load was not measured. F4 is an idle single-process rate.
- M3. Which of the other 17 files are exposed (K2 O5 inventory).
- M4. Whether `run-gate-receipts-live.ts` and `run-execute-branch-live.ts` write a handoff right after their stamp. Low confidence either way.

## #723 findings

- F10. Bun does not treat a bare path as a test-name filter. It treats it as a path filter over scanned files, and the scan skips dot-directories. `bun test .hid/t/a.test.ts` exits 1 with "note: To treat the ... filter as a path, run bun test ./.hid/...". `bun test vis/v.test.ts` (no dot-directory) runs.
- F11. Bun 1.4.4 cases, probed on a two-folder fixture:
  - One bare dot-directory path: exit 1, with the fix in the message.
  - Any argument starting with `./`: every argument is read as a path. `bun test ./vis/v.test.ts .hid/t/a.test.ts` runs 2 files.
  - Bare dot-directory path plus a bare path that matches a scanned file: exit 0, the dot-directory file is skipped silently. This is the only silent case left on 1.4.4.
- F12. The behavior changed between versions. The 2026-09-13 single bare path exited 0. In `issues/closed/recorded-plan-fit/recorded-fit-pages/review-B.md`, a command with one `./` path and ten bare paths exited 1, and the same shape runs all files on 1.4.4. A fix must not depend on bun's exit code.
- F13. The framework side is closed. Leaf `bun-test-path-args` made the `verify-aliases.test.ts` coverage check refuse bare dot-directory arguments in `package.json` scripts and fixed the instruction lines under `.claude/`. A grep today finds one bare form outside `issues/` and `learnings/`: `.claude/hooks/tests/fixtures/client-voice-spine/review/satellite/meta.json`, which that leaf kept as recorded.
- F14. The 2026-11-19 bare path was written by the implement seat. `mockup-content-closes/plan.md` uses `./` in its commands. `implementation/brief-3.md` line 36 has the bare form.
- F15. Author slip rate. In `plan.md`, `brief*.md` and `design.md` files under `issues/open` and `issues/closed` newer than 2026-11-01: 84 bare `.claude/` arguments in 28 files against 1,596 `./.claude/` arguments in 583 files. About 5% slip while the lesson line is active.
- F16. Akrogon holds the authoring and running surfaces. `plan-issue/SKILL.md` reads `learnings/LESSONS.md` as a resource. `implement-issue/brief-template.md` section 7 "Commands" names the unit's test commands. `lifecycle-rules.md` says a seat keeps command output only through `akrogon run-check`. No akrogon skill text contains a bare dot-directory `bun test` form. `src/run-check.ts` `runCheck` already refuses one argv class (merge-check commands).
- F17. `bunfig.toml` `[test] root = ".hid"` makes the bare path run in the probe. It also limits a plain `bun test` to that root. The framework has 25 test files under `integrations/`, so this trades one skipped class for another.

## #723 forks

- K4. Where the fix belongs.
  - O7. Nothing in the framework. The repo's own commands are covered (F13). Leaf documents are written by akrogon-run seats.
  - O8. Akrogon: `run-check` refuses a `bun test` argument that exists on disk and does not start with `./`, `../` or `/`. The text has one right answer, and the `./` form works on every bun version (F12). Could break later: run-check gains runner-specific knowledge, and commands inside `sh -c` or `bun run <script>` are not seen.
  - O9. Akrogon: a prose line in `brief-template.md` section 7 and `plan-issue`. F15 shows prose leaves about 5% of arguments wrong.
  - O10. No change anywhere. The single-path case fails loudly and prints the fix. The silent case needs two bare paths with one in a scanned folder (F11).
  - O11. Framework `bunfig.toml` root. Rejected by F17.
  - Pick: O7 for this chart. Hand #723 to akrogon as a seed carrying F10 to F16. O8 is my pick there, with low confidence. O10 is defensible because the silent case is narrow.
- K5. The lesson line at `learnings/LESSONS.md:61` says a bare path "runs zero tests green". On 1.4.4 that holds only for the mixed case (F11). #723's "name filter" wording is also inexact (F10). Correcting the line is learn-issues work, not a leaf.

## Pitfalls

- R1. A fixture fix leaves the mixed-clock compare in the product (K1 O2 not taken). A future script that stamps and writes a handoff in one process will hit it at about 1% per run.
- R2. Back-dating by a fixed 1,000 ms can break a test that asserts a file is older than the stamp (the stale-dispatch cases). The foundation-split stale case uses the stamp written by the real `advance` CLI, so it is not affected. The leaf must check each sibling.
- R3. Closing #723 with no framework leaf leaves the seed unresolved unless the akrogon handoff is recorded in the chart.
- R4. A run-check refusal (O8) fires on archived plan commands replayed by review seats. They would need the `./` form, which is the intended result.

## Leaf split

- L1. Framework leaf `phase-stamp-fixtures`. Outcome: no test or fixture runner writes a phase stamp later than its handoff's mtime. Work: back-date the stamp in `foundation-split-acceptance.test.ts`, run the forced witness on the other 17 files from F9, and back-date those that go red. Proof: P1 to P3. No paid call. No consumer edit.
- L2. #723: no framework leaf. One seed to akrogon (K4). Not blocked by L1.
- No blocked-by edge between L1 and L2.

## Inputs

Read: chart `INTAKE.md`, `forks/signposts.md` (Taken, Needs), `learnings/LESSONS.md` bun lines, `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md`, `issues/closed/bun-test-path-args/bun-test-path-args/brief.md`, `mockup-content-closes` `plan.md` and `brief-3.md` command lines, `recorded-fit-pages` `review-B.md` and `report.md` passages, `foundation-split-acceptance.test.ts` (head and acceptance half), `validate-phase-sequence.ts` (`currentPhaseDoneLogPath`, `validateResolvedTarget`, `validateSlotPosition`), `hook-logger.ts` `exitBlock`, `package.json` hooks scripts, akrogon `src/run-check.ts` outline, `src/test-files.ts`, `implement-issue/brief-template.md`, `akrogon flaky`.

Skipped: other seats' maps, consumer repos, #705's report body, the full bodies of the other 17 stamp files, akrogon `worker-protocol.md`.
