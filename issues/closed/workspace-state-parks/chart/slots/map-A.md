# Map A: workspace-state-parks

## 1. Seed verification against live tree

| report | claim | live tree 2026-09-12 |
|---|---|---|
| empty-park | schema requires `next_phase_handoff_path` and `next_phase_handoff_digest` as non-nullable patterned strings | true: `.claude/schemas/resume-state.schema.yaml` required_fields lists both, no nullable, patterns present |
| empty-park | predicates run park checks unconditionally | true: `freshness-predicates.ts:221-282` (`predicateParkedHandoffPath`, `Digest`, `Role`) all resolve `next_phase_handoff_path` with no branch for absence |
| empty-park | "related park-shape issue" proposes armed vs re-entry discriminator | already landed: `parked_handoff_role` enum `armed_gate`/`reentry_reference` in schema, predicates:253 and runbook step 2. Commit f319e7b7f `resume-dispatch-semantics`. Not a pending issue anywhere in issues/chart or issues/open. |
| empty-park | gate embargoes all canonical-lane dispatch | true today via `pretool-agent.ts:37-43` (`validateResumeDispatch` on every Agent call). `validate-orchestrator-work.ts:343`. Tests: `test-resume-state-contract.ts:352` "inactive outside awaiting_operator_resume". |
| empty-park | parking skill has no empty-case path | true: `admin-create-resume-state/SKILL.md` Step 2.2 halts `MISSING_NEXT_HANDOFF_CANDIDATE` when the path is empty, so an honest empty park cannot even be authored through the skill |
| retention | Step 3 replaces whole artifact, all registers complete, no laundering | true: SKILL.md Step 3 |
| retention | schema 1.2.0 has no retention/archive language | true |
| retention | resume side re-grounds only `touches_boundary` judgment decisions | true: compact-boundary-resume.md step 5 |
| retention | tests in `test-resume-state-contract.ts` | true: 944 lines, hand-rolled `test()`, wired into selftest. Note: hook-test-consolidation will rename/restructure it (one file per module), so this chart must not assume the file name. |

## 2. Material forks

- **F1 Gate home after the Agent-lane teardown.** `validateResumeDispatch` is called only from `pretool-agent.ts`, which `agent-lane-removal` (plan.synthesis, blocked by blueprint-phase-split and orchestrator-docs-skill-lane) deletes. `pretool-skill.ts` does not call it. The merged runbook `compact-boundary-resume.md` "Refresh Stale Resume State" already says "the dispatch gate on the Skill lane blocks normal phase dispatch". Docs claim a gate that code does not have. Neither the agent-lane-removal brief nor the skill-dispatch-rule brief mentions the resume gate. Recommend: this chart owns a leaf "resume gate on the Skill lane" that adds the `validateResumeDispatch` call to `pretool-skill.ts` with the same `admin-create-resume-state` exemption. It does not depend on agent-lane-removal; it makes the gate exist on both lanes until the Agent one is deleted. Handed-off contracts are not edited; this is new intake.
- **F2 Empty park shape.** Third `parked_handoff_role` value `empty` with path/digest/cue conditionally absent, vs a nullable path. Recommend: `empty` role value, schema bump to 1.3.0, path and digest required only when role is not `empty`. One discriminator, matches the existing vocabulary.
- **F3 Park-time validation.** The skill already validates the prior artifact (Step 1.4) but not the one it writes. Recommend: Step 3 validates its own output against the schema before writing state.md, halting `INVALID_ARTIFACT`. Also drop the `MISSING_NEXT_HANDOFF_CANDIDATE` halt when role is `empty`.
- **F4 Embargo scope.** Keep "any dispatch blocked while artifact invalid" (fail closed) but make `empty` pass the predicates and allow fresh dispatch. Recommend: no scope narrowing; the report's "unrelated work" pain disappears once empty is representable and creation validates. Narrowing the embargo weakens fail-closed and the report's own constraints forbid that.
- **F5 Retention shape.** Archival sidecar vs delta chain vs register scoping. Recommend: archival sidecar `resume-state-archive.md` with digest pinned in the live artifact, live artifact keeps only open items and boundary-touching decisions. Delta chain rewrites the predicates; register scoping leaves decisions_register growing.
- **F6 One issue or two.** Both touch schema, skill, runbook, predicates, tests. Recommend: one issue, three leaves: gate-on-skill-lane, empty-park-shape, resume-state-retention. Empty-park and retention are independently checkable but both bump the schema; give the version bump to whichever lands first by making both target 1.3.0 additively. Simpler: empty-park-shape carries the bump and retention is blocked by it.
- **F7 Sequencing against open leaves.** hook-test-consolidation rewrites `.claude/hooks/tests/` including `test-resume-state-contract.ts`. Recommend: block all three leaves on `remaining-module-tests` (or whichever leaf owns that file) to avoid a rebase collision on a 944-line test file, same reasoning as hook-test-consolidation's own F5.

## 3. Practitioner questions and pitfalls

- Where does the skill's "next handoff cheap to dispatch" cue go when the park is empty? Recommend `next_phase_dispatch_cue` stays required and says what the operator decided to decide next.
- Pitfall: `resume-state.schema.yaml` `_schema_version` enum must gain `1.3.0` and the predicates' accepted-version list too (tests at :384-395 block undeclared versions).
- Pitfall: the retention archive must not be read by the predicates at all, or the park cost moves instead of shrinking.
- Pitfall: the retention report's acceptance "park wall-clock roughly flat" is not checkable inside a leaf; replace with an artifact-size bound on a fixture.
- Pitfall: `userprompt-controls.ts:122-133` reminds the operator to park; it reads `workflow_state` only, unaffected.

## 4. Proposed destination and split

Issue `workspace-state-parks`, three leaves:
1. `resume-gate-skill-lane`: `pretool-skill.ts` calls `validateResumeDispatch`; tests cover allowed/blocked on the Skill lane. Blocked by the hook-test leaf owning the resume tests.
2. `empty-park-shape`: schema 1.3.0 with `empty` role, conditional fields, predicates branch, skill Step 2/3 changes and self-validation, runbook wording, refusal message names the artifact. Blocked as above.
3. `resume-state-retention`: archive sidecar, digest pin, bounded live artifact, migration from 1.2.0. Blocked by empty-park-shape (shared schema version).
