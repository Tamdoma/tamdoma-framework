# Work C — rebuttal verification, hold-report fork

Read-only verification at HEAD (2026-11-12). Scope: the four merged differ points.
Paths: SH = `.claude/hooks/infrastructure/step-commit.ts`, SB = `.claude/hooks/infrastructure/step-baseline.ts`, GO = `.claude/hooks/infrastructure/git-ops.ts`, SC = `.claude/hooks/posttool/skill-completion.ts`, CP = `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, AP = `.claude/workflow/scripts/advance-phase.ts`, PC = `.claude/hooks/posttool/posttool-core.ts`, HC = `.claude/hooks/infrastructure/hook-state-core.ts`.

## P1 — Entry key

**Hold identity today.** `StepCommitHold` (SH:209-212) is `{ path: string; reason: string }`. No hash, no record key, no commit key on the entry. The frozen sha256 on `FrozenStepFile` (HC:421-426, `{path, sha256, state, reason?}`) is dropped at `pushHold` (SH:339-345), which takes only (path, reason). `printHolds` (SH:347-354) prints per hold `[step-commit] <commitKey> held: <reason> — <path>` plus a summary line and a commit-sha line, all stderr.

Dedupe today is by path, first-wins: `deduped` Map (SH:376) last file-entry wins per path inside one call; `pushHold` skips a path already held (first reason wins per call).

**Same path, different frozen hashes across records: yes.** Two overlapping dispatches each get `overlap_roots` stamped at admission (`stampOverlapRoots`) and each freeze their own `frozen[]` via `freezeStepOutputs` (SH:245). Bytes can change between the two freezes, so record A freezes `{path, sha256:h1, hold}` and record B `{path, sha256:h2, hold}`. CP sources the latest completed record only (`latestCompletedPhaseRecord`, CP:704-720), AP loops every completed record (AP:930-938); the two routes can feed different sha256s for one path into `commitStepOutputs`.

**Path-only key, latest reason wins: what is lost.** The earlier record's frozen hash and reason. Downstream need for per-record hashes after record deletion: none found. Frozen hashes are consumed only inside `commitStepOutputs` (drift compare, SH:386-396) during a commit attempt that reads a live record. After `deleteBlueprintPhaseRecords` nothing re-reads that record's list; AP on rerun returns `already-left` (AP:829) and never reaches commit; CP recomputes `latestCompletedPhaseRecord` on live state. A read-time report can still compare worktree bytes to a stored hash via `sha256Artifact`, but no existing consumer needs it; provenance granularity is the only loss.

**Path+hash key: duplicates.** Liveness is per path (porcelain + `sha256Artifact`), so two entries for one path (h1, h2) exit identically — operator sees duplicates until both clear together. Also conditional: unproven-root holds and `StepCommitHold` today carry no hash at all, so a path+hash design must either reach back to `FrozenStepFile` or collapse to path-only for drift/unproven entries.

**Commit-attempt key, concretely.** The `commitKey` string at each call site:
1. `dispatch:<window_key>:<opened_at>` — SC:491-493 (`commitVerifiedStepOutputs`), record path.
2. `inline:<argsPath>:<openedAt|'none'>` — SC:494-495, no-record path.
3. `phase:<blueprint>:<phase>:<enteredAt>` — AP:957 (`decide`) and CP:463-465 (`resolveGateTransition`); same key form on both phase routes (enteredAt differs: AP uses captured `enteredAt`, CP uses `snapshot.phaseEnteredAt`; both are the phase-entry timestamp).

A per-attempt key multiplies entries across the three replays for the same underlying file (dispatch:* and phase:* are different keys for the same record's holds); dedupe must happen at render or the same hold prints 2-3 times.

## P2 — Exit rules, git facts

**Existing classifiers.** `gitStatusPorcelain(pathspecs)` (GO:85-99): `git status --porcelain -uall -- <paths>`, returns changed paths only, 2s timeout. `gitStatusDetailed` (SB:233-250): same command, keeps XY per line; `parsePorcelainLine` (SB:208-228) maps `??`→`untracked`, worktree-side `D`→`deleted`, else `dirty-tracked` (`StepBaselineEntry.status`, HC:402-405). `captureStepBaseline` (SB:260-281) records only non-clean paths; absence from `baseline.entries` means clean-tracked or did-not-exist (doc HC:407-410). `sha256Artifact` (SB:158-168) null = absent/unreadable.

**(a) Empty porcelain for a path: confirmed ambiguous.** `git status --porcelain -uall -- <path>` prints nothing for all of: tracked+clean; ignored (— `--ignored` is not passed by GO:85 or SB:233); untracked-and-now-missing / never-existed. A tracked file deleted on disk shows ` D`, not empty. So empty ⇒ {clean-tracked, ignored, untracked-gone}; B's "empty status alone does not prove tracked" is confirmed — needs an `ls-files`-style check.

**(b) Tracked-in-HEAD vs untracked vs ignored: no in hook code.** Zero `git ls-files`/`check-ignore` usage under `.claude/hooks` and `.claude/workflow/scripts` (test/fixture scripts and other skills' tests use them — `skills/admin-factory-update/test/release-strays.fixtures.ts:52,74`, `fixture-harness.ts:150,168-169` — but nothing the commit/report path can call). `checkout-guard-shared.ts:81` passes `--ignored` to status for whole-tree dirty checks, not per-path classification; the baseline parser would misread `!!` lines as `dirty-tracked` anyway. A tracked+clean exit per B's wording requires a new helper (`ls-files --error-unmatch` or equivalent).

**(c) Ignored held path: mostly unreachable.** Blocklist (SB:21-28): `.spec/`, `.temp/`, `.claude/.env`, `*.token`, `node_modules/`, `*.hook-state.json` — applied in `normalizeDeclared`, `classifyFrozen`, `captureStepBaseline`, `commitStepOutputs`, `captureTerminalSnapshot`. Ignored-by-.gitignore is NOT blocklisted, but porcelain omits ignored files, so a declared output under an ignored root never enters baseline, freeze, or holds — it is silently invisible to the whole step-commit system today (not a new report gap). The only ignored-and-held case is a previously tracked held file whose path later gets ignored or deleted: untracked-gone and ignored collapse to the same porcelain-absent signal, so "drop when gone" and "drop when ignored" are the same read-time rule; distinguishing them needs `check-ignore`.

## P3 — Crash gap (B F8)

**AP order.** `decide` runs inside `withProgression`→`mutateHookStateStrict` (HC:1063): `deleteBlueprintPhaseRecords(state, blueprint, phases, advancement.to)` at AP:927 (only when `advancement.to !== 'completed'`), then commit context read at AP:930-938 from the in-memory `records` list captured at AP:860 (post-delete in memory, still intact in the local array). Mutation persists at `persistHookStateUnlocked` before returning. `commitStepOutputs` runs after, at AP:992, inside `main` — sequential statements, same process, but a crash between persistence and the call loses it.

**CP order.** Same shape in `resolveGateTransition`: sources/commitKey captured at CP:456-465, `deleteBlueprintPhaseRecords` at CP:467 inside the same `withProgression` callback; `commitStepOutputs` at CP:518-527 runs after the mutation returns (fail-open `console.error "step commit warning"`). `transientSkipTarget` (CP:269) only fabricates an in-memory gate for skip-without-persisted-gate; the transition still goes through `withProgression`, same ordering.

**Completion route: no sweep-before-commit gap.** SC runs `commitVerifiedStepOutputs` (freeze+commit) at :794/:833 before `processProgression` (:804/:838). Auto-advance inside `processBlueprintProgression` does sweep records (PC:479) with no commit call at all — that is the "records die, only each dispatch's own completion commit already ran" case, not a crash gap for the commit; holds from that last commit still need the durable record written at commit time.

**Gap verdict: confirmed, and it loses the commit itself today.** The phase: commit is a side effect the sweeping mutation does not perform; a crash in the persisted-but-uncommitted window loses both the commit and any report of its holds. On retry, AP is `already-left` (never reaches commit), CP's gate is gone. The report inherits a pre-existing commit-loss window rather than introducing a new report-only hole.

**B's pending-entry fit.** `mutateHookStateStrict` persists whatever the callback leaves on `state`; both callbacks already compute `sources` before the delete line, so writing entries into a new top-level field inside the same callback is structurally trivial (one assignment in each of AP:decide, CP:resolveGateTransition). The new field must be registered in `preserveStrictOwnedState` (HC:946-1017) or a stale `writeHookState` snapshot erases it (pattern at HC:1044). Note: records are NOT deleted when `advancement.to === 'completed'`, so blueprint-final closes have no sweep and no gap. "Resolve after commit" needs either a second mutation or the in-commit durable write updating the same entries.

## P4 — clean:state / resetState

**Script.** `package.json:187` `clean:state` = inline `bun -e`: builds targets `.spec/orchestrator/.hook-state.json` + `.spec/orchestrator/agent-ledger` plus the same pair under every `.spec/workspaces/<ws>/orchestrator/`; `fs.rmSync(recursive,force)` each existing target, `console.log('Removed', target)` per removal or 'Already clean'. It never reads hook state contents, never calls `resetState`. Invokers: `clean:all` (`bun run clean:state && clean:scratch`, package.json:189) and operator manually; no test, fixture, or automation calls it (grep shows only docs/issues references). Print-before-wipe is NOT a one-line addition — the script is pure rm over paths; printing the live list means importing the reader (TS module, can't `require` from `bun -e` CJS trivially) or rewriting the script. D already withdrew this in rebuttal-D R7. B's "limit" framing stands.

**Backup nuance.** `clean:state` deletes `.hook-state.json` but not `.hook-state.json.bak` (backup written by `backupStateFile`, HC:900). `readHookStateFromDisk` (HC:866) only attempts .bak recovery when the primary exists and is corrupt, so post-wipe the .bak is never read — the record is gone in practice; a fresh state write overwrites .bak. `resetState` (HC:1084) does delete .bak too.

**resetState callers.** Definition HC:1083-1099 (escape hatch; deletes state+bak+tmp+lock+agent-ledger). Callers: `.claude/hooks/tests/harness/index.ts` (`resetHookState()` = invalidateCache+resetState, used by test suites incl. `ledger-harness.ts`), and two workspace tests (`.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts`, `v2-blocked-entry.test.ts`, `chain-design-close.test.ts`). Zero production/session-reset callers — merged claim confirmed.

## Verdicts

- P1: C's "same path, different frozen hash" scenario is real; nothing downstream needs per-record hashes post-deletion (path+hash buys provenance only, at the cost of duplicate live entries); B's commit-attempt key floods the report across the 2-3 key forms per file; A/D's path-key + derived liveness is the minimal sufficient identity.
- P2: B's "empty status ≠ tracked" confirmed — a tracked+clean proof needs a new `ls-files`-class helper; missing/ignored/untracked-gone are indistinguishable without `check-ignore`, which is also absent; ignored is practically unreachable for declared outputs anyway.
- P3: B F8 confirmed on AP+CP; gap loses the commit itself, not just the report (pre-existing window); pending-inside-sweep fits the mutation structure; completion route has no sweep gap; `to==='completed'` has no sweep.
- P4: B's limit confirmed; D's print-first is not a one-liner (script is pure rm, no state read); D already withdrew it; no production resetState caller.
