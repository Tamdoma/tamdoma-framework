# Opening map: repair-batch-phase (slot C)

Date: 2026-10-21. Evidence tier key: operator = intake/operator words, practitioner = documented lane contracts in repo docs, better-than-training = live code/git I inspected (path:line), model-knowledge = my inference, marked as such.

Blind-work note: I did not read any slot file. One repo-wide grep returned two snippet lines from an untracked slot file in its result list; both lines only restated the two guard locations already named in INTAKE.md. Nothing below uses slot content.

## Verdict on the suspected cause

Confirmed, with one correction to the history question.

- F1 The block is exactly as reported. `skillPhaseDeclarationError` admits a blueprint handoff only when some phase matches `phase.name === handoff.phase && phase.skill === skillName` (`.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts:46-61`). Slot identity is resolved to the worker skill before this check (same file, `run`), so a `meta-batch-slot-<n>` dispatch is judged as `write-satellite-batch` and refused with the reported message. Tier: better-than-training.
- F2 Fixing F1 alone moves the refusal one step. The same rule then calls `validatePhaseSequence`, whose `resolveNamedPhase` returns `phase-skill-mismatch` when `phase.skill !== requestedSkill` (`.claude/hooks/validation/validate-phase-sequence.ts:232-248`). Both checks must change, as the reporter said. Tier: better-than-training.
- F3 The disagreement with the schema checker is real: `.claude/hooks/validation/validate-handoff-schema.ts:245` already accepts `candidate.skill === h.skill || candidate.repairs_with === h.skill`. So today the handoff is valid at schema time and invalid at dispatch time. Tier: better-than-training.
- F4 The "did it ever work after 969d8c8de" question: there is no window in git history where this lane could pass. The declaration guard predates `repairs_with` (guard introduced 2026-07-17 in 854b5bb52; `repairs_with` introduced 2026-09-13 in 8803fbefb; slot pool 2026-09-18 in 969d8c8de only added slot-to-worker identity resolution to the same check, per `git show 969d8c8de` on `phase-sequence.ts`). Before the slot pool, batch skills were invoked directly as forked `Skill` calls, which hit the same Skill-only guard. Tier: better-than-training (git), plus model-knowledge inference that no unrecorded path bypassed it. Closed leaves under `issues/closed/` touching `repairs_with` are the introducing design work (skill-lane-rebuild, blueprint-phase-split), not a later repair of this guard.

## What happens after the guard (checked, not assumed)

- F5 Ordering passes. A repair runs while the gate phase is current, so once the target resolves, the slot-position check sees requested slot = current slot and allows it (`.claude/hooks/validation/validate-phase-sequence.ts` `validateSlotPosition` / `validateResolvedTarget`). A repair dispatched after advancing also passes as a return to an earlier phase. Tier: better-than-training.
- F6 Posttool verification accepts a repair completion. Deliverable verification matches the phase by name only (`.claude/hooks/posttool/posttool-core.ts:105-113`), and the step-commit position also resolves by phase name only (`.claude/hooks/posttool/skill-completion.ts` `blueprintCommitPosition`, ~1043). Tier: better-than-training.
- F7 Posttool progression does not attribute a repair completion, and today that is harmless. `getMatchedPhaseIndex` requires `phase.skill === skillName` (`.claude/hooks/posttool/posttool-core.ts:126-141`), so a repair batch produces no progression record. For a `repairs_with` phase the intended progression outcome is "do not advance" anyway (`posttool-core.ts:437-442`), so the visible effect is only a missing INFO log line. It becomes a real defect only if a future phase combines `repairs_with` with `checkpoint` or a `parallel-with` cohort, where the gate skill's completion and the repair's completion would need different treatment. Tier: better-than-training for the code path, model-knowledge for the future-combination risk.
- F8 Gate close accepts the documented flow, with two sharp edges. `advance-phase.ts` collects phase records by blueprint + phase only, any skill (`.claude/workflow/scripts/advance-phase.ts:136`), and `checkGateRule` requires `--gate-handoff` to be the latest-opened record (`advance-phase.ts:488-496`). Edge 1: this works only because the documented flow reruns the gate after repairs, making the rerun the latest record; closing right after repairs without a rerun is refused naming the repair handoff as latest. That refusal is arguably correct (no accepting gate run exists yet) but the message will confuse. Edge 2: a repair record with `failure_evidence` blocks the close unless a later clean completion of the same skill (the repair skill) supersedes it or it is accepted (`advance-phase.ts:226` `recordSuperseded`, same-skill only; failure loop inside `checkGateRule`). A clean gate rerun does not supersede a failed repair. Tier: better-than-training.
- F9 Dual-flag phases (both `parallelizable` and `repairs_with`) are already handled at close: repair records are excluded from manifest generation coverage (`advance-phase.ts:200` `isRepairRecord`, used in `checkManifestRule`). Tier: better-than-training.
- F10 Route handling does not block batch repairs today. Repair handoffs carry no `route` (`.claude/skills/_shared/scripts/batch-size-fit.ts:70-97`), so schema validation falls back to the gate phase's route (`.claude/hooks/infrastructure/subroutine-registry.ts:155-167`). This only errors if the repair skill declares a routes map that lacks the gate's route (`validate-handoff-schema.ts` `validateRouteContracts`, ~1236-1270). No current `*batch*` skill declares `routes:` (checked all `.claude/skills/*batch*/SKILL.md`, 2026-10-21), so this is a latent trap, not a current block. Tier: better-than-training.

## Forks

### D1 Which skills does a gate phase admit?

- O1 `phase.skill` or `phase.repairs_with` (mirror `validate-handoff-schema.ts:245`).
  - Breaks/invites: the per-producer dispatch in Repair Lane step 4 (`.claude/workflow/orchestrator/parallel.md:197`) dispatches skills named by each entry's `producer`, which can differ from both. Those handoffs already fail the schema checker today, so O1 leaves that sub-lane exactly as broken as it is now, no worse.
- O2 O1 plus any skill named as a `producer` in the repairs envelope the handoff points at (`inputs.manifest_path` is the repairs file for repair handoffs, `.claude/skills/_shared/scripts/batch-lane.ts:547,604`).
  - Breaks/invites: the pretool guard must read and parse a workspace file on every blueprint Skill dispatch, and admission becomes "a data file names this skill" instead of "the blueprint names this skill". That widens the trust surface and adds a file-read failure mode to a hot guard. It also has no reported failing case yet.
- O3 Admit the repair skill only when the handoff is provably a repair handoff (work items carry `repair: {kind, items}`), not for any handoff naming that skill + phase.
  - Breaks/invites: tighter, but the phase-sequence rule currently never inspects work-item internals beyond `work.items` ids (`phase-sequence.ts` `phaseRequest`); the schema checker (F3) does not make this distinction either, so O3 reintroduces a disagreement in the other direction. A non-repair dispatch of the batch skill into the gate phase is already constrained by the batch skill's own input manifest.

Pick: O1. It restores one shared meaning of "skill admitted by this phase" across the schema checker and both guards, matches the blueprint as the single source of that fact, and costs two small predicate changes. Reject O2 (no evidence of a live producer-dispatch failure; if one appears it is a separate chart with its own evidence). Reject O3 (adds a second, divergent admission rule to guard against a dispatch shape no tool produces).

### D2 One shared predicate or the same edit in three places?

- O1 Add one predicate in `.claude/hooks/infrastructure/phase-actor.ts` (the module that owns `ParsedPhase`, `phase-actor.ts:57`) and use it in `phase-sequence.ts`, `validate-phase-sequence.ts`, and `validate-handoff-schema.ts:245`. All three already import from `phase-actor.ts`.
  - Breaks/invites: slightly larger diff; removes the whole disagreement class (F3 happened because two copies drifted).
- O2 Repeat `|| phase.repairs_with === skill` in the two guards, leave the schema copy as is.
  - Breaks/invites: smallest diff; the next admission rule change (for example a future second repair-like field) can drift again in exactly the way that caused #317.

Pick: O1. Cost is one exported function and three call-site swaps. The bug being fixed is a drift bug; fixing only the symptom copies keeps the cause.

### D3 Does the canonical phase target need to say "resolved via repairs_with"?

- O1 No marker. `resolveNamedPhase` returns the same `resolved` shape; consumers get the gate phase and its index.
  - Breaks/invites: a consumer that assumes `resolved.phase.skill === requestedSkill` would mis-attribute. I found no such consumer in `.claude/`: canonical-target consumers are the phase-sequence rule and tests (grep of `CanonicalPhaseTarget|validatePhaseSequence` under `.claude/`, 2026-10-21). Posttool progression does its own matching and is unaffected either way (F7).
- O2 Add a role marker (for example `via: 'skill' | 'repairs_with'`) to the resolved shape.
  - Breaks/invites: type churn across every constructor of the union for a distinction no current consumer reads. If F7's future-combination case ever becomes real, the marker belongs to that work.

Pick: O1, with one guard: the mismatch error message should name both admitted skills (`uses X (repairs_with Y), not Z`) so the next refusal is self-explaining. Reject O2 as speculative.

### D4 Scope: also fix the handoff-drafting identity check?

`.claude/hooks/infrastructure/handoff-resolver.ts:649-663` throws a phase-identity contradiction when a drafted handoff names a phase whose `skill` differs from the requested skill. Repair handoffs are written by `batch-lane.ts repair`, not by the drafting path, so this does not block the documented lane. But a hand-drafted repair handoff (or a future wrapper change routing repairs through the drafter) hits the same wall one stage earlier.

- O1 Include it, via the D2 shared predicate. Cost: one more call site; keeps "admitted" meaning one thing at draft, schema, and dispatch time.
- O2 Exclude it. Keeps the leaf to the reported block; leaves a known same-shaped refusal in place.

Pick: O1 if D2-O1 is taken (the marginal cost is near zero once the predicate exists); O2 if the door wants the smallest possible leaf. Either way, record the excluded site in the leaf so it is a decision, not an oversight. Tier: better-than-training for the code path; model-knowledge that drafting is not on the repair path today (inferred from `batch-lane.ts` writing handoffs directly).

### D5 Case normalization of `repairs_with`

`phase.skill` is lowercased at parse time (`phase-actor.ts:225`); `repairs_with` is not (`phase-actor.ts:289`). Both guards lowercase the requested skill before comparing. A blueprint written `repairs_with: Write-Batch` would parse, pass blueprint lint that only checks the skill exists, and still be refused. Pick: lowercase `repairs_with` in `normalizePhase` next to `skill`, so the parsed form is canonical once. Reject per-call-site lowercasing (same drift class as D2). Tier: better-than-training.

## Pitfalls over the work's lifetime

- R1 Drift between admission checks (the #317 mechanism). Removed by D2-O1 plus a test that dispatches one repair handoff through the full pretool chain, not only unit calls into each function.
- R2 A skill that is one phase's `repairs_with` and another phase's `skill` (normal for batch skills) resolving to the wrong phase. Named-phase resolution matches by phase name first (`validate-phase-sequence.ts:232-248`), and repair handoffs always carry the gate phase name (`batch-size-fit.ts:84`), so this is safe today. The unsafe variant is duplicate phase names with different scopes: `resolveNamedPhase` takes the first name match and repair handoffs carry no `scope`. No current blueprint is known to do this; the proof should at least grep blueprints for a `repairs_with` phase whose name repeats.
- R3 Failed-repair close block (F8 edge 2) being read as a new bug after this fix lands, because repairs will now actually run and sometimes fail. It is pre-existing close semantics for any failed record in the phase. The leaf should state the expected operator move (rerun the repair clean, or accept) in its proof notes so the first live failure is not re-filed as a regression.
- R4 Admission widening being used to run the batch skill against the gate phase outside a repair (for example a create batch aimed at the gate phase). Nothing in the fix prevents it; nothing prevented the mirror case for `phase.skill` before either. The batch skill's input manifest and the gate-close evidence rules are the real constraints. Accept, do not add D1-O3 machinery.
- R5 Extension-inserted phases carrying `repairs_with`. Both guards read effective/selectable phases (`parseEffectivePhases`, `parseAllSelectablePhases`), and `normalizePhase` is shared for extension phases (`phase-actor.ts` `composeEffectivePhases`), so D5's normalization covers them. One asymmetry to keep: the declaration guard uses all-selectable phases while the sequence validator uses effective phases; a repair for a phase from an unselected extension passes declaration and fails sequence. That asymmetry predates this fix and is out of scope.

## Questions

- Q1 (practitioner) Has the per-producer dispatch in Repair Lane step 4 (`parallel.md:197`) ever run live with a `producer` different from the phase's `skill` and `repairs_with`? On current code it cannot pass the schema checker. If the answer is "yes, and it failed", D1 needs re-opening; if "never used", D1-O1 stands and step 4 is a separate dead-or-broken lane to seed on its own.
- Q2 (practitioner) Is closing a gate without a post-repair gate rerun ever a legitimate move? Current close code (F8 edge 1) effectively forbids it. If it should stay forbidden, say so in the leaf so the confusing "latest is the repair handoff" message is documented behavior, not a surprise.
- Q3 (not obvious from the intake) The intake frames this as a batch/slot problem, but the direct-dispatch repair owner lane (for example `dev-build-astro`, `parallel.md` Repair Lane closing paragraph) goes through the same two guards when its handoff is blueprint-mode. Is that lane's handoff direct-mode (guard-exempt) or blueprint-mode today? If blueprint-mode, it is blocked by the same bug and fixed by the same change; the proof should cover whichever it is, because `dev-build-astro` is non-batch with a routes map, which also exercises the F10 route trap.
- Q4 Should a `repairs_with` phase be allowed to also be a `checkpoint` or `parallel-with` cohort member? F7 shows posttool attribution cannot currently tell the gate completion from the repair completion in those combinations. If the answer is no, a blueprint-lint refusal is cheaper than attribution surgery, and saying so now keeps this leaf small.

## Suggested proof shape (for the leaf, not done here)

One end-to-end replay: a gate phase with `repairs_with` emits non-empty `repairs.json`, `batch-lane.ts repair` writes handoffs, a repair handoff is dispatched through a `meta-batch-slot-<n>` and completes, the gate reruns clean, and `advance-phase.ts --from <phase> --gate-handoff <rerun>` advances. Plus unit coverage at `validate-phase-sequence.test.ts` (named phase via `repairs_with` resolves; an unrelated third skill still gets `phase-skill-mismatch`) and one slot-dispatch-level test so R1 cannot return silently. Evidence basis: existing test homes confirmed present (`.claude/hooks/tests/validate-phase-sequence.test.ts`, `slot-dispatch.test.ts`, `posttool-progression.test.ts:280`, `phase-advance-decisions.test.ts:678`), tier better-than-training, 2026-10-21.

Most important point: the fix is D1-O1 + D2-O1 + D5 (one shared "phase admits skill" predicate, repairs_with included, normalized at parse). Everything downstream of the guard already accepts a repair batch except the two documented close edges in F8, which are semantics to record, not code to change in this leaf.
