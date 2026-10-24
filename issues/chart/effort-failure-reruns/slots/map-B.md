# Independent territory map, Slot B

Date: 2026-10-21. Read only the assigned brief within this chart's slots folder. No implementation or state edits. Evidence below is inspected local code/docs unless labelled otherwise. No tests or live consumer run performed.

## Findings

- F1: The suspected cause is confirmed against live code. The effort rule selects pinned mismatch failures, then admits only if every selected entry matches the invocation (`.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:99`, `:106`). Two failures for different non-null handoff paths cannot both match a normal handoff rerun. The rule blocks the very recovery it prescribes. A failure on another skill or phase has the same effect. This is code-confirmed, not an independent replay of the reported nine-worker incident.
- F2: Changing only the admission quantifier is insufficient for all currently admitted forms. Admission compares paths through `normalizeRepoRelative` and skips path comparison when either path is null (`verification-gate-failure.ts:126`). Clearing uses literal string equality when the stored path is non-null (`.claude/hooks/posttool/skill-completion.ts:836`). Thus a new dispatch with an equivalent path spelling can be admitted but fail to clear the old entry. Admission also explicitly permits positional direct-mode reruns whose failure stores raw arguments (`.claude/hooks/tests/effort-failures.test.ts:278`), but completion can fail to match those arguments. A stored null path already matches any same-skill, same-phase completion in both matchers.
- F3: Ordinary exact-path verified reruns do clear the prior dispatch's entry. The verified branch calls `clearMatchingEffortFailures`, which matches across dispatch IDs (`skill-completion.ts:828`, `:917`). Only verified guarded evidence does this. Unverified and no-model-request completions do not clear prior mismatch entries through that branch. Evidence is recorded before log/delivery acceptance (`skill-completion.ts:217`), so effort resolution and successful work completion are separate properties.
- F4: Clearing the last effort entry removes the effort-specific phase-close refusal. `pendingRefusals` enumerates surviving entries for the closing phase (`.claude/workflow/scripts/advance-phase.ts:691`). `clearEffortFailure` deletes the matching triage problem and acceptance while preserving historical hard-break facts (`.claude/hooks/infrastructure/hook-state-tracking.ts:1419`). Its problem ID reproduces the written hard-break problem ID (`.claude/hooks/infrastructure/hook-state-core.ts:245`). The later triage backstop explicitly skips effort-boundary hard breaks (`advance-phase.ts:741`). Therefore no additional effort-history purge is needed. Actual closure still requires successful completion, manifest/gate coverage, and absence of other refusals (`advance-phase.ts:844`, `:849`, `:880`). Do not claim the entire phase closes from entry deletion alone.
- F5: Reconciliation is not a general escape from this deadlock. It targets pending inline completions and deferred progressions, not every mismatch failure (`.claude/hooks/scripts/effort-evidence-reconcile.ts:269`). Its verified/no-model-request branches clear their own dispatch ID (`:229`, `:301`). Inline reconciliation can also write raw argument paths when the dispatch is unavailable or already claimed (`.claude/hooks/pretool/pretool-skill.ts:147`, `:155`, `:172`). Rerun matching must therefore handle persisted forms, rather than assuming every old value is canonical.

## Material forks

### D1: Which recovery invocation bypasses the effort veto?

- O1: Admit a Skill invocation matching at least one active pinned mismatch. Keep all entries until verified evidence clears their matching work. Pick this. It enables independent repairs without permitting unrelated work. Cost: small rule change plus regression coverage. A remaining mismatch continues to block unrelated spawns and phase closure.
- O2: Require the rerun to match every mismatch. Reject because this is the confirmed deadlock. Serializing future workers would not repair existing state and would unnecessarily reduce concurrency.
- O3: Ignore every effort veto for the failed skill/phase, or clear entries on admission. Reject because unrelated handoffs could proceed or an unsuccessful retry could erase the evidence. Over time this would make a recovery exception act as a general bypass.

Evidence: better-than-training, inspected code, `verification-gate-failure.ts:99`, `:106`, `:126`, `skill-completion.ts:909`, date above. Operator outcome: `issues/chart/effort-failure-reruns/INTAKE.md`, Scope and Expected behavior, requests repairing named failures one at a time. No named practitioner consulted because the disputed mechanism is local code.

### D2: What identity must admission and clearing share?

- O1: Use one shared rerun-identity predicate for both, with case-insensitive skill, equal phase, and normalized non-null handoff paths. Preserve the existing null stored-path wildcard. Explicitly settle null invocation paths and raw positional arguments before implementation. Pick this direction. Cost: a small helper and two callers, with paired admission/clearing tests. Sharing the predicate removes future drift between the two checks.
- O2: Independently patch both matchers. Reject as the default because their present divergence demonstrates the maintenance risk. Slightly fewer initial edits do not remove that failure class.
- O3: Normalize only newly written state. Reject as the sole fix because existing failures are the reported problem and inline raw arguments are not file paths. A migration adds machinery without replacing the need for correct comparison.

My pick for the unresolved boundary is strict identity when a failure records a concrete handoff path: a missing invocation path must not count as rerunning that handoff. Preserve positional direct-mode recovery by comparing its actual raw arguments consistently at both boundaries, rather than treating null as proof of every possible argument set. A raw argument string is not a path. This changes the existing admission-only positional test, so A must explicitly record the intended compatibility contract. If scope instead preserves the current broad null-invocation wildcard, clearing must share it too, and the contract must acknowledge that one pathless verified run could clear several concrete-path failures in the same skill/phase. I do not recommend that broad clearing behavior.

Evidence: better-than-training, inspected code, `verification-gate-failure.ts:136`, `skill-completion.ts:839`, `.claude/hooks/infrastructure/paths.ts:85`, `pretool-skill.ts:155`, `effort-failures.test.ts:278`, date above. The raw-argument issue is not hypothetical: it already has an admission test. Confirm the completion-side representation in implementation planning before choosing its exact helper signature.

### D3: What proves the destination is delivered?

- O1: Prove admission, selective clearing, and actual phase advance together in fixture-based hooks. Pick this. Seed two pinned mismatches on different handoffs in one phase, admit rerun A, complete with verified evidence, assert only A disappears and close still refuses B, then repeat B and assert advance succeeds with all ordinary completion requirements satisfied. Cost: one focused scenario using existing replay machinery, plus predicate boundary cases.
- O2: Add only an admission unit test. Reject because it cannot expose F2 or a later phase-close refusal.
- O3: Require paid live model reruns or repair the reported consumer state manually. Reject for this framework fix. The quantifier, persisted-state matching, and close behavior can be exercised deterministically with real temporary hook state and transcript fixtures. Consumer remediation is outside this map's destination.

Evidence: better-than-training, inspected tests, `.claude/hooks/tests/effort-failures.test.ts:242` tests concurrent unrelated blocking, `:264` tests a single admitted rerun, `:585` tests exact-path cross-dispatch clearing. None of those combines the reported sequence. `.claude/hooks/tests/phase-advance-replays.test.ts:811` through its named test already demonstrates evidence reconciliation followed by actual successful phase advance, but starts from unverified evidence, not two mismatches. Original design, `issues/closed/opus-effort-tiers/effort-dispatch-guard/design.md`, Binding decisions, calls for real fixture state, allowed neighbours, concurrent effort failures, and single-dispatch reconciliation. Date above.

## Practitioner questions and lifetime pitfalls

- Q1: Can admission prove which work a positional invocation reruns when its normalized handoff path is null? Trace actual args into the new dispatch and completion before settling D2. This is the non-obvious compatibility question the report leaves open.
- Q2: Does the regression use a new dispatch ID and a different accepted spelling of the same handoff? Reusing the old ID exercises the unconditional ID-clear branch and can hide broken identity matching.
- Q3: Does a mismatching or unverified retry preserve the prior failure, and does success for handoff A leave B blocked? Require these neighbours to prevent recovery from becoming forgiveness.
- Q4: Can other admission gates independently refuse the fixture rerun, such as an existing DONE log collision? Use legitimate successful fixture logs and rerun state. Do not broaden this effort fix into other gates. `pretool-skill.ts:396` shows that independent refusal.
- R1: Two matchers drift again. Remove the duplicated identity rule through D2.
- R2: Tests pass while the phase remains stuck. Require D3's intermediate refusal and final advance, including absence of the cleared entry's open triage problem.
- R3: Broad null matching erases failures for work never rerun. Settle null and raw-argument identity explicitly, retain concrete handoff boundaries, and test the rejection neighbour.
- R4: Historical effort facts are deleted unnecessarily. Keep history. Resolve current entries through `clearEffortFailure`, since current closure already excludes historical effort facts.

## Scope recommendation

One outcome and one leaf: repair effort rerun admission and its shared clearing identity, with completion-to-advance regression coverage. No resumed-worker effort policy changes, reconciliation redesign, phase-close weakening, state migration, or manual consumer edits. D2's pathless/raw-argument identity is the only material compatibility question I would carry into A's synthesis. The exact-handoff multi-failure case is already settled by the requested destination and inspected code.
