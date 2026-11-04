# Plan: copy-decision-replay

## Defect

After a `VERIFY_COPY_BOUND`, `VERIFY_COPY_RESIDUAL`, or `unanswered` `VERIFY_COPY_RESIDUAL` halt persists the run's verdict into `verdict_snapshot`, rerunning with that same verdict file and an `accept`/`repair_again` decision re-derives finding identity only from `finding.reference`. A finding the halt named without `reference` resolves `null` in `copyFindingReferences`, routes as "new", names no changed page, and halts `VERIFY_COPY_VERDICT_INVALID: new finding names no changed page` — the gate can never close (Tamdoma/tamdoma-framework#535).

## Decisions

- **D1**: `copyFindingReferences(verdict, snapshot)` in `.claude/skills/write-satellite-content/scripts/verify-network.ts` gains a replay gate as its first branch: when `snapshot !== null` and the canonical JSON of `verdict.findings` plus `verdict.bound_evidence_sha256` equals the canonical JSON of `snapshot.findings` plus `snapshot.bound_evidence_sha256`, return `verdict.findings.map((_, i) => i)` — each finding binds to its own snapshot index before new-finding routing. Otherwise the existing `reference`/pages-subset rule runs unchanged. Every consumer (`routeCopyVerdict`, `rebaseCopyDecisions`, the `awaitingRecordFor` lookup, the `copyDispositions` lookup) reads this one function, so they inherit the binding. Canonical JSON = recursive key-sorted serialization, a small private helper inside `verify-network.ts`; no shared canonical-JSON export exists in the repo (the only implementation is an unexported `canonicalJson` in `.claude/skills/_shared/libraries/homepage-design.ts`, an unrelated module — a local copy is smaller than a new cross-package export).
- **D2**: The equality test is `findings` + `bound_evidence_sha256` verbatim (canonical), not the run's `verdictSha256` — the snapshot stores no whole-verdict hash, and a whole-verdict compare would bind unrelated verdict fields (leaf-review correction C). A verdict with different findings or a different bound hash is not a replay and is judged by today's rules.
- **D3**: No `advance-phase.ts` change. Criterion 4 is a lifecycle regression test in `.claude/skills/write-satellite-content/test/phase-close.test.ts`: a failed `content-verify` dispatch record (failure evidence + hard-break via the real `recordDispatchFailure`), a later clean `content-verify` dispatch admitted through the real PreToolUse/PostToolUse/SubagentStop hooks, then `advance-phase.ts --from content-verify --gate-handoff <handoff>` succeeds; a second failed record under a different skill in the same phase still refuses.
- **D4**: `verify.md` section 5 gains one sentence: the decision rerun runs as a fresh `content-verify` dispatch, whose clean completion supersedes the halted attempt. (Absent today: `grep dispatch verify.md` finds none; the charting note anticipated this.)
- **D5**: Baseline and `rounds` semantics stay exactly as persisted; the replay gate binds identity only. Repeating the same decisions file stays a no-op through the existing consumed-decision path (`past.choice`/`past.reason` equality), and `repair_again` verdict matching still binds via `gate_handoff_id` + `verdict_sha256`, both now stable across a verbatim replay.

## Read-first

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `copyFindingReferences` (~1916), `rebaseCopyDecisions`, `applyCopyDecisions`, `routeCopyVerdict`, `awaitingRecordFor`, the gate block (~2440-2560).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — `copy cycle bound` describe, helpers `copyRepo`, `firstWave`, `seedResidual`, `COLLIDING`, `writeVerdict`, `writeDecisions`, `writeGateHandoff`, `readCopyState`, `readRepairs`/`readEnvelope`, `judgedEntries`.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — §3 verdict contract, §4 cycle bounds, §5 decisions.
- `.claude/skills/write-satellite-content/test/phase-close.test.ts` — `completeDispatch`, `writeRepairs`, `phaseHandoff`, `advance`, `resetAll`/`blueprintState`.
- `.claude/workflow/scripts/advance-phase.ts` — `checkGateRule` (~534), `recordSuperseded` (~236), `triageRefusals` (~729).
- `.claude/hooks/infrastructure/residue-triage.ts` — `hardBreakReplaced`, `attemptEvidenceClear`, `candidateClear`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `recordDispatchFailure` (~1030), `preserveAttemptRecord` (~431).
- `docs/reference-index.md`, `learnings/LESSONS.md` — no lesson reopens scope; the closest (shared-detector input preparation, 2026-10-26) only restates "trace each caller's normalization", which D1 already does via one shared function.

## Interfaces

- `copyFindingReferences(verdict: CopyVerdict, snapshot: CopyCycle['verdict_snapshot']): (number | null)[]` — signature unchanged; gains the D1 replay branch.
- New private `canonicalJson(value: unknown): string` inside `verify-network.ts`.
- Test-side: `recordDispatchFailure` exported from `.claude/hooks/infrastructure/hook-state` (re-export of `hook-state-tracking`); a local `setHookField` JSON-mutator in `phase-close.test.ts`.

## Waves

All criterion tests are written and committed on the leaf branch during plan.synthesis; waves cover the remaining product/doc work.

- **Wave 1**
  - **U1** (owns `.claude/skills/write-satellite-content/scripts/verify-network.ts`): D1+D2 replay gate and canonical serializer. All `replay:` tests and the existing `copy cycle bound` suite must pass.
  - **U2** (owns `.claude/skills/write-satellite-content/subroutines/phases/verify.md`): D4 sentence in section 5.

Two units, disjoint paths, no shared test resource, no ordering → one wave of 2. Not serial-solo.

## Files and checks

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — D1/D2 edit.
- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — D4 sentence (the one doc affected; no agent doc affected).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — new `replay:` tests (committed at plan time).
- `.claude/skills/write-satellite-content/test/phase-close.test.ts` — new criterion-4 regression test + `setHookField` helper (committed at plan time).

## Criterion → observation

- **C1** (BOUND/RESIDUAL/unanswered replay + decisions): real `verifyMain` in-process over `RepoFixture` via `runVerifyOnce`. Before: `VERIFY_COPY_VERDICT_INVALID`/`VERIFY_COPY_BOUND` on the replay; after: exit 0, `repairs: []`, `operator_dispositions` carries the reason; `repair_again` routes once, refuses on a no-affected-page residual. Proves tests: `replay: verbatim replay after COPY_BOUND accepts...`, `replay: verbatim replay after COPY_RESIDUAL...`, `replay: verbatim replay after COPY_BOUND repair_again...`. Command: `bun test --isolate -t 'replay:' ./.claude/skills/write-satellite-content/test/verify-network.test.ts`. Size: minutes. Rerun trigger: after each product edit.
- **C2** (mixed findings, floor routing, idempotent repeat): same boundary, test `replay: mixed kept and new findings...`. Decision refs bind `f0` (kept-by-reference member) and `f1` (new member) exactly as the halt named; `cross_site_sentence_repeat` floor items still route; a second identical run leaves state and envelope byte-identical.
- **C3** (changed verdict): same boundary, test `replay: a changed verdict is judged by today's rules`. Arm 1: same `bound_evidence_sha256`, different finding text → `COPY_VERDICT_INVALID`. Arm 2: different `bound_evidence_sha256` (evidence edited) + a judged-entry change on a bound page → accept voided, `VERIFY_COPY_RESIDUAL`, consumed empty, awaiting keeps `f0`.
- **C4** (lifecycle): spawned real hooks + `advance-phase.ts` over a `TEMP_ROOT` spec root, test `content-verify gate closes after a halted dispatch is superseded by a decision-bearing completion` in `phase-close.test.ts`. Before: advance refuses `carries failure_evidence and is neither superseded nor accepted`; after: `content-verify -> done`, halted attempt preserved as failed in `attempt_records`, unrelated different-skill failure still refuses. Command: `bun test --isolate -t 'halted dispatch' ./.claude/skills/write-satellite-content/test/phase-close.test.ts`. Size: minutes. Rerun trigger: after each product edit.

## Condition trace

- **CD1** (D1 equality must cover findings AND bound sha — a findings-changed or sha-changed verdict must not identity-bind): case = C3 test arm 1; violation edit = drop the findings half of the equality (sha-only). Red shown below.
- **CD2** (D1 must bind each finding to *its own* index — `f<i>` decisions name the finding the halt named): case = C1/C2 tests asserting per-ref dispositions and routed repairs; violation edit = return `[null]`s (gate absent) — the planned tests' primary red.
- **CD3** (D5 repeat must charge nothing): case = C2 test's second identical run asserting byte-equal state/envelope; violation edit = make replay resolve `null` (gate absent) — same primary red.
- **CD4** (D3 supersede only same-skill/phase/blueprint completions): case = criterion-4 test's second arm; violation edit = `recordSuperseded` returning `false`. Red shown below.

## Red evidence (planning)

All runs through `akrogon run-check`; logs under `implementation/`.

- **C1–C3 primary red** (`check-replay-tests-1793713174673-3572388.log`, exit 1): all 5 `replay:` tests fail — `VERIFY_COPY_VERDICT_INVALID: new finding names no changed page` on the verbatim rerun (BOUND accept, BOUND repair_again, RESIDUAL, mixed, changed-verdict arm B). This is the defect itself.
- **C4 green-then-violation** (`check-lifecycle-test-1793713377403-3581015.log`, exit 0): the lifecycle test passes on the live tree — expected, the criterion is a regression lock for existing `recordSuperseded`/`hardBreakReplaced` behavior.
- **CD4 red** (`check-lifecycle-red-cd4-1793713381753-3581695.log`, exit 1, temp edit discarded): `recordSuperseded` forced to `false` → advance refuses `carries failure_evidence and is neither superseded nor accepted`, test fails.
- **CD1 red** (`check-replay-red-cd1-1793713394589-3583177.log`, exit 1, temp edit discarded): sha-only equality → changed-text verdict binds by index and re-halts `VERIFY_COPY_BOUND` instead of `VERIFY_COPY_VERDICT_INVALID`, test fails.

## Test commit

Tests land on the leaf branch before product code; the two added cases in existing test files carry the `Test-Change` trailer.
