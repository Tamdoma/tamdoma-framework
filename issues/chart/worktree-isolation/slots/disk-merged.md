# Disk stock merged notes, 2026-10-10

Sources: slots/disk-{A,B,C}.md.

## Measurement
- btrfs du exclusive is blind to hardlinks. Bun's default install hardlinks from the cache, so node_modules in worktrees and consumers costs about 0 B, not 747 MiB (C note, du -c of node_modules plus cache = cache alone). Reflink and git checkout data are seen correctly.
- Real stock: proof-34b 6.54 GiB exclusive, of which issues/ copies about 3.3 GiB (C). issues/closed 405 MiB exclusive in each of 9 worktrees (B,C). Root .temp besides proof-34b: 32 MiB (C).

## Q1 proof-34b: rebuild per capture, delete after (A,B,C)
- Every run already deletes and rebuilds the consumer from git archive HEAD and bun install (context-acceptance-consumer.ts:5-12,:184) (A,B,C). Tests match the path only as text (finished-site-review.test.ts:222,:289, schema-spine.test.ts:157) (A,B,C).
- Trust is path-keyed in ~/.claude.json and read-only, so fixed lane paths keep trust across delete (A,B,C). Moving consumers elsewhere means re-accepting trust per lane (A, C Q-b).
- Delete the lane's own consumer in finally under its existing flock, never the shared parent (B R2, C P2).
- Archive excludes issues/ (`git archive HEAD ':!issues'`, probed) (A,C).
- composition-spine capture.ts rsyncs instead of using the builder; it switches to the builder (C).
- Recordings are tracked and are the kept evidence; later stages read saved stage output from the recording dir (capture.ts:213-230) (B E3, C).
- Crash backstop: reconciler sweeps a consumer whose flock is free (A, B R3).
- Rejected (A,B,C): keep as declared workspace; one shared consumer for all lanes (C O4).

## Q2 issues/ in worktrees: sparse checkout (A,B,C)
- akrogon reads lifecycle state from the registered root (config.ts:184-219, next.ts:565) (A,B,C). No live leaf branch commits to issues/ (C). No .claude test or code reads issues/open or issues/closed (A,C).
- Per-worktree sparsity via extensions.worktreeConfig, already set; root stays full; rebase across an issues/ commit stays clean (C probe).
- Applied at ensureWorktree and base-run; migration 1a recreate applies it to old leaves (A,C, B Q2b).

## Q3 root .temp: one sweep, then the outputs sensor keeps it empty (A,B,C)
- 32 entries; all but two are named outputs of scripts or tests, read back by nothing (C). Two hand notes have no producer: csp-check-context-b.txt (64 KiB) and muse-audit-infra.md (16 KiB) (B,C).
- Sweep after Q1 lands, with pgrep and held-flock check first (C P6, B R8). `bun run clean:scratch` exists (package.json:169) (C).
- Rejected (A,B,C): age-based prune, blanket rm while a proof runs.

## Where slots differ
1. Q2 scope. A,C: omit all of /issues/ (no-cone `'/*' '!/issues/'`). B: omit issues/closed only, cone mode, keep any tracked issue files a check needs.
2. Q1 closure. B: each capture driver traces its stage input closure before delete, done-criterion that later stages work after removal. C: recordings already hold the inputs.
3. Q3 kept set. B: inventory each entry with holder and future use. C: only the two hand notes need an operator call.
