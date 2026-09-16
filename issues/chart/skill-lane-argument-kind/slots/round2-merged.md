# Round 2 merged (A+B)

## Q1 artifact-containment (wireframe-default-route)
Facts (both): manifest.yaml, _section-research.yaml, ia-sections.yaml are written to `context/architecture/[project]/unit-specs/` (SKILL.md:131-133). In-phase provenance sees only `outputs_written` (`validate-handoff-schema.ts:318-335,:353-365`); parity at `:297-309` rejects `outputs_written` outside deliverable_dir. Blueprint `local-business-website.md:631` places wireframe deliverables under `deliverables/architecture/wireframes/[project]/` (B).
(A) `context/[category]/[project]/unit-specs/` is a framework path family: `validate-spec-path.ts:192-197` (family context), `parallel.md:307-309`, readers in dev-build-astro `compute-batch-assignments.md`, design-create-mockup `variant-planner.md`, test-audit-deliverable, test-audit-technical-seo, `_shared/.../unit-spec-generation.md`.
Options:
- O1 (A recommends): parity skips `outputs_written` whose path is in the `context` family. One predicate on an existing classification. Pitfall: a skill could declare context outputs to dodge parity, bounded by per-agent write gates in validate-spec-path.
- O2 (B recommends, answered before A's family evidence): move the inventory under output_path and update writer, declarations, documented consumers together. Pitfall: every reader of the unit-specs family in other skills must migrate.
- O3: parity skips candidates matched by in-phase provenance. Pitfall: couples two checks.
Disagreement held: A O1 vs B O2. B to rebut with the family evidence in view.

## Q2 disposition (skill-lane-argument-kind)
(both) Drop as operator question. Lock "No, don't file the issue because I've given it to the fixer directly." answers it: chart held as context, no leaf, fixer owns implementation and verification. Reports #6/#10/#11 are not closed by holding the chart.

## Q3 form-substitution
(both) Not a design fork after argument-kind was taken. It is acceptance validation owned by the fixer: verify on direct command and Skill-tool dispatch with positional, valid, missing and malformed handoff inputs. Move to Off route with that note.

## Q4 mechanism (spec-write-gate)
(both) Emitter is `classify-spec-bash-mutation.ts:976`, intended. `getSchemaForPath` returns null for root schema.md, so `:942-944` does not apply. Only wrong gate: `validate-placeholders.ts:133-137`.
- O1 (B recommends): exclude the exact canonical artifact `/.spec/schema.md` from the deliverable placeholder mode at the existing path-classification boundary. Pitfall: match the exact root artifact, not any schema.md.
- O2 (A originally): typed derived-output classification consumed by the gate. (B correction, accepted by A): no such typed metadata exists; `SKILL.md:9-13` is key/path/format/prose. Larger plumbing for one artifact.
A accepts O1. Consensus.

## Q5 own leaf or fold into fixer (spec-write-gate)
(both) Independent change points (`validate-placeholders.ts:133` vs `normalize.ts:66`/`handoff-schema.ts:35`). Own leaf unless the fixer confirms #12 is inside their scope. Asked once to the operator since only the operator knows the fixer's scope.
