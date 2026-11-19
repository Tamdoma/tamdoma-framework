# Implementation report: timed-out-case-keeps-its-root

Mode: delegated (`implement: subagents`). Wave 1 held U1 and U2 as two workers. Wave 2 (U3) was done by A. No grants, no paid or live run, no count lines. Logs below sit in this folder.

## Base and head

- Refresh 1: base 6e5e75854 → 0b944b0f8, head 82518fa05 → 685efeff8. The test commit became `08a250744` and the lesson commit `685efeff8`.
- Refreshes 2 and 3 (after the last unit and before verify): the branch was already up to date.
- Final: base `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`, committed head `cd43e94d8f0f10050259f82757e14a43357ac85c`.

## Commits

- `08a250744` test: planned criterion tests, at plan.synthesis.
- `685efeff8` docs: lesson, bun child run hides pass lines.
- `7ce1d511f` U1, D1 to D3: the preload's per-case `beforeEach`/`afterEach` inside the `bun:test` guard, `saveVariable`/`restoreVariable` exported, owner-checked `cleanup()`, workspace cache reset on bind and restore. Worker commit `95e743e0a`, picked.
- `53103c33f` U2, D4 and D5:
  - `networkControlRootIn`, `deployedSnapshotRootIn` and `publishSnapshotIn(specRoot, …)` added.
  - `publishSnapshot` keeps its signature and delegates with `rootSpecDir()`.
  - `fixture.ts` `buildSite` publishes into the fixture's own spec root.
  - Worker commit `c92aafbab`, picked.
- `5a5059d5a` U3 docs: the `.claude/hooks/AREA.md:23` line, and the stale `fixture.ts` header comment the worker flagged (`publishSnapshot` → `publishSnapshotIn(<root>/.spec)`).
- `bf3e6221c` D7 repairs:
  - `deliverable-verification.test.ts` and `context-paging-walk.test.ts` each bound the spec root once with `??=` in an earlier case. Each case that reads it now binds it itself.
  - `client-voice-spine.test.ts` now builds its memoized ecommerce consumer in `beforeAll`.
  - Setup only, no expectation changed.
- `cd43e94d8` `no-test-respawn.test.ts`: one owned `EXCLUDED` entry for `late-case.test.ts`, because brief criterion 1 locks a child `bun test` run (see Notes for review).

Every commit touching a `src/test-files.ts`-matched file carries a `Test-Change:` trailer. No commit has a co-author line.

## Changed files and reasons

- `.claude/hooks/tests/harness/spec-sandbox-preload.ts`: D1.
- `.claude/hooks/tests/harness/temp-project-root.ts`: D2, D3.
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts`, `lib/network-paths.ts`: D4.
- `.claude/skills/admin-satellite-discard/test/fixture.ts`: D5 and its header comment.
- `.claude/hooks/AREA.md`: the doc line the plan names. The file is 38 lines with the four sections intact.
- `.claude/hooks/tests/deliverable-verification.test.ts`, `context-paging-walk.test.ts`, `client-voice-spine.test.ts`: D7.
- `.claude/skills/write-satellite-content/test/no-test-respawn.test.ts`: the guard entry required by C1.

## Proof

| Criterion | Command | Commit | Result |
|---|---|---|---|
| C1 | `akrogon run-check --name c1 -- bun run test:satellite-update-discard` | 5a5059d5a | `check c1: 0 check-c1-1795064332586-3881464.log`, 53 pass 0 fail |
| C2, C3 | `akrogon run-check --name c2 -- bun test --isolate ./.claude/hooks/tests/temp-project-root.test.ts` | 5a5059d5a | `check c2: 0 check-c2-1795064332743-3883838.log`, 10 pass 0 fail |
| C4 | merge turn `akrogon verify --attempt <id>` (runs `bun run framework:verify`) | not yet run | unverified until merge (see correction) |
| checks | `akrogon verify` | cd43e94d8 | `verify leaf cd43e94d8…: green`, 31 s |

C1 and C2 inputs are unchanged after `5a5059d5a`. The two later commits touch only other test files, so the earlier green stands.

Red-first evidence and per-decision breaks are in `plan.md`.

## Other runs

- Per-pick changed tests: `check pick-u1-c2: 0 check-pick-u1-c2-1795064284559-3875223.log` (10 pass) and `check pick-u2-c1: 0 check-pick-u2-c1-1795064296804-3876125.log` (53 pass).
- Worker targeted runs:
  - U1: `check-u1-c2-1795064237225-3859888.log`, `check-u1-typecheck-1795064244763-3859964.log`.
  - U2: `check-u2-snapshot-1795064244975-3860635.log`, `check-u2-discard-1795064254834-3860733.log`, `check-u2-typecheck-1795064260400-3863207.log`.
  - All exit 0.
- `cheap` on 5a5059d5a: `check cheap: 0 check-cheap-1795064390064-3892023.log`, wall 23 s.
- `hooks:selftest` on 5a5059d5a, a targeted proof of the preload change. `check hooks-selftest: 1 check-hooks-selftest-1795064478100-3911826.log`, wall 83 s.
  - 9 cases failed in `client-voice-spine`, `context-paging-walk` and `deliverable-verification`.
  - The nested `test:satellite-content` run inside `verify-history-free` also failed, on the `no-test-respawn` guard.
- Base comparison of the three files:
  - Base 0b944b0f8: `check base-three: 0 check-base-three-1795064525110-4050767.log`, 217 pass.
  - Head: `check head-three: 1 check-head-three-1795064537279-4061352.log`, 9 fail.
  - The leaf caused them: D7 cases (bind in one case, read in a later one).
- After the repairs:
  - `check d7-four: 0 check-d7-four-1795064654251-4183900.log`, 224 pass.
  - `check hooks-selftest-2: 0 check-hooks-selftest-2-1795064775837-38230.log`, 5678 pass 0 fail, wall 106 s.

## Proof-command correction (C4)

- Old command (plan.md C4): `akrogon verify` on the committed head, which the plan claimed runs `framework:verify`.
- New command: the merge turn's `akrogon verify --attempt <id>`. It runs the configured `merge_checks` entry `verify: bun run framework:verify` (`issues/config.yaml`) in a clean verify worktree.
- Reason: plain `akrogon verify` runs only `checks` (`cheap`). `src/verify.ts:117` adds `merge_checks` only in merge scope. `akrogon run-check` refuses a configured `merge_checks` command, and this seat runs `merge_checks` only at merge.
- Equivalence guard: it is the same command and the same clean-worktree runner as the base proof (akrogon verify run 9c22d192, exit 0). So the same tests run, and a deliberate break fails them the same way.
- The correction does not widen any live or paid action.

## Notes for review

- D8 reading: `spec-sandbox-preload.ts`, `temp-project-root.ts` and `fixture.ts` match the test-file path rule. Their edits are the design's product edits (decisions 1 to 4) and carry trailers.
- D7 edits (`bf3e6221c`) change setup in three existing test files under design decision 1's open question. Each trailer cites the red head log and the green base run, and no expectation changed.
- `cd43e94d8` adds an owned exclusion to a standing guard. Criterion 1's locked child run cannot pass that guard otherwise. The plan missed it, and it is recorded in `plan.md` Implementation notes.

## Known limitations

- R1 to R4 in `plan.md`: late writes through env by other suites' timed-out bodies, a leaked `setRepoRootOverride`, an out-of-order cleanup within one case until the case ends, and a case that rebinds the spec root inside a root.
- Only `hooks:selftest` and the C1 suite ran the new preload against existing test files. Other `framework:verify:core` suites run first at merge, and a further D7 case there would surface as a red merge.

## Unverified criteria

- C4: proven only by the merge turn's `akrogon verify --attempt <id>` (correction above).

## check.fix (2026-11-19)

- Prior reviewed base and head: `0b944b0f8b919e3156e2674ba6f729a9bd53ef6d`, `cd43e94d8f0f10050259f82757e14a43357ac85c`. B's check.repair added `a2eabb42c` (review A F1, editorial-identity `beforeAll` bind).
- Refresh: base 0b944b0f8 → `ba09596eaf01db6446c619cf32fbfbf0b0e7b2a1`, head a2eabb42c → `4a0a894b2`. Main's five changed files set neither env value. The second refresh after the repair was a no-op.
- Handed-off base and head: `ba09596eaf01db6446c619cf32fbfbf0b0e7b2a1`, `dd72160c4d4414736087df2fa0084e4ae68c3e20`.

### Handed to A: C1 late-completion proof

- Repair commit `dd72160c4` edits `late-case.fixture.ts`. Case 1 hands its outcome to case 2 through `lateCaseDone`: either the late root plus the sites whose `current.json` exists under `deployedSnapshotRootIn(<late root>/.spec, …)` before cleanup, or the error.
- Case 2 now checks that the outcome is completed, that both sites were published, and that the late root is gone after cleanup. The existing env and file checks are unchanged.
- Red against deliberate product breaks, run with `bun test --isolate ./.claude/skills/admin-satellite-discard/test/late-case.test.ts` on the uncommitted fixture edit. Each break was reverted after its run.
  - `fs.rmSync` removed from `temp-project-root.ts` `cleanup()`: `check fix-c1-break-cleanup: implementation/check-fix-c1-break-cleanup-1795065561782-608127.log`, parent 0 pass 1 fail, child case 2 "late cleanup removed the late root: Expected false, Received true".
  - `publishSnapshotIn` throwing for the late network: `check fix-c1-break-publish: implementation/check-fix-c1-break-publish-1795065563238-609643.log`, parent 0 pass 1 fail, child case 2 "late body outcome {kind: failed, …deliberate break: late snapshot write failed}".
- Green before commit: `check fix-c1-green: 0 check-fix-c1-green-1795065551648-585053.log`, 53 pass.

### Proof on dd72160c4

| Criterion | Command | Result |
|---|---|---|
| C1 | `akrogon run-check --name fix-c1 -- bun run test:satellite-update-discard` | `check fix-c1: 0 check-fix-c1-1795065617581-669698.log`, 53 pass 0 fail |
| C2, C3 | `akrogon run-check --name fix-c2 -- bun test --isolate ./.claude/hooks/tests/temp-project-root.test.ts` | `check fix-c2: 0 check-fix-c2-1795065617864-692208.log`, 10 pass 0 fail |
| C4 | merge turn `akrogon verify --attempt <id>` | unverified until merge |
| checks | `akrogon verify` | `verify leaf dd72160c4…: green`, wall 32 s |
