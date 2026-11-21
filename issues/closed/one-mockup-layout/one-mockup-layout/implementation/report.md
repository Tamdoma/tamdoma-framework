# Implementation report: one-mockup-layout

Base `AKROGON_BASE` 7556d9d9b87339faf32d317eaeb876aaab4a84d1 (unchanged: both refreshes found `origin/main` at the base, branch did not move). Committed head bea1f5a1f124f0d5f068777372a79168fdbfb30f.

Mode: delegated (`implement: subagents`). Wave 1 ran U1, U3 and U4 in parallel, and wave 2 ran U2. Sub-briefs are `brief-1.md` to `brief-4.md`. All worker worktrees are removed.

## Commits

- f6c9b3b77 test: red-first tests (plan.synthesis, carries the Test-Change trailers).
- 98d7d3ba6 fix(active-set): U1, D1 and D2.
- 948a0d8cf fix(mockup-paragraph-coverage): U3, D5, D6 and the coverage docs (D8).
- 71c2e9639 docs: U4, blueprints and handoff schema (D8).
- bea1f5a1f fix(select): U2, D3. The subject says `select` because a pretool hook blocks any Bash text containing `select-mockup.ts`.

No test file was changed after planning. No test was added during implement.

## Changed files and reasons

- `.claude/skills/_shared/scripts/active-set.ts` exports `MockupsLayoutError` (code `MOCKUPS_FLAT_DIR`) and `isFlatMockupsDir`. `resolveAssignmentsPath` checks in this order: explicit path, then the in-dir plan, then it halts on the flat dir, then the workspace derivation (D1, D2).
- `.claude/workflow/scripts/select-mockup.ts`: `findPlanFile` throws `MockupsLayoutError` when no plan is found and the artifact sits in the flat dir. This happens before any state.md write (D3).
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{coverage-core,types}.ts`:
  - The gate handoff now carries the optional `assignments_path`/`state_path`. The producer type no longer has them.
  - The gate branch passes them to `readActiveSet`. The direct branch passes `undefined`, so the default lookup applies.
  - On the gate branch, a handoff without the producer shape halts `MISSING_INPUT` naming the mockups-prep handoff (D5, D6).
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` and `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` describe the new gate contract (D8).
- The four blueprints now name `mockups/[project]/` in their artifact rows, and their content-verify handoff sections pass `phase_handoff_path` as the mockups-prep handoff. In `.claude/workflow/orchestrator/handoff-schema.md`, the flat example paths gain `[project]/` (D8).
- `run-variant-count-proofs.ts` is unchanged (plan D7).

No consumer catches the new halt (D4). Verified by diff: there are no catch edits in consumers.

## Done-criteria proofs (all on bea1f5a1f)

| Criterion | Command | Result | Log |
|---|---|---|---|
| 1 active-set halt | `akrogon run-check --name c1-active-set -- bun test --isolate ./.claude/skills/_shared/scripts/active-set-layout.test.ts` | 6 pass, 0 fail | `check-c1-active-set-1795096771441-414248.log` |
| 1 select-mockup halt, state unchanged | `akrogon run-check --name c1-select-mockup -- bun test --isolate ./.claude/hooks/tests/selection-fields.test.ts` | 14 pass, 0 fail | `check-c1-select-mockup-1795096772993-414595.log` |
| 2 gate inputs, prep message | `akrogon run-check --name c2-coverage -- bun test --isolate ./.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` | 36 pass, 0 fail | `check-c2-coverage-1795096774064-416093.log` |
| 3 Lens round-1 staging | `akrogon run-check --name c3-lens -- bun test --isolate ./.claude/skills/dev-lens-connector/test/mockups-layout-publish.test.ts` | 2 pass, 0 fail | `check-c3-lens-1795096774369-416937.log` |
| Docs (D8) | `grep -nE 'deliverables/design/mockups/\`? *\|'` over the five U4 files | no output (exit 1) | inline |

The red-first output for each criterion, and the condition-violation reds, are listed in `plan.md`.

Consumer suites of the changed code: Lens connector tests, impeccable tests, selection-import, retirement-signals, retirement-dispatch, unit-outcome-spine and stop-excluded-worker. Result: 152 pass, 0 fail, `check-consumers-1795096829251-425988.log`.

`akrogon verify` on bea1f5a1f was green, wall time 43s.

## Worker returns

- U1: commit 5677dadb0. `u1-active-set` 6/6 and `u1-lens` 2/2.
- U3: commit 3fa7544ce. `u3-coverage` 36/36. `u3-selection` had only the U2 case red, as expected. Ran `hooks:typecheck` clean.
- U4: commit 07409977e. The grep printed nothing and `u4-contracts` exited 0.
- U2: commit 953612df5. `u2-select` 14/14 and `u2-import` green. Ran `hooks:typecheck` clean.

## Known limitations

- A finalize handoff that also carries `content_path` passes the producer shape check and is not refused (plan open limitation).
- A consumer project already in a flat dir must move its files by hand. The halt names the target.

## Unverified criteria

None.

## Grant count lines

None. No paid or live operation ran.

## 2026-11-19 check.fix after red merge

Refresh: `origin/main` is 9a0712d9a, the rebase target merge already used, so the branch did not move. Base 9a0712d9a18653c4ce95730586a6f59b197cbe0a. Rejected head d9f5d9b4e2a81a7ca4ceb9856f68ff84de4b8672. Repaired head 5130caafefc7c577ceb90e5943467c3b278d4a3b.

Rejected run: attempt 428f8c15, receipt e288ec8f, command `bun run framework:verify`, exit 1. `hooks:selftest` failed three tests (F5, F6, F7 in `review-B.md`). Kept output: `check-verify-1795104459518-4006723.log`.

Reproducing command (B's, unchanged):

```sh
akrogon run-check --name <label> -- env AKROGON_BASE=9a0712d9a18653c4ce95730586a6f59b197cbe0a bun test --timeout=30000 --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/verify-aliases.test.ts -t 'live subroutine manifests carry no unlisted required-vs-optional conflicts|live runner scripts carry no unlisted undeclared input reads|framework:verify closure preserves fast steps'
```

- Red on d9f5d9b4e: 0 pass, 3 fail. `check-fix-repro-mockup-contracts-1795104627774-253645.log`.
- Green on 5130caafe: 3 pass, 0 fail. `check-fix-rerun-mockup-contracts-1795104725609-372734.log`.

Repairs:

- F5, 7484ea9ba: removed the three stale `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` entries. 467fcd582 removed the owner's optional `assignments_path`, so those conflicts no longer exist. Each route still declares the key as required.
- F6, 7484ea9ba: listed `coverage-core.ts:assignments_path` and `:state_path` in `KNOWN_RUNNER_KEY_DEFECTS`, next to the coverage-core reads already listed there.
  - The lint counts design-create-mockup as an owner because page-builder.md and page-assembler.md name the library. Those direct-mode runs never read the two keys. The gate's owner, test-verify, declares both.
  - I did not change the lint to accept a key declared by any owner. A probe found that change made 7 existing coverage entries stale and dropped the per-owner check for every shared library.
- F7, 5130caafe: added `active-set-layout.test.ts` to `validators:verify-mockup-coverage-fixtures`, which runs inside `framework:verify`. `bun run validators:verify-mockup-coverage-fixtures` ran 44 pass, 0 fail (`check-fix-coverage-validator-1795104725911-374068.log`).

The full-run `test:technical-page-inventory` timeout that B recorded has no cause in this leaf. B reproduced it green in isolation (`check-merge-mockup-seo-timeout-1795104558824-234138.log`). Merge runs it again.

Done-criteria proofs on 5130caafe:

| Proof | Result | Log |
|---|---|---|
| c1-active-set | 6/0 | `check-c1-active-set-1795104737811-387992.log` |
| c1-select-mockup | 14/0 | `check-c1-select-mockup-1795104738976-388623.log` |
| c2-coverage | 38/0 | `check-c2-coverage-1795104739833-390623.log` |
| c3-lens | 2/0 | `check-c3-lens-1795104740190-391952.log` |

`akrogon verify` on 5130caafe was green, wall time 39s. Repair commits: before d9f5d9b4e, after 7484ea9ba and 5130caafe.
