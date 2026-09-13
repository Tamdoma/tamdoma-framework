# Map A: handoff-contract-gaps

Live checks 2026-09-13 on main. Epic skill-lane-rebuild is closed; the handoff carries no `subroutines` field (validator rejects it at `validate-handoff-schema.ts:1228`), routes come from blueprint phase `route:` keys resolved against the skill `routes:` map (`skill-shape-contract.md:88`).

## Per report
- G01 subroutines key placement: transformed. The trap the report describes cannot happen (field removed). New trap: 40 SKILL.md files still tell workers about `handoff.subroutines`, and 10 still declare `subroutines` under `inputs` (e.g. `test-audit-technical-seo/SKILL.md:65,364,366`). `skills:scan` is clean because `singular_residue` (`scan-skill-shape.ts:461`) only catches the singular spelling. Live as stale text plus a scanner gap.
- G02 wireframe context lane: live. `arch-create-wireframe/SKILL.md:135-136` puts manifest and batch assignments at `context/architecture/[project]/`; `validate-spec-path.ts:191-196` admits only `unit-specs/[unit].yaml` and `unit-specs/_batch-assignments.yaml`. No test compares `unit_execution` patterns to the path lanes (`validate-parallel-execution.ts:39` reads the pattern but does not lane-check it).
- G03 objective vs route: transformed, still a contract hole. Orchestrator no longer picks targets; the blueprint author does (`route:`), and `handoff.route` can override on follow-up or Direct dispatch. `skill-shape-contract.md:118` defines the objective only for the empty-route case; the entries case still leaves objective undefined while workers read it as instruction. No coverage residue statement exists (`verification.md:41` `coverage_basis` covers surface sampled, not objective coverage).
- G04 unwired evidence input: partly closed. `resolveEffectiveInputManifest` (`validate-handoff-schema.ts:1169`, fed by route entries at `:1581`) merges the route's subroutine-declared inputs into the required set, so an unwired subroutine required input now fails validation before spawn. Residual: no degraded-verdict state anywhere (no `degraded` in verification.md, skill-shape-contract.md, validation.md), and `generate-skill-deps.ts` does not flag a required input that no skill produces.
- G05 output directory ownership: closed by the epic. `pretool-skill.ts:81-101` creates every declared output directory before enforcement runs at `:108`, so a first writer whose required path is its own declared output dir passes existence validation. The SEO instance also has its owner script (`prepare-analysis-directory.ts`, PCC-SEOA-004). Anchor `test-blueprint-output-declarations.ts` is gone.
- G06 no run analytics: live. `collect-analytics.sh` was copied to `.claude/workflow/scripts/` but is wired to no package script and no doc mentions it; it still parses Claude Code transcripts. `posttool-skill.ts:419` reads `tool_response` and records nothing about cost. `issues/token-ledger.yaml` is the old akrogon issue ledger, not a framework run record (operator lock: nothing old survives). Whether the Skill tool_response carries usage fields is being checked against docs.

## Forks
- MF1 (G01) residue: extend `skills:scan` with a blocking plural-field residue check and strip the text in one leaf, or strip only.
- MF2 (G02) lane: move the skill patterns under `unit-specs/` (validator unchanged), or widen the validator; plus whether to add a test that checks every skill's `unit_execution` patterns against the path lanes.
- MF3 (G03) objective when route has entries: define it as scoping-only and have the validator warn on a long enumerated objective with a non-empty route, or require a coverage-residue line in the log and summary, or both.
- MF4 (G04) residual: add a degraded verdict state to the verify vocabulary and a producer-gap check in `generate:deps`, or close as fixed by the effective manifest.
- MF5 (G06) cost record: posttool-skill writes one cost line per dispatch from `tool_response` to a workspace log (depends on what the Skill response carries), or wire and document the transcript collector as a script-lane tool, or drop.
- MF6 grouping.

## Pitfalls
- P1 G05 must not be reopened; the hook already creates declared dirs, and required-path validation stays strict.
- P2 G03 cannot be solved in the leaf subroutine; the contract forbids subroutines from inspecting the route (`skill-shape-contract.md:61`).
- P3 G01 text strip must not remove the local-planning instruction blocks the contract requires (`:26`); only the field references change.
- P4 G06 collector depends on Claude Code transcript format and `/tmp` task paths; anything built on it is brittle by design.
