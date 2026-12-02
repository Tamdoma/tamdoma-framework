# Base comparisons must preserve ancestor dependencies

## Case

2026-10-10, cheap-checks review B, head 718f68beab50406a082b780766bcceaff634de33, base 5cb74c3c6002f12a5d463e5728dd5763cd828188. The leaf is nested under the registered checkout. C8 hides its ffmpeg-static dependency and invokes the video optimizer, but createRequire resolves another installed copy from the ancestor checkout. The implementation report's isolated base run passed, while its nested base run failed.

## Evidence

Review B ran the same full configured hooks:selftest command on the leaf and detached base, with frozen-lockfile installs and the pinned Bun. The base was allocated under TMPDIR with an ancestor node_modules symlink to the registered checkout to reproduce the leaf's dependency visibility. Leaf: 3496 pass, 1 fail, exit 1, 181.24 s. Base: 3490 pass, 1 fail, exit 1, 177.38 s. Both failures were C8 at video-intake-optimizer.test.ts:635, optimizer subprocess unexpectedly returning 0. Neither the test nor the optimizer is changed by this leaf.

Logs: /tmp/akrogon-1000/cheap-checks-8809b3689156/cheap-checks-B-leaf-selftest.7eOPHp.log and /tmp/akrogon-1000/cheap-checks-8809b3689156/cheap-checks-B-base-selftest.MH4wOc.log. Full review: issues/open/merge-gate/cheap-checks/review-B.md. Temporary base and symlink removed before disposition.

## Learning

An isolated temporary base checkout can change dependency resolution even with the same lockfile and runtime. Preserve the failing checkout's ancestor dependency visibility when comparing module-resolution failures. A green base without that condition does not establish a leaf regression.

This is a judgment lesson about material environment equivalence, not a fixed-pattern mechanical guard. No intake is required by the lesson rule's Checkable clause.

Applied 2026-12-01 by /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/src/config.ts:388-397 (akrogon commit cd6cdda6): worktreeStore throws when the store resolves inside the checkout, so a nested leaf with ancestor node_modules cannot exist
