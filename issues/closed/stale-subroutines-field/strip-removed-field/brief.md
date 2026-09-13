# Brief: strip-removed-field

## What
Remove every reference to `handoff.subroutines` and every `subroutines` entry under `inputs` from all markdown under `.claude/skills/`, including `_template/SKILL.md` (`:171,175`) and `_shared` documents, and the stale branch at `test-verify/SKILL.md:120` (B: this leaf is the single owner of that edit). Ten skills declare the input (`test-verify/SKILL.md:29`, `test-audit-technical-seo/SKILL.md:65`, `arch-create-wireframe/SKILL.md:115`); forty files reference the field. Each rewrite preserves the dispatch semantics the contract requires (B): the exact-execution branch (route carries entries) and the delegated-planning branch (resolved route empty) both survive, keyed on the resolved route per `skill-shape-contract.md:88-92`, never on a handoff field. Executable consumers of the dead field exist and are outside this leaf (B): `_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts:6-7` and `design-bootstrap-image-slots/scripts/run-bootstrap.mjs:34,41` still read `handoff.subroutines`; they are recorded in the chart as a follow-up, not migrated here. Add a validator error in `validate-handoff-schema.ts` beside the `handoff-subroutines-removed` check (`:1228`): `inputs-subroutines-removed: inputs.subroutines is not a dispatch field; subroutine selection comes from the blueprint phase route or handoff.route`. Outcome: no skill markdown advertises the dead field and a handoff carrying it under inputs is refused with a message naming the route contract.

## Why
The validator refuses the top-level field, but skill text still tells workers to branch on it and ten skills accept it as an input the route resolver never reads. A worker following the skill passes a list that silently does nothing.

## Operator inputs
None.

## Done-criteria
1. `grep -rln 'handoff\.subroutines' .claude/skills --include=*.md` prints nothing.
2. `grep -rn -B1 'key: subroutines' .claude/skills --include=*.md` prints nothing.
3. For three representative skills (one with a non-empty `default` route, one with an empty `default`, one with named routes) the leaf report quotes the rewritten local-planning block and shows both the exact-execution and delegated-planning branches keyed on the resolved route (B).
4. `bun run skills:scan` exits 0 with zero regressions.
5. A validator test posts a handoff with `inputs.subroutines: ['verify/css-output-coverage']` and a valid route and asserts the `inputs-subroutines-removed` error.
6. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.
