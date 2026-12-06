# Design: verify-lane-ledger

## Binding decisions, verbatim

### merge-run-shape (issues/chart/verify-input-cache/forks/merge-run-shape.md), Taken

- Operator 2026-12-05, in the framework door t4vv, relayed by t4vv to this door, verbatim: "q1 o2 | q2 - drop the plan, go with the plan that's coming from the akrogon charting agent." Recorded there in issues/chart/lean-tests/forks/merge-gate.md Taken (commit 01ab5d3a17). Reading: (b) V3 only. The full `framework:verify` stays at every merge; lean-tests merge-gate 1d and its L1-L4 are dropped; releases keep publishing on every push to main. Foreclosed: (a) selected set at merge plus nightly; (c) both.
- Operator 2026-12-05, framework door, relayed by t4vv, verbatim: "ok, yeah, let's go with v3" and "scrap your plan and clean it up". Confirms (b).

### lane-cache (issues/chart/verify-input-cache/forks/lane-cache.md), Taken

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

Exclusions for this leaf: item 5 (skip, red-delete, base-pass freshness, audit, age limit, off switch) and the turn-on belong to `verify-lane-skip`, not here.

### Signposts (issues/chart/verify-fixture-builds/forks/signposts.md), Taken, applicable picks

1a no missed break first, then CPU-seconds, then wall time. 2a log-only first. 3a pass line fixed before any run, interleaved paired runs of changed lanes only, never extra full verifies. 4a framework only: no akrogon change, no shipped kit change.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. How it applies here:
- Proof order: criteria 1, 2, 4, 5 and 8 extend the runner's existing tests in `run-with-root-state-guard.test.ts` (a step in a kept test, fixture root). Criteria 3 and 7 are objective checks on the key and reader code. A new test file is allowed last, shown red by one deliberate break. Criterion 6 is a step in the cheap stage. Criterion 9 is a recorded run.
- The CPU limit in 9 is the implementer's recorded choice, written in plan.md before the first measured run with its reason. The door sets no number. B reads it.
- The paired-run command (`systemd-run` scope that reads its own `cpu.stat`) is an inline recorded run, not machinery.

## Held disagreements

- Not a decision, the decision stands. Against lane-cache item 3 (writer trust). Fact: a candidate runs as the same user and can write a record (D, map-D.md F4). Consequence: a candidate could create a false green record. State: unanswered, recorded under lane-cache Taken as standing dissent. A's reason: a candidate can already edit the runner to print green.
- Not a decision, the decision stands. Against lane-cache item 4 (what blocks promotion). D holds that any first-run red on a would-skip member blocks promotion. B and C hold that this blocks every flaky lane. This leaf reports both numbers. The turn-on answer decides. State: unanswered.

## Leaf architecture

- Owned surfaces:
  - `.claude/hooks/scripts/run-verify-stages.ts` (the runner): it starts each member itself with `Bun.spawn`, and prints each member's `Done in` and `Exited with code N` lines and its existing `verify-lane <name> exit_code=N` lines (B G2);
  - the key, record and ledger module beside the runner;
  - one tracked inputs file beside the runner, which names the stage it applies to, each member's paths, never-cache caveats and env names (B G5, G8);
  - the reader command;
  - the cheap-stage import check and its `package.json` entry under `framework:verify:cheap`;
  - `.claude/hooks/tests/run-with-root-state-guard.test.ts`. It copies only the runner file into a scratch repo, so a sibling module breaks it unless the test copies it too (C). Every test that starts the runner sets a temp `XDG_CACHE_HOME` and `XDG_STATE_HOME` (B G3).
- Literal interfaces:
  - cache store `${XDG_CACHE_HOME:-$HOME/.cache}/tamdoma-framework/verify-lanes/<strategy>/`, one file per key, written by atomic rename, pruned on write;
  - ledger `${XDG_STATE_HOME:-$HOME/.local/state}/tamdoma-framework/verify-lane-ledger.jsonl`;
  - `AKROGON_RUN` is read only as "running under akrogon" and never stored, because it is an admission token (akrogon `src/run-check.ts`, `src/admission.ts`) (B G1, C, D F1);
  - the join to `verify-runs.jsonl` is the receipt's `path` (ends in `verify-<run>`) plus `sha`; receipts with `compares` are base compares (C).
- Consumers of changed state:
  - akrogon `src/verify.ts` and `src/flaky.ts` read the command exit and the log. Failure and timeout forms, `Exited with code N` and `Done in` must read as today. The neutral ledger lines must match none of the scan patterns, and must not sit between a timeout line and its end (B, map-B K6).
  - `framework:rerun` (`.claude/hooks/scripts/rerun-named-failures.ts`) runs `bun run <member> -t ...` directly and never passes through the prediction or record code.
  - The wiring check from `verify-area-collapse` reads the `framework:verify` scripts and must accept the new cheap entry. This leaf updates it (B G7).
  - `.claude/skills/admin-factory-update/scripts/release-build.ts` rewrites `framework:verify:cheap` for client releases, and `.claude/scoreboard/release-drop.test.ts` runs the cheap stage in a stripped release tree. The plan decides whether the new cheap entry ships or is dropped like `test:stop-census`. Either way the release cheap stage stays green (B G6, C).
- Open for the plan:
  - how the per-library key finds used libraries (reuse `localImports` and the wiring check's script expansion after checking their preconditions);
  - how the Chrome and Playwright Chromium versions are read without starting a browser.
- Exclusions:
  - no skip and no change to any test's run (`verify-lane-skip`);
  - no change to core stage membership or lane scripts, which `verify-area-collapse` owns. The new cheap entry is this leaf's (B G7).
  - no akrogon change (signpost 4a);
  - no path under `issues/`.
- Dependencies: blocked by `verify-area-collapse`, which gives the final stage shape and is itself blocked by `verify-area-lanes`, and by `hook-cli-trim-area`, which owns the runner's test file (B G4).
