# Review B: press-release-library

Base: 20816b5b316de5a424eba23bb91363577a4fd98d
Reviewed head: bbccf9602 (write-content: press-release playbook library)

## Diff inspected

- `.claude/skills/write-content/SKILL.md` (+3): `libraries.optional` entry `libraries/press-release/INDEX.md`; Step 2 bullet naming it for press-release units.
- `.claude/skills/write-content/libraries/press-release/INDEX.md` (new, 116 lines): playbook ported from `issues/chart/website-run-defects/INTAKE.md` lines 602–754.

## Findings against done-criteria

1. `write-content/libraries/press-release/` holds the playbook — met. Directory exists with INDEX.md; Rule Zero, Steps 1–7, failure modes all present and faithful to the intake source.
2. References rather than duplicates — met. Step 5 replaces the four AI-tell lists with a pointer to `../../../_shared/libraries/humanizer-contract/INDEX.md` naming all 11 rule IDs including `knowledge-cutoff`; Step 2 points to `digital-pr-angles` §4/§6 and the proof-ledger. Relative paths verified to resolve to existing files from the library directory.
3. SKILL.md names the library for press-release units — met in frontmatter (`optional`) and body (Step 2 bullet).
4. Skill contract checks pass — verified: `hooks:verify-libraries` PASS (85 skills classified), `contracts:verify` ok, `hooks:parity` 36/0, `hooks:selftest` 1455/0.

## Checks on plan decisions

- D4 holds: `optional` avoids the `library-inventory-orphan` failure a `required` entry would trigger (no press-release subroutine target exists); `targets.full` is unreachable for this skill since the default route always resolves subroutines. Confirmed against `scan-context-loading.ts` and `library-injection.ts`.
- No scope creep: no subroutine, route, or unit_type added; no edits outside the two files.
- No AREA.md in the diff; `.claude/skills/AREA.md` does not enumerate per-skill libraries, so no index update owed.
- No tests needed: docs/config-only change; contract checks are the executable evidence.

## Nits

- None recorded. The Step 2 bullet sits under a line saying libraries are "injected at spawn time" while this one is on-demand; judged too minor to send back, and the plan records the no-injection limitation openly.

## Verdict

ready
