# Disk stock outside check runs, slot C notes, 2026-10-10

Measurement note first (T2, today). `btrfs filesystem du` exclusive does not see hardlinks: root node_modules shows 338 MiB exclusive, yet `du -c` of node_modules plus the Bun cache equals the cache alone (5.3 G), so a hardlinked install adds 0 B. The same applies to the consumers' node_modules (sharp link count 68) and to the carry "747 MiB exclusive per worktree". Reflink sharing is seen, hardlink sharing is not. Real stock below is stated with that caveat.

## Q1 proof-34b: rebuild per capture, delete after
Stock: 8 consumer folders, each a full framework tree with its own node_modules, issues (415 MiB, the real exclusive part), .claude (109 MiB), website; plus proof-34b-a-consumer (437 MiB) and lane scratch (spine, isa, csp-spine, site-review-*, writer-proof). 6.54 GiB exclusive by btrfs du, of which issues/closed copies are about 3.3 GiB.
Pick: every capture and proof script builds its consumer through the one existing builder (context-acceptance-consumer.ts: delete whole folder, `git archive HEAD`, scratch skills, own git init, `bun install --frozen-lockfile`, flock per consumer, trust checked read-only), with the archive excluding `issues/`, and deletes the folder in finally. The recordings are the kept evidence and are already tracked (189 fixture JSON files cite the path); the folder holds nothing a test reads: finished-site-review.test.ts:222,:289 and schema-spine.test.ts:157 match the path as text. Trust is keyed by path, so it survives delete and rebuild (builder header, :26-27). Lane names (consumer-action, consumer-spine, ...) stay as `consumerRoot` arguments so concurrent lanes do not race.
Reason: the folder is a function of HEAD plus the lockfile; keeping it caches nothing that matters and costs gigabytes between captures, which are rare (last capture 2026-10-10, previous proof-34b-a-consumer 2026-10-07).
Cost: a finally in each of the 14 capture and record scripts and 9 run-*-proof scripts; composition-spine capture.ts (currently "rebuilds nothing: rsyncs", :5-6) switches to the builder; one `:!issues` pathspec (T2 probe: `git archive HEAD ':!issues'` drops the tree). Rebuild time per capture: archive extract plus a copyfile reflink install, seconds.
Rejected:
- O2 keep as a declared recording workspace. It is not a workspace: 17 scripts build or rsync into it and none reads it back between runs. Declaring it kept makes 6.5 GiB exempt from the operator's rule for a path-text dependency.
- O3 rebuild per capture, delete only at the next capture (today's builder). That is the current state: the last run's folder stays for days.
- O4 one shared consumer for all lanes. The lane-dedicated copies exist because concurrent lanes race on `.temp/hook-capture` (capture.ts:30-33). Delete-after removes the cost of multiple lanes, not the reason for them.

## Q2 issues in worktrees: sparse checkout excluding issues/
Stock: issues/closed 405 MiB exclusive, 9040 tracked files, present in every worktree (fail-fast measured 405 MiB); issues/open 17.7 MiB. Also copied into every proof consumer (Q1).
Pick: ensureWorktree creates with `git worktree add --no-checkout`, then `git sparse-checkout set --no-cone '/*' '!/issues/'`, then checkout. extensions.worktreeConfig is already set on the repo, so the setting is per worktree and the root keeps a full checkout (T2 probe today: root untouched, worktree has no issues/, status clean, a rebase onto a main commit touching issues/closed succeeds with status clean and the commit present in ls-tree). The migration 1a recreate applies it to old leaves.
Why issues/ and not issues/closed only: nothing in a check reads either (0 non-test and 0 test files under .claude reference issues/open or issues/closed, T2 grep); akrogon prints the root-side leaf path to seats (next.ts:565 `leaf=${leaf.path}`, discover scans repo.root) and reads config from the registered root (config.ts:184-190); no live leaf branch has a commit touching issues/ (T2, 11 branches, 0 each). The worktree store leaves issues/ with boundary 2a.
Cost: three commands instead of one at creation; sparse-checkout is a worktree-local state the reconciler must not read as dirty (it is not: porcelain is empty).
Rejected:
- O2 full checkout, rely on copyfile reflink. Reflink shares installs, not git checkouts: git writes blobs through its own object store, so each checkout's issues/closed is exclusive data (fail-fast 405 MiB exclusive confirms).
- O3 move issues/closed out of the repo or into a separate branch. Changes the lifecycle record's home for a disk reason the checkout layer solves alone.
- O4 shallow or partial clone. The worktrees share the root object store already; the stock is the working tree, not objects.

## Q3 old root .temp entries: one sweep, then nothing accumulates
Stock: 32 entries besides proof-34b, 32 MiB exclusive in total (dev-cf-workers-deploy-tests 29.8 MiB, the rest KiB or empty), dated 2026-08-07 to 2026-10-10. Every directory name is the output path of a script or test (verify-offer-tracking.ts:407, record-expectations.ts:652, site-fixture.ts:30, verify-token-contrast.ts:319, generate-satellite-tokens.ts:491, check-effort-guard-live.ts:21-23 and so on). Two files are hand notes with no producer: csp-check-context-b.txt (64 KiB, 2026-08-11) and muse-audit-infra.md (16 KiB, 2026-09-14).
Pick: one operator sweep of root `.temp` after Q1 and outputs 1a land, keeping only what the operator names from the two hand files; `bun run clean:scratch` already does the delete (package.json:169) and must run after Q1 so it does not kill a capture mid-run (the .flock files are kernel-released, so a held lock means a live process). After that, outputs 1a moves root runs to run roots too and the outputs sensor fails any run that leaves new ignored entries, so root `.temp` holds nothing between runs.
Rejected:
- O2 age-based prune of root .temp. Migration rejected age rules for worktrees for the same reason: age says nothing about ownership, and the sensor already prevents the inflow.
- O3 keep script-named outputs as "logs we need". None is read back by any script (T2 grep of the 33 names in .claude *.ts: output paths only). Logs that matter go to the leaf folder under outputs 1a.

## Evidence
- T2 btrfs filesystem du 2026-10-10: proof-34b 6.54 GiB exclusive; per consumer 1.24 GiB exclusive; consumer/issues 415.8 MiB, consumer/.claude 109 MiB, consumer/node_modules 746 MiB (hardlinked, link count 68, see note); proof-34b-a-consumer 437 MiB; issues/open 17.7 MiB, issues/closed 405 MiB, fail-fast/issues/closed 405 MiB; root .temp entries as listed.
- T2 du -c node_modules + ~/.cache/.bun/install/cache = 5.3 G = cache alone.
- T3 context-acceptance-consumer.ts:1-30,:184-191: delete-first builder, git archive, install, flock, path-keyed trust. capture.ts (composition-spine):5-6,:30-34 rsync and lane copy. 17 scripts name a proof-34b consumer path (T2 grep). Recordings: 189 tracked JSON files cite the path.
- T3 finished-site-review.test.ts:222,:289; schema-spine.test.ts:157: path text only.
- T2 scratch probe 2026-10-10: per-worktree sparse checkout with extensions.worktreeConfig, rebase across an issues/ commit, `git archive HEAD ':!issues'`. Scratch deleted.
- T2 git log origin/main..<branch> -- issues: 0 commits for all 11 leaf branches. next.ts:565 prints root-side leaf path.
- T3 package.json:169 clean:scratch removes the whole .temp.

## Pitfalls
- P1 Consumer trust is path-keyed and read-only (builder never writes ~/.claude.json). Removed by: keep the fixed lane paths; delete-after does not change paths.
- P2 Two lanes capture at once with delete-after; one deletes the other's consumer. Removed by: per-lane consumerRoot and the existing per-consumer flock, held for the run, taken before delete.
- P3 Sparse worktree and `git worktree remove --force`, requireClean, removeEmptyUntrackedDirs (batch.ts:9): all operate on index and status, which are clean under sparse. Removed by: a done-criterion test that creates, dirties, cleans and removes a sparse worktree through akrogon.
- P4 A future check reads issues/ inside the worktree and sees nothing. Removed by: the outside-inputs constructed env plus the sensor make the failure immediate and named, and the leaf path akrogon prints is root-side anyway.
- P5 Hardlink-blind measurement (the note above) leads to reinstalling things that cost nothing. Removed by: report install stock with `du -c` across install and cache, and btrfs du for everything else.
- P6 Sweeping root .temp while a proof runs. Removed by: `pgrep -f proof-34b` and held .flock check before the sweep (run-excluded-worker-proof.ts:360 already does the pgrep).
- P7 Hand notes in .temp (two files) are the only "something we need" candidates. Removed by: name them to the operator once; the rule for the future is that notes never live in an ignored output folder.

## Questions the fork does not ask
- Q-a Should the consumer builder exclude `node_modules` reinstall by reflinking the root's install (cp --reflink of node_modules) instead of `bun install`? Faster, but it reintroduces root-install influence into a proof; keep `bun install --frozen-lockfile`.
- Q-b Do the proof consumers belong under the akrogon store or scratch (`~/.akrogon/scratch`) rather than root `.temp`, so the reconciler sweeps a killed capture? Trust is path-keyed, so a move means re-accepting trust once per lane.
- Q-c Should the root checkout itself stop carrying `.temp` writers after outputs 1a, so `clean:scratch` can be deleted as a script? If nothing writes there, the script is dead.
