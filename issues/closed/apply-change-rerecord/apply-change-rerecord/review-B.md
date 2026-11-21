# Slot B review

- Base `3e5b444c8e3efbac58c4b44c57e7fbdaea6b8889`
- Reviewed head `a54e0401686f76236461edfb235c488e11007e0f`
- Verdict `fix`

## Fixes

### F1. `--case all` starts the no-change case with an edited fixture

The advertised batch runs `write-content` immediately before `write-content-no-change` in one consumer. Both cases use the same writing directory, and `runCase` only copies fixtures when the directory is absent (`.claude/workflow/scripts/run-apply-change-proof.ts:46`, `:214`, `:313`). The committed `write-content` capture changes the sentence from `fast` to `same-day`. That after-image is the next case's starting file, so its objective now needs an edit. Restoring `fast` fails the zero-path checker. Leaving the file alone cannot satisfy the objective. The separately launched captures avoid this batch path.

This breaks the CLI batch and criterion 2's no-change scenario under D1 and D2. `implementation/check-slot-b-all-fixture-order-1795164596377-1557551.log` uses the recorded preceding edit and the real diff guard to show the conflict without launching a session. Start the no-change member from pristine inputs and add a fail-first check of that batch boundary.

### F2. The no-change check misses empty file creation and deletion

The driver snapshots real files as strings and feeds those maps to `diffTrees` (`.claude/workflow/scripts/run-apply-change-proof.ts:139`, `:233`, `:250`). The comparator converts an absent path and a present empty file to the same value (`.claude/workflow/scripts/lib/apply-change-diff.ts:21`). A worker that creates or deletes an empty file in the writing directory gets an empty `changed-files.json` and passes both the zero-path guard and the criterion 2 assertion.

`implementation/check-slot-b-empty-file-delta-1795164649565-1559579.log` creates an empty file in scratch, snapshots its bytes, and shows the production comparator and guard accepting the resulting `{}`. Criterion 2 and D2 require zero changed paths. Compare presence before normalizing the serialized sides and add a fail-first check of the file delta.

## Verification

- The three captures ran separately on `c320684b7`. The three capture logs, `issues/timings.jsonl`, readiness N1 and the report agree on one session per case and three total of six allowed. Session costs are unknown. This review launched no sessions.
- The checker recorded all three from the capture evidence. I compared the four copied files and all generated metadata fields per case against their source evidence. They match. `implementation/check-c4-checker-record-1795164388687-1530092.log` shows all three checker results and the recording write.
- `implementation/check-c1-c3-recordings-1795164396168-1530677.log` shows 11 passed. All three logs parse as DONE/complete and pass the real hook replay. The no-change transcript records a read of the unchanged source and a write of the required log. All three first user prompts contain the injected skeleton, including its no-change instruction and log step. A diagnostic replay applying both recorded edits also passed all 11 cases (`implementation/check-slot-b-replay-recorded-files-1795164578417-1556714.log`). The captures did not save live completion verdicts.
- `implementation/check-c4-routes-1795164397941-1531085.log` shows 31 passed. The planned criterion commands used the recorded cases, with no filter or runner change. The planned U1 typecheck and proof gate passed at `c320684b7`. The configured `cheap` check passed in verify run `ea75f740-cdad-4501-bc16-f2cf8059af04` on `440be4b3e`, whose tree matches the reviewed head. `git diff --check` passed.
- The composition capture preserves the existing `alt` fixture objective and output. Its log explicitly records the conflict with the `base` or `image` contract in `.claude/skills/design-create-compositions/kit/contracts.md`. The targeted wrapper omits the full composition validation stage, and the completion replay passes on the actual recorded bytes.
- Reviewed the fixture README, the targeted wrappers, the shared skeleton and the reference index. No documented behavior changed. No `AREA.md` changed.

## Test-Change trailers

Reviewed all trailers in `origin/main..HEAD` against the path rule in `src/test-files.ts` and their cited sources.

- `845ece1ab`
  - `.claude/hooks/tests/apply-change-routes.test.ts` adds the retained-log case and extends the expected folder list. Criterion 2 names the added case, and criterion 4 requires it in the replay. Accepted.
- `440be4b3e`
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/compositions/child-transcript.jsonl` matches the fresh composition capture on the injected skeleton from #731. Accepted.
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/compositions/meta.json` binds that fresh session and capture revision. Accepted.
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/compositions/worker.log.md` matches the fresh DONE/complete log required by criterion 1. Accepted.
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content/child-transcript.jsonl` matches the fresh writing capture on the injected skeleton from #731. Accepted.
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content/meta.json` binds that fresh session and capture revision. Accepted.
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content/worker.log.md` matches the fresh DONE/complete log required by criterion 1. Accepted.
- `a54e04016`
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content-no-change/changed-files.json` is the empty delta from session `5e594645`, the new criterion 2 input. Accepted.
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content-no-change/child-transcript.jsonl` matches the worker transcript from that session and supplies criterion 3 evidence. Accepted.
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content-no-change/handoff.json` matches the recorded handoff and D1's objective. Accepted.
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content-no-change/meta.json` binds that session and capture revision. Accepted.
  - `.claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content-no-change/worker.log.md` matches that session's log, with DONE/complete facts and an empty affected-files list. Accepted.

The five new files were added in `440be4b3e`. The final commit supplies their citations and has the same tree. The new criterion test file adds coverage without changing an existing test file.

## 2026-11-20 check.repair

- F1. Every batch member starts with fresh fixture directories in the same consumer. The CLI regression in `c2f9a24f6` applies the recorded write-content edit at the model boundary and checks the bytes handed to the no-change member. It received `same-day` before `81fcd35d5` and `fast` after. Red `implementation/check-repair-f1-red-1795164821657-1566306.log`. Green `implementation/check-repair-f1-green-1795164841103-1567108.log`.
- F2. The diff compares the snapshot entries before converting an absent side to the serialized empty string. The regression in `b7ec88c23` got an empty map before `e0bebd605` and a changed path for empty file creation and deletion after. Red `implementation/check-repair-f2-red-1795164857948-1567796.log`. Green `implementation/check-repair-f2-green-1795164871977-1568804.log`.

N1 replay uses the planned checker on the three existing evidence folders in this leaf. Prior use is one session per case, three of six total. The checker validates local files and launches zero sessions. The original captures each started with fresh fixtures already. Handoffs, prompt-building inputs, pin and output format are identical for those runs, so their recordings are valid for replay.

Proofs on `e0bebd605` used the original plan commands. The checker re-exported all three recordings byte-for-byte and the worktree stayed clean (`implementation/check-repair-c4-checker-record-1795164912629-1570099.log`). The real hook replay passed 11 tests (`implementation/check-repair-c1-c3-recordings-1795164919068-1570341.log`), and the route replay passed 31 (`implementation/check-repair-c4-routes-1795164919593-1570342.log`). The U1 proof tests passed all four cases, including the two reproductions.

The first `akrogon verify` on `e0bebd605` found TS18048 in the F1 test's overly broad subprocess annotation (`implementation/check-cheap-1795164954029-1571505.log`). `979ed8d21` uses Bun's piped subprocess type, with the test behavior preserved. The planned U1 typecheck and four proof tests passed again (`implementation/check-repair-u1-typecheck-1795165008069-1585301.log`, `implementation/check-repair-u1-proof-test-1795164999957-1585300.log`). The annotation has no effect on the criterion replay inputs.

`akrogon verify` run `d4b74969-c308-478a-854f-08d19a51297a` was green on `979ed8d2174abcdf75af1604727a14b267602995`. The configured check log is `implementation/check-cheap-1795165042342-1586746.log`. Both Fixes are closed and no model sessions were used in repair.

## 2026-11-20 merge

- Attempt `95035460-3fc7-4479-8cdb-02130978f607`. Rebase target `3e5b444c8e3efbac58c4b44c57e7fbdaea6b8889`. Tested head `979ed8d2174abcdf75af1604727a14b267602995`. The leaf worktree matches the tested head and is clean.
- The land runner invoked `akrogon verify --attempt 95035460-3fc7-4479-8cdb-02130978f607`. Configured command `bun run framework:verify` exited 1 in run `91c23667-906f-413e-a56e-b98adbe9de50`. Kept log `implementation/check-verify-1795165869194-1600532.log`.

### F3. Apply-change scratch-isolation fixture fails before the scratch check

`.claude/hooks/tests/scratch-writer-isolation.test.ts:112` supplies two case folders. The leaf's new required case makes `.claude/workflow/scripts/check-apply-change-proof.ts:324` return `{"pass":false,"failure":"required-cases-missing","cases":["write-content-no-change"]}` before mounting the scratch directory. The watcher then finds zero `apply-change-proof-` roots at line 318. This is a reproducible consequence of D3 on a pre-existing integration test. The configured run reported 5803 hook tests passed, 8 skipped and this one failed.

Narrow reproduction command for A is `bun test --isolate ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'check-apply-change-proof.ts'`. The checker invocation inside the case is `bun ./.claude/workflow/scripts/check-apply-change-proof.ts --evidence-dir <private TMPDIR>/evidence`. Correct the test setup to stage all recording case folders, so its fabricated evidence reaches schema validation after the scratch mount and the existing cleanup assertions still run. Keep the checker's requirement for the new case.

### F4. The same run reported a separate first-paint failure

`bun run test:sb-hero-first-paint` invokes `node .claude/skills/dev-build-astro/test/hero-first-paint/run.js`. The log reports `[FAIL] gate case hidden-scroll-io: missing finding /hidden-scroll-io 1440x900 reveal` and script exit 1. The leaf's diff has no changes to that browser fixture, its gate, runner, package scripts or lockfile. This failure needs independent confirmation. The run as a whole has the deterministic F3 failure from this leaf, so the unchanged full-run retry for a failure with no diff cause does not apply. A can reproduce the first-paint script independently before the next full merge check.

Disposition is `check.fix` for A to correct F3. The original green leaf check covered only the configured cheap suite. This merge run exercised both additional units.

## 2026-11-20 check.review after check.fix

Base `3e5b444c8e3efbac58c4b44c57e7fbdaea6b8889`. Rejected merge head `979ed8d2174abcdf75af1604727a14b267602995`. Reviewed head `1d8198d6195bdf430f264ec5587b962fcdf42d3c`. Range-diff on that base confirms the only new commit is `1d8198d61`, which changes one test's setup.

- F3 closed. The test builds its evidence directories from the committed recording folders and passes all three names through the checker's required-case gate. It still feeds empty evidence to the real checker and checks that a scratch root appeared, was removed, and left the checkout's scratch entries intact. The `Test-Change` trailer for `.claude/hooks/tests/scratch-writer-isolation.test.ts` cites criterion 2 and the observed missing-case failure. Accepted.
- The rejected merge command `bun run framework:verify` exited 1 in run `91c23667-906f-413e-a56e-b98adbe9de50` (`implementation/check-verify-1795165869194-1600532.log`). A reproduced F3 with `bun test --isolate ./.claude/hooks/tests/scratch-writer-isolation.test.ts -t 'check-apply-change-proof.ts'`. It failed on `979ed8d21` with `required-cases-missing` and passed on `1d8198d61` with all four assertions reached. The base was the same for both runs. Logs `implementation/check-fix-f3-red-1795166010267-1983246.log` and `implementation/check-fix-f3-green-1795166031831-1984507.log`.
- F4 remains inconsistent across the full merge run and the narrow rerun. In the former, `test:sb-hero-first-paint` reported a missing `hidden-scroll-io` finding at 1440×900. `bun run test:sb-hero-first-paint` passed all cases, including `hidden-scroll-io`, on the reviewed head (`implementation/check-fix-f4-first-paint-1795166121999-1985320.log`). The repair touches only the scratch-isolation test. The full suite will check first paint again during merge.
- Configured `akrogon verify` passed on `1d8198d61` in run `a9ea83aa-44a8-42e0-8868-5c4be9e14d5b` (`implementation/check-cheap-1795166154066-2006317.log`). The criterion proofs and F1/F2 use the same inputs as their green runs. No documented behavior changed. Three paid sessions remain recorded for the leaf, with zero during check.fix or re-check.

Verdict `ready`.
