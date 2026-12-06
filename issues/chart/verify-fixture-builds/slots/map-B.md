# Map, slot B: verify-input-cache (V3) and verify-fixture-builds (V2)

Paths: `fw/` = /home/ivan/Work/infra/tamdoma/framework, `ak/` = /home/ivan/Work/infra/akrogon, `RVS` = fw/.claude/hooks/scripts/run-verify-stages.ts, `E/` = fw/.claude/skills/dev-build-emdash, `LOG` = fw/issues/open/lean-tests/kept-spines/walk-replay-fixture-trim/implementation/check-verify-1796503828136-2717368.log.
Tiers: [code] inspected source, [measured] my own count, [doc] primary documentation, [practitioner] named first-hand write-up, [LOW] grep only or inferred. Code facts came from two Haiku searches and outside sources from one web search. I re-read the lines marked ✓. Nothing was run or changed.

## 1. V3 forks

### K1 What is skipped: a lane or a script

- The runner sees lanes only when `TAMDOMA_VERIFY_JOBS` is set. Unset, each stage is one `bun run --parallel` child (RVS:240 ✓, :108 ✓) [code]. A skip needs the lane path to be the default.
- `framework:verify:core` has 15 direct members (fw/package.json:195). Four of them bundle 28 to 34 scripts each (`rest-a` to `rest-d`) [code].
- One log: 4,101 summed test-seconds. `test:emdash-conversion` 2,016 (49%), `hooks:selftest` 1,655 (40%), `audit-satellite-network:unit` 276 [measured, LOG].
- `hooks:selftest` reads nearly the whole repo: 224 of its files reference `.claude/skills/<skill>` and 54 walk a shared root [LOW]. Its inputs changed in 397 of 398 lands [measured]. At lane level it is never skipped.
- Pick: direct members of the core stage. The cheap stage is never skipped (22 s, holds the wiring checks, and `verify-aliases.test.ts:10,624` changes with `AKROGON_BASE`) [code].

### K2 Declared inputs and who keeps the list true

- Options: (a) folder lists per lane in one tracked file. (b) Static import closure. (c) Observed reads. (d) An enforced view where the lane sees only declared paths.
- (b) alone misses too much: emdash tests start scripts by path and hooks tests read skills by path [code, LOW count].
- (c) is what Stripe does: "we record what it did touch" via an `LD_PRELOAD` open hook (stripe.dev/blog/selective-test-execution-at-stripe-fast-ci-for-a-50m-line-ruby-monorepo) [practitioner]. Whether it works under bun is unknown.
- (d): `bwrap` is installed (`/usr/sbin/bwrap`) and Landlock is in the kernel LSM list [measured]. Nx ships this as Strict and Warning modes (nx.dev/docs/kb/sandboxing) [doc]. Chrome inside bwrap is the open risk. Playwright's own sandbox defaults to off [doc].
- Pick: (a), kept true by three things.
  1. A check in the cheap stage: every local import reachable from a lane's test files lies inside that lane's list. Helpers exist (`localImports` at fw/.claude/hooks/tests/scratch-root-inventory.test.ts:83 ✓, `expandScriptFiles` at verify-aliases.test.ts:268) [code].
  2. Audit runs for reads that are not imports (K5).
  3. One charting probe: a single emdash test file under `bwrap` with only its declared paths. If Chrome and wrangler run, (d) becomes the main keeper, because it fails the leaf that adds the read.
- Every lane also takes these inputs: `package.json`, `bun.lock`, `bunfig.toml` and its preload (`.claude/hooks/tests/harness/spec-sandbox-preload.ts`, bunfig.toml:2 ✓), `tsconfig*`, RVS, the lane's own script bodies, and the bun, node and Chrome versions [code].
- A lane holding a repo-wide reader takes "all tracked files" and never skips: `test:render-satellite` (text-gate.test.ts:54), `test:recording-replay`, `test:meta-content-coverage:unit`, `test:section-root-band`, `test:canonical-section-coherence` [LOW].
- Input no list can hold: emdash tests run `bun install` with no lockfile (E/scripts/write-profile.ts:689 ✓, exact top-level versions only) [code]. Registry state is an input. K3's age limit bounds it.
- Skip estimate with coarse lists over 398 merged lands since 11-14 [measured]:

| Lane | Skipped |
|---|---|
| `test:emdash-conversion` | 44 to 47% (61% if `_shared` were not an input) |
| `test:satellite-network` | 55% |
| `test:audit-satellite-network:*` | 60% |
| `test:thin-build`, `test:sb-hero-first-paint` | 48% |
| `hooks:selftest` | 0% |
| Any lane, root wiring changed | none skip in 16% of lands |

### K3 Where the green record lives and its key

- The worktree and `TMPDIR` are removed after every run (ak/src/verify.ts:1045-1047, ak/src/run-check.ts:418 ✓, :586 ✓) [code]. A tracked file would change the tree. `verify-runs.jsonl` is akrogon's (signpost 4a).
- Pick: one file per key under `~/.local/state/tamdoma/verify-lanes/<lane>/<key>.json`, written by rename, so no lock.
- Key: lane name, script bodies, the git object id of each declared path at HEAD, the shared inputs above, tool versions, format version. Declared paths not clean in git means no skip and no record.
- Write only when the lane's first leg exits 0 inside a full `framework:verify`. A rerun is a `-t` filtered subset (fw/.claude/hooks/scripts/rerun-named-failures.ts:107) and writes nothing [code]. Bazel's default is the same: rerun when "the test failed" (bazel.build/docs/user-manual) [doc].
- A record has an age limit, so host drift is sampled. The number needs the operator (Q5).

### K4 How the log-only window is judged, and how long

- One ledger line per lane per run: key, would-skip, first-leg exit, final exit, wall, CPU from the child's rusage. The CPU column is new: today one cgroup holds the whole run, so nobody knows a lane's CPU.
- A miss is a would-skip lane that is red and stays red on the rerun step. Red then green on rerun is a flake and is counted apart. Shopify and Meta both drop flakes from the miss count [practitioner].
- Turn-on is per lane. Each miss names the missing input, the list is fixed, and that lane's count restarts.
- Length, outside standards:
  - Shopify ran the selector beside the full suite for two months: 5 missed failures in 8,360 commits, "99.94% recall" (shopify.engineering/spark-joy-by-running-fewer-tests) [practitioner].
  - Meta gates on "ChangeRecall(s*) > 0.999" and rechecks weekly (arxiv.org/pdf/1810.05286) [practitioner].
  - Zero misses in n would-skips bounds the miss rate at 3/n with 95% confidence. Emdash gets about 7 would-skips a day, so 100 takes two weeks (3%) and 300 takes six (1%) [measured rate].
- The door cannot pick that number (Q1).

### K5 What keeps it true after turn-on

- Meta: "Once every few hours, all tests are exercised on the most recent version of master" [practitioner]. Shopify runs the full suite on every deploy, and Google TAP runs affected tests after submit (abseil.io/resources/swe-book/html/ch23.html) [practitioner].
- Nothing runs on framework main after a merge, and the nightly was dropped with 1d. The only place left is inside the merge run.
- Pick: audit runs. Every Nth would-skip of a lane runs anyway. Red after rerun is a miss: loud line, that lane's records deleted, lane back to log-only.
- The guarantee, stated exactly: with a true list nothing changes. With a false list a break lands and stays on main until that lane next runs for real. The audit interval is the bound (Q2).

### K6 How a skip shows to akrogon

- **Log.** One line per skipped lane in the runner's existing token style (`verify-lane <lane> ...`, RVS:213-216), printed before any lane starts. A sample skip line matches none of akrogon's scan patterns (ak/src/flaky.ts:55,61,106). It must come first, because any ordinary line cancels a pending timeout match in its chain (flaky.ts:119-125) [code].
- **Receipt reuse.** Unaffected: `greenRun` matches tree and command strings only (ak/src/verify.ts:263-270) [code].
- **Rerun.** Unaffected: names come only from lanes that ran.
- **Slow merge.** `decideSlow` takes the median of the last 20 merge runs, the stored normal only goes down, and it flags `ms > 1.5 * normal && ms - normal >= 120000` (ak/src/verify.ts:592-605 ✓) [code]. After turn-on the normal falls to the skip-run length, so each run where emdash runs gets a `merge-slow` notice. It never blocks. Framework alone cannot fix it (Q3).
- **Base compare.** The base pass runs the same command in a fresh worktree with no flag that tells it apart [code]. If a head lane is red and the base pass skips that lane from a stale record, the base looks green and the leaf is blamed (`knownRedReceipt`, ak/src/verify.ts:329-331). Remover: a red first leg deletes that lane's records before exit, so the base pass runs the lane for real. No akrogon signal is needed.
- **Main-red.** `resolvedOnMain` clears on any later exit 0 (ak/src/verify.ts:396 ✓) [code]. With the remover above, a record for a red key can only exist if the lane was green on the same inputs before, which is a flake. Same as today.
- **Suite report.** `tests_run`, `scripts`, `test_files` drop on skip runs (ak/src/timing-report.ts:610-615). Report only.

### Where practitioners agree, and what flips them

- Agree: cache only steps whose inputs are fully known. Canva: steps "Can't be cached because we don't have a full definition of their inputs" (canva.dev/blog/engineering/faster-ci-builds-at-canva) [practitioner]. Cache passes only. Keep a later full run.
- Agree on the failure: "Missing task inputs can cause incorrect cache hits", and wrong results "are stored permanently... re-running with clean won't help" (docs.gradle.org build_cache.html, common_caching_problems.html) [doc].
- Flips to "do not cache": tests that reach a service or network (Bazel `external` tag, Gradle java_testing) [doc]. Untracked environment: "Gradle does not track changes in environment variables" [doc]. Tools outside the workspace: "Bazel currently does not track tools outside a workspace" (bazel.build/remote/caching) [doc].
- No source gives a wrong-hit post-mortem. I found none for Bazel or Gradle.

## 2. V2

- **Copy, install and convert are not the cost.** `write-profile.test.ts` runs 61 tests in 46 s, 0.8 s each, and each one copies a fixture, converts it and runs `bun install` [measured, LOG]. This corrects my plan-check F10.
- **The cost is 36 tests.** Eleven files with 20 s or more per test sum to 1,436 of 2,016 test-seconds (71%): crawl-compare 279 s (12 tests), static-parity 266 (4), import 222 (7), fill-local 201 (4), spine 125 (2), add-offer-sitemap 81 (1), route-fidelity 81 (2), export 72 (1), simple-banner 47, removal-persistence 31, json-ld-route-map 31 [measured, LOG]. Each is a build or dev-server boot plus a crawl.
- **Sharing inside a file already works here.** `add-offer.test.ts` builds one hub per describe in `beforeAll` (:378, :516) and costs 4.8 s per test over 28 tests. `crawl-compare.test.ts` costs 23 s per test [measured].
- **Shareable without stale reuse:** tests in one file with identical convert inputs that only read the result. Candidates: four `setupFilledProject()` calls in crawl-compare (:101, :252, :399, :463) [LOW]. A test that changes the project keeps its own copy.
- **Not shareable:** builds across files or lanes. The port is baked into the output (`local-dev.ts:301,320` ✓), helpers convert with different inputs, and files run in separate processes. A cross-process cache needs a key and a lock for a saving nobody has measured.
- **No hook in kit code** (the question from plan item 5). `startProductionEmDash` ships to client sites, and `beforeAll` sharing needs no hook.
- **If a cache dir is ever needed:** `$TMPDIR`. Akrogon creates it per run and removes it (ak/src/run-check.ts:418, :586), so it is per-run with no cleanup code.
- **Worth it after V3 and the trims?** One leaf at most. V3 skips the emdash lane on about 45% of lands. `emdash-trim-area` owns these files and may remove the duplicates first. What stays true: when the emdash lane runs, its 671 s is the suite's wall time (LOG, `--parallel=4`), so it is the only V2 target that moves a land.

## 3. Pitfalls and what removes each

- **R1 The list rots.** The import check in cheap, audit runs, and the enforced view if the probe passes.
- **R2 A stale record blames an innocent leaf at base compare.** A red lane deletes its records.
- **R3 Host drift (Chrome update, registry).** Tool versions in the key, age limit on records.
- **R4 A flaky lane recorded green.** First-leg green only. The ledger shows flakes per lane.
- **R5 Slow-merge notices on every emdash run.** Not removable in framework (Q3).
- **R6 The lane list is rewritten under V3.** V3 leaves wait for `verify-lane-split` and `verify-collapse`.
- **R7 A repo-wide reader is added to a skippable lane.** Not an import, so only audits or the enforced view catch it.
- **R8 Records pile up.** Delete records past the age limit on each write.
- **R9 The ceiling is misread.** `hooks:selftest` is 40% of test time and never skips. V3 at lane level cannot cut most of the load (Q4).
- **R10 Shared builds hide a test's own change (V2).** Sharing only inside a file, only for read-only tests, with a planted-defect case.

## 4. Leaves

1. **v3-lane-ledger** (log only). The runner starts lanes itself by default at the same concurrency, computes each lane's key from the tracked inputs file, writes records, and prints one ledger line per lane. It skips nothing. Blocked by `verify-lane-split` and `verify-collapse`: both rewrite RVS and the lane lists, and `verify-aliases.test.ts:1049,1248` pins the wrapper. Done when:
   - a real land's log holds one ledger line per core lane with key, would-skip, exits, wall and CPU;
   - changing one declared file changes that lane's key and no other lane's;
   - a planted import outside a lane's list fails the cheap check;
   - paired runs of the changed stage path (3 before, 3 after, interleaved, `systemd-run --user --scope --slice=akrogon.slice`) show the same first-run names and outcomes, and CPU-seconds within the limit fixed in the leaf.
2. **v3-lane-skip**. Skip on a record, audit every Nth would-skip, delete a lane's records on a red first leg. Blocked by v3-lane-ledger. It also waits for the shadow verdict per lane, which is an operator wait, not a leaf. Done when:
   - a lane with a record and an unchanged key prints its skip line before any lane output and does not start;
   - a planted defect in a declared file makes the lane run and go red;
   - after a red lane, the next run of that lane runs for real;
   - the saving is read from the ledger on real lands, with no extra full verify.
3. **v2-emdash-shared-setup**. Blocked by `emdash-trim-area`. Measure first: tests per file with identical convert inputs, and their seconds. If fewer than two tests share inputs in a file, or the projected saving is under the minimum fixed in the leaf, report and change nothing. Otherwise share by `beforeAll` inside the file. Done when:
   - paired lane runs under 3a show the same first-run and final names and outcomes;
   - the median CPU-seconds saving meets the fixed minimum;
   - a test that changes its project still gets its own build, shown by a planted defect turning it red.

The `bwrap` probe is a charting probe, not a leaf.

## 5. Questions the brief does not ask

- **Q1** What miss bound turns a lane on: how many clean would-skips per lane? At 100 it is two weeks for emdash, at 300 six weeks.
- **Q2** After turn-on, a break behind a false list stays on main until the lane next runs for real. Does the operator accept that, and at what audit interval?
- **Q3** Skips will raise `merge-slow` notices about half the time. Accept the noise, or allow one akrogon seed outside "framework only"?
- **Q4** `hooks:selftest` cannot skip as one lane. Is splitting it by area part of `verify-lane-split` in the other door, a later chart, or out?
- **Q5** How old may a green record be before the lane must run again?
- **Q6** V1's cap and V3's skip both lower the stall share. Does the V1 trial window end before v3-lane-skip turns on?

## Most important

- V3 at lane level can skip the emdash lane on about 45% of lands and never skips `hooks:selftest`. The ledger leaf gives the first per-lane CPU numbers, and those decide how far V3 and V2 are worth taking.
- V3 changes the guarantee only where the input list is false. R2's remover and the audit interval are what bound that, and Q2 needs the operator.
- V2 is a small restructure of a few emdash test files, not a build cache.
