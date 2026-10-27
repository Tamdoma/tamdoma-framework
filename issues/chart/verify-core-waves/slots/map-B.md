# Slot B independent map

Read-only investigation on 2026-10-26, against framework HEAD `8d9d17959`. No implementation, test-suite runs, scratch fixtures, or other seats' maps. Only this return file was written. Measurements below came from local code and read-only subprocesses, not model estimates unless explicitly labelled.

## Ranked top three

| Rank | Code | Change | Gain and denominator | Confidence |
|---|---|---|---|---|
| 1 | I1 | Stop copying hook tests into effort-guard smoke consumers. | Measured 52% fewer source bytes and 41% fewer file copies per consumer. Estimated 20–40% less time in the two affected test files, requiring a timed proof. | Strong waste evidence. Wall-time gain unproved. |
| 2 | I2 | Stop skill discovery descending below an installed skill. | Measured 31% less elapsed time in a matched fresh lookup subprocess. Warm registry construction fell about 83%. Saves about 25 ms per fresh lookup process. | Measured, but conditional on nested skill installation being unsupported. |
| 3 | I3 | Move the slot-name predicate from state tracking into the skill registry. | Matched import probes fell 23–37%. Estimated 30–40% less startup time for the Read post-hook and Bash pre-hook, about 5–7 ms each. | Dependency cause measured. Final hook gain needs a real edited-tree benchmark. |

None establishes a 20% improvement to an entire leaf or full merge verify. I1 has the strongest chance of a useful absolute saving. I2 and I3 are small recurring latency savings, mainly in Claude's framework runtime and hook tests. Current configured issue seats are Pi and Codex, so do not assume Claude hook improvements speed their ordinary tool calls.

## I1: remove test-tree copies from live-smoke consumers

**Change and files.** In `.claude/workflow/scripts/run-effort-guard-live.ts`, `buildScratch` copies all of `.claude` and `integrations` for each of four smoke cases. Exclude exactly `.claude/hooks/tests` from that copy. Keep the runtime hooks, skills, workflow, integration code, generated workers, handoffs, receipts, reconciliation, and cleanup paths.

This is one bounded copy filter, not a new fixture builder, cache, shared writable tree, or test-only execution mode. The existing owned-root, caller-root, and exported-receipt tests already check the important outcomes.

**Measured baseline and sources.** On 2026-10-26, a Python `os.walk`/`Path.stat` inventory found:

| Copied source | Regular files | Directories | Bytes |
|---|---:|---:|---:|
| `.claude` | 17,289 | 7,704 | 283,482,623 |
| `integrations` | 174 | 32 | 2,479,294 |
| Included in the above: `.claude/hooks/tests` | 7,110 | 2,760 | 148,587,215 |

The excluded subtree is 51.96% of copied regular-file bytes, 40.71% of files, and 35.68% of directories. These are source-tree counts, not a measured filesystem write trace.

`RUNS` contains four cases. `.claude/hooks/tests/driver-failure-mode.test.ts` invokes the runner twice, and `.claude/hooks/tests/effort-guard-export.test.ts` invokes it once. Thus one full hook suite prepares 12 such consumers. The proposed exclusion removes approximately **1,783,046,580 source bytes and 85,320 file copies per suite**, plus subsequent deletion work.

`.claude/hooks/selftest-timings.json`, filesystem mtime 2026-10-25 02:13:27 host time, records:

- `driver-failure-mode.test.ts`: 38.030 s, the slowest file in the timing snapshot.
- `effort-guard-export.test.ts`: 12.845 s.

Those are whole-file timings. The first includes three unrelated recorder/trace tests, so its entire 38 seconds cannot be attributed to this copy. The snapshot has 303 files and 383.404 seconds of summed file durations. Summed file time is not parallel suite wall time.

**Expected gain.** The copy-work reduction is measured. A **20–40% reduction in the affected test-file times is an estimate**, not an observed result. Roughly 10–20 seconds off their combined 50.875 seconds of file time would meet that estimate. The full suite and merge verify may improve less, depending on their critical paths and host contention. Do not promise 20% off merge verify.

**Risk and its removal.** A copied consumer might actually need a file under hook tests, or an operator might depend on that directory in a retained debug consumer. Runtime hook import searches found no dependency on the test subtree. Keep this exclusion narrow and prove all four receipt cases, the caller-owned retained state, and exported receipts with the existing tests. If retained smoke consumers are intended to be full test-capable framework checkouts, reject this candidate instead of building a second copying policy.

**Acceptance proof after selection.** Run both affected files on base and head under the same pinned Bun, with identical assertions and exit statuses. Compare repeated elapsed times, then run the configured hook suite to check isolation and timing. Require the whole-file gain, rather than accepting byte-count savings as a speed claim.

**Evidence tier:** better-than-training: current implementation, three concrete caller sites, checked-in timing data, and measured tree inventory.

## I2: avoid walking inside each discovered skill

**Change and file.** In `.claude/hooks/infrastructure/skill-registry.ts`, `findSkillFiles` currently adds a discovered `SKILL.md` and then recursively visits all of that skill's scripts, tests, kits, assets, and fixtures. Continuing to the next sibling immediately after `files.push(skillFile)` avoids that traversal. Keep discovery through grouping directories and the existing handling of directory symlinks.

**Important condition:** this intentionally stops discovering a second skill nested *inside* another installed skill. I found no such registered skill in the current tree, but the current algorithm supports it. Therefore this is not an unconditional behavior-preserving recommendation. It needs Q1 answered first.

**Measured baseline and sources.** On 2026-10-26:

- A read-only tree walk counted 4,545 directories under `.claude/skills`. Most are implementation and fixture directories. `dev-build-astro` alone contains 1,257, `dev-render-satellite` 644, and `dev-cf-workers-deploy` 438.
- The existing registry returned 94 skills. The proposed in-memory variant returned the **same complete registry**, including array order, aliases, and maps, after removing only the variable `lastUpdated` field from comparison.
- A 21-iteration warm probe measured median finder time **24.455 → 1.595 ms**, and full registry construction **29.943 → 5.172 ms**. These are warm in-process measurements.
- A separate randomized 21-per-variant fresh-process probe called `getSkillByName('dev-build-astro')`. Native elapsed median was 77.337 ms. With the same Bun source-loader instrumentation on both variants, elapsed medians were **81.168 → 55.740 ms**, a **31.3%** reduction. Lookup results were equal. Lookup-only medians inside those processes were 66.856 → 42.034 ms.

Probe command shape: Python `subprocess.run(['bun', '-e', source], cwd='/tmp', ...)`, with `CLAUDE_PROJECT_DIR` set to the repo and `BUN_RUNTIME_TRANSPILER_CACHE_PATH=0`. A `Bun.plugin` loader returned the original `skill-registry.ts` source for the control, or the same source with `files.push(skillFile);` replaced by `files.push(skillFile); continue;`. No source file or fixture was written.

The different warm and fresh-process ratios matter. Do not advertise the 83% warm registry reduction as an 83% faster Skill dispatch. Imports and cold YAML parsing remain.

**Expected gain.** Roughly **25 ms per fresh registry lookup process** on this checkout, with a measured 31% subprocess reduction in the controlled comparison. Skill preflight and normalization call the registry, so this is recurring dispatch work. It is not incurred by every Read or Bash call. I did not measure end-to-end Skill launch time, full hook-suite time, or leaf savings.

**Risk and its removal.** Nested installed skills would disappear, despite the current tree remaining equal. Q1 must establish that these are outside the supported layout. Then retain duplicate-name precedence, aliases, symlinked top-level skills used by linked fixtures, cache invalidation, and exact registry equality. Existing registry tests already cover several of these. Do not replace the walk with a persistent generated index or cross-process cache.

**Evidence tier:** better-than-training: current traversal, measured full-registry equivalence on this checkout, and controlled in-memory performance probes. Whether nested installation is supported needs operator or authoritative repository evidence.

## I3: remove state-tracking imports from lease-only hooks

**Change and files.** Move `SLOT_SKILL_PATTERN` and `isSlotSkillName` from `.claude/hooks/infrastructure/hook-state-tracking.ts` to `.claude/hooks/infrastructure/skill-registry.ts`. Re-export them from tracking to preserve its public surface. Update `.claude/hooks/infrastructure/session-lease.ts` to import the predicate alongside its existing registry import.

`session-lease.ts` currently imports state tracking solely for this name predicate. That brings handoff, state, residue-triage, and baseline dependencies into processes that only refresh a lease. Relocating the existing predicate removes that dependency edge without duplicating the regex or creating a separate lease implementation.

**Measured baseline and sources.** On 2026-10-26:

- Seven native import probes gave median logger startup 6.15 ms, lease-module startup 12.10 ms, and tracking-module startup 12.18 ms.
- Twenty-one direct subprocess runs from `/tmp`, using valid tool payloads without a session ID, measured **16.370 ms** for `posttool/posttool-read.ts` and **16.340 ms** for `pretool/pretool-bash-lease.ts`. No lease or hook state was mutated. These are minimal hook paths, not measurements with active dispatch state.
- Randomized 30-per-variant import probes used an identity Bun loader versus an in-memory replacement of the tracking import with the exact existing predicate. All other lease code, including `isLeaseScoped`, remained. Matched medians were **17.936 → 11.283 ms** for post-read imports, and **21.394 → 16.514 ms** for pre-Bash imports, reductions of **37.1% and 22.8%**.

The loader adds overhead. Its absolute timings must not be presented as native hook timings. The matched delta, approximately 5–7 ms, supports an estimated native improvement of roughly **30–40%** on the measured 16 ms minimal hook paths. A final edited-tree benchmark must confirm that estimate.

**Expected gain.** About 5–7 ms for each matching lease-only hook invocation, or about 5–7 seconds per 1,000 matching events. That count is illustrative, not a measured workload. `.claude/settings.json` registers the Read post-hook and Bash pre-hook specifically. This is not a hook on every possible tool. Pre-read and lifecycle post-hooks already import state tracking for actual work, so this relocation will not remove that dependency from them.

**Risk and its removal.** Preserve the same predicate, exports, admission decisions, refresh throttling, ownership checks, and locking. Existing `slot-dispatch.test.ts` and `session-lease-replay.test.ts` cover those interfaces. Check the import graph remains acyclic and benchmark native hooks on the edited tree. Do not remove either lease refresh hook, weaken ownership checks, or duplicate the predicate locally as the probe did.

**Evidence tier:** better-than-training: import graph, minimal native hook measurements, and controlled dependency-removal probes. Native production-path gain remains an estimate.

## Other surfaces checked and rejected candidates

| Code | Candidate or finding | Why it is not a new recommendation |
|---|---|---|
| R1 | Repeat the cheap parallelization or playback wait work. | Both are already landed at the inspected HEAD. Existing chart locks apply. |
| R2 | Collapse verify stages, reuse same-tree results, rebalance parallel test lanes, or replace the network-idle wait. | Previously rejected or below threshold. I found no new evidence overturning those decisions. |
| R3 | Remove repeated review/repair rounds. | In `issues/timings.jsonl`, 101 distinct slugs reached `merged` since Oct 20. Their lifetime medians include two `check.review` visits, one `check.fix`, and one `check.repair`. Those counts identify work, but removing phases changes the review process. I found no small equivalent replacement with a measured gain. |
| R4 | Optimize worktree dependency setup. | Since Oct 20, the timing ledger has 480 setup completions at median 2.16 s, versus 264 verify completions at median 313.35 s. Setup is not a plausible 20% leaf saving on this evidence. |
| R5 | Claim token/model cost savings. | `issues/token-ledger.yaml` contains only seven targets, completed Aug 11–24. It is not a baseline for current model settings. `akrogon config` reports A as Pi/swe-2-max/high and B as Codex/gpt-6.1-sol/high. No current dollar-saving claim is defensible. |
| R6 | Re-propose merge bounce/flake work. | `akrogon flaky` still lists historical cases, including the already-addressed playback pause. All 13 merge-attempt records starting after Oct 24 22:00 ended merged. That does not mean every internal verify run was green. No new dominant repeat cause was established here. |
| R7 | Cache the injected context across its ten page commands. | The ten-line delivery contract is explicit. A disk cache adds invalidation and concurrent-dispatch state. Replacing it with one command changes delivery behavior. Neither meets the requested small, equivalent change. |
| R8 | Combine `checkFit` and `paginate` to avoid their repeated page walk. | Code confirms duplicate work, but it is a handful of string cuts on a bounded context. No evidence that it saves 20% of an injection command. Too small to promote. |
| R9 | Remove recursive `existsSync` checks while retaining nested skill discovery. | Tested in memory: finder 20.336 → 17.823 ms, registry 23.437 → 21.815 ms. Registry results matched, but the gain is below 20%. This is the behavior-preserving alternative to I2, and it misses the target. |
| R10 | Replace discovery with `Bun.Glob`. | A read-only probe found the same 94 files but returned a different order. Duplicate-name precedence and symlink/error behavior would need additional machinery. It is less attractive than the existing walk under the no-debt constraint. |
| R11 | Speed up `git status --porcelain --ignored` in tests. | Seven read-only probes measured 114.16 ms, versus 86.01 ms without ignored entries. Dropping `--ignored` removes the residue coverage being tested. The saving is also too small relative to the affected files. |

Sources for the lifecycle findings were read-only `akrogon config`, `akrogon flaky`, and Python JSONL/YAML-text aggregation on 2026-10-26. Historic cohort timings include host contention and different prior suite versions. They are screening evidence, not a controlled current benchmark.

## Operator question and recommendation

**Q1:** Is installing a framework skill inside another installed skill a supported behavior? The current registry discovers it. Current skills and the documented skill/subroutine layout do not use it. If it is supported, reject I2 as proposed.

Choose **I1 for a timed proof first**. It removes the most unnecessary work without changing hook decisions or the lifecycle. Keep I3 as an independent small candidate. Hold I2 until Q1 is settled. No implementation or autopilot work has started.
