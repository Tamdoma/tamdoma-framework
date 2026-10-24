# Design: effort-rerun-identity

## Binding decisions, verbatim

### admission-rule (issues/chart/effort-failure-reruns/forks/admission-rule.md)

A's pick under autopilot, 2026-10-21: 1a. Admit a Skill spawn when it reruns at least one open pinned mismatch failure under the shared rerun identity (fork rerun-identity); otherwise block and list every open failure. Reason: it is the original design's per-failure intent, the smallest change, and the others keep blocking unrelated spawns and phase close, so nothing builds on unretried work. Rejected: 1b coarsen to skill+phase (a same-skill spawn on a new handoff bypasses), 1c one verified rerun clears all same skill/phase failures (erases evidence for work never rerun), 1d operator clear command or per-skill scoping (weakens the veto with no need). No consultant dissent.

### rerun-identity (issues/chart/effort-failure-reruns/forks/rerun-identity.md)

A's pick under autopilot, 2026-10-21: 2a.
- One rerun-identity predicate on (failure, skill, phase, handoff path): skill equal case-insensitively; phase equal; for a skill whose registry `argumentKind` is `handoff`, a failure with a non-null path matches only an equal `normalizeRepoRelative` rerun path and a null rerun path does not match; a null failure path matches any; for any other argument kind the path is not compared.
- One shared clear (own dispatch id plus every failure the predicate matches) runs at every place that resolves effort on verified evidence: `recordEffortEvidence` in skill-completion, the record-less verified branch of `reconcileOneInline` in pretool-skill, and the verified pending-entry and deferred-progression paths of the reconcile CLI. A site that already reaches `recordEffortEvidence` through `completeDispatch(dispatch, ...)` needs no second call.
- No writer change and no state migration. `no-model-request` keeps today's own-id behavior and gets no matching clear (off route).
Reason: it removes every admitted-but-never-cleared path the exchange found with one identity and one clear, and keeps positional identity as the repaired design defines it (`issues/closed/opus-effort-tiers/effort-dispatch-guard/implementation/repair-3.md`). Rejected: 2b normalise in clearing only (leaves positional and record-less paths admitted but never cleared); 2c store a null path for positional at the writers (still needs a legacy-entry rule, which argument kind gives without migration).

### proof (issues/chart/effort-failure-reruns/forks/proof.md)

A's pick under autopilot, 2026-10-21: 3a, deterministic tests through the real rule, completers, reconcile CLI and one real phase advance, using only the existing test runner and fixture pattern; no live run and no new machinery. Bug criteria show red on main first. Reason: every property is local hook-state logic. No consultant dissent. (A,C) Rejected: admission unit test only (misses the clear and close); paid live consumer rerun (no model behavior under test).

### Excluded binding decisions

Off route, not this leaf: slot-rendered reruns (failures storing a `meta-batch-slot-N` name), `no-model-request` matching clear, unpinned-skill close asymmetry, gate and checker match-all.

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no auth, secrets or outside calls are involved. Each done-criterion is proven by a test through the real hook entry points on real temporary hook-state files, following `.claude/hooks/tests/effort-failures.test.ts` (rule and `completeDispatch`), `.claude/hooks/tests/pretool-skill.test.ts` (spawned pretool hook, for the record-less inline branch), `.claude/hooks/tests/effort-evidence-reconcile.test.ts` (spawned reconcile CLI, for pending-entry and deferred paths) and `.claude/hooks/tests/phase-advance-replays.test.ts` (real phase advance); no mocked state layer. (A,C) Criteria 1 to 6 and the admission half of criterion 7 are bug fixes and show red on main before the change; the clearing half of criterion 7 is already green and shows one deliberate break turning red. (A,C) The existing test at `effort-failures.test.ts` "positional re-run with no handoff path matches a failure storing raw args" uses `dev-a`, a handoff-kind fixture; it is a false expectation under the new identity and is repointed at a positional pinned fixture (criterion 4), not deleted. No live run, no new machinery: the spawn-and-seed helpers in `pretool-skill.test.ts` and `effort-evidence-reconcile.test.ts`, the replay pattern in `phase-advance-replays.test.ts` and the fixture writers in `effort-failures.test.ts` are the repo's existing helpers; a positional pinned fixture skill is added in each file whose criterion needs one. (A,C)

## Leaf architecture

Owned surfaces:
- `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts`: effort-failure block admits when some open pinned mismatch matches; `isEffortFailureRerun` replaced by the shared predicate. The block message keeps listing every open failure.
- The shared predicate and shared clear: one exported pair in a module that the rule, `skill-completion.ts`, `pretool-skill.ts` and `effort-evidence-reconcile.ts` can all import without a cycle. Open for the plan: which module (candidates: `hook-state-tracking.ts`, which owns `clearEffortFailure` and already imports `normalizeRepoRelative`; the predicate also needs `getSkillByName` from `skill-registry.ts`).
- `.claude/hooks/posttool/skill-completion.ts`: `clearMatchingEffortFailures` and `effortFailureRerunMatch` replaced by the shared clear and predicate.
- `.claude/hooks/pretool/pretool-skill.ts` `reconcileOneInline`: on verified evidence in the record-less branch, run the shared clear with the pending entry's skill, phase (`direct-mode` when the args parse to no handoff) and args path.
- `.claude/hooks/scripts/effort-evidence-reconcile.ts`: the verified pending-entry path and the verified deferred-progression path run the shared clear instead of the own-id `clearEffortFailure`; `no-model-request` keeps the own-id clear. The branch that calls `completeDispatch(dispatch, ...)` already reaches `recordEffortEvidence`.
- `.claude/hooks/scripts/recheck-completion.ts` verified path: Open for the plan: confirm its completer reaches `recordEffortEvidence` with evidence (comment there says it does); if not, run the shared clear there too.
- Tests in `.claude/hooks/tests/effort-failures.test.ts`, `.claude/hooks/tests/pretool-skill.test.ts`, `.claude/hooks/tests/effort-evidence-reconcile.test.ts` and `.claude/hooks/tests/phase-advance-replays.test.ts`, plus a positional pinned fixture skill alongside the existing handoff fixtures where a criterion needs one. (A,C)
- `.claude/hooks/checksums.json` if the repo's hook verify requires regeneration after hook edits.

State the change alters and its consumers:
- `effort_failures` entries are removed in more cases. Consumers: `advance-phase.ts` `pendingRefusals` (refuses per remaining entry; relies on cleared entries being gone), `recheck-completion.ts` step refusals (names entries by phase), `select-mockup.ts` (deletes entries for its phase), and the rule itself. `clearEffortFailure` already removes the entry's triage problem and acceptance (`hook-state-tracking.ts` `clearEffortFailure`); the shared clear calls it per entry and adds no other state change.
- Admission now admits a rerun of one failure while others are open. Consumer: deferred and close logic still hold the other failures; nothing else reads admission results.
- Path identity: the predicate reads the skill's `argumentKind` from the registry at match time. Open for the plan: behavior when the failure's skill is absent from the registry (today such entries are already filtered out at admission by the pin check; clearing must still clear an exact own-id match).

Exclusions with owners: slot-rendered rerun identity, `no-model-request` matching clear, and gate/checker admission are not in this leaf and have no owner in this handoff (chart Off route).

Dependencies: none.
