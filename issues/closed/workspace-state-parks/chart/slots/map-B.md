# Map B: workspace-state-parks

## 1. Seed verification

| # | Report claim | Live tree now | Verdict |
|---|---|---|---|
| S1 | Schema makes `next_phase_handoff_path` and `next_phase_handoff_digest` required non-nullable pattern strings; no empty park is representable | Confirmed. `resume-state.schema.yaml:5-11` lists both in `required_fields`; `:53-58` types them `string` with patterns, no `nullable`. `parked_handoff_role` (`:23-25`) is a nullable enum of `armed_gate`/`reentry_reference` — the two-value discriminator the report cites as "the existing park-shape issue" is already landed. | Real |
| S1 | Freshness predicates run park checks unconditionally, deriving a path from the recorded value | Confirmed. `evaluateResumeReadiness` (`freshness-predicates.ts:285-306`) runs `predicateParkedHandoffPath`/`Digest`/`Role`/`DoNotClaimParkedPhase` with no shape branch; each resolves `resumeState.next_phase_handoff_path` directly (`:193-282`). | Real |
| S1 | Dispatch gate consumes the predicates as a precondition for all canonical-lane dispatch | Confirmed, with a lane caveat. `validateResumeDispatch` (`validate-orchestrator-work.ts:343-392`) blocks every Agent dispatch while `workflow_state: awaiting_operator_resume`, exempting only `admin-create-resume-state` (`:363`). Its only enforcement caller is `pretool-agent.ts:37-42`. | Real, but see F6 |
| S1 | No park-time validation; invalidity surfaces at next dispatch | Confirmed. `admin-create-resume-state` Step 3 (`SKILL.md:86-106`) writes the artifact; Step 1.4 validates only a *prior* artifact. Nothing validates the new artifact before `DONE`. | Real |
| S1 | "Existing park-shape issue" proposing the armed/re-entry discriminator | Not found in `issues/chart/*/INTAKE.md` or `issues/open/` — the only match is this chart's own INTAKE. Git history shows `chore(park-shape-unsatisfiable): remove merged issue folder` (b85d5071e): it merged and shipped as `parked_handoff_role`. The empty shape is now a third enum value on a live field, not a parallel proposal. | Resolved upstream; coordinate by extending, not merging |
| S2 | Complete carry-forward, no retention contract; whole-artifact replacement | Confirmed. Schema v1.2.0 defines four registers with no retention/archival fields. Skill Step 3 requires all registers complete and forbids laundering (`SKILL.md:104-106`); Step 0-5 has no archival path. `compact-boundary-resume.md` mandates a park per compaction. | Real |
| S2 | Read path is bounded; write path is not | Confirmed. Runbook Resume step 5 re-grounds only `touches_boundary` judgment decisions; nothing bounds the write. | Real |
| S2 | Regression suite exists for the contract | `test-resume-state-contract.ts` (944 lines) covers schema versions, role conditions, and `validateResumeDispatch` directly. | Real |

## 2. Material forks

- **F1 — Empty park shape: third discriminator value, not optional-field nulls.** Add e.g. `empty` to `parked_handoff_role` and make path/digest/cue conditionally required. Reason: the discriminator already exists and the runbook already branches on it; nullable handoff fields alone would leave every consumer guessing which absence is legal.
- **F2 — Park-time validation location: inside `admin-create-resume-state`, as a post-write schema check before `DONE`.** Reason: the skill already halts on `INVALID_PRIOR_ARTIFACT`; validating its own output is the same mechanism one step later, and no hook currently intercepts the artifact write.
- **F3 — Embargo scope: keep the blanket embargo for invalid artifacts; exempt only the valid `empty` shape.** Reason: fail-closed on malformed artifacts is a stated constraint and the only safe posture when the artifact cannot be read; a valid empty park carries no parked phase, so there is nothing to embargo — scoping the embargo further requires a per-dispatch "related to parked phase" judgment the gate cannot make cheaply.
- **F4 — Retention shape: archival sidecar (option 1).** Reason: it preserves the anti-laundering invariant by relocating entries with digests rather than summarizing them, and the read path already operates only on the live artifact, so resume semantics survive unchanged. Delta-chain rewrites the predicate layer; register scoping alone leaves `decisions_register` unbounded.
- **F5 — One issue or two: two issues under one epic.** Reason: S1 is a representability bug in the discriminator and gate; S2 is a cost contract on the registers. They share the schema file and the skill but not the fix, the acceptance criteria, or the failure mode — one leaf each keeps each reviewable.
- **F6 — Sequencing against skill-lane-rebuild: land S1's gate changes after, or re-target them to `pretool-skill.ts`.** Reason: teardown.md deletes `pretool-agent.ts` outright and spawn-authority.md names "the handoff validator plus pretool-skill" as the Skill-lane gate — but no decision ports `validateResumeDispatch` there, so the blocking resume gate dies with the Agent hook (only the WARN in `userprompt-controls.ts:122-131` survives). The runbook already claims the gate sits "on the Skill lane" (`compact-boundary-resume.md:33`), which is aspirational, not current. Any leaf that edits the Agent-lane call site now is writing dead code; the empty-shape predicate branch belongs wherever the gate lands, and the gate's relocation is itself unresolved work this chart should surface, not silently absorb.

## 3. Practitioner questions and pitfalls

- **Q1** Who owns moving `validateResumeDispatch` to `pretool-skill.ts` — this chart, or a skill-lane-rebuild addendum? It is unclaimed in both territories and is the difference between the gate surviving and silently lapsing.
- **Q2** Does `empty` still require `next_phase_dispatch_cue`? An empty park has no parked dispatch, but the cue doubles as the "what to do next" note; decide whether it becomes optional or repurposed.
- **Q3** For retention, what retires an entry — supersession, closure, or park count N? The schema needs the rule before the sidecar format matters.
- **P1** Pitfall: editing `pretool-agent.ts` or its call site for S1 — teardown deletes the file; work there is thrown away.
- **P2** Pitfall: making handoff fields nullable without a shape value — `predicateParkedHandoffRole` reads the handoff file before checking the role, so field-level nulls alone still crash the predicate chain.
- **P3** Pitfall: archive-without-digest. The report's own constraint requires the live artifact to pin archive digests; a plain "move old entries to another file" loses chain of custody.
- **P4** Pitfall: assuming the park-shape issue is still open and merging with it — it shipped; the coordination surface is the live `parked_handoff_role` enum and its tests, not a sibling issue.
- **P5** Collision: `test-resume-state-contract.ts` is not in the 22 Agent-lane test files teardown rewrites, but verify before planning — hook-test-consolidation owns test-suite moves.

## 4. Proposed destination and split

**Epic: workspace-state-parks**, two issues, sequenced after (or coordinated with) skill-lane-rebuild's Agent-lane teardown.

- **Issue 1 — empty-park representability** (S1). Leaves:
  - L1: schema + predicates — add `empty` to `parked_handoff_role`, conditionally require path/digest/cue, branch `evaluateResumeReadiness` on shape, reword refusal to name the park artifact. Prerequisite: gate's post-teardown home known (Q1).
  - L2: skill + runbook — `admin-create-resume-state` accepts an empty-park invocation (no `next_phase_handoff_path`), validates its own artifact before `DONE`; `compact-boundary-resume.md` documents the third shape and the exempt recovery lane.
- **Issue 2 — resume-state retention** (S2). Leaves:
  - L1: schema 1.3.0 + archive contract — `resume-state-archive.md` sidecar, digest pins in the live artifact, retirement rule (Q3), migration path from 1.2.0.
  - L2: skill + predicates + tests — Step 3 archives instead of re-materializing; freshness predicates validate the new format; `test-resume-state-contract.ts` covers retention and migration.
- **Cross-cutting prerequisite (not a leaf, a chart-level flag):** the resume-dispatch gate's relocation to `pretool-skill.ts` must be resolved before Issue 1 L1 lands, either as a skill-lane-rebuild addendum or a small leaf here. Everything else in both issues is teardown-independent.
