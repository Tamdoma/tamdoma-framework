# Implementation brief: impeccable-pass-two

## 1. Goal

Remove the pass-2 subroutine and its halt from the impeccable design audit per `../plan.md` decisions D1–D7. The skill becomes whole-skill (pass 1 inlined into `SKILL.md`), the contract library goes single-pass, and all stale pass-2 references are scrubbed.

## 2. Acceptance criteria

1. `subroutines/validation/anti-ai-design-smell.md`, `heuristics/` (7 files), `two-pass-audit.md`, `fixtures/06-pass-2-halt/`, `fixtures/pass-2-stability.json` deleted; `subroutines/` tree gone entirely.
2. `INDEX.md`, `caveat.md`, `NOTICE.md`, `SKILL.md`, `kit/quickref.md`, both `visual-validation.md` files, and all 8 `rules/*.md` contain no `pass 2`/`pass-2`/`pass_2`/`VALIDATION_BLOCKED` references; `pass_2_applicability` removed from INDEX YAML and rule frontmatters.
3. `SKILL.md` carries the full pass-1 procedure inline; no `routes:` frontmatter, no `targets.subroutines`; `targets.full` stays `{libraries: []}`.
4. 18 `subroutines: [validation/anti-ai-design-smell]` entries removed from 5 blueprints.
5. Fixture `04-non-applicable-svg-slot` renamed `04-non-renderable-svg` with pass-2-free `expected.json`; `fixtures/INDEX.md` updated.
6. `run-fixtures.ts` has no pass-2 types/fields/checks; `bun run test:audit-design-impeccable` passes.
7. `bun run hooks:verify` and `bun run contracts:verify` pass; `context-loading-coverage.md` regenerated.
8. Halt codes `MISSING_INPUT`/`VALIDATION_FAIL`/`VALIDATION_OK` keep the `anti-ai-design-smell` emitter name (D3).

## 3. Read-first

- `../plan.md` (decisions D1–D7, ordered checklist)
- `.claude/skills/test-audit-design-impeccable/SKILL.md` + `subroutines/validation/anti-ai-design-smell.md`
- `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md`, `caveat.md`, `NOTICE.md`, `two-pass-audit.md`
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`, `kit/quickref.md`
- `.claude/hooks/validation/validate-log-route.ts` (whole-skill rule), `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` (targets.full requirement)
- This skill folder's `ponytail.md`

## 4. Units

- `brief-1.md`: contract library + fixture runner + fixtures (criteria 1, 2-partial, 5, 6)
- `brief-2.md`: SKILL.md inline, quickref, visual-validation files, blueprints, coverage regen, final greps (criteria 1, 2, 3, 4, 7, 8)

## 5. Do-not

- Do not touch `test-audit-backlink-portfolio` or `humanizer-contract` — different contract, its pass-2 is live.
- Do not rename the `anti-ai-design-smell` halt emitter (D3).
- Do not renumber remaining fixtures.
- Do not edit `issues/` files in the worktree — artifacts live in the registered checkout only.
- Do not add abstractions, fallback behavior, or unrelated cleanup.

## 6. Commands

`AKROGON_BASE=20816b5b316de5a424eba23bb91363577a4fd98d bun run hooks:parity && bun run contracts:verify` plus `bun run test:audit-design-impeccable` (the changed-test surface for this leaf).

## 7. Report

Changed files and reasons: 39 files — contract library single-pass (INDEX/caveat/NOTICE/8 rules, heuristics+two-pass-audit+pass-2 fixtures deleted, fixture 04 renamed), SKILL.md whole-skill inline, quickref, 2 visual-validation files, 5 blueprints (18 subroutine entries), run-fixtures.ts pass-2 removal, regenerated context-loading-coverage.md.
Tests run: `bun run test:audit-design-impeccable` 15/15 PASS; `bun run hooks:verify` green (typecheck, selftest, parity 36/36, verify-libraries 85 skills, mojibake, image-prop-wiring); `bun run contracts:verify` ok (pre-existing warnings only); `bun run skills:scan` compliant=78 failures=0; full `framework:verify:core` chain run — every step green except three pre-existing base failures verified on clean base: `lifecycle.ts --self-test` (recursive-yaml-alias verdict), `docs:check-merge-recipe-coverage` (installed merge-issue skill vs fixtures), `test:integrations` (lens-closure handoff-subroutines-removed, 217 pass/1 fail identical on base).
Known limitations: pass-2 model-judgment audit is gone entirely; reintroduction is new work (heuristics recoverable from git history). `impeccable-audit.json` drops `pass_2_applicability`/`pass_2_non_applicable_reason` fields.
Unverified criteria: none.
