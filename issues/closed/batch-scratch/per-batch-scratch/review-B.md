# Slot B review

- Date 2026-11-25
- Base `c9ba63d77ceab1edaef1d574643f307ce76a16bc`
- Reviewed head `1b2834c5bacb00a136b5955f094c641599c6a3e8`
- Verdict `fix`

## Fixes

### F1. Terminal effort mismatch leaves the batch scratch directory behind

A pinned batch fork such as `write-satellite-batch` can hand back a current log and stop with a model or effort mismatch. The real SubagentStop hook enters `completeDispatch` after judging the worker terminal (`.claude/hooks/posttool/subagentstop-skill.ts:178`). The completer saves a deferred progression, then passes a null handoff to `finalizeDispatchRecord` (`.claude/hooks/posttool/skill-completion.ts:481`, `:558`). That call stamps completion and releases the slot with no scratch cleanup (`:945–967`). A genuine mismatch can stay mismatched on replay (`.claude/hooks/scripts/effort-evidence-reconcile.ts:392–409`), so files from the finished worker can remain indefinitely or be reused by a retry. This fails C4 and D5. Progression can keep its deferred record independently of scratch cleanup.

Reproduced through the existing `effort-g` SubagentStop scenario with the fixture declaring scratch and writing a file after admission. The existing terminal verdict and released-slot checks passed, `completed_at` was set, and the directory-survival assertion failed. The unchanged source scenario passed (`implementation/check-pbs-review-b-terminal-mismatch-1795642067257-1877183.log`). With the scratch assertion, `check pbs-review-b-scratch-after-stop: 1` (`implementation/check-pbs-review-b-scratch-after-stop-1795642116998-1954876.log`). The planned C4 test uses an unpinned completion and misses this path.

### F2. Two rendered-review batches can share a scratch directory

`prepareRenderedReview(networkId)` uses a separate handoff directory and round counter per network, starts numbering batches at one, and supplies the same `rendered-review` id prefix for every network (`.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts:421–428`, `:591–598`, `:788–803`, `:836–850`). `batchHandoffJson` turns that locally scoped id into a repo-wide scratch path (`.claude/skills/_shared/scripts/batch-size-fit.ts:64–81`). I ran the real prep and emitter twice in a single fixture repository, with two network IDs and the existing deterministic capture stub. Both emitted `rendered-review-r1-b1` into distinct handoff directories but declared the same `.temp/batch-scratch/rendered-review-r1-b1/`. The uniqueness check observed one directory for two handoffs. `check pbs-review-b-distinct-review-networks: 1` (`implementation/check-pbs-review-b-distinct-review-networks-1795642175756-1982630.log`).

The same session can admit these files through separate slots before a DONE log exists. The lease accepts its current owner, the slot claim keys on session and slot, and the log-collision check requires an existing DONE log (`.claude/hooks/infrastructure/session-lease.ts:236–262`, `.claude/hooks/infrastructure/hook-state-tracking.ts:596–597`, `.claude/hooks/pretool/pretool-skill.ts:385–429`, `:454–463`). The existing recursive mkdir reuses the same directory, so workers can overwrite one another's files, and the first completion can delete the other worker's files (`.claude/hooks/pretool/pretool-skill.ts:509–524`, `.claude/hooks/posttool/skill-completion.ts:929–939`). This defeats the brief's per-handoff ownership and C4's preservation requirement. C1's emission checks compare each path to its id without checking whether real producers can reuse that id. Keep the declared path contract and ensure handoff IDs are unique across the producer's request scope.

## Verification

The final proof logs use the four commands in `plan.md` after the last relevant changes. The four test blob hashes match the frozen state. The runner, runner config, and test helpers are unchanged in the reviewed diff, and no planned cases were skipped or filtered.

| Criterion | Result | Kept log under `implementation/` |
|---|---|---|
| C1 real create, rewrite, repair and validator | 10 pass | `check-pbs-final-c1-1795641835051-1665576.log` |
| C2 admission, fork Write and Bash | 3 pass | `check-pbs-final-c2-1795641835383-1668252.log` |
| C3 rendered guidance | 1 pass | `check-pbs-final-c3-1795641835572-1668671.log` |
| C4 completion and C1 cleanup refusal | 6 pass | `check-pbs-final-c4-1795641835846-1668920.log` |
| D6 byte-exact satellite replay | 63 pass | `check-pbs-final-satellite-replay-1795641837221-1669254.log` |

Read the plan's red and deliberate-break logs for the four criteria. They show missing emission and invalid acceptance, missing admission mkdir, either missing context rule, missing terminal cleanup and unsafe cleanup scope at their planned boundaries. The two new red diagnostics above exercise gaps in the planned cases. The configured leaf receipt `5fb7d712-4f8f-4693-813c-7bf3cd4591b3` matches the reviewed head and tree, with setup and `cheap` both exit 0. Their logs are `check-setup-1795641841679-1673226.log` and `check-cheap-1795641865864-1673226.log`. `git diff --check` passed and the worktree remained clean. The review used the recorded leaf base. The tracked target advanced during review by `175c1bb938`, which changes only an unrelated test.

Read the live handoff schema Outputs section, validation's Post-Skill Verification section and the reference index. The new docs describe admission, verification exemption and terminal cleanup. F1 and F2 break the documented cleanup promise. No `AREA.md` changed. No covered operation or paid session ran.

## Test-Change trailers

Listed against `c9ba63d77ceab1edaef1d574643f307ce76a16bc..1b2834c5bacb00a136b5955f094c641599c6a3e8` using the exact-path rule in `src/test-files.ts`.

- `ac074f045e` · `.claude/hooks/tests/batch-scratch.test.ts`. The trailer cites C1 for empty and root refusals and requires the refusal to identify the field. The planned CLI failure proves the cases and the field reference.
- `ac074f045e` · `.claude/hooks/tests/batch-scratch-admission.test.ts`. The trailer cites C2 for observing a directory and executing the approved Bash write. The proof checks both through the hooks and reads the written bytes.
- `ac074f045e` · `.claude/hooks/tests/batch-scratch-completion.test.ts`. The trailer cites C1 and C4 for independent sentinel checks and terminal no-log cleanup. The plan's no-log and scope breaks fail at those assertions.
- `ac074f045e` · `.claude/hooks/tests/batch-scratch-context.test.ts`. The trailer cites C3 for independent observations in one assertion. The deletion-guidance break fails while the temporary-file rule remains true.
- `69b401254a` · `.claude/skills/write-satellite-content/test/fixtures/content-run-baseline/.spec/workspaces/seo/satellite-network/prep-test-2026-01/content-handoffs/round-1/content-prep-test-2026-01-r1-b1.json`. C1 requires the new field and `check-pbs-satellite-snapshot-before-1795641506024-1134010.log` shows the real one-field difference.
- `69b401254a` · `.claude/skills/write-satellite-content/test/fixtures/content-run-baseline/.spec/workspaces/seo/satellite-network/prep-test-2026-01/content-handoffs/round-1/content-prep-test-2026-01-r1-b2.json`. C1 requires the new field and `check-pbs-satellite-snapshot-b2-before-1795641513479-1144981.log` shows the corresponding difference for the second batch.

Both fixture updates preserve all other bytes. The current round's full byte-exact replay is green. No proof-command correction was needed.

## 2026-11-25 check.repair

Both initial reviews cover `1b2834c5bacb00a136b5955f094c641599c6a3e8`, still the worktree head. The five findings describe four defects. Slot A F3 and Slot B F1 report the same terminal cleanup failure. Each defect needs a product change and a regression case that fails on the reviewed head. The existing planned suites passed on that head and do not cover these cases. No worktree edits, commits, or check reruns in this pass.

### Handed to A

- **Slot A F1 · Admitted scratch ownership (C4).** Bind cleanup to the completing dispatch's admitted scratch path. The unchanged C4 case supplies the same declaration throughout. Add a regression that proves the admitted directory is removed and a sibling survives a later handoff change.
- **Slot A F2 · Redirected scratch ancestors (C2).** Refuse a redirected scratch location during admission before directory creation. The unchanged redirected-root case runs only at completion. Add a real admission-hook case that observes the refusal and verifies that no directory was created outside the fixture repository.
- **Slot A F3 / Slot B F1 · Terminal effort deferral (C4).** Remove scratch after a terminal stop that defers progression and preserve the deferred progression record. The unchanged real-hook `effort-g:` case checks the terminal verdict and slot release but has no scratch assertion. The red diagnostic `implementation/check-pbs-review-b-scratch-after-stop-1795642116998-1954876.log` used that fixture with its declared scratch populated after admission and found the directory still present after `completed_at` was set.
- **Slot B F2 · Rendered-review handoff ID collision (C1, C4).** Give distinct requests distinct handoff IDs while preserving the `.temp/batch-scratch/<handoff id>/` contract and round resume behavior. The unchanged emission tests check path equality within each handoff. The red diagnostic `implementation/check-pbs-review-b-distinct-review-networks-1795642175756-1982630.log` used the existing rendered-review spine's seed and capture stub, prepared two network IDs in one fixture repo, and found one scratch path for the two emitted handoffs.

## 2026-11-25 check.review after check.fix

Verdict `ready`. Prior base `c9ba63d77ceab1edaef1d574643f307ce76a16bc` and head `1b2834c5bacb00a136b5955f094c641599c6a3e8`. Reviewed base `8b090776f7ebe12aaaf469a63f3f8a5b80143250` and head `212012f415456e88fdec87741c0cde78dbe1fd04`. I ran the range-diff on those two ranges. The original seven patches are equivalent. The review covers the six added commits from `77a29f36bb` through `212012f415`.

| Prior finding | Result on the repaired head |
|---|---|
| Slot A F1 · Admitted scratch ownership | `a4ff20592d` uses the path captured on the dispatch at admission. The real SubagentStop regression failed before repair when the sibling file disappeared. It now preserves that file and removes the admitted directory after the handoff changes. |
| Slot A F2 · Redirected scratch ancestors | `fdeb464a98` checks each directory component from the canonical repo root before descending. The real admission regression observed an outside directory created before repair and now observes refusal with no outside creation. |
| Slot A F3 / Slot B F1 · Terminal effort deferral | `a4ff20592d` cleans scratch on the first terminal close. The real terminal mismatch regression previously left the directory present. It now removes it and preserves the deferred progression record and blocked outcome. |
| Slot B F2 · Rendered-review handoff ID collision | `2c8ca105bf` uses the same network-scoped prefix for fit and create. The real prep regression previously emitted one scratch path for two networks and now emits two. A separate review run confirmed a retained legacy round 1 advances to scoped round 2, then scoped round 3, with the legacy handoff preserved. |

Read the kept pre-repair logs for both terminal cases, redirected admission and network isolation. Each failed on the intended observation. The final combined hook run passed 41 tests (`implementation/check-pbs-repaired-criteria-1795643251081-328259.log`). The rendered-review suite passed all 288 cases with no skips (`implementation/check-pbs-repaired-rendered-1795643306042-348322.log`). The byte-exact satellite replay passed 63 cases (`implementation/check-pbs-repaired-snapshot-1795643307102-328253.log`).

I also reran the exact four planned commands separately on the reviewed head to confirm the combined invocation preserved their coverage.

| Check | Exit and result | Kept log under `implementation/` |
|---|---|---|
| `pbs-rereview-c1` | 0, 10 passed | `check-pbs-rereview-c1-1795643408312-493771.log` |
| `pbs-rereview-c2` | 0, 4 passed | `check-pbs-rereview-c2-1795643407111-493775.log` |
| `pbs-rereview-c3` | 0, 1 passed | `check-pbs-rereview-c3-1795643406846-493778.log` |
| `pbs-rereview-c4` | 0, 6 passed | `check-pbs-rereview-c4-1795643406916-493773.log` |
| `pbs-rereview-legacy-rounds` | 0, legacy to scoped round advancement passed through real prep in an isolated local fixture | `check-pbs-rereview-legacy-rounds-1795643489600-794153.log` |

The leaf verification receipt `76775e95-f287-467f-a031-8537f6de8642` matches the reviewed head and tree and records setup and configured `cheap` exit 0. `git diff --check` passed and the worktree was clean. The live handoff schema, validation docs and rendered-review prep contract agree with the repair. No `AREA.md` changed. No new blocking finding or Nit.

### Repair Test-Change trailers

- `77a29f36bb` · `.claude/hooks/tests/batch-scratch-admission.test.ts`. A F2 and `check-pbs-fix-red-admission-1795642640816-2856254.log` support the added real admission case.
- `77a29f36bb` · `.claude/hooks/tests/subagent-stop-completion.test.ts`. A F1, B F1 and `check-pbs-fix-red-terminal-confirmed-1795643138947-3465154.log` support the two terminal cleanup observations. Previous effort and slot assertions remain.
- `77a29f36bb` · `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`. B F2 and `check-pbs-fix-red-network-1795642643079-2856250.log` support adding the real two-network isolation case.
- `de2085a608` · `.claude/hooks/tests/batch-scratch-completion.test.ts`. The fixture carries the admission record required by A F1. Existing cleanup and refusal assertions still run.
- `212012f415` · `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`. The old reader failed on real scoped output in `check-pbs-fix-review-current-output-1795643190372-267096.log`. The updated expectations check the emitted network, rounds, batch split, resume and drained result in the final full fixture run.

## 2026-11-25 check.repair after red merge

Merge exit `red`, run `2ea39d37-3494-408f-9989-1c21bbfc9afa`, attempt `82362ac8-5d26-4435-a15a-cc8da2d680e8`. The rejected top was `212012f415456e88fdec87741c0cde78dbe1fd04` on patch base `8b090776f7ebe12aaaf469a63f3f8a5b80143250`. The merge-exit record carried no base verdict or separate refusal. The merge receipt records setup 0 and `bun run framework:verify` exit 1. The full output and named rerun both report the same failing unit, `scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout`. Kept logs under `implementation/` are `check-verify-1795643993689-902941.log` and `check-verify-1795643999209-902941.log`.

### Merge F1 · Scratch inventory misclassifies batch completion

Leaf-caused test failure. The leaf introduces the cleanup operation reported by the inventory at `.claude/hooks/posttool/skill-completion.ts:938`. The inventory treated its shared `repoRoot()` as a fixed checkout base. The actual completion and SubagentStop fixtures bind `CLAUDE_PROJECT_DIR` to OS temporary projects before calling the hook, and the shared resolver follows that pin. The required live scratch path is under the active project root. The old inventory expectation refused that isolated execution during merge.

Repaired in `044c006479ff482638660a8b9fe87cd0c6edb4ff`. The inventory now recognizes the completion module's import of the shared resolver as a runtime-bound root. The correction is scoped to that module and import. Existing direct checkout checks, cases and runner stay active. Production code and the four planned criterion inputs match the rejected top. The commit's exact-path `Test-Change` trailer cites the merge failure and the temporary-project fixture contract.

The same narrow command, `bun test --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts`, ran through `akrogon run-check` for all eight cases each time. The configured frozen install ran first.

| Case | Exit and result | Kept log under `implementation/` |
|---|---|---|
| Rejected head `212012f415` | 1, 7 pass and 1 fail. The narrow run reproduced the merge failure on the cleanup call. | `check-pbs-merge-scratch-inventory-before-1795644070756-1692620.log` |
| Corrected inventory with a temporary fixed source-checkout root substituted for the runtime resolver | 1, 7 pass and 1 fail. The corrected inventory still reports the same operation when its root is anchored to the source checkout. The temporary edit was restored. | `check-pbs-merge-scratch-inventory-fixed-anchor-1795644150343-1734812.log` |
| Committed repair `044c00647` | 0, all 8 pass. | `check-pbs-merge-scratch-inventory-committed-1795644211219-1768068.log` |
| Committed inventory and real completion suites under the checkout guard | 0, all 34 pass, including both terminal cleanup regressions. | `check-pbs-merge-scratch-inventory-final-1795644189494-1753648.log` |

The first guarded invocation was rejected at argument parsing because Bun consumed its single delimiter (`check-pbs-merge-scratch-inventory-final-1795644171152-1747666.log`). The successful run used the package script's double delimiter. It ran the inventory, batch-scratch-completion and SubagentStop files together with no filtering.

`akrogon verify` returned green leaf receipt `99accbb9-db97-44eb-a2f4-c6e5decb38a0` for `044c006479ff482638660a8b9fe87cd0c6edb4ff`, tree `4982b2727dcd4320d36c4dbe747da16d54d2d6ea`. Setup and configured `cheap` exited 0, with logs `check-setup-1795644173220-1747864.log` and `check-cheap-1795644195673-1747864.log`. The worktree is clean. All repairs were completed in Slot B. The command-owned merge run will reverify the repaired head.
