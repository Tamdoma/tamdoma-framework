# Map A (blind), V3 verify-input-cache and V2 verify-fixture-builds

Facts (better-than-training, read 2026-12-05 through one Haiku search, key lines spot-read):
- `framework:verify` = root-state guard -> run-verify-stages -> `framework:verify:cheap` (about 25 scripts in parallel) then `framework:verify:core` (15 entries in parallel: hooks:selftest, core-lane-a/b/c, two satellite-network audits, rest-a..d, playback-probe, meta-content-coverage, sb-hero-first-paint, emdash-conversion, thin-build). package.json:194-202.
- run-verify-stages.ts expands lanes only under TAMDOMA_VERIFY_JOBS; otherwise a stage is one child `bun run --parallel`. It prints only `verify-lane <name> exit_code=N` after the stage. It writes no per-lane record. Lane expansion is one level: core-lane-* and rest-* are groups of many test scripts.
- akrogon reuses a green receipt only for the same whole tree and command set (verify.ts greenRun). Base compare after a red head runs the same command on the merge base. resolvedOnMain clears a red when a green run of the same command lands on main.
- `framework:rerun` reruns by test name through `AKROGON_RERUN_NAMES` (rerun-named-failures.ts), mapping a title to scripts by substring.
- 249 test files import `_shared`. No existing per-lane cache or affected mechanism.

## V3 forks

V3-1 · Cache unit. (a) The script entries `framework:verify` already names (cheap scripts plus the 15 core entries, and the scripts inside group lanes), keyed per script. (b) Per test file. Pick a: the package.json script is already the unit the rerun maps to, and the operator's "lane" is that unit. Per-file needs a bun-level hook, more parts. Group lanes (rest-a..d, core-lane-*) must be keyed per inner script, or one change re-runs the whole group.
V3-2 · Declared inputs: who keeps the list true. (a) Default inputs = the script's test paths' folder, all of `.claude/**/_shared/`, root wiring (package.json, bun.lock, bunfig.toml, tsconfig*, run-verify-stages.ts, the guard scripts), and the Bun version; a script may add paths in one manifest. (b) Derived per run from Bun's module graph (imports only, misses fs reads of fixtures). (c) Hand-written list per script. Pick a, with the shadow window as the proof the defaults hold. Practitioners: Turborepo defaults to all files in the package, adds `inputs` to narrow (turborepo.com docs, task inputs); Bazel requires every input declared and sandboxes to enforce (bazel.build hermeticity); Nx: `namedInputs` defaults to the whole project. They agree: broad defaults first, narrow only with a proof. A missing input is the one way a cache lies.
V3-3 · Green record. Key = hash of (script command, Bun version, the git tree hashes of every input path at the tested commit). A record says "script S passed with key K". Where: a host store outside any worktree (verify worktrees are temporary), written only by a full green run of that script at merge scope. Open: whether records from leaf-scope runs count (a leaf's tree is not main's). Pick: only merge-scope green, so a record always means "passed on a candidate that then landed or was checked by the land run".
V3-4 · Shadow window (signpost 2a). Every land runs the full suite and also computes per script "would skip". A miss = a script that would have been skipped but failed in this run. A flaky failure also shows as a miss, so a miss is judged by its failing names against the rerun leg. Switch-on rule fixed before the window: N consecutive land runs with zero misses after reruns, N chosen in the fork (A: 30 lands, about 3 days at 10 a day), plus the observed hit rate printed so the saving is known before switching on.
V3-5 · Skip visibility. A skipped script prints `verify-lane <name> cached <key> from <run>` and counts as exit 0. Akrogon sees the same command and exit, so greenRun, base compare and resolvedOnMain keep working; the base compare uses the cache too. Rerun: a skipped script has no failures, so nothing to rerun. Slow-merge timing (decideSlow) sees shorter runs: the baseline drifts down, which only marks later full runs as slow. Open: whether decideSlow needs the cache share.
V3-6 · Escape hatch. An env (`TAMDOMA_VERIFY_CACHE=off`) runs everything; root-wiring changes skip nothing. Main is never left with a stale green: every record is keyed by inputs, so a changed input always re-runs.
Pitfalls: undeclared reads (fixtures in another skill, env, network, time) make a cache lie; removed by broad defaults plus the shadow window. Store growth; removed by keeping only the last record per script. Concurrency: two lands never run at once (per-repo land hold), but leaf-scope runs do; they only read.
Hit rate risk: `_shared` is in every default, and about 30% of merged lands touch `_shared` (B: 118 of 398). On those, scripts importing `_shared` re-run. The shadow window measures the real saving before switch-on.

## V2

V2-1 · B's finding stands: the emdash tests do not build one untouched site many times. They copy a fixture, run `bun install --backend=copyfile`, convert, then build with a port-specific origin. The shared unit is the installed `node_modules` per lockfile, and maybe the converted base per convert inputs. Builds themselves differ per test.
V2-2 · Value after V3 and the trims: emdash-trim-area cuts the emdash lane; V3 skips the emdash lane when nothing under dev-build-emdash, dev-build-astro kit, `_shared` or root wiring changed. V2 pays only on runs where the emdash lane runs. Pick: V2 leaf's first step measures after the trims (time per phase, count of identical installs and converts) and the leaf changes nothing if shared setup is under a set share of the lane, the share fixed in its fork.
V2-3 · Where: test helpers only (signpost 4a). A shared install via one read-only `node_modules` linked into each copy (two helpers already do this: offer-hub-publish.ts symlink, gate-script-execution.ts hardlink). Mutable state stays per test.

## Split

- L1 `verify-lane-records` (framework): run-verify-stages writes one per-script result line (name, exit, duration, key) to the run's log, and computes keys from declared inputs with defaults. Shadow only: skips nothing, prints "would skip". Blocked by verify-lane-split and verify-collapse (both rewrite the lane lists and the runner).
- L2 `verify-lane-skip` (framework): skip on a matching green record, behind the switch-on rule. Blocked by L1 and by the shadow window result, which is a recorded step, not a leaf.
- L3 `emdash-shared-install` (framework, V2): measure after the trims, then share the install. Blocked by emdash-trim-area, site-build-trim-area, verify-lane-split.

## Questions the brief does not ask

- Who reads the shadow log over 30 lands: a small reader script in L1's own done-criteria, or the watch.
- Does a merge-scope green record from a land that then fails to push (conflict) count? A: yes, the tree passed.
