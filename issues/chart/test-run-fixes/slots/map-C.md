# Territory Map: test-run-fixes (Slot C)

Destination repo: `framework` (`/home/ivan/Work/infra/tamdoma/framework`). Related registered repo inspected: `akrogon` (`/home/ivan/Work/infra/akrogon`).
Carried locks (`forks/signposts.md` `## Taken`, `## Needs`): fix where wrong state is created / no new script gate unless checking text with one right answer (3a); synthetic fixtures and recordings only, no fresh live runs or paid calls (4a); one leaf per independently checkable outcome (5a); no consumer-repo edits (6a).

---

## 1. Seed #723 — Bare dot-path `bun test` arguments

### Grounded state of the live surfaces

- **Framework code and docs are already clean.** Closed leaf `issues/closed/bun-test-path-args/bun-test-path-args/` (`brief.md`, `design.md`, `implementation/report.md`) already landed:
  - `.claude/hooks/tests/verify-aliases.test.ts` (`expandScriptFiles`): throws `Bare dot-path bun test arg in <name>: refusing to expand <arg> silently` whenever a `package.json` script passes a `bun test` argument starting with `.` and not `./`.
  - All live `.claude/` instruction lines (4 `Run:` headers and 2 non-recording fixture READMEs) were updated to `./`.
  - Current grep of `.claude/` confirms zero non-recording bare `bun test .<dir>/...` matches remain (only the 5 committed recording artifacts explicitly exempted by `bun-test-path-args/design.md`). `issues/open/`, `CLAUDE.md`, and `docs/reference-index.md` have zero matches.
- **Origin of the 2026-11-19 incident is in the `akrogon` lifecycle layer, not `framework`.**
  - `issues/closed/mockup-content-evidence/mockup-content-closes/plan.md` never mentions `blueprint-phase-split.test.ts`.
  - Slot A (running `implement-issue`, symlinked from `/home/ivan/Work/infra/akrogon/skills/implement-issue/`) wrote `issues/closed/mockup-content-evidence/mockup-content-closes/implementation/brief-3.md` section `## 7. Commands`:
    `akrogon run-check --name u3-blueprint-split -- bun test .claude/hooks/tests/blueprint-phase-split.test.ts`.
  - The worker ran it through `/home/ivan/Work/infra/akrogon/src/run-check.ts` (`runCheck`), which currently refuses forbidden env vars / global bunfigs (`refuse`) and exact `merge_checks` commands, but does not inspect `bun test` positional arguments.
- **Observed Bun 1.4.4 behavior (verified live on this host):**
  - Standalone bare dot-path (`bun test .claude/hooks/tests/blueprint-phase-split.test.ts`): **exits 1** loudly with Bun's own hint (`note: To treat the ".claude/hooks/tests/blueprint-phase-split.test.ts" filter as a path, run "bun test ./.claude/hooks/tests/blueprint-phase-split.test.ts"`).
  - **Silent-green hazard still exists in Bun 1.4.4** when a bare dot-path is combined with a bare non-dot path: `bun test .claude/hooks/tests/blueprint-phase-split.test.ts integrations/tests/lens-verify-closures.test.ts` **exits 0** while running only `integrations/tests/lens-verify-closures.test.ts` (14 tests across 1 file) and silently skipping `.claude/hooks/tests/blueprint-phase-split.test.ts`. (By contrast, pairing the bare dot-path with `./integrations/tests/lens-verify-closures.test.ts` ran both files, 22 tests across 2 files — confirming Bun's path-vs-filter heuristic is non-obvious and brittle.)

### Where the fix belongs

**Nothing remains to change in `framework` product or test code.** The fix belongs in **`akrogon`** (`/home/ivan/Work/infra/akrogon/src/run-check.ts`, `runCheck`), outside this chart's `framework` destination — or nowhere if the operator decides the remaining mixed-arg risk does not warrant cross-repo work.

Why `akrogon` (`runCheck`) and not `framework`:
- `framework` already guards `package.json` via `verify-aliases.test.ts` (`expandScriptFiles`) and has no remaining live bare-path instructions.
- `bun-test-path-args/design.md` already foreclosed prose scanners over plans/briefs ("no new scanner over prose"), and signpost 3a forbids adding a new script gate unless it checks text with one right answer at the point of harm.
- Every lifecycle worker and planner proof runs through `akrogon run-check` (`akrogon/skills/implement-issue/worker-protocol.md` `## Failure ownership`, `akrogon/skills/plan-issue/SKILL.md` `## plan.synthesis`). Refusing a bare dot-directory `bun test` path inside `akrogon/src/run-check.ts` (`runCheck`) before spawning catches **both** the standalone waste (1 failed rerun) and the silent-green mixed-arg bug (`exit 0` with a skipped hidden file), across every bun-based repo akrogon drives, checking literal argv with one right answer.

### Material forks (#723)

1. **Cross-repo routing vs close-as-done.**
   - **Option 1A (recommended): Close #723 in `framework` with no framework leaf, and file/route a seed in `akrogon` for `src/run-check.ts` (`runCheck`) to refuse bare dot-dir `bun test` paths.**
     - *What it could break or invite later:* If the refusal matches any positional arg starting with `.` instead of dot-directory paths (e.g., `arg.startsWith('.') && !arg.startsWith('./') && !arg.startsWith('../') && (arg.includes('/') || existsSync(resolve(cwd, arg)))`), it could false-positive on a legitimate regex filter starting with `.` (like `.foo`). Also, `run-check` can be given `sh -c "bun test .claude/..."` (as `framework`'s `checks.cheap` does for shell commands); only inspecting direct `argv[0] === 'bun'` misses shell-wrapped invocations unless `shell-quote` (already imported in `run-check.ts`) splits `sh -c` segments too.
     - *Scope boundary:* Editing `/home/ivan/Work/infra/akrogon` is outside `framework`'s registered destination; it must be tracked as an `akrogon` leaf, not bundled into a `framework` leaf.
   - **Option 1B: Close #723 with no code change in either repo.**
     - *What it could break or invite later:* Leaves the silent-green mixed-arg hazard (`bun test .claude/a.test.ts integrations/b.test.ts` -> exit 0, hidden file never run) unguarded in every future worker brief and plan. Leaves `learnings/LESSONS.md` (2026-09-13 entry) permanently unretirable.
   - **Option 1C: Add a prose rule to `akrogon/skills/implement-issue/brief-template.md` (`## 7. Commands`) and/or `plan-issue/SKILL.md` (`## plan.synthesis`) without a `runCheck` refusal.**
     - *What it could break or invite later:* Adds a Bun-specific quirk to generic multi-toolkit lifecycle skills without stopping the mechanism (agents already ignored `learnings/LESSONS.md`), violating signpost 3a and the Retire clause in `implement-issue/SKILL.md` (`## Shared context`).
2. **Lesson retirement timing (`learnings/LESSONS.md`, 2026-09-13 entry on `bun test <path>`).**
   - Even if `akrogon` lands the `runCheck` refusal, direct non-`run-check` `bun test` calls (standalone runs, manual shells) remain unguarded by `run-check`. Retiring the `framework` lesson prematurely before `runCheck` lands (or without deciding whether non-`run-check` invocations stay in scope) would violate `implement-issue/SKILL.md` (`## Shared context` Retire clause). Keep the lesson in `framework` for now.

---

## 2. Seed #740 — `foundation-split-acceptance.test.ts` intermittent `phase-sequence` block

### Standalone reproduction and root cause

**This is NOT a cross-test env/state leak like #705.**
Running `bun test ./.claude/hooks/tests/foundation-split-acceptance.test.ts` **alone** in a 30-run loop reproduced the exact #740 failure on run 20 (`pass: 29, fail: 1`; earlier 15-run batch passed 15/15, so 1/45 overall):

```text
[tamdoma][BLOCK][phase-sequence] Skipped phases in blueprint sequence blueprint=test-foundation-split attempted=development-foundation-component-verify expected=development-foundation-data-verify skipped=1 uncovered=development-foundation-data-verify
[tamdoma][ERROR][block-ledger-write-failed] path=unresolved error=git rev-parse exited 128: fatal: not a git repository (or any parent up to mount point /)
(fail) each split check is accepted only by its own empty-envelope run, in sequence
```

**Supported mechanism (clock-domain skew between `Date.now()` and kernel coarse inode `mtimeMs`):**

1. Commit `2ec4eb4fa` (`walk-rewind` U2, landed 2026-11-18 — one day before #740) added a freshness gate to `currentPhaseDoneLogPath` in `.claude/hooks/validation/validate-phase-sequence.ts`:
   when `state.phase_entered_at` is a finite number, any candidate handoff where `fs.statSync(handoffPath).mtimeMs < state.phase_entered_at || fs.statSync(logPath).mtimeMs < state.phase_entered_at` is skipped (`continue`).
2. In `.claude/hooks/tests/foundation-split-acceptance.test.ts`, test `'each split check is accepted only by its own empty-envelope run, in sequence'` runs:
   - `blueprintState(DATA, 0)` -> writes `state.md` with `phase_entered_at: Date.now()` (fine `CLOCK_REALTIME`, truncated to integer ms).
   - `gData = completeDispatch(DATA)` -> **immediately** (zero subprocesses in between, ~0.01–0.5 ms elapsed) calls `writeHandoff(abs, handoff)` to write `h-1-development-foundation-data-verify.json`.
   - `completeDispatch(DATA)` then runs `pretool-skill.ts`, writes `logPath` (~50 ms later), runs `posttool-skill.ts`, and runs `subagentstop-skill.ts`. Because `DATA` declares `repairs_with: dev-extract-batch`, `checkedProgression` in `.claude/hooks/posttool/posttool-core.ts` returns `{ status: 'repairs', write: null }`, leaving `state.md` at `DATA` (slot 0).
   - Next, `gCompEarly = completeDispatch(COMPONENT)` dispatches slot 1 while `state.md` is still at slot 0. `validateResolvedTarget` in `.claude/hooks/validation/validate-phase-sequence.ts` admits `requestedSlotIndex === expectedSlotIndex + 1` **only** if `currentPhaseDoneLogPath` returns `h-1`'s DONE log.
3. On Linux (`Linux 7.2.15-2-omarchy`, `CONFIG_HZ=1000`, verified on both `tmpfs` `/tmp` and `btrfs` `/home/ivan`), inode `mtime` is stamped from the kernel coarse realtime clock (`ktime_get_coarse_real_ts64()`, quantized to `1/HZ` ticks), which **lags** `Date.now()` (`CLOCK_REALTIME`) by up to one tick (`< 1 ms` at `HZ=1000`, up to `4 ms` at `HZ=250`, up to `10 ms` at `HZ=100`, and more under tick jitter).
   - Direct measurement on this host running the exact `blueprintState` -> `writeHandoff` sequence in a 500-trial loop:
     - `tmpfs` (`/tmp`): **`mtimeMs < entered` in 442/500 trials** (max lag `0.854 ms`, e.g. `entered = 1795103968643`, `mtimeMs = 1795103968642.5547`).
     - `btrfs` (`/home/ivan/.cache`): **`mtimeMs < entered` in 404/500 trials** (max lag `0.852 ms`).
   - In a fresh `foundation-split-acceptance.test.ts` process, the first cold `mkdirSync` + `writeFileSync` pair often takes ~0.5–1.5 ms and crosses a 1 ms tick, so the failure only fires on the ~2–5% of runs where `writeHandoff` finishes before the next coarse tick.
4. When `handoffMtime < state.phase_entered_at`, `currentPhaseDoneLogPath` skips `h-1`, returns `null`, and `validateSlotPosition` blocks `gCompEarly` with `[tamdoma][BLOCK][phase-sequence]`.
5. **Why `block-ledger-write-failed` appears alongside it:** It is a secondary symptom of the unexpected pretool block, not a cause. `exitBlock` (`.claude/hooks/infrastructure/hook-logger.ts`) calls `appendLedgerLine` (`.claude/hooks/infrastructure/block-ledger.ts`), whose `resolveCommonDir` runs `git -C <TEMP_ROOT> rev-parse --path-format=absolute --git-common-dir`. Because `TEMP_ROOT` in `foundation-split-acceptance.test.ts` is a plain `fs.mkdtempSync` directory (unlike `compScratch` from `createScratchRepo`, which runs `git init -q`), `git rev-parse` exits 128 on any pretool block in `TEMP_ROOT`. Green runs never hit `exitBlock` (the intentional refusals in that test go through `advance-phase.ts`, which does not call `exitBlock`), so the ledger error only surfaces when `pretool-skill.ts` unexpectedly blocks.

**Production reach beyond `foundation-split-acceptance.test.ts`:**
- Every production transition in `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`advanceFromChecked`, `rewindChecked`, `reconcileStateChecked`, `enterBlueprintChecked`) writes `phase_entered_at = Date.now()`. Any fast caller or test that enters/advances/rewinds a phase and writes a handoff before the next kernel coarse tick hits the exact same `handoffMtime < state.phase_entered_at` bug.
- Eight other test files under `.claude/hooks/tests/` (`userprompt-deliverable-gate.test.ts`, `repair-skill-admission.test.ts`, `checkpoint-approval-skill.test.ts`, `gate-repairs-adapter.test.ts`, `lost-receipt-replay.test.ts`, `phase-advance-decisions.test.ts`, `phase-advance-replays.test.ts`, `checkpoint-skip.test.ts`) also stamp `phase_entered_at: Date.now()` directly (whereas `failure-path-close.test.ts` and `session-lease-replay.test.ts` subtract `100000` / `60000`, avoiding the race only by accident).

### Evidence still missing (and low-confidence items)

- **[Medium confidence — unconfirmed in situ]** Because this seat is read-only, we did not instrument `foundation-split-acceptance.test.ts` to log `handoffMtime` vs `state.phase_entered_at` *on the exact failing run 20*. The standalone reproduction matches the error byte-for-byte and the `Date.now()` vs `mtimeMs` probe shows 88% skew in the exact same sequence, leaving minimal doubt; still, the implementing leaf should confirm during planning that `currentPhaseDoneLogPath` has no other silent `catch { continue; }` path firing on that test.
- **[Low confidence]** We did not test under full `hooks:selftest` (`--isolate --parallel=8`) load to measure whether parallel contention increases failure frequency or exposes any other test in `.claude/hooks/tests/` hitting `currentPhaseDoneLogPath` with `phase_entered_at: Date.now()`. (Grep shows only `foundation-split-acceptance.test.ts` and `validate-phase-sequence.test.ts` exercise the DONE-log next-slot allowance, though other replay tests may invoke `pretool-skill.ts` on `expectedSlotIndex + 1`.)
- **[Low confidence]** `childEnv()` in `foundation-split-acceptance.test.ts` spreads `process.env` without deleting `TAMDOMA_STATE_PATH` (unlike `compEnv()` which deletes `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT`). Under `--isolate` this cannot leak across files, and the failing output named `blueprint=test-foundation-split`, ruling it out as #740's cause, but a non-isolated `bun test` invocation running `validate-phase-sequence.test.ts` (which mutates `process.env.TAMDOMA_STATE_PATH` in `describe('phase-sequence-done-log')`) alongside another file could still expose it if cleanup fails.

### Material forks (#740)

1. **Where the fix sits: production `currentPhaseDoneLogPath` vs test-only offset.**
   - **Option 2A (recommended, aligns with signpost 3a): Fix the clock-domain mismatch in `.claude/hooks/validation/validate-phase-sequence.ts` (`currentPhaseDoneLogPath`).**
     - Fixes the real cross-clock comparison bug for both production transitions (`advanceFromChecked` / `rewindChecked`) and all tests.
   - **Option 2B: Patch only `foundation-split-acceptance.test.ts` (`blueprintState` -> `Date.now() - 60_000`).**
     - *What it could break or invite later:* Leaves the production bug in `validate-phase-sequence.ts` (`currentPhaseDoneLogPath`) intact; any future test or fast orchestrator script writing a handoff within 1 coarse kernel tick (up to 4–10 ms on `HZ=250`/`HZ=100` hosts) after `advance-phase` or `rewind-phase` will flake with the exact same `phase-sequence` block. Also cannot be proven with a deterministic witness of the production bug.
2. **How `currentPhaseDoneLogPath` fixes the clock-domain mismatch (if Option 2A is taken).**
   - **Sub-option 2A-i (recommended): Dispatch-record freshness first (`skill_dispatches`), falling back to `mtimeMs` when no hook-state dispatch record exists.**
     - Check `.hook-state.json` `skill_dispatches[normalizeRepoRelative(handoffPath)]`: if a dispatch record exists for this handoff and `record.opened_at > state.phase_entered_at` (same `Date.now()` clock domain as `phase_entered_at`, matching `checkedProgression` in `posttool-core.ts`), treat the handoff as fresh without rejecting on coarse `handoffMtime < state.phase_entered_at` (still checking log existence/facts, and optionally `record.completed_at !== undefined` or log freshness). When no matching dispatch record exists (e.g. direct unit calls in `validate-phase-sequence.test.ts`, or **after a rewind**, because `rewindChecked` in `hook-state-checkpoint.ts` prunes all dispatch records at and after the target phase!), fall back to the `mtimeMs >= state.phase_entered_at` check.
     - *What it could break or invite later:*
       - Adds a read of `.hook-state.json` (`readHookState(true)`) inside `currentPhaseDoneLogPath` (only on the `requestedSlotIndex > expectedSlotIndex` path). Must verify no circular import between `validate-phase-sequence.ts` and `hook-state.ts` (note: `rules/phase-sequence.ts` already imports both, and `validate-phase-sequence.ts` does not currently import `hook-state.ts`).
       - Still leaves a fallback `mtimeMs` race if a caller runs `validatePhaseSequence` **without** opening a dispatch record immediately after writing `phase_entered_at: Date.now()` (unlikely in production, where every Skill dispatch goes through `pretool-skill.ts` -> `openDeclaredOutputWindow`, which writes `opened_at = Date.now()`).
       - Preserves `walk-rewind` criterion 3 with **zero** false-allow time window: even a rewind occurring 1 ms after a prior completion prunes the prior `skill_dispatches` record, so the old handoff cannot sneak through.
   - **Sub-option 2A-ii: Coarse-clock quantization / tolerance slack on `mtimeMs` (e.g., `handoffMtime + COARSE_FS_CLOCK_SLACK_MS < state.phase_entered_at`, or `Math.floor(state.phase_entered_at)` vs `Math.ceil(mtimeMs)`).**
     - *What it could break or invite later:*
       - `Math.ceil(mtimeMs)` only masks up to `< 1 ms` lag (`CONFIG_HZ=1000`); on `HZ=250` (4 ms ticks), `HZ=100` (10 ms ticks), or under CPU scheduling jitter, `entered - mtimeMs` can exceed `1 ms` and still flake.
       - A larger fixed slack (e.g., 10–20 ms) creates a **false-allow window** for `walk-rewind` criterion 3: a handoff/log written 5 ms *before* a fast same-process `rewind-phase.ts` would falsely count as post-rewind DONE evidence! (In real human/agent walks a rewind is seconds/minutes later, and `validate-phase-sequence.test.ts` uses `STALE_MTIME = PHASE_ENTERED_AT - 60_000`, so existing tests pass, but a fast automated rewind test could break.)
   - **Sub-option 2A-iii: Compare `handoffMtime` against `fs.statSync(stateFile.path).mtimeMs` instead of `state.phase_entered_at`.**
     - *Do not take — breaks existing contracts:* Breaks `validate-phase-sequence.test.ts` tests 15–17 (which write `state.md` now with synthetic `phase_entered_at: 1750000000000` and `utimesSync` only the handoff/log) and breaks any runtime transition that rewrites `state.md` while preserving `phase_entered_at` (e.g., `applyPendingCheckpointToStateContent` or `reconcileStateChecked`).
   - **Sub-option 2A-iv: Combine 2A-i (dispatch-record freshness when present) with a minimal 1-tick ceiling or keep `mtimeMs` strict on the recordless fallback.**
     - Cleanest trade-off: zero rewind false-allow window when dispatch records exist (all live hook runs and `foundation-split-acceptance.test.ts`), and exact `validate-phase-sequence.test.ts` semantics when no dispatch record exists.
3. **Secondary noise: `TEMP_ROOT` in `foundation-split-acceptance.test.ts` is not a git repo.**
   - Leaving `TEMP_ROOT` as `fs.mkdtempSync` keeps `[tamdoma][ERROR][block-ledger-write-failed]` noisy whenever a real pretool block occurs in that file; switching `TEMP_ROOT` to `createScratchRepo` (already imported in the same file!) or ignoring it is a minor choice. Note: `TEMP_ROOT` copies `.claude/schemas` and creates a fixture skill/blueprint under `TEMP_ROOT/.claude`, whereas `createScratchRepo` symlinks `.claude` to `SOURCE_ROOT/.claude` — so do **not** blindly replace `TEMP_ROOT` with `createScratchRepo` (that would write fixture files into the real checkout's `.claude/` and trip `run-with-checkout-guard.ts`!). If silencing the ledger error is desired, only `git init -q` in `TEMP_ROOT` is safe.

### How a leaf proves the #740 fix (forced-order witness)

Per standing design, the proof must **force** the bad state deterministically rather than looping N times hoping for a flake:

1. **Deterministic witness in `.claude/hooks/tests/validate-phase-sequence.test.ts` (`describe('phase-sequence-done-log')`):**
   - Write `state.md` with `phase_entered_at: T`, write `handoff-done.json` and DONE log for the current phase, and force the kernel coarse-clock lag via `fs.utimesSync(handoffPath(), new Date(T - 0.5), new Date(T - 0.5))` (or `T - 1` ms; verify `fs.statSync(handoffPath()).mtimeMs < T` directly in the test!).
   - Under Sub-option 2A-i: also write the corresponding admitted dispatch record in `.hook-state.json` with `opened_at: T + 50` (matching what `pretool-skill.ts` writes in real runs). Assert `validatePhaseSequence` for the next slot **allows** (100% red on base, 100% green after fix).
   - Paired negative witness (proves `walk-rewind` criterion 3 is untouched): with the same `handoff` at `T - 60_000` (and no post-entry dispatch record, or a pre-entry record `opened_at <= T`), assert `validatePhaseSequence` **blocks** with `Skipped` (100% green both before and after; red if the freshness gate is removed).
2. **Boundary replay witness in `.claude/hooks/tests/foundation-split-acceptance.test.ts`:**
   - Immediately after `gData = completeDispatch(DATA)` (before `gCompEarly = completeDispatch(COMPONENT)`), force `gData.abs`'s mtime to `enteredAt - 1` (simulating the exact sub-tick coarse-clock lag that happened on run 20) — or add a focused case that does this — and prove `completeDispatch(COMPONENT)` is **not** refused by `phase-sequence`. That turns a ~2–5% flake into a 100%-reproducible red-before / green-after proof.

---

## 3. Practitioner questions

1. **For #723:** Does the operator want a cross-repo seed filed in `akrogon` to reject bare dot-directory `bun test` paths in `akrogon run-check`, or should #723 simply close on `framework` given `bun-test-path-args` already landed?
2. **For #740:** Should `currentPhaseDoneLogPath` trust an admitted `skill_dispatches` record (`opened_at > state.phase_entered_at`, Sub-option 2A-i) — preserving zero rewind false-allow window — or use a coarse-clock slack on `mtimeMs` (Sub-option 2A-ii) so even recordless callers tolerate kernel tick lag?
3. **For #740:** Should we check `checkedProgression` / `advance-phase.ts` / the other 8 test files stamping `phase_entered_at: Date.now()` for any sibling `mtimeMs < phase_entered_at` comparison? (Our grep of `mtimeMs` across `.claude/hooks/` found **only** `validate-phase-sequence.ts` `currentPhaseDoneLogPath` comparing `mtimeMs` to `phase_entered_at`; all other `phase_entered_at` comparisons compare `Date.now()`-derived `opened_at` or `phase_entered_at` equality, so `currentPhaseDoneLogPath` is the single production site.)
4. **For #740:** Should `foundation-split-acceptance.test.ts` also `git init -q` its `TEMP_ROOT` so any future legitimate pretool block does not emit `[tamdoma][ERROR][block-ledger-write-failed]`, or keep the diff strictly on the #740 failure mechanism?

---

## 4. Pitfalls over the work's lifetime

- **Testing #740 by repeating `bun test` without a forced-mtime witness:** Passes 29/30 times even when completely unfixed. Only a forced `mtimeMs < phase_entered_at` witness proves the fix.
- **Fixing #740 only in `foundation-split-acceptance.test.ts` (`Date.now() - 60_000`):** Hides the real cross-clock defect in `currentPhaseDoneLogPath`; future tests or fast callers on `HZ=250`/`HZ=100` kernels will hit the same intermittent block.
- **Using `Math.ceil(mtimeMs)` as the sole fix for #740:** Passes on `CONFIG_HZ=1000` (1 ms coarse tick) but still flakes on `CONFIG_HZ=250` (4 ms) or `CONFIG_HZ=100` (10 ms) or under CPU scheduling jitter.
- **Using a large `mtimeMs` slack (e.g., 50 ms) without checking `walk-rewind`:** Opens a window where a handoff written just before a fast `rewind-phase.ts` falsely satisfies the post-rewind DONE-log gate, regressing `walk-rewind` criterion 3.
- **Replacing `TEMP_ROOT` in `foundation-split-acceptance.test.ts` with `createScratchRepo`:** `createScratchRepo` symlinks `.claude` to the real checkout (`harness/scratch-repo.ts`), whereas `beforeAll` writes fixture skills/blueprints into `TEMP_ROOT/.claude`; doing so would pollute the real checkout and fail `run-with-checkout-guard.ts`.
- **Checking `stateFile.mtimeMs` instead of `state.phase_entered_at`:** Breaks synthetic-timestamp unit tests (`validate-phase-sequence.test.ts` tests 15–17) and any `state.md` rewrite that preserves `phase_entered_at`.
- **Retiring `learnings/LESSONS.md`'s 2026-09-13 `bun test` line from a `framework` leaf:** Nothing in `framework` changed to stop agents from writing bare dot-paths into `akrogon` briefs; retiring the lesson before `akrogon/src/run-check.ts` refuses them violates the lesson Retire clause.
- **Over-broad dot-arg refusal in `akrogon/src/run-check.ts` (if routed to `akrogon`):** Blocking every arg starting with `.` could reject legitimate test-name regexes; scoping to `arg.startsWith('.') && !arg.startsWith('./') && !arg.startsWith('../') && (arg.includes('/') || existsSync(resolve(cwd, arg)))` avoids false positives while catching both standalone and silent-green mixed forms.

---

## 5. Proposed leaf split (lock 5a)

| Seed | Repo | Proposed leaf | Scope & proof | Dependencies |
|---|---|---|---|---|
| **#740** | `framework` | `phase-done-log-freshness` | Fix the `Date.now()` vs coarse `mtimeMs` clock-domain bug in `.claude/hooks/validation/validate-phase-sequence.ts` (`currentPhaseDoneLogPath`, recommended Sub-option 2A-i: dispatch-record freshness when `opened_at > state.phase_entered_at`, strict `mtimeMs` fallback when no record exists). Proven by deterministic forced-mtime witnesses in `.claude/hooks/tests/validate-phase-sequence.test.ts` and `.claude/hooks/tests/foundation-split-acceptance.test.ts` (red on base, green after; `walk-rewind` criterion 3 stale cases stay blocked). No paid calls, no consumer edits. | None |
| **#723** | `framework` -> **none** (route seed to `akrogon`) | *(no `framework` leaf; optional `akrogon` seed `run-check-bare-dot-path`)* | Close #723 in `framework` as covered on framework surfaces by `bun-test-path-args`. If taking Option 1A, seed `akrogon` to add bare dot-path refusal in `/home/ivan/Work/infra/akrogon/src/run-check.ts` (`runCheck`) with standalone and mixed-arg tests in `akrogon/tests/run-check.test.ts`. | Independent of #740 |
