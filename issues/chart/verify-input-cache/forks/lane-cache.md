# Lane cache: unit, inputs, record, shadow ledger, safety

## Question

1. What is cached and where is the decision made?
2. What are a lane's inputs, and what keeps that list true?
3. Where does a green record live, who writes it, and when?
4. What does the log-only window record, what is a miss, and what turns skipping on?
5. What keeps a skip from hiding a red on main or blaming the wrong leaf?

### Carries

- Signposts 1a-5a (forks/signposts.md Taken). merge-run-shape (b): the full `framework:verify` at every merge. INTAKE.md.
- Shared map: ../verify-fixture-builds/slots/map-merged.md, rebuttals map-rebuttal-B.md, -C.md, -D.md, maps map-A..D.md.

## Findings

Merged notes and rebuttals: ../verify-fixture-builds/slots/map-merged.md and map-rebuttal-*.md. Corrections from the rebuttals:
- Cost share (B, C recount over one green log, 6,799 test-seconds): emdash 30%, hooks:selftest 24%, rest-c 10%, core-lane-a 9%, core-lane-b 7%; the other lanes hold the rest.
- Emdash skip ceiling: 51% with whole `_shared` (B), 68% with no `_shared` (B), 76% with emdash's ten `_shared` libraries and dependency-only `package.json` over 150 lands (C). 49 of 55 `package.json` changes touched only `scripts` (B).
- First-leg red: 43-49 of 78 merge verifies since 12-01 (B, C). Many sit in the emdash and satellite lanes.
- Base pass: akrogon runs the base compare with the base sha as both head and base (ak/src/verify.ts base compare); docs promise nothing about it (B, ak/docs/reference/checks.md).

## Charting proofs

Budget: none (no paid launch; local commands only). Identity: local user ivan, logged-in user systemd manager. Date 2026-12-05.

- `systemd-run --user --scope --slice=akrogon.slice --quiet -- sh -c 'bun -e "let x=0;for(let i=0;i<2e8;i++)x+=i"; cat /sys/fs/cgroup$(sed -n "s/^0:://p" /proc/self/cgroup)/cpu.stat | head -1'` (from /tmp): exit 0, printed `usage_usec 154427` and scope `/user.slice/user-1000.slice/user@1000.service/akrogon.slice/run-p1066625-i59741461.scope`. Version: systemd user manager on this host, bun 1.4.5. Cleanup: the transient scope ends with the command. Limits: proves a command reads its own scope CPU before exit inside akrogon.slice; does not prove numbers under load or inside an akrogon run. C (forks-final-check-C.md) observed that the scope's CPUUsageNSec is gone a few seconds after exit, so the read must happen inside.
- `bun -e 'const p=Bun.spawn(["sh","-c","bun -e \"let x=0;for(let i=0;i<2e8;i++)x+=i\""]); await p.exited; console.log(p.resourceUsage().cpuTime)'`: printed user 149882, system 1989, total 151871 microseconds, so waited grandchildren count. Limits: detached children that are not waited (startLocalEmDash `detached: true` + `unref`) are not counted (C).
- Status-preserving form (D, leaf-review-D.md F5): `systemd-run --user --scope --slice=akrogon.slice --quiet -- sh -c 'bun -e "process.exit(3)"; rc=$?; cat /sys/fs/cgroup$(sed -n "s/^0:://p" /proc/self/cgroup)/cpu.stat | head -1 || exit 99; exit $rc'`: printed `usage_usec 5882`, exit 3. Limits: as above.

## Taken

A's picks under Full autopilot, 2026-12-05.

1. Unit: a member of the core stage as it stands after verify-collapse, keyed per member; the cheap stage is never skipped. The decision runs at the surviving lane entry point with `TAMDOMA_VERIFY_JOBS` unset; the existing scheduler stays if it can run the decision (D), else the runner starts the members itself (B, C). Reason: the member is what rerun and the lane prints already name; per file needs a Bun hook. Rejected: per test file (more parts); keying the whole core stage (no saving).
2. Inputs: one tracked inputs file lists each member's paths. Every key also holds `bun.lock`, `bunfig.toml` and its preload, `tsconfig*`, the runner, the member's resolved script bodies, `package.json` without its `scripts` field (B), bun, node and Chrome versions, a declared env allowlist and the rule version. Path membership counts (new, deleted, renamed files) (D). Kept true by:
   - a cheap-stage check that every local import reachable from a member's test files lies inside its list (B, C);
   - an unmapped member is never cached (C);
   - a member with a repo-wide reader, network, a non-frozen install, or commands read from text files that are not listed is never cached, unless its list covers them (B, C, D);
   - the shadow ledger.
   `_shared` granularity is not picked now: the ledger logs two keys per member, whole `_shared` and per used library, and the skip leaf picks from that data (B). Rejected: static import graph alone (misses path-started scripts and Markdown-read commands, B, D); enforced sandbox view now (Chrome in bwrap unproven, C: an optional one-off audit during the window).
3. Record: one file per key under `${XDG_CACHE_HOME:-$HOME/.cache}/tamdoma-framework/verify-lanes/`, written by atomic rename, pruned on write (B, C). Losing the store is always safe. Written only by the runner, only when `AKROGON_RUN` is set, the member's declared paths are clean, and its first leg exits 0 inside a full `framework:verify`. A rerun leg never writes (A, B, C, D). The record code takes its store path from the caller with no default, so its own tests write to `$TMPDIR` (B). Standing dissent (D): a candidate runs as the same user and could write a record; stay log-only unless writer trust is settled. A's reason against: a candidate can already edit the runner to print green. The guard is against accidents.
4. Window: the runner writes the prediction (would skip, key) before a member runs. A reader joins it to the first-leg and final outcomes from the verify log and `verify-runs.jsonl` (D). A miss is a would-skip member that stays red after the rerun step (B, C). First-leg reds on would-skip members are reported per member beside it (B, D). Per-member CPU and wall time from the child's resource use are logged too (B, C). They price V2 and V3. Turn-on is per member, and the bound (how many clean would-skips) is a count. Under autopilot the door takes no count from its own pick (autopilot.md), and no operator words for this outcome give one. So turn-on is an operator decision taken with the ledger's data. The skip leaf is handed off after that answer (Pending steps). Outside reference for the operator: zero misses in n bounds the miss rate at 3/n with 95% confidence. Shopify ran two months at 99.94% recall, and Meta gates at recall above 0.999 (B). Standing dissent (D): any first-leg red on a would-skip member blocks promotion.
5. Safety, decided now, built by the skip leaf: a red first leg deletes the record for exactly that member and key (B, C). When the run's HEAD equals `AKROGON_BASE`, every member runs fresh (C, D). B's caution: this rests on an akrogon detail no document promises, and the red-delete rule covers main-red without it. Both stay, as one condition each. Also: an off switch env; after a confirmed false green, that member is disabled, the configured command identity changes so akrogon makes fresh receipts, and the affected main shas are rechecked (D). `merge-slow` notices from lowered timing are decided with the turn-on (B, C, D).

Split: leaf `verify-lane-ledger` now (items 1-4, log only). Leaf `verify-lane-skip` (item 5 plus turn-on) after the operator's turn-on answer.

Correction 2026-12-05 (A, after the focused check: ../verify-fixture-builds/slots/forks-final-check-B.md, -C.md, -D.md):
- Item 1: the runner starts each core member itself, with `Bun.spawn`, so it can read the child's resource use (B, C). A rerun leg (`bun run <member> -t ...`) never passes through the decision code. CPU from resource use is a lower bound: detached servers (`startLocalEmDash`) are not counted (C). Signpost 3a proofs still read the cgroup.
- Item 2: no member is banned from the ledger. The ledger logs would-skip for every member, and for a member it would never cache it logs the reason (B). Lanes with an unlocked install (`write-profile.ts`, `thin-build`) are logged that way. The skip leaf settles them with the operator's turn-on answer, choosing among a record age limit, freezing the fixture lockfile, or never cached (B, C, D). A network response or unlocked registry resolution is separate from files read from disk: listing paths covers the latter only (D). Executable bit and symlink target count as inputs beside path membership (D). `package.json` without `scripts`: (B, C).
- Item 4: the runner appends one ledger row per member when the member ends: key(s), would-skip and reason, first-leg exit, failing names, wall, CPU (B, C). Location `${XDG_STATE_HOME:-$HOME/.local/state}/tamdoma-framework/verify-lane-ledger.jsonl`, apart from the cache store, because it is the evidence for turn-on (B). A reader joins `verify-runs.jsonl` by `AKROGON_RUN` for the final outcome. Akrogon retries at most three named failures for the whole command (ak/src/verify.ts rerun), so a member whose final state cannot be attributed is reported as unknown, never as clean (D).
- Item 5 (skip leaf): it also carries a periodic audit (every Nth would-skip runs anyway, and a red that survives the rerun disables that member) and a record age limit. Both numbers are set with the operator's turn-on answer (B, C, D). The off switch reaches the child through the configured command or `pass_env`, proven by the actual child seeing it (D).
- Split: `verify-lane-ledger` is blocked by `verify-lane-split` and `verify-collapse` (A, B, C, D). Whether verify-collapse's one serial group is split by area belongs to that leaf's door. The facts were sent to t4vv (slots/to-framework-door.md). If it stays one group, the ledger keys it as one member and its data shows the cost.

Correction 2026-12-05 (A, after the framework door t4vv's lean-tests fork lane-shape, which supersedes verify-lane-split and verify-collapse: heavy tests in one named script per area as direct children of a sequential stage, light tests in area roots inside the parallel core stage):
- Item 1: the unit is every direct child of every stage of `framework:verify` as the runner starts it, parallel or sequential. The cheap stage is never skipped. Answered to t4vv.
- No per-file would-skip in the ledger. t4vv's consultants measure the pure-hook subset at about 1% of hooks test time, so hooks:selftest stays one member that never skips. The ledger shows its cost.
- Blocked-by: the two replacement leaves from lean-tests lane-shape, in place of verify-lane-split and verify-collapse. Slugs pending from t4vv.
- Correction 2026-12-05 (A, agreed with t4vv): the heavy area scripts form one `--sequential` member inside the parallel core stage, beside the light area roots, so the heavy chain overlaps core and runs even when another member is red (t4vv's B and C: `runStages` stops after a red stage). The unit is each direct child of the core stage, and each direct child of that one sequential member (one nested level). The runner starts them itself. Blocked by `verify-area-collapse`, which is blocked by `verify-area-lanes`.
