# Merged map: workspace-state-parks

## 1. Seed verification

| claim | live tree 2026-09-12 | attribution |
|---|---|---|
| schema requires path and digest, non-nullable, patterned | true, `resume-state.schema.yaml:5-11, 53-58` | (both) |
| predicates run park checks unconditionally | true, `freshness-predicates.ts:193-282`, `evaluateResumeReadiness` :285-306 has no shape branch | (both) |
| gate embargoes all canonical dispatch | true today, `validate-orchestrator-work.ts:343-392`, only caller `pretool-agent.ts:37-42`, exempts `admin-create-resume-state` | (both) |
| "existing park-shape issue" pending | no: shipped as `parked_handoff_role` enum (`armed_gate`/`reentry_reference`), commits f319e7b7f and b85d5071e. Not in any chart or open issue. Empty is a third enum value on a live field. | (both) |
| skill has no empty-case path | true, and worse: Step 2.2 halts `MISSING_NEXT_HANDOFF_CANDIDATE` on an empty path, so the skill cannot author an honest empty park at all | (A) |
| no park-time validation of the written artifact | true, Step 1.4 validates only the prior artifact | (both) |
| complete carry-forward, no retention, whole-artifact replace | true, SKILL.md Step 3 :86-106, schema 1.2.0 | (both) |
| read path bounded, write path not | true, runbook step 5 | (both) |
| regression suite | `test-resume-state-contract.ts`, 944 lines, calls `validateResumeDispatch` directly, does not import `validateHandoffSchema`, so hook-test-consolidation's `remaining-module-tests` leaf will fold it into a `<module>.test.ts` file | (both), owner leaf (A) |

## 2. Material forks

- **F1 Gate home after the Agent-lane teardown.** (both) `validateResumeDispatch` is called only from `pretool-agent.ts`, which agent-lane-removal deletes. `pretool-skill.ts` does not call it. The merged runbook `compact-boundary-resume.md:33` already says the gate sits on the Skill lane. Neither agent-lane-removal nor skill-dispatch-rule mentions the resume gate. After teardown only the WARN in `userprompt-controls.ts:122-131` survives (B). Recommend (A): this chart owns a leaf that adds the call to `pretool-skill.ts` with the same exemption; independent of teardown, gate exists on both lanes until the Agent one is deleted. (B) agrees it is unclaimed and must be resolved before the predicate branch lands; asks whether it belongs here or as a skill-lane-rebuild addendum. Per shapes, a change to a handed-off contract is new intake, so it belongs here.
- **F2 Empty park shape: third `parked_handoff_role` value `empty`, path/digest conditionally required, schema bump.** (both) Nullable fields alone leave consumers guessing and `predicateParkedHandoffRole` reads the handoff before checking the role (B, P2).
- **F3 Park-time validation: inside `admin-create-resume-state`, validate own output before `DONE`, drop the `MISSING_NEXT_HANDOFF_CANDIDATE` halt for `empty`.** (both)
- **F4 Embargo scope: keep blanket fail-closed for invalid artifacts, let a valid `empty` pass and permit fresh dispatch.** (both) Narrowing needs a per-dispatch "related to parked phase" judgment the gate cannot make cheaply (B).
- **F5 Retention: archival sidecar with digest pins, live artifact keeps open items and boundary-touching decisions.** (both) Retirement rule (supersession, closure, park count) must be decided before the sidecar format (B, Q3).
- **F6 One issue or two.** (A) one issue, three leaves: gate-on-skill-lane, empty-park-shape, retention; retention blocked by empty-park for the shared schema version. (B) epic with two issues, two leaves each (schema+predicates, skill+runbook), gate as a chart-level prerequisite. Disagreement: grouping only; both keep empty-park and retention independently checkable.
- **F7 Sequencing against open leaves.** (A) block on hook-test-consolidation `remaining-module-tests`, which folds the 944-line test file, to avoid a rebase collision. (B) verify ownership before planning; confirmed above.

## 3. Practitioner questions and pitfalls

- Does `empty` still require `next_phase_dispatch_cue`? (both) A: keep required, it records what the operator decided to decide next.
- Retirement rule for retention entries. (B)
- Pitfall: `_schema_version` enum and predicate accepted-version list both need the new version; tests :384-395 block undeclared versions. (A)
- Pitfall: the predicates must never read the archive, or park cost moves instead of shrinking. (A)
- Pitfall: "park wall-clock roughly flat" is not checkable in a leaf; replace with an artifact-size bound on a fixture. (A)
- Pitfall: editing the `pretool-agent.ts` call site is dead work. (B)
- Pitfall: archive without digest loses chain of custody. (B)

## 4. Proposed destination

One completion owner for both legacy reports. Grouping (F6) and sequencing (F1, F7) go to the operator.
