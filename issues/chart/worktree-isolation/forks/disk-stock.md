# Disk stock outside check runs

## Question
Q1. Root .temp/proof-34b holds 6.54 GiB exclusive. capture.ts (.claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts:6,:34) rsyncs `.claude` into these "trusted consumer" folders to record real sessions. It was last written 2026-10-10. Tests only match its path as text (finished-site-review.test.ts:222,:289, schema-spine.test.ts:157). Keep it as a declared recording workspace, or rebuild it per capture and delete it after?
Q2. Every worktree checks out issues/closed, 401 MB apparent and about 419 MiB exclusive per worktree (fail-fast measured), so 8 worktrees hold about 3.4 GiB of it. Leaf work reads the main checkout's issues through the common dir. Should worktrees skip issues/ (sparse checkout), or keep a full checkout?
Q3. Root .temp also holds dated leftovers from August and September (for example csp-check-context-b.txt, dev-cf-workers-deploy-tests). One-time sweep under the operator's rule?

### Carries
- outputs Taken 2026-10-10 (default delete, explicit kept set).
- migration Taken 2a, install-sharing Taken 1a (node_modules 747 MiB exclusive per worktree drops after the copyfile reinstall).

## Findings
Sources: slots/disk-{A,B,C}.md, disk-merged.md, disk-rebuttal-{B,C}.md (2026-10-10). better-than-training: inspected code, btrfs du, git sparse-checkout docs (https://git-scm.com/docs/git-sparse-checkout), scratch probes.

- Measurement: btrfs du exclusive is blind to hardlinks. Bun's default install hardlinks from its cache, so node_modules costs about 0 B, not 747 MiB per worktree (C). Corrects the carry.
- Real stock: proof-34b 6.54 GiB (about 3.3 GiB of it is issues/ copies), issues/closed 405 MiB in each of 9 worktrees, proof-34b-a-consumer 437 MiB, other root .temp about 32 MiB (B F5, C).
- Q1: every proof run already deletes and rebuilds its consumer (context-acceptance-consumer.ts:5-12,:184). composition-spine capture.ts rsyncs instead (:73-92) and switches to the builder (C, B F2). Stages chain through the tracked recording dir (capture.ts:208-229) (C R2). Trust is path-keyed, so fixed lane paths keep trust. Archive excludes issues/ (probed). Deletion and crash sweep hold the lane's own flock while deciding and removing, never a free-lock check alone (B F4).
- Q2: no framework code or test reads the repo's issues tree; the only issues/ strings are fixture repos (C R1). akrogon reads lifecycle state from the registered root (config.ts:184-219, next.ts:565). No live leaf branch commits to issues/. Per-worktree sparsity via extensions.worktreeConfig, probed clean through create and rebase (C). Cone mode needs a list of every included directory, so a new top-level dir would be silently missing; non-cone `'/*' '!/issues/'` has no list (C R1). B F1 holds: proof of check equivalence is a done-criterion (checks, base-run and stack rebase green in a sparse worktree), not a grep.
- Q3: 22 root .temp entries are outputs of live scripts, 5 are empty, 5 hold data with no producer: proof-34b-a-consumer (437 MiB, orphan of a removed driver), csp-check-context-b.txt (64 KiB), consult-producer-regeneration-erasure (52 KiB), muse-audit-infra.md (16 KiB), stylesheet-probe (8 KiB) (C R3, B F3). `clean:scratch` deletes all of .temp, so the kept set is saved first (B F3).

## Taken 2026-10-10
Operator: "1a | 2a | 3a |".
- 1a: every capture, record and run-*-proof script builds its consumer through the one builder (composition-spine capture.ts switches from rsync), the archive excludes issues/, and the lane's consumer is deleted in finally while holding its flock. Fixed lane paths stay, so trust holds. Crash sweep acquires and holds the lane flock before removal. Done-criterion: each multi-stage driver's later stage runs from a removed consumer.
- 2a: ensureWorktree and base-run create worktrees with `--no-checkout`, then per-worktree non-cone sparse-checkout `'/*' '!/issues/'`, then checkout. The root stays full. Migration 1a recreate applies it to old leaves. Done-criterion: leaf checks, base-run and a stack rebase pass in a sparse worktree, and reconciler clean-checks read it as clean.
- 3a: one sweep of root .temp, including proof-34b-a-consumer and the four hand notes, after 1a lands and with no proof holding a lane flock. The outputs sensor keeps it empty after.
