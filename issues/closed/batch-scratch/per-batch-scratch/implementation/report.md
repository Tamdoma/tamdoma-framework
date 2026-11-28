# Implementation: per-batch-scratch

## Revisions

- Initial refresh: base `519043f1863206b7394cc5b75d605ae209997883` → `c9ba63d77ceab1edaef1d574643f307ce76a16bc`; planned-test head `17efe4f56674575c5f3096a2c2062f25b6d839a7` → `ac074f045e820a86a6b0c9c2525ac38f8cdef410`. No conflicts.
- Final refresh left base `c9ba63d77ceab1edaef1d574643f307ce76a16bc` and head `1b2834c5bacb00a136b5955f094c641599c6a3e8` unchanged. Worker worktrees removed. Only the leaf checkout remains.

## Changes and worker returns

- U1 (`c207b51312`, [worker report](report-u1.md)): `batch-size-fit.ts` emits the per-id directory. `types/index.ts` and `types/contracts.ts` type the optional field. `path-security.ts` owns normalization and lexical containment shared by `validate-handoff-schema.ts` and completion. The handoff schema documents the field. Worker targeted tests 341 passed; integrated batch lane and C1, 42 passed (`check-pbs-pick-u1-1795641454978-1103565.log`).
- U2 (`0f330acc22`, [worker report](report-u2.md)): `pretool-skill.ts` creates the admitted folder in its existing mkdir loop. No Write or Bash policy changed. Worker targeted tests 52 passed; integrated admission and C2, 55 passed (`check-pbs-pick-u2-1795641806496-1631803.log`).
- U3 (`c7ba943930`, [worker report](report-u3.md)): `context-build.ts` adds one shared batch instruction when the field is present. Worker render regressions 22 passed; integrated render and C3, 23 passed (`check-pbs-pick-u3-1795641458045-1107575.log`).
- U4 (`1b2834c5ba`, [worker report](report-u4.md)): `skill-completion.ts` uses shared terminal finalization, including the no-log path, and refuses redirected or non-directory targets. `deliverable-verification.ts` skips only `scratch_dir` and `.claude/docs/validation.md` documents the exemption. Worker targeted tests 96 passed; integrated completion, deliverable verification and C4, 102 passed (`check-pbs-pick-u4-1795641813146-1636784.log`). The planning candidate allowed a redirected scratch root; the final proof logs a refusal and verifies the `src/` sentinel survives.

The settled satellite replay failed on each round-1 batch handoff's new scratch field at `c7ba943930`: `check-pbs-satellite-snapshot-before-1795641506024-1134010.log` showed the first mismatch, and `check-pbs-satellite-snapshot-b2-before-1795641513479-1144981.log` showed the second after updating the first. `69b401254a` changes only those two generated JSON fixtures with exact-path `Test-Change` trailers. The same byte-exact test passed; no locked proof, fixture runner or seeded attempt changed.

## Proof on `1b2834c5bacb00a136b5955f094c641599c6a3e8`

Commands ran after the configured frozen install. Log paths are relative to this directory.

| Criterion | Command | Result and evidence |
|---|---|---|
| C1 emission/validation | `akrogon run-check --name pbs-final-c1 -- bun test --isolate ./.claude/hooks/tests/batch-scratch.test.ts` | 10 pass, 0 fail, 1.50 s. `check-pbs-final-c1-1795641835051-1665576.log`. |
| C2 admission and writes | `akrogon run-check --name pbs-final-c2 -- bun test --isolate ./.claude/hooks/tests/batch-scratch-admission.test.ts` | 3 pass, 0 fail, 0.20 s. `check-pbs-final-c2-1795641835383-1668252.log`. |
| C3 rendered instruction | `akrogon run-check --name pbs-final-c3 -- bun test --isolate ./.claude/hooks/tests/batch-scratch-context.test.ts` | 1 pass, 0 fail, 0.06 s. `check-pbs-final-c3-1795641835572-1668671.log`. |
| C4 and C1 cleanup refusal | `akrogon run-check --name pbs-final-c4 -- bun test --isolate ./.claude/hooks/tests/batch-scratch-completion.test.ts` | 6 pass, 0 fail, 0.13 s. `check-pbs-final-c4-1795641835846-1668920.log`. |
| D6 settled replay | `akrogon run-check --name pbs-final-satellite-replay -- bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` | 63 pass, 0 fail, 1.22 s. `check-pbs-final-satellite-replay-1795641837221-1669254.log`. |

Configured verification: `akrogon verify` exited 0 in 27.802 s, with a green leaf receipt for `1b2834c5bacb00a136b5955f094c641599c6a3e8`. Setup exited 0 (`check-setup-1795641841679-1673226.log`), and configured `cheap` exited 0 (`check-cheap-1795641865864-1673226.log`). No checks were blocked.

## Limits

All four done-criteria have deterministic proofs. Bash deletion is not sandboxed by this change, and the render proof does not measure worker compliance. Cleanup checks refuse existing redirects but are not atomic against concurrent filesystem changes. No live tests, credentials, or paid proof runs were needed. The merge suite is not an implementation check.

## 2026-11-25 check.fix

Prior reviewed base `c9ba63d77ceab1edaef1d574643f307ce76a16bc`, head `1b2834c5bacb00a136b5955f094c641599c6a3e8`. Initial refresh: base `175c1bb938c281fe6fb7f81184e71cc435ffa3ff`, head `ceea2e357b914a6d4502fb7ac818bf1b2e032b58`. After committing reproductions, refreshed to base `8b090776f7ebe12aaaf469a63f3f8a5b80143250`, head `77a29f36bbcac897fbb930de86317777ff9727d9`. Final refresh was a no-op. Handed-off base `8b090776f7ebe12aaaf469a63f3f8a5b80143250`, head `212012f415456e88fdec87741c0cde78dbe1fd04`. No rebase conflicts. The prior seven commits are patch-equivalent under `git range-diff`; the repair adds six commits. Worktree clean and all three worker worktrees removed.

| Finding | Red evidence on the pre-repair tree | Fix and proof |
|---|---|---|
| A F1: admitted scratch ownership | `check-pbs-fix-red-terminal-confirmed-1795643138947-3465154.log`: a real terminal stop deletes the sibling named by the updated handoff. | `a4ff20592d` records the canonical scratch path on admission and only uses the attempt's recorded path on its first terminal close. Worker [U2](repair-report-u2.md). The final real stop proof retains the sibling and removes the admitted folder. |
| A F2: redirected admission ancestors | `check-pbs-fix-red-admission-1795642640816-2856254.log`: admission creates the directory outside the repo through the scratch-root symlink. | `fdeb464a98` checks each component from the canonical repo root before descending or creating the next directory. Worker [U1](repair-report-u1.md). Real Skill hook refuses without outside creation. |
| A F3 / B F1: terminal effort deferral | `check-pbs-fix-red-terminal-confirmed-1795643138947-3465154.log`: completed stop releases the slot and retains deferred progression but leaves scratch. | `a4ff20592d` separates first terminal cleanup from deferred progression. The real mismatch case now proves both scratch removal and preservation of the deferred record. |
| B F2: rendered-review ID collision | `check-pbs-fix-red-network-1795642643079-2856250.log`: two distinct networks emit the same first-round path. | `2c8ca105bf` scopes both fit and create to the network ID, preserving round advancement across old and new filenames. Worker [U3](repair-report-u3.md). The fixture proves separate paths and unchanged normal resume. |

The reproduction commit `77a29f36bb` has exact-path `Test-Change` trailers. `de2085a608` carries the admission fact into the in-process completion fixture without changing its assertions. `212012f415` updates the rendered-review filename expectations after `check-pbs-fix-review-current-output-1795643190372-267096.log` showed the old fixture reader missing the actual emitted handoff. It preserves the phase, skill, round, batch, split, no-extra-handoff, and resume checks.

Final evidence at `212012f415456e88fdec87741c0cde78dbe1fd04`:

- `akrogon run-check --name pbs-repaired-criteria -- bun test --isolate ./.claude/hooks/tests/batch-scratch.test.ts ./.claude/hooks/tests/batch-scratch-admission.test.ts ./.claude/hooks/tests/batch-scratch-context.test.ts ./.claude/hooks/tests/batch-scratch-completion.test.ts ./.claude/hooks/tests/subagent-stop-completion.test.ts`: C1–C4 and stop regressions, 41 passed in 10.66 s. `check-pbs-repaired-criteria-1795643251081-328259.log`.
- `akrogon run-check --name pbs-repaired-rendered -- bun run test:audit-satellite-network:fixtures`: 288 passed, none skipped. `check-pbs-repaired-rendered-1795643306042-348322.log`. Includes rendered-review isolation, fit, round advance, resume, and drained-request behavior.
- `akrogon run-check --name pbs-repaired-snapshot -- bun test --isolate ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts`: 63 passed in 0.94 s. `check-pbs-repaired-snapshot-1795643307102-328253.log`.
- `akrogon verify`: green for final head, 29.057 s, receipt `76775e95-f287-467f-a031-8537f6de8642`. Setup exit 0 `check-setup-1795643242378-328728.log`; configured cheap exit 0 `check-cheap-1795643268057-328728.log`. No merge checks run in this pass.

Scope limits: no general Bash sandbox and no atomic guarantee against concurrent filesystem changes during checks and mkdir/removal. Legacy dispatches without an admission-recorded scratch path grant no deletion authority. No live model calls or credentials were used.
