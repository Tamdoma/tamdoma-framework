# Sub-brief 1 — U1: step-commit baseline/freeze/hold machinery

## 1. Goal

Implement plan D1–D6, D8–D10: the dispatch-record baseline, overlap stamping, completion freeze, and the new `commitStepOutputs` contract with a `held` outcome. Worker worktree: `/home/ivan/.akrogon/worktrees/framework/step-commit-baseline-u1`.

## 2. Acceptance criteria

1. `SkillDispatch` records carry `baseline` (roots, captured_at, entries of non-clean paths with sha256, optional error), `overlap_roots`, `frozen`, `frozen_error`; git automation disabled → no capture; git/read failure → `baseline.error`, dispatch still admitted.
2. `git status --porcelain -uall` is used for every step-commit status scan; untracked files enumerate per file, never as collapsed directories.
3. Admitting dispatch B while dispatch A is uncompleted stamps the deeper intersection root on both records' `overlap_roots` when their declared roots intersect (equal/ancestor/descendant).
4. `freezeStepOutputs(windowKey)` writes `record.frozen` entries `{path, sha256|null, state:'commit'|'hold', reason?}`: new/changed-since-baseline → commit; baseline `untracked|dirty-tracked|deleted` file with changed bytes → hold 'changed since baseline: <status>'; any changed file under `overlap_roots` → hold 'overlapping dispatch'. Idempotent; git failure sets `frozen_error`, clears `frozen`.
5. `commitStepOutputs({blueprint, skill, step, index, total, files: FrozenStepFile[], unproven?: {roots, reason}[], commitKey})` returns `{outcome, committed, sha, holds}` with outcome ∈ committed|held|disabled|duplicate|nothing-changed|git-failure; never throws. Drift on a commit candidate → hold 'content drift'; expected file absent → hold; `sha256:null` still absent → deletion candidate. Changed files under `unproven` roots → hold per path (reason passed in). Holds print `[step-commit] <key> held: <reason> — <path>` per path plus a summary.
6. `step_commits` marks the key only after a fully clean commit (no holds); a held attempt commits the proven remainder and leaves the key unmarked; a retry with the same key is not refused and skips candidates already clean under `git status -uall` (partial-commit survivors).
7. Every commit is exact files only: `git add`/`commit --only` on per-file literal pathspecs.

## 3. Read-first list

- `.claude/hooks/infrastructure/step-commit.ts` (current whole flow — you rewrite most of it)
- `.claude/hooks/infrastructure/git-ops.ts` (`gitStatusPorcelain`, `gitStageFiles`, `gitCommitOnly`, `GitResult`)
- `.claude/hooks/infrastructure/hook-state-core.ts` (`SkillDispatch`, `HookStateData` ~line 285-415)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`openDeclaredOutputWindow` ~83-140, `tryMarkStepCommitted` ~1396)
- `.claude/hooks/pretool/declared-output-window.ts` (`openDeclaredOutputAuthority`)
- `.claude/hooks/tests/step-commit.test.ts` and `step-commit-disposition.test.ts` (callers you must not break signatures for)
- `.claude/hooks/tests/step-commit-baseline.test.ts` (the criteria contract — READ IT, it defines held/drift/overlap/baseline-missing assertions)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns exactly:
- `.claude/hooks/infrastructure/hook-state-core.ts`: add `StepBaselineEntry`, `StepBaseline`, `FrozenStepFile`; extend `SkillDispatch` per decision block below.
- `.claude/hooks/infrastructure/git-ops.ts`: `gitStatusPorcelain` gains `-uall` (single change inside the git args).
- **New file `.claude/hooks/infrastructure/step-baseline.ts`**: pure module (no hook-state imports) holding `resolveStepOutputs` (moved verbatim from step-commit.ts incl. `normalizeDeclared`, `isBlocklisted`, `BLOCKLIST_PATTERNS`), `intersectRoots(a,b)`, `captureStepBaseline(handoff)`, and `freezeStepOutputs`'s pure diff helper `classifyFrozen(baseline, changedPaths, overlapRoots, readContent)` — keep I/O thin: pass a `(path)=>sha256|null` reader so the function stays testable; the module may do the actual hashing with `crypto` sha256 over `fs.readFileSync` at `resolveDeclaredArtifact(path)` (same approach as skill-completion `hashArtifacts`).
- `.claude/hooks/infrastructure/step-commit.ts`: re-export `resolveStepOutputs` from `./step-baseline` for existing importers; new `captureStepBaseline` re-export for callers; `freezeStepOutputs(windowKey)` here (it needs `readHookState`/`mutateHookStateStrict`); rewritten `commitStepOutputs` per section 2 item 5–7; keep `buildStepCommitSubject`, `UNCOMMITTED` shape superseded by `StepCommitResult` (`{outcome, committed, sha, holds}`).
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: `openDeclaredOutputWindow` accepts an optional baseline on the `dispatch` identity param and stores it on the new record; inside the same `mutateHookStateStrict`, for every other uncompleted record, compute `intersectRoots(newRoots, otherRoots)` (otherRoots = `record.baseline?.roots`, fallback `resolveStepOutputs(parseHandoffFile(record.handoff_path)?.handoff ?? null)`) and append each side's `overlap_roots` deduped. `bindDispatch`'s fallback `created` record gets no baseline.
- `.claude/hooks/pretool/declared-output-window.ts`: `openDeclaredOutputAuthority` calls `captureStepBaseline(handoff)` only when `loadGitConfig().enabled`, passing the result into `openDeclaredOutputWindow`; capture must happen BEFORE the state mutation (git calls stay outside the strict mutation).

Key shapes (from plan.md):

```ts
interface StepBaselineEntry { status: 'dirty-tracked'|'untracked'|'deleted'; sha256: string|null }
interface StepBaseline { roots: string[]; captured_at: number; entries: Record<string, StepBaselineEntry>; error?: string }
interface FrozenStepFile { path: string; sha256: string|null; state: 'commit'|'hold'; reason?: string }
type StepCommitOutcome = 'committed'|'held'|'disabled'|'duplicate'|'nothing-changed'|'git-failure'
interface StepCommitResult { outcome: StepCommitOutcome; committed: boolean; sha: string|null; holds: {path:string; reason:string}[] }
interface StepCommitArgs { blueprint: string|null; skill: string; step: string; index: number; total: number;
  files: FrozenStepFile[]; unproven?: {roots: string[]; reason: string}[]; commitKey: string }
SkillDispatch += { baseline?: StepBaseline; overlap_roots?: string[]; frozen?: FrozenStepFile[]; frozen_error?: string }
```

Freeze classification (D4): re-run `gitStatusPorcelain` over `baseline.roots`; for each path under a root:
- not in `baseline.entries` → `commit` with current sha256 (`deleted` in porcelain → `sha256:null`); a baseline clean file deleted shows `D` → commit deletion
- in `baseline.entries` with same sha256 (untracked present / dirty with unchanged bytes — compare current hash vs stored; for dirty-tracked compare current content hash) → drop entirely
- in `baseline.entries` with different bytes → `hold`, reason `changed since baseline: <baseline status>`
- then any resulting entry under `overlap_roots` → `hold`, reason `overlapping dispatch`
Hashing `deleted` baseline entries: file absent at baseline-hash time stores `sha256:null`; reappearance or any change holds. porcelain status `D` in baseline entries → status `'deleted'`, sha256 null; if the file reappears, bytes differ → hold.
Baseline capture (D1): `gitStatusPorcelain(roots.map(literal))` → classify each: `??` → 'untracked' + content hash; index-side `D`/` M`/other → 'dirty-tracked' + content hash (null when file absent); worktree-deleted (` D`) → 'deleted', sha256 null. Untracked files hash raw bytes. Any git failure or unreadable file → `baseline.error` with the error text; `roots`/`captured_at` still recorded, `entries` may be partial.

Commit flow (D5/D6/D8): disabled → 'disabled'; key already in `step_commits` → 'duplicate'; dedupe files by path (last wins); drop blocklisted; for each `state:'commit'` entry compute current sha256 → missing file ⇒ hold 'content drift (file deleted)', mismatch ⇒ hold 'content drift', match (or `sha256:null` still absent) ⇒ candidate; `state:'hold'` ⇒ hold verbatim; each `unproven` root ⇒ enumerate `gitStatusPorcelain([literal(root)])` and hold every changed path under it with the caller's reason; candidates already clean in `git status -uall` ⇒ skip (partial-commit survivors); empty candidates + holds ⇒ 'held' with only hold lines; empty everything ⇒ 'nothing-changed'; `git add`+`commit --only` on candidate literals ⇒ sha; git failure anywhere ⇒ 'git-failure' (existing logGitFailure line); holds present ⇒ print hold lines + summary, outcome 'held' (`committed` = sha !== null); zero holds ⇒ `tryMarkStepCommitted`, print existing committed line, outcome 'committed'.

## 5. Do-not, reasons and exceptions

- Do NOT edit `skill-completion.ts`, `hook-state-checkpoint.ts`, `advance-phase.ts`, or any test file: callers and tests are later units; your tree will show red in `step-commit.test.ts`/`step-commit-disposition.test.ts` between your commit and theirs — that is expected, not your defect.
- Do NOT change `resolveStepOutputs`'s behavior — it moves verbatim (callers and tests depend on it). Keep the blocklist.
- Do NOT scan directories for candidates at commit time: candidates come only from `files`; `gitStatusPorcelain` under `unproven` roots enumerates for HOLD REPORTING only. Exception: the partial-commit survivor skip uses `git status` on frozen candidates (drift probe, not ownership).
- Do NOT capture baselines when `git_automation.enabled` is false, and never capture inside `mutateHookStateStrict` (deadline). Do stamp `overlap_roots` inside the mutation.
- Do NOT mark `step_commits` before a full commit succeeds — a held or failed attempt must leave the key unmarked (criterion 5).
- Return a mismatch with evidence rather than changing scope or interfaces; the exception is a revised brief from A authorizing that change.
- Reasons restated: baseline capture happens outside the lock for the hook deadline; overlap stamping happens inside it for atomicity; holds never consume keys so retries are possible; never fall back to directory scans for ownership.

## 6. Ordered steps (~6 files, ~30 turns)

1. `hook-state-core.ts`: add the three types; extend `SkillDispatch`. AC1.
2. `git-ops.ts`: `gitStatusPorcelain` → `-uall`. AC2.
3. `step-baseline.ts`: move `resolveStepOutputs`+helpers verbatim; `intersectRoots`; `captureStepBaseline`; `classifyFrozen` + hashing. AC1, AC4.
4. `step-commit.ts`: new args/result, drift check, unproven roots, holds, key-after-success, survivor skip, re-exports, `freezeStepOutputs`. AC5–AC7.
5. `hook-state-tracking.ts`: baseline param + storage + overlap stamping. AC1, AC3.
6. `declared-output-window.ts`: enabled-gated capture, pass-through. AC1.
7. Run `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts` — expect C5-related asserts to move; unrelated C1–C4/C6 stays red until U2 lands callers. Do not "fix" by editing tests.

## 7. Commands

```sh
AKROGON_BASE=1b8d3a4373f3a6b898d1634b330a83ac5465a056 bun run test:changed
```
Run inside the worker worktree after `bun install --frozen-lockfile --backend=copyfile`. Your own targeted check: `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts`.

## 8. Done-when, evidence and report

All ACs implemented; `commitStepOutputs` honors the new contract per section 2. Report changed files/reasons, tests run with pasted results (including which baseline tests moved from red toward green and which still fail and why — the caller-side gap is expected), known limitations, unverified criteria. Commit your work on the detached HEAD in the worker worktree and return the commit SHA. A commit touching an existing `src/test-files.ts`-matched file needs a `Test-Change:` trailer — this unit touches none.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
