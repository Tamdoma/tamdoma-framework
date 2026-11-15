# Review B: test-path-fixes

Date: 2026-11-13. Phase: check.review. Verdict: **ready**.

Base: `379f1cc9a51071418ecabe8951d0d4c1acff4387`.
Reviewed head: `74f3572e33265f41219154ec8d8560d7e32d927a`.

## Findings

No Fixes, Nits or operator actions. Reviewed the whole four-file diff against the brief, locked design, plan and implementation report without consulting the peer review. The working tree is clean and `git diff --check` passes.

The retired-path search retains its empty-output/exit-1 assertions, excludes only `issues/`, and shares its argv with the scratch-repository test. The Lighthouse reader captures through end of line, removes CR and verifies the file exists without changing gate output. All six replay-wrapper forms use the shared invocation builder, quote the running executable and shim, and retain their existing prefixes. The static shell stub remains a direct static response, as before. Production deploy code, the gate, project-wrangler fixtures and history files are unchanged.

Read `docs/reference-index.md`, the testing guide, skills area entry and the affected skill contracts. Traced the unchanged Lighthouse emitter and local-wrangler probe. No documented behavior changed. No AREA.md or lesson file is in the diff.

## Verification evidence

Read the following retained logs through `akrogon log`; paths below are relative to this leaf's `implementation/` directory.

| Criterion | Evidence and result |
| --- | --- |
| 1 | `check-plan-c1-red-1794607631799-2382341.log`: removing the exclusion reports the tracked `issues/history/note.md` and fails. `check-plan-c1-green-1794607634322-2386937.log`: both live-tree and scratch tests pass. `impl-c1-green-spaced.log`: the planned `bun run test:satellite-network-plan` finishes with 276 pass, 0 fail. |
| 2 | `plan-c2-red-spaced.log`: the old regex captures only `/tmp/akrogon` and fails. `impl-c2-green-spaced.log`: the current real-run test passes with all nine assertions. `check-plan-c2-green-unspaced-1794607813217-2456342.log`: the unchanged test also passes in the unspaced worktree. |
| 3 | `check-plan-c3-red-1794607868998-2487703.log`: the prepended decoy bun causes the old wrapper's version probe to exit 42. `check-impl-c34-1794608066000-2682699.log`: deploy and wrapper-form tests pass, including the version/deploy call log and both absent decoy markers. |
| 4 | `check-plan-c4-red-1794607871041-2488613.log`: the old bare-bun wrapper fails the invocation-tail assertion. The same final `check-impl-c34-1794608066000-2682699.log` proves all six generated replay forms and their prefixes. `check-impl-shutdown-1794608075627-2693908.log`: the local-wrangler shutdown regression passes. |

Confirmed the retained spaced clone is at the exact reviewed head, has no working-tree changes, materializes 20,240 tracked `issues/` files and has a real local `node_modules/lighthouse` directory rather than a shared node_modules symlink. The gate resolves Lighthouse relative to its own framework install and prints that CLI path as the last value on its line. This grounds the spaced-tree proof. Clone logs were captured directly rather than by run-check, as disclosed in the plan/report; their completed test summaries and the live checkout inspection establish the outcomes.

The recorded commands match the plan's tests and cases. C1/C2 test files did not change after their earlier green runs; the implementation also reran their spaced proofs on the current head. The final C3/C4 and shutdown runs follow the builder commit at 22:14:18 UTC, ending at 22:14:26 and 22:14:35 UTC respectively. No planned test or runner was skipped, disabled or newly filtered beyond the plan's named targeted commands. No proof-command correction was claimed or needed.

The verify receipt in `issues/verify-runs.jsonl`, run `dab407d3-707c-4bb9-ad54-7b2b0ff47244`, records this exact head, setup exit 0 and configured cheap check exit 0. Its log is `check-cheap-1794608237185-2773162.log`, read back through `akrogon log`. This is the leaf checks result, not a claim that merge checks ran. Existing evidence is current and sufficient, so no check was rerun during this review.

No paid/live operations or grants apply. The leaf's run-check start/end timing records pair correctly with its kept check logs. The deliberately red proof runs have the expected leaf-local causes and need no known-red treatment. Windows cmd forms were inspected as generated text only, consistent with the locked design.

## Test-Change trailer audit

All four changed existing files match the segment/basename rule in the installed akrogon `src/test-files.ts`. The complete trailer list in base..HEAD is:

| Commit | Trailer path | Cited source and judgment |
| --- | --- | --- |
| `435e3bc6ae` | `.claude/skills/arch-plan-satellite-network/test/artifact-contracts.test.ts` | Brief criterion 1. The exclusion and new scratch case implement the requested history exception while retaining the outside-reference failure. Valid. |
| `97005ec07c` | `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` | Brief criterion 2. The parser changes with the demonstrated spaced-path failure and keeps the old success/version/Chrome/throttling assertions. Valid. |
| `2994f414bf` | `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | Brief criteria 3–4. Decoy naming changes consistently with both binaries, the old wrangler marker check remains under its new name, and the new wrapper case covers the requested forms. The removed local variable was unused. Valid. |
| `74f3572e33` | `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` | Brief criterion 4. Routes wrapper tails through the builder without changing expectations. Valid. |
| `74f3572e33` | `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | Brief criterion 4. Routes writeWranglerWrapper through the same builder without changing expectations. Valid. |

No existing assertion, fixture or recorded output is removed without its brief-backed reason. The recorded red/green proofs cover the actual changed behavior.
