# Review B: variant-brief-planner

Base: `661df5789552efe4c667a80e4c3f3c1f42072e3c` · Reviewed head: `631b8a55026404f59b2f58ffbad9423f2245292e` · Blind review; peer review not read.

## Scope check (design exclusions)

- 6 one_of files: exactly 1 changed line each (mode flip), bodies untouched.
- `units_per_agent_per_round: 8` intact, no diff hunk; no `landing` input/route touched (2 diff mentions are a skill name in regenerated coverage and generic prose).
- Assembler hunks only in frontmatter, Purpose (one word), Steps 1/4/5/7; Steps 2/3/6/6.5 untouched.
- contracts.md hunks only in owned ranges; 49-57, 69-89 untouched.
- `whole-skill-homepage-variants.md`, `variant-builder.md` body, `page-builder.md` body, blueprint phase triples untouched.
- No AREA.md in diff; no index pointer changes needed.

## Criteria check

- C1: D1 grep over 5 files clean; both files deleted; owned one_of lines all `at_most_one`.
- C2-C8, C14, C16: planner HALT literals, schemas, frame/gap steps, self-check examples, reskin/otf rules all present verbatim.
- C9-C10: checker enforces counts, 9 unit keys, readability (outputs correctly exempted), non-empty briefs/sections, ID bidirectionality; no heading/wording/structure logic.
- C11-C13: `test:variant-plan` wired + appended; 4 pass + 7 named-fail fixtures, each break greps in its named dir.
- C15: generator emits 3 one-unit handoffs with correct `output_path`; check-batch-reads passes (passthrough, batch skill unchanged).
- C17: 9/9 owned manifests flipped; hook branch + 4-case test green.
- C18-C19: blueprints exact; assembler/notes retargeted.
- C20: test:variant-plan, hooks:verify, skills:scan, contracts:verify exit 0 (re-verified test:variant-plan at head: `[PASS]`, exit 0). framework:verify: see N1.
- C21: `.temp/.../variant-plan.log`, `plans/`, `handoffs/` present as reported.

## Unchanged docs describing changed behavior

- `design-variant-batch/SKILL.md` unchanged and still accurate (no `batch.reads`; units consumed identically).
- `halt.md` MISSING_INPUT flow unchanged and still accurate (reused as the guidance step).
- No other documented behavior changed.

## Accepted notes (no verdict impact)

- SKILL.md planner catalog row + assembler Purpose one-word fixes: forced stale-guidance cleanup inside owned files.
- Checker tolerates null `ia_path`: correct for optional-IA jobs; matches prior `or null` convention.
- Fail fixtures share `with-direction` stubs; `targeted/apply-change.md` keeps `exactly_one` per locked 9-manifest scope.

## Findings

- N1 (Nit): `bun run framework:verify` stays red on 8 pre-existing biome errors identical at base and head (0 in touched files); post-lint remainder incl. `test:variant-plan` exits 0. Merge slot should expect the lint red. Reason: pre-existing baseline failure, out of scope to repair.

## Verdict

`nits`
