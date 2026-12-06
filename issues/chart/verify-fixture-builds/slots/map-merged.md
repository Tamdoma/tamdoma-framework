# Merged map, verify-input-cache (V3) and verify-fixture-builds (V2)

Sources: map-A.md, map-B.md, map-C.md, map-D.md (blind). Tags name the slots that hold a line. Locks: signposts 1a-5a (forks/signposts.md Taken); merge-run-shape (b): full verify at every merge.

## V3

K1 · Unit
- A lane = a direct member of `framework:verify:core`, keyed per member; the cheap stage is never skipped (22-47 s, holds wiring checks, `verify-aliases.test.ts` reads `AKROGON_BASE`) (B; A,C,D: lane-level).
- The runner must start lanes itself by default, not only under `TAMDOMA_VERIFY_JOBS` (RVS:240) (B,C,D).
- Cost share (one log): emdash 49%, hooks:selftest 40% of summed test seconds (B). hooks:selftest reads nearly the whole repo: its inputs changed in 397 of 398 lands, so it never skips (B,C). Split it by area: open (B Q4, C Q2).
- Group members (rest-a..d, core-lane-*) bundle 28-34 scripts (B). Key per member, as listed after verify-collapse (A: per inner script; B,D: the surviving member).
- verify-collapse (other door, not started) puts every browser/server/build test in one serial group; one group means one key, so any area edit re-runs all heavy tests (C). Area-partitioned serial members keep V3's hit rate (C Q1).

K2 · Declared inputs and who keeps them true
- One tracked inputs file per lane list (A,B,C). Hand list alone does not prove completeness (D).
- Kept true by: a cheap-stage check that every local import reachable from a lane's test files lies inside its list (B,C; helpers `localImports`, `expandScriptFiles` exist, B); unmapped lane = never cached (C); lanes with repo-wide readers or network = never cached (B,C,D); the shadow ledger (A,B,C,D); audit runs after turn-on (B,C,D).
- `_shared` per used library, not whole (C: 34% of lands touch `_shared`, whole `_shared` invalidates ~45%); `package.json` dependency fields plus the lane's resolved script body, not the whole file (C: 89 edits in 30 days). A: whole `_shared`. B: whole `package.json`.
- Shared inputs in every key: bun.lock, bunfig.toml and its preload, tsconfig*, RVS, bun/node/Chrome versions, cache rule version (A,B,C,D); declared env allowlist (C,D); path membership, modes, symlinks (D).
- Enforced view: `bwrap` is installed; a probe with one emdash test could make the sandbox the keeper (B, Nx sandboxing doc). Chrome inside bwrap is the risk (B).
- Not listable: emdash `bun install` without a lockfile (registry state) (B) → age limit (B,C).
- Skip estimate over 398 lands (B): emdash 44-47%, satellite-network 55%, audits 60%, thin-build/sb-hero 48%, hooks:selftest 0%, none skip in 16% (root wiring). C: emdash skips on about 85% with per-library inputs.

K3 · Green record
- Outside the worktree and TMPDIR, both removed per run (A,B,C,D). `${XDG_CACHE_HOME:-~/.cache}/tamdoma-framework/verify-lanes/` (C) or `~/.local/state/tamdoma/verify-lanes/` (B). One file per key, atomic rename (B,C,D). Bounded, old records pruned (A,B,C,D).
- Write only on a lane's first-leg exit 0 inside a full `framework:verify` with clean declared paths; a rerun leg writes nothing (A,B,C,D).
- Writer trust: candidate code runs as the same user and could write a record; if that cannot be ruled out, stay log-only (D Q1). C: content-addressed keys allow candidate writes.

K4 · Shadow window
- One ledger line per lane per run: key, would-skip, first-leg exit, final exit, wall, CPU (A,B,C,D). Today nobody knows a lane's CPU (B).
- Miss = would-skip lane red that stays red after rerun; red then green is a flake, counted apart (B,C). D: a would-hit red before retry blocks promotion too.
- Turn-on per lane (B,D). Length: A 30 lands; C 25-30 lands, 3 days, 3 hits per lane; D 7 days and 30 hits per lane, planted edits always miss, net CPU gain positive; B: zero misses in n bounds the miss rate at 3/n (95%); emdash gets about 7 would-skips a day, 100 takes two weeks, 300 six; Shopify ran two months (99.94% recall), Meta gates at recall > 0.999. B: the operator picks the bound (Q1).

K5 · After turn-on
- Audit: every Nth would-skip runs anyway; red after rerun = miss, lane records deleted, lane back to log-only (B,C,D). Nothing runs on main after merge, so the audit interval bounds how long a false-list break stays (B Q2).
- Age limit on records (B,C).

K6 · How a skip shows to akrogon
- A neutral line `verify-lane <lane> cached key=<k> origin=<run>` printed before any lane output; matches none of akrogon's scan patterns (B,C,D). Never fake Bun passes or `not_run` (D).
- greenRun and rerun unaffected (A,B,C).
- Base compare: a stale record could make the base look green and blame the leaf. Removers: a red first leg deletes that lane's records, so the base pass runs it (B); or HEAD = AKROGON_BASE forces fresh (C,D).
- resolvedOnMain: with the red-deletes rule, a red key has no record (B).
- decideSlow: skip runs lower the rolling normal, so runs where emdash executes raise `merge-slow` notices (never blocking). Framework alone cannot fix it (B,C,D). Accept, or one akrogon seed (B Q3, C Q3).
- Escape: env off switch (A,C).

## V2

- The cost is not copy/install/convert: write-profile's 61 tests take 0.8 s each (B, measured; corrects B's plan check). The cost is about 36 heavy tests in 11 files (71% of emdash test seconds), each a build or server boot plus a crawl (B).
- Builds across files or lanes cannot be shared: per-port origin baked in, inputs differ, separate processes (B,C,D).
- Shareable: tests in one file with identical inputs that only read the result, via `beforeAll` (B: crawl-compare 4 `setupFilledProject()` calls; add-offer already does it). C: `createFixtureRoot` install per `emdash-kit/site` lock (274 s lane, 8 files) and pre-converted base snapshots in `$TMPDIR`. D: one producer with 2 or more consumers in one lane; private writable copies.
- Test helpers only, no shipped-kit hook (A,B,C,D).
- Measure after emdash-trim-area; change nothing if no material duplicate survives (A,B,C,D).
- Proof under 3a: paired lane runs in `systemd-run --user --scope --slice=akrogon.slice`, reading cpu.stat before exit; same first-run and final names and outcomes; planted defect still red; changed input rebuilds (A,B,C,D).

## Leaves proposed

- V3 ledger/shadow leaf (A,B,C,D), blocked by verify-lane-split and verify-collapse (A,B,C,D).
- V3 skip leaf, after the shadow verdict (A,B,C,D); the verdict is an operator wait (B) or a fixed rule (C,D).
- V2: one leaf, measure then share (A,B,D); C: two leaves (install cache, emdash prep cache).

## Where slots differ

1. `_shared` and `package.json` granularity: per library and dependency fields (C) vs whole (A,B).
2. Base-compare remover: red deletes records (B) vs HEAD = AKROGON_BASE detection (C,D).
3. Window bound: count chosen by the door (A,C,D) vs the operator (B).
4. Writer trust: stay log-only unless ruled out (D) vs content-addressed candidate writes (C).
5. Enforced view probe now (B) vs list plus checks (A,C).
6. Store path: XDG cache (C) vs state (B).
7. V2: one leaf (A,B,D) vs two (C); B's `beforeAll` sharing vs C's install and snapshot caches.
8. hooks:selftest split: in scope (C Q2) vs another door or later (B Q4).
