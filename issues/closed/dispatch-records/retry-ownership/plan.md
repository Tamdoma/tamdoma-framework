# Plan: retry-ownership

Blocked completions never freeze their outputs, so a retry's admission baseline counts the predecessor's pages as untracked and they are held or dropped. This plan gives a blocked attempt a terminal output snapshot plus a work identity fixed at admission, carries both (with the baseline) into the append-only attempt record across same-key replacement, and lets a verified retry claim the predecessor pages its admission bytes and its own verified coverage prove.

## Decisions

- D1. `WorkIdentity` is stamped on the `SkillDispatch` at admission, inside `openDeclaredOutputAuthority` (which already parses the handoff and reads no lock), and passed through `openDeclaredOutputWindow` verbatim. Fields: `skill` (dispatch skill name), `handoff_path` (normalized), `blueprint` (string | null), `bindings` (record), `phase` (string | null), `phase_entered_at` (number | null), `units` (sorted `handoffUnitIds` from the parsed handoff). Blueprint fields come from one `readEffectivePhaseSnapshot()` read at admission; direct-mode records carry `blueprint: null, bindings: {}, phase: null, phase_entered_at: null`. Two identities are equal by canonical JSON. Rationale: the design fixes identity "at its admission" and requires units not re-read from the mutable handoff — the work.items list of unit ids is fixed here; the retry's items (needed for coverage mapping) differ only if the item set differs, which the sorted-units field does not detect, so `units` alone would be too weak when outputs are re-targeted. The item→output_path map used for coverage is re-parsed from the record's `handoff_path` at freeze time (D5), and an item whose `output_path` changed after admission names a page that no claimant snapshot could equal anyway (hash gate).
- D2. A terminal output snapshot is computed in `finalizeDispatchRecord` (skill-completion.ts) when `result.outcome === 'blocked'`, before the `finalizeDispatch` mutation, from the record's declared roots (`record.baseline?.roots` falling back to `resolveStepOutputs(handoff)`). `captureTerminalSnapshot(roots)` in step-baseline.ts runs `git status --porcelain -uall` under literal pathspecs and hashes each reported path with `sha256Artifact` (design's open question answered: yes, reuse it). `roots: []` or a git/read failure yields `snapshot.error`, and an errored snapshot never makes an attempt eligible (treated as "no snapshot").
- D3. `verified_units` is stamped on the record only on `result.outcome === 'passed'`: the unit ids whose log-facts `result === 'done'` in the facts the completer already parsed (`readLogFacts` inside `completeDispatch`), passed into `finalizeDispatch` as a new optional argument. The completer's own log resolution and context apply; no re-parse at freeze.
- D4. `preserveAttemptRecord` copies `baseline`, `terminal_snapshot`, `work_identity`, `completion_outcome` onto the `AttemptRecord` (new optional fields; legacy records have none, which is exactly "a predecessor recorded before this change"). `units` prefers `record.work_identity?.units` over the handoff re-parse. `close-attempt-records.test.ts` and other readers see only additive fields.
- D5. Transfer evaluation lives in `freezeStepOutputs` (step-commit.ts): the freeze is the point where "transferred pages freeze with the retry's own outputs", and every later consumer (step commit, checkpoint approval, advance-phase close) already reads `record.frozen`. `classifyFrozen` stays unchanged; the retry-transfer pass runs after it and before `applyOverlapHolds`. Precedence for a page `p` claimed by attempt records of the same `window_key`:
  - claimed = `p` ∈ `terminal_snapshot.entries` of that AR, or (AR has no snapshot) `p` under that AR's declared roots (`AR.baseline?.roots` else `resolveStepOutputs` of the AR's `handoff_path`).
  - claims ≥ 2 → hold `'claimed by multiple attempts'` (ambiguous overlap).
  - exactly one claim, and:
    - claimant has no `terminal_snapshot` (error counts as none) or no `work_identity` → hold `'predecessor has no terminal snapshot'`;
    - identity ≠ the retry's → hold `'claimed by an attempt with different work identity'` (covers criterion 8: other phase entry, other skill, other walk — all differ in the stamped fields);
    - `p` ∈ claimant `baseline.entries` → hold `'page not clean at predecessor admission'` (dirty before the predecessor);
    - admission hash mismatch → hold `'changed since predecessor terminal snapshot'` where admission hash = `baseline.entries[p]?.sha256` when the entry exists, else the current file hash (a clean-tracked or absent-at-admission path matches only when bytes never moved);
    - `p` not under the retry's `baseline.roots` → hold `'outside the retry's declared outputs'`;
    - `p` not an `output_path`/`path` of a retry work item, or its `unit_id` ∉ `record.verified_units` → hold `'not covered by the retry's verified result'`;
    - else → `{path: p, sha256: <current hash>, state: 'commit'}`.
  - Unclaimed pages keep the existing classification untouched.
  Merge: an existing classified entry for `p` is replaced in place; a page git status did not report under retry roots is appended (one extra `git status -uall` under claimant declared roots that are outside retry roots finds predecessor pages declared elsewhere). Hold entries carry `sha256: null`.
- D6. `commitSourcesFor` and `advance-phase.ts` need no change: `commitSourcesFor` already yields `record.frozen` (transfers included), and the drift gate in `commitStepOutputs` is the existing check criterion 4 names. `advance-phase.ts` is an owned surface for reading only — inspected; the phase close consumes the same frozen list and unproven-hold machinery.
- D7. `bindDispatchAgent`'s claimed-record replacement copies no baseline, identity or snapshot (unchanged): it is the same-args re-dispatch fallback, not an admission. Such a record fails `baseline-missing`/`no snapshot` exactly as today.
- D8. Open design questions answered: the walk-resume/residue-verdicts work-identity reader is not on main (no such code exists), so identity is stamped per D1; coverage is read from the completer-stamped `verified_units` (D3), not the unit-outcomes store — same-id retries share `attempt_id`, so the store cannot attribute coverage to the retry attempt.
- D9. Blocked completions produced in tests go through the real completer: a log with `coverage: {residue: [obligation]}` + `result: PARTIAL` (required by `checkContradictions`) ends blocked via `LOG_RESIDUE` with the terminal rule satisfied (the completer ran — that is the merged fork-terminal-stop boundary).

## Read-first

- `.claude/hooks/infrastructure/step-baseline.ts` — `captureStepBaseline`, `classifyFrozen`, `sha256Artifact`, `isBlocklisted`, `literal`, `resolveStepOutputs`.
- `.claude/hooks/infrastructure/step-commit.ts` — `freezeStepOutputs`, `commitStepOutputs`, hold output.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`, `AttemptRecord`, `StepBaseline`, `FrozenStepFile`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `preserveAttemptRecord` (:219), same-key replacement in `openDeclaredOutputWindow` (:129), `recordDeclaredRoots`, `handoffUnitIds`.
- `.claude/hooks/posttool/skill-completion.ts` — blocked branches, `commitVerifiedStepOutputs`, `finalizeDispatchRecord`, `readLogFacts` site.
- `.claude/hooks/pretool/declared-output-window.ts` — `openDeclaredOutputAuthority` (admission entry point).
- `.claude/workflow/scripts/advance-phase.ts` — phase-close commit consumption (read-only).
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — approval-time `commitSourcesFor` consumer (read-only).
- `.claude/hooks/tests/step-commit-baseline.test.ts` — fixture patterns (temp repo, admit/complete drivers).
- `.claude/hooks/infrastructure/phase-actor.ts` — `readEffectivePhaseSnapshot`, `blueprintBindings`, `phaseEnteredAt`.
- `.claude/hooks/infrastructure/log-facts.ts` — `LogFactsUnit`, `contextFromHandoff`.

## Interfaces

```ts
// hook-state-core.ts
export interface WorkIdentity {
  skill: string;
  handoff_path: string;
  blueprint: string | null;
  bindings: Record<string, string>;
  phase: string | null;
  phase_entered_at: number | null;
  units: string[];
}
export interface TerminalOutputSnapshot {
  at: number;
  entries: Record<string, string | null>; // repo-relative path -> sha256 (null: absent/unreadable)
  error?: string;
}
// SkillDispatch: + work_identity?: WorkIdentity; + terminal_snapshot?: TerminalOutputSnapshot; + verified_units?: string[];
// AttemptRecord: + work_identity?: WorkIdentity; + baseline?: StepBaseline; + terminal_snapshot?: TerminalOutputSnapshot; + completion_outcome?: 'passed' | 'blocked';
// DispatchIdentity (hook-state-tracking): + work_identity?: WorkIdentity
// finalizeDispatch(..., outcome?, extras?: { terminal_snapshot?: TerminalOutputSnapshot; verified_units?: string[] })
// step-baseline.ts: export function captureTerminalSnapshot(roots: string[]): TerminalOutputSnapshot
```

Hold reasons stay one line per path in the existing `[step-commit] <key> held:` output.

## Checklist

Every wave has one unit, so the run is serial-solo.

### Wave 1 — state, snapshot and identity plumbing

- `.claude/hooks/infrastructure/hook-state-core.ts` — add `WorkIdentity`, `TerminalOutputSnapshot`, `verified_units`, and the four `AttemptRecord` fields.
- `.claude/hooks/pretool/declared-output-window.ts` — compute `WorkIdentity` at admission (handoff + one `readEffectivePhaseSnapshot`), pass through `DispatchIdentity`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `DispatchIdentity.work_identity`; stamp it on the record in `openDeclaredOutputWindow`; extend `preserveAttemptRecord` copies; extend `finalizeDispatch` extras.
- `.claude/hooks/infrastructure/step-baseline.ts` — `captureTerminalSnapshot`.
- `.claude/hooks/posttool/skill-completion.ts` — snapshot on blocked, `verified_units` on passed (facts already in scope), pass both through `finalizeDispatchRecord`.

### Wave 2 — transfer evaluation at freeze

- `.claude/hooks/infrastructure/step-commit.ts` — `resolveRetryTransfers` inside `freezeStepOutputs` per D5: claimant scan over `attempt_records`, precedence table, merge into `rec.frozen` before `applyOverlapHolds`.
- Depends on wave 1 (record fields it reads).

### Docs

- No separate doc is affected; hold output, module headers and the state types are the documentation. Update the `step-commit.ts`/`step-baseline.ts` header comments to name retry ownership in one line each — same file edits, not a new doc.

## Tests

New file `.claude/hooks/tests/step-commit-retry-ownership.test.ts` (fixture cloned from `step-commit-baseline.test.ts`: temp git repo, `openDeclaredOutputAuthority` admission, `completeDispatch` completions, `resolveCheckpointGate` approval, `captureStderr` for holds). Blueprint adds `auto-phase` (index 0) and `gate-phase` (checkpoint, index 1) as in the baseline fixture.

- T1 (criterion 1, 6): blueprint auto-phase, items `p1`,`p2`. Admit → write `p1`,`p2` → residue log → blocked. Re-admit same handoff (assert `attempt_records` entry keeps `baseline`, `terminal_snapshot`, `work_identity`, `completion_outcome: 'blocked'`) → verified done log → `committedFiles()` includes `p1`,`p2` and the log at predecessor bytes in one commit.
- T2 (criterion 2): same, but retry rewrites `p1`; commit carries `p1` at the retry's new bytes and `p2` at predecessor bytes.
- T3a (criterion 3): `p_pre` dirty before predecessor admission → held `'page not clean at predecessor admission'`.
- T3b: `p1` mutated between blocked completion and retry admission → held `'changed since predecessor terminal snapshot'`.
- T3c: two blocked predecessors each snapshotting `p` → retry holds `'claimed by multiple attempts'`.
- T3d: retry handoff (same path, same unit ids) drops `p2`'s item → `p2` held `'outside the retry's declared outputs'`.
- T3e: injected attempt record with no snapshot/identity → page held `'predecessor has no terminal snapshot'`, including when unmoved.
- T4 (criterion 4): predecessor blocked on `gate-phase` (checkpoint); verified retry on `gate-phase`; drift `p1` after completion; `resolveCheckpointGate({action:'approve'})` prints and holds `content drift`, HEAD keeps the committed bytes.
- T5 (criterion 5): an unrelated untracked file under retry roots dirty at retry admission → still held `'changed since baseline: untracked'` beside the committed transfer.
- T7 (criterion 7): direct-mode predecessor writes its page, is never completed (no terminal stop reaches the completer), and a re-admission replaces its unfinished record; the AR carries no `terminal_snapshot` and the page is held — a suspended or never-stopped attempt transfers nothing.
- T8 (criterion 8): predecessor blocked at `phase_entered_at: 1`; state rewritten to `phase_entered_at: 2` before retry admission (a new phase entry of the same walk) → page held `'claimed by an attempt with different work identity'`.
- T9 (criterion 9): retry log lists `u1: done`, `u2: failed` → `p2` held `'not covered by the retry's verified result'`; `p1` commits.

## Criterion proofs

1. `bun test ./.claude/hooks/tests/step-commit-retry-ownership.test.ts` (T1): `git show --name-only HEAD` and `git show HEAD:pages/p1` — the step commit contains the predecessor pages at predecessor bytes. Size: seconds. Rerun: any change to admission, snapshot or freeze.
2. Same command (T2): `git show HEAD:pages/p1` equals the retry's rewritten bytes. Seconds.
3. Same command (T3a–e): hold lines on stderr (`captureStderr`) name each reason; `git status` shows each page still uncommitted. Seconds.
4. Same command (T4): stderr names `content drift` for the page; `git show HEAD:<page>` keeps the pre-drift bytes. Seconds.
5. Same command (T5): stderr keeps the `changed since baseline: untracked` hold beside committed transfers. Seconds.
6. Same command (T1): the `attempt_records` entry (read via `readHookState`) carries `baseline`, `terminal_snapshot`, `work_identity`, `completion_outcome` after replacement. Seconds.
7. Same command (T7): direct-mode replacement of an unfinished record preserves an AR with no `terminal_snapshot`; the page stays held/uncommitted. Seconds.
8. Same command (T8): hold names different work identity across `phase_entered_at` values. Seconds.
9. Same command (T9): hold names missing coverage; sibling page commits. Seconds.

No new proof machinery; each proof is one existing runner invocation. No `merge_checks` or whole-suite requirement added — the brief names none.

## Red-run evidence

`akrogon run-check --name 'retry-ownership-criterion-tests' -- bun test ./.claude/hooks/tests/step-commit-retry-ownership.test.ts` → exit 1, `check retry-ownership-criterion-tests: 1 .../check-retry-ownership-criterion-tests-1792270859272-801309.log`: 0 pass, 12 fail. Missing behavior per test: T1 `ar.completion_outcome`/baseline/snapshot/identity undefined and pages held `changed since baseline: untracked`; T2 the two rewritten pages held `untracked`, nothing committed; T3a–e hold lines absent (each ends `nothing changed` or a plain untracked hold); T4 transferred page absent from the completion commit; T5, T7, T8, T9 hold reasons absent (`nothing changed, skipping`). The T3c counter assert shows the second blocked attempt's snapshot claim cannot exist yet (AR carries no snapshot). The `rt-t3d/other.md` artifact in T9's `committedFiles` diff is T3d's unrelated commit — per-test output roots keep it independent.

## Implementation notes

- 2026-10-17: Require a successful predecessor admission baseline before transferring any page; brief criterion 3 requires pages dirty before the predecessor to stay held, which an errored or missing baseline cannot disprove (review B F1).
