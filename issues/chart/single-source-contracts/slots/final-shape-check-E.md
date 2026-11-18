# Final-shape check: single-source-contracts, slot E

Head `d96cde15e4`. Concrete defects only; picks not named here check out against the code.

## D1 · P6: the `subroutines` half of the removed-fields instruction names text that is not a removed handoff field

P6 says, in the same three files, "remove teaching of handoff fields that `validate-handoff-schema.ts` rejects as removed (`outputs.deliverable_path`, `subroutines`) **[from C]**".

- `outputs.deliverable_path` is real: taught at `_template/SKILL.md:258`, `kit/partitioned-skill-template.md:171`, `whole-skill-default.md:185`, and rejected at `validate-handoff-schema.ts:1078-1079`. No defect there.
- `subroutines` is not taught as a handoff field in any of the three files. Every `subroutines:` hit is `context_loading.targets.subroutines`, the live per-target library-binding map: `_template/SKILL.md:59` (commented example), `partitioned-skill-template.md:33`, `whole-skill-default.md:372`. Live skills carry the identical structure (`grep -c "    subroutines:"` over `.claude/skills/*/SKILL.md` returns 1-2 for `arch-create-wireframe`, `design-create-components`, `design-create-mockup` and others). The one remaining hit, `partitioned-skill-template.md:111` ("the length-1 case `subroutines: ["partition/name"]`"), is the shared dispatch boilerplate, worded as in live skills (e.g. `design-bootstrap-image-slots/SKILL.md:74`), describing resolved route entries, not a handoff field.

As written, P6 sends the implementer to delete or guess at live template structure. The correction **[from C]** is recorded too broadly: scope the removal to `outputs.deliverable_path`, or name the exact `subroutines` lines meant if some other text was intended.

## D2 · P5: deleting the whole resolver pin test also deletes the only catcher for the CLI usage contract the kept doc states

P5 says "Delete the `handoff-resolver.test.ts` test that pins `[--project <name>]` in three runbooks, with no replacement doc-literal test **[from B]**".

That one test (`handoff-resolver.test.ts`, "resolver documented command surfaces expose project interpolation flag", lines 1093-1114) does two separate things:

1. The doc-literal pin: asserts each of the three runbooks contains `[--project <name>]`. This half blocks P5 and should go.
2. A functional CLI check: spawns `handoff-resolver.ts` with no args and asserts non-zero exit, empty stdout, and `[--project <name>]` on stderr (`:1111-1113`).

Half 2 tests the code, not a doc copy, and it is the only catcher for a contract the kept synopsis home still states: `handoff-drafting.md:14` ("Malformed args ... exit non-zero and emit no stdout JSON"). The other test files that invoke the resolver (`mini-blueprint-entry.test.ts`, `review-phase-placement.test.ts`) parse successful stdout reports and assert nothing about usage failure. Deleting the whole test leaves that stated behaviour with no proof. Keep the spawn half under a renamed test, or name another catcher in P5.
