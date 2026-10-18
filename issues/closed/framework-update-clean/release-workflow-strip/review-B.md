# Review B: release-workflow-strip

Date: 2026-10-17. Phase: check.review. Verdict: **ready**.

## Scope

Base: `e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e` (AKROGON_BASE).
Reviewed head: `bc711652d2b860805a6b6d19d4aac45c168ae55d`.
Target snapshot: `origin/main` at `84e675a6421667c32ae90a73c806ca05d4597c1d`.

Read brief, design, plan, implementation report, standing design, ponytail and lesson rule. No positions-B.md or rebuttal-B.md exists in this leaf. Reviewed the entire seven-file leaf diff without reading the peer review. Worktree is clean. No code or test changes made.

## Findings

No Fixes or Nits.

The shared builder owns the default drop list, isolates its index, preserves the source checkout, and preserves previous-release-first parent ordering. Both fixture publishers delegate to it. The workflow retains its trigger, permissions, concurrency, checkout, pinned Bun setup and lockfile check. The new CLI uses built-in modules and git only, with the existing bot identity, no-op behavior and release push target.

The new fixtures exercise real Git repositories and the real updater. Legacy releases explicitly retain the workflow, so installed-file removal and committed hand-deletion reach the intended ownership boundary. Expected absent and retained paths are independent of RELEASE_DROPS. The workflow fixture executes the command extracted from the actual YAML in a package-free repository. Its literal command assertion is allowed because this command runs as written.

Opened docs/reference-index.md, .claude/skills/AREA.md and admin-factory-update/SKILL.md. No documented behavior changed. No AREA.md or LESSONS.md is changed in the reviewed diff. No lesson retirement or reusable Nit requires recording.

## Verification

Reused current implementation evidence rather than rerunning completed checks. Read the cited logs with `akrogon log`.

- `check release-strip-red: 1 implementation/check-release-strip-red-1792261379996-1655814.log`: planning reproduction is red for all four sections, including the original inline publish command bypassing the shared builder.
- `check post-u4-strip: 0 implementation/check-post-u4-strip-1792261727137-1807349.log`: all four sections pass after implementation.
- `check factory-update: 0 implementation/check-factory-update-1792261786131-1822131.log`: planned `bun run test:factory-update` passes all 48 fixture files, including all four release-strip sections, on the reported committed head. This run follows the final changes to tests and their helpers.
- `check cheap: 0 implementation/check-cheap-1792261815002-1844936.log`: recorded `akrogon verify` check is green on the reviewed head. The report records receipt `verify leaf bc711652d2b860805a6b6d19d4aac45c168ae55d: green`.
- Read supplementary builder bare-repo output in `implementation/check-u1-builder-bare-1792261619257-1753262.log`. The earlier smoke-chain log contains failed experimental eval syntax after successful two-parent publishing, so that eval is not accepted as proof. The subsequent bare-repo proof and current fixture suite cover the required outcomes.

Criterion 1 is covered by release-strip, criterion 2 by workflow-step, and criterion 3 by installed-copy-removed and hand-deleted-copy. Tests execute the actual builder and updater rather than mocking them. No planned test or runner configuration is skipped, filtered or disabled. package.json only adds the builder to the existing typecheck list. Full merge verification remains the merge seat's responsibility. No external mutation, credential or operator action is needed.

## Test-Change trailers

Listed from `origin/main..HEAD` and judged against the brief, plan and `src/test-files.ts` path rule:

- `3a96de09d`: `Test-Change: .claude/skills/admin-factory-update/test/release-strip.fixtures.ts new fixture proving the three brief criteria for release-workflow-strip; sections release-strip, workflow-step, installed-copy-removed, hand-deleted-copy all red on the current tree.` Accepted: new criterion proofs.
- `3a96de09d`: `Test-Change: .claude/skills/admin-factory-update/test/release-publisher.ts adds opts.drops on the existing inline implementation so fixture pairs can build a legacy release that still ships release-branch.yml; default stays [issues], no existing expectation changed.` Accepted: the actual legacy release needed for criterion 3 and plan D5.
- `3a96de09d`: `Test-Change: .claude/skills/admin-factory-update/test/fixture-harness.ts adds PairOptions.oldReleaseDrops forwarded to the first publishRelease call; no existing expectation changed.` Accepted: criterion 3 fixture setup, plan D5.
- `d2e23e97e`: `Test-Change: .claude/skills/admin-factory-update/test/release-publisher.ts now delegates to scripts/release-build.ts instead of duplicating the release-tree transform, so the workflow publish step and the fixtures share one builder; no expectation changed.` Accepted: brief shared-builder requirement and plan D4.
- `bc711652d`: `Test-Change: .claude/skills/admin-factory-update/test/replay-consumer.ts buildRelease delegates to the shared release builder (plan D4) instead of re-implementing the strip in a temp index; no expectation changed.` Accepted: the second test builder required by the brief and plan D4.

All modified existing test-path files have source-backed trailers. No existing expectation, assertion, fixture or recorded output was removed or weakened.

## Operator actions

None.

## Merge pass 2026-10-17

Attempt: `f7e552ea-2b91-4bef-a891-d1a539a5b24d` (solo).
Prior reviewed base: `e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e`.
Prior reviewed head: `bc711652d2b860805a6b6d19d4aac45c168ae55d`.
Fetched/rebase target: `84e675a6421667c32ae90a73c806ca05d4597c1d` (origin/main).
Resolved head: `b800b57920d74f10898f0f475bb6433efe9086f9`.

Rebase conflicted only in package.json's explicit skills:typecheck list. Kept the target's complete package.json and inserted this leaf's release-build.ts typecheck entry after print-framework-block.ts. This preserves main's fleet typecheck additions and this leaf's addition. No test expectation changed.

Ran `git range-diff e5c0d452d10bafbd28e19f9c3bdbf31d7b16993e..bc711652d2b860805a6b6d19d4aac45c168ae55d origin/main..HEAD`: five commits unchanged, only the typecheck commit's surrounding list changed. `git diff --check` passes and the worktree is clean.
Evidence: `check merge-b-range: 0 implementation/check-merge-b-range-1792261964031-1886769.log`, read back with akrogon log.

Ran the installed lessons.ts re-removal helper after rebase: `none`. Evidence: `check merge-b-retired-lessons: 0 implementation/check-merge-b-retired-lessons-1792261963846-1886681.log`, read back with akrogon log. No retirement commit needed.

`akrogon verify --attempt f7e552ea-2b91-4bef-a891-d1a539a5b24d` exited 0: `verify merge b800b57920d74f10898f0f475bb6433efe9086f9: green`.
Receipt command: `verify verify: 0 implementation/check-verify-1792262673181-1887917.log`.
Read the listed log through `akrogon log`; the full framework verification passes, including the leaf's release-strip fixture sections. No advisory failures are configured. No code repair was needed.
Gathered both leaf briefs under completion owner framework-update-clean before the push. No external fixtures or live grants are involved.
