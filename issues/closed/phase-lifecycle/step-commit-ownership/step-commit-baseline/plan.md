# Plan: step-commit-baseline

Direct synthesis (debate: no). Source: brief + locked design; fork decisions "1a, 2a" are binding.

## Decisions

- **D1 — Baseline records only the non-clean state.** At admission, for each declared root (`resolveStepOutputs(handoff)` after blocklist), `git status --porcelain -uall` under literal pathspecs supplies `entries: path -> {status: 'dirty-tracked'|'untracked'|'deleted', sha256|null}`; `roots` is always stored. Tracked-clean files need no entry (freeze re-diffs: any `M`/`D`/`??`/`A` for a path absent from `entries` is new or changed since baseline). Untracked files are enumerated per file, never collapsed directories. Ignored files are invisible to `git status` without `--ignored` and stay non-candidates by construction.
- **D2 — Baseline lives on the dispatch record; capture failure is a stored error, not a dispatch refusal.** `SkillDispatch` gains `baseline?: {roots: string[]; captured_at: number; entries: Record<string, {status, sha256}>; error?: string}`, `overlap_roots?: string[]`, `frozen?: FrozenStepFile[]`, `frozen_error?: string`. `openDeclaredOutputAuthority` captures the baseline only when `loadGitConfig().enabled` (disabled automation skips capture; such commits hold 'baseline-missing' by D5/D9). Git or read failure records `baseline.error`; the dispatch is still admitted.
- **D3 — Overlap evidence is stamped at admission, retained on records.** When a dispatch is admitted, inside the same `mutateHookStateStrict` that creates its record: for every other record with `completed_at === undefined` and an intersecting root (equal, ancestor, or descendant), the intersection root (the deeper path) is appended to both records' `overlap_roots`. Legacy records without `baseline.roots` get roots best-effort from `parseHandoffFile`. A dispatch opening and closing entirely inside another's interval is covered because admission stamping runs while both records exist; expiry or record deletion cannot erase the stamped evidence.
- **D4 — Freeze happens at verified completion, before `finalizeDispatchRecord`.** `commitVerifiedStepOutputs` calls `freezeStepOutputs(record.window_key)` before `commitStepOutputs`. Freeze re-runs the baseline scan, writes `frozen: FrozenStepFile[]` = `{path, sha256 (null = deleted), state: 'commit'|'hold', reason?}` where: path absent at baseline and now present → `commit`; clean-tracked at baseline and now changed → `commit`; `dirty-tracked`/`untracked`/`deleted` at baseline and worktree bytes changed → `hold` ('changed since baseline: <baseline status>'); any candidate under `overlap_roots` → `hold` ('overlapping dispatch'). Idempotent: if `frozen` is set it returns early; git failure records `frozen_error` and deletes `frozen`. Records completed with blocked disposition never freeze — their unproven commits hold 'outputs never frozen'.
- **D5 — `commitStepOutputs` takes the frozen list plus unproven roots; outcome is a first-class value.** New args replace `outputPaths`: `files: FrozenStepFile[]`, `unproven?: {roots: string[]; reason: string}[]`. Result `{outcome, committed, sha, holds}` with outcome ∈ `committed | held | disabled | duplicate | nothing-changed | git-failure`. Commit-time drift check: for `state:'commit'` entries, sha256 mismatch vs frozen → hold 'content drift'; expected-present now absent → hold 'content drift (file deleted)'; `sha256:null` still absent → candidate (deletion commit). `unproven` roots cause one hold per changed path under them via `git status -uall` (enumeration for reporting, never for ownership) — 'baseline-missing' when `record.baseline` is absent or has `error`, 'outputs never frozen' when `record.frozen`/`frozen_error` both absent. No baseline exists → never fall back to scanning roots for candidates.
- **D6 — Held commits the proven remainder and never marks the key; the key marks only after a full clean commit.** `tryMarkStepCommitted` moves from the entry check to after `git commit` success with zero holds. Duplicate check becomes a read (`step_commits` includes key → `duplicate`). A held attempt returns `{outcome:'held', sha?, committed: sha !== null}`; a later retry skips candidates whose `git status -uall` shows clean (already committed by an earlier partial commit — this is a drift probe of the frozen set, not a rescan) and re-commits the remainder.
- **D7 — Phase-close commits union over the phase's completed records.** Checkpoint approval (`hook-state-checkpoint.ts ~335-390`) and `advance-phase` (~850-930) replace `resolveStepOutputs(handoff)` with: for each completed record of the phase (checkpoint: the latest; advance-phase: all completed — covering `--manifest`, `--gate-handoff`, and plain closes alike, superseding `manifestUnitOutputPaths`/`gateHandoff` output derivation), `frozen` entries join `files`; records without `baseline`/`frozen` contribute `unproven` roots. Commit context is still captured inside the progression mutation before `deleteBlueprintPhaseRecords`.
- **D8 — Deletions are commit candidates.** `sha256: null` + still absent → staged via `git add` (stages tracked deletions) → `commit --only`.
- **D9 — Records that bypass admission (bindDispatch fallback, legacy seeds) hold 'baseline-missing'.** No new baseline is invented outside admission.
- **D10 — Hold output:** `[step-commit] <key> held: <reason> — <path>` per held path, plus a summary line. Distinct from every existing line.
- **D11 — Deletion of `manifestUnitOutputPaths` / `resolveStepOutputs(gateHandoff)` in advance-phase is intentional, not scope creep:** the binding decision replaces commit candidacy for every caller; manifest unit files are covered because each batch worker's declared outputs freeze them. `resolveStepOutputs` stays exported (admission root derivation + tests).

## Interfaces

`hook-state-core.ts`:
```ts
interface StepBaselineEntry { status: 'dirty-tracked'|'untracked'|'deleted'; sha256: string | null }
interface StepBaseline { roots: string[]; captured_at: number; entries: Record<string, StepBaselineEntry>; error?: string }
interface FrozenStepFile { path: string; sha256: string | null; state: 'commit'|'hold'; reason?: string }
SkillDispatch += { baseline?: StepBaseline; overlap_roots?: string[]; frozen?: FrozenStepFile[]; frozen_error?: string }
```

`git-ops.ts`: `gitStatusPorcelain` gains `-uall` (fixes directory collapse; sole caller is step-commit). Content hashes use `crypto` sha256 (same as `hashArtifacts`).

`step-commit.ts`:
```ts
type StepCommitOutcome = 'committed'|'held'|'disabled'|'duplicate'|'nothing-changed'|'git-failure';
interface StepCommitResult { outcome: StepCommitOutcome; committed: boolean; sha: string|null; holds: {path:string; reason:string}[] }
interface StepCommitArgs { blueprint; skill; step; index; total; files: FrozenStepFile[]; unproven?: {roots:string[]; reason:string}[]; commitKey: string }
captureStepBaseline(handoff: ParsedHandoff): StepBaseline        // never throws; error → baseline.error
freezeStepOutputs(windowKey: string): void                       // strict mutation; sets frozen or frozen_error
intersectRoots(a: string[], b: string[]): string[]               // deeper of each intersecting pair
```

`hook-state-tracking.ts` `openDeclaredOutputWindow`: optional `baseline?: StepBaseline` param; stores it on the new record and performs D3 stamping in the same mutation.

`declared-output-window.ts` `openDeclaredOutputAuthority`: `loadGitConfig().enabled &&` capture → pass baseline.

Callers: `commitVerifiedStepOutputs` (freeze + `files:record.frozen`, `unproven` per D5/D9); checkpoint `latestCompletedPhaseHandoff` → record variant; advance-phase record loop per D7.

## File/criterion checklist

### Wave 1
- **U1 — Core machinery.** Owns `.claude/hooks/infrastructure/hook-state-core.ts`, `git-ops.ts`, `step-commit.ts`, `hook-state-tracking.ts`, `pretool/declared-output-window.ts`. Implements D1-D6, D8-D10.
- **U2 — Call-site rewiring.** Owns `.claude/hooks/posttool/skill-completion.ts` (`commitVerifiedStepOutputs`), `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`latestCompletedPhaseHandoff` → record, commit block ~380), `.claude/workflow/scripts/advance-phase.ts` (commit-context block ~850-930, `manifestUnitOutputPaths`, `AdvanceDecision.commitOutputs`). Depends on U1 (record fields, new `commitStepOutputs` signature).
- **U3 — Test updates for the changed contract.** Owns `.claude/hooks/tests/step-commit.test.ts` (build frozen args; keep duplicate/disabled/blocklist/literal/lock/no-git cases; update message assertions), `.claude/hooks/tests/step-commit-disposition.test.ts` (`seedDispatch` → real `openDeclaredOutputAuthority` admission; pass-case assertions unchanged in behavior). Depends on U2's API. Shared test resource: none (each uses its own temp repo).
- **U4 — Docs.** Owns `.claude/docs/validation.md` (extend the step-commit sentence with the hold outcome). Depends on U1 for wording accuracy.

Wave split: U1 alone; U2+U4 together (disjoint paths); U3 after U2 (new signature must compile in tests).

### Wave 2 (tests, written this pass)
- **New file `.claude/hooks/tests/step-commit-baseline.test.ts`** — temp git repo (`createTempProjectRoot` + `git init`, the `step-commit-disposition.test.ts` pattern), real admission via `openDeclaredOutputAuthority`, real completion via `completeDispatch`, real approval via `resolveCheckpointGate({action:'approve'})`, real `advance-phase` via `spawnSync` (phase-advance-replays pattern: `CLAUDE_PROJECT_DIR`+`TAMDOMA_TEST_SPEC_ROOT` env, `cwd` = temp repo).

| Criterion | Test | Proof command | Catches | Size | Rerun |
|---|---|---|---|---|---|
| C1 scoped commit | `commits exactly the files new or changed since dispatch baseline`: folder pre-holds untracked `old.txt` + modified `stale.txt`; step writes `a.txt`,`b.txt`, edits `clean.txt` → commit = {a,b,clean}; `old.txt`/`stale.txt` uncommitted, bytes unchanged | `bun test ./.claude/hooks/tests/step-commit-baseline.test.ts` | whole-directory scan regression (#224) | seconds | on any step-commit change |
| C2 pre-existing file edited by step | `holds a pre-existing untracked/dirty file the step edited, commits the rest`: `?? old.txt` edited mid-step → hold names it, bytes+`git status` unchanged, proven sibling commits, phase advances | same | ownership of pre-dirty files | seconds | same |
| C3 post-completion drift | `checkpoint approval and advance-phase commit only the frozen list`: complete → drift `a.txt`, create `late.txt` → approval commit holds `a.txt` as drift, `late.txt` never staged; advance-phase leg repeats on a `--manifest` close | same | fresh-scan commits at close | minutes | same |
| C4 overlapping dispatch | `files under roots intersecting another open dispatch hold, including after that dispatch is gone`: A admits `shared/`; B admits `shared/deep/`; B completes+record deleted → A's commit holds `shared/deep/*`, commits `shared/other.txt` | same | open-window-only overlap reads | seconds | same |
| C5 hold identity | `a hold prints reason+paths, is a distinct outcome, and does not consume the commit key`: held attempt → key absent from `step_commits`; direct retry same key commits | same | key-marked-before-success, outcome collision | seconds | same |
| C6 baseline missing/failed | `a step without a captured baseline holds, never scans`: legacy record (no `baseline`) completes → all its changed files hold 'baseline-missing'; `baseline.error` variant: an unreadable baseline file persists `baseline.error` at admission, completion holds every candidate under 'baseline-missing' with `frozen_error` naming the capture failure, even after the failing condition is removed | same | silent downgrade to directory scan | seconds | same |

Deliberate-break note: on base, C1/C3/C4/C6 fail behaviorally (no baseline/frozen machinery); C2/C5 fail on missing `held` outcome/key handling. Proof runs in the blocking `selftest` check per the standing design.

Intended red, observed at plan.synthesis on base 1b8d3a4 (`bun test ./.claude/hooks/tests/step-commit-baseline.test.ts`: 0 pass / 7 fail):
- C1 commits `out-c1/pre.txt`+`out-c1/stale.txt`, misses `clean.txt` (the #224 defect).
- C2 commits `out-c2/pre.txt`.
- C3a no `held` line; approval commits the drifted file.
- C3b `advance-phase` commits nothing named (`no changed outputs`) instead of holding `extra.md`.
- C4 commits `out-c4/deep/a-deep.txt`.
- C5 `commitStepOutputs` result has no `outcome` (returns `{committed,sha}`; `first.outcome === undefined`) and throws on `files`-only args.
- C6 commits `out-c6/f.txt` (HEAD moved).

## Docs affected
- `.claude/docs/validation.md:72` — step-commit fail-open sentence gains the `held` outcome.
- No agent docs affected. No other doc states the whole-directory rule.

## Notes for review
- Accepted limit (binding): edits by unregistered writers inside the folder are not attributed.

## Implementation notes
- 2026-10-12 (check.fix, F1 repaired by B at check.repair): `freezeStepOutputs` must write `frozen: []` without invoking git status when `baseline.roots` is empty — a log-type or `.spec/`-rooted dispatch has no declared candidates, and an unscoped status would freeze the whole repo.
- 2026-10-12 (check.fix, F2): C6's proof covers both baseline-absent and `baseline.error` records; the executable check is the C6b case asserting `baseline.error` persisted at admission → `frozen_error` 'baseline capture failed' → held outcome under 'baseline-missing', unchanged HEAD/index/worktree, record still finalized.
- Pre-existing `selftest` red at base (`capture-failure-mode.test.ts` ×2, first-seen 7100f918) is unrelated and untouched.
- `advance-phase` non-parallel/non-gate closes almost never commit in practice (the phase auto-advanced at completion); the caller still swaps to frozen lists so every commit entry shares one contract.
