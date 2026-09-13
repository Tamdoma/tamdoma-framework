# Brief 2: skill inline + downstream references

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/impeccable-pass-two`

Prerequisite: brief-1 landed — the contract library is single-pass and `subroutines/validation/anti-ai-design-smell.md` still exists on disk (brief-1 does not delete it; you do).

## 1. Goal

Convert `test-audit-design-impeccable` to a whole-skill skill with the pass-1 procedure inlined, and scrub every remaining pass-2 reference outside the contract library. Plan decisions D1, D3, D5, D7.

## 2. Acceptance criteria

1. `.claude/skills/test-audit-design-impeccable/subroutines/` deleted entirely (file + `validation/` + `subroutines/` dirs).
2. `SKILL.md` frontmatter: `routes:` map removed; `context_loading.targets.subroutines` removed; `context_loading.targets.full` kept as `{libraries: []}`; `mode: conditional` and `always` libraries unchanged; `libraries.required` purpose text updated to drop "pass-2". Body: Subroutines table removed; Dispatch/Local Planning section replaced with whole-skill execution text (no subroutine dispatch, log records `Route: whole-skill`); pass-1 procedure inlined from the deleted subroutine (inputs table, rule loading + schema validation, severity behavior, artifact resolution from phase handoff, browser evidence step, waivers step, failure record interface minus pass-2 cases, halt conditions minus VALIDATION_BLOCKED); Validation Checklist and Output table updated (no pass-2 items, no `pass_2_applicability` in output description); description frontmatter updated.
3. Halt codes keep emitter name `anti-ai-design-smell`: `HALT: MISSING_INPUT: <key>`, `HALT: VALIDATION_FAIL: anti-ai-design-smell`, `VALIDATION_OK: anti-ai-design-smell`. No `VALIDATION_BLOCKED` anywhere.
4. `kit/quickref.md`: remove the subroutine path from Always Load, remove the "Pass 2 is blocked" line; keep the halt-code note.
5. `.claude/skills/design-create-components/subroutines/validation/visual-validation.md` and `.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md`: the sentence says the adjacent `test-audit-design-impeccable` phase "runs `validation/anti-ai-design-smell`" and "keeps pass 2 in `VALIDATION_BLOCKED: ...` mode". Reword so the adjacent phase runs the audit (no subroutine name, no pass-2 halt claim); keep the artifact names and the waivers clause intact.
6. Remove `subroutines:` blocks listing `validation/anti-ai-design-smell` from audit phases in: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` (4 sites), `.claude/workspaces/seo/blueprints/satellite-network.md` (2), `.claude/workspaces/website/blueprints/ecommerce-website.md` (4), `.claude/workspaces/website/blueprints/local-business-website.md` (4), `.claude/workspaces/website/blueprints/national-brand-website.md` (4). Remove only the `subroutines:` key + its single list item under each `test-audit-design-impeccable` phase; leave phase name/skill/checkpoint untouched.
7. `bun run hooks:verify-libraries` regenerates `.claude/hooks/tests/context-loading-coverage.md` (skill row loses the subroutine target).
8. `bun run test:audit-design-impeccable` still passes (blueprint smokes read these files).
9. Grep over `.claude/` for `pass.2|pass_2|VALIDATION_BLOCKED` returns only `test-audit-backlink-portfolio`/`humanizer-contract` hits; `anti-ai-design-smell` remains only as halt emitter in SKILL.md/quickref and historical issues files.

## 3. Read-first

- `.claude/skills/test-audit-design-impeccable/SKILL.md` and `subroutines/validation/anti-ai-design-smell.md` (procedure source — read before deleting)
- `.claude/workflow/skill-shape-contract.md` §Route lines (whole-skill validity)
- `.claude/hooks/validation/validate-log-route.ts` (whole-skill requires no subroutines/ dir)
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts` `selectedLoadSet` (why `targets.full` must stay)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and interfaces

- SKILL.md keeps: frontmatter `name/version/_schema_version/model/effort/tools/output-type/workspace/context/argument-hint/inputs/kit/libraries`, the two `!` injection lines, Purpose, Startup Contract, Process (rewritten for inline execution), Output table, Validation Checklist, Quality Criteria.
- The inlined procedure comes from the deleted subroutine's Required Inputs, Pass 1 Contract, Failure Record (drop `PASS_2_*` cases), Procedure steps 1–11 minus step 7 (pass-2 capability check) and the pass-2 fields in step 8, Verification items minus pass-2, HALT Conditions minus VALIDATION_BLOCKED.
- `impeccable-audit.json` no longer carries `pass_2_applicability`/`pass_2_non_applicable_reason` — say so in the Output table.

## 5. Do-not, reasons and exceptions

- Do not keep a `subroutines/` dir or `routes:` map — whole-skill requires neither (D1).
- Do not drop `targets.full` — library-injection blocks without it.
- Do not rename the `anti-ai-design-smell` halt emitter (D3).
- Do not touch blueprint phase names, skills, or other fields — only the `subroutines:` entries.
- Do not touch `test-audit-backlink-portfolio`, `humanizer-contract`, or `issues/` files.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

Restated: whole-skill conversion + reference scrub only; keep `targets.full`, halt emitter, blueprint phase fields; no `issues/` edits; mismatches return to B.

## 6. Ordered steps

1. Read the subroutine file fully, then delete `subroutines/` tree (criterion 1).
2. Rewrite `SKILL.md` per section 4 (criteria 2, 3).
3. Edit `kit/quickref.md` (criterion 4).
4. Edit both `visual-validation.md` files (criterion 5).
5. Edit the 5 blueprints (criterion 6).
6. Run `bun run hooks:verify-libraries` (criterion 7).
7. Run `bun run test:audit-design-impeccable` (criterion 8).
8. Run the grep sweep (criterion 9).

Advisory size: ~10 files, under 50 turns.

## 7. Commands

`bun run test:audit-design-impeccable` and `bun run hooks:verify-libraries` from the worktree root.

## 8. Done-when, evidence and report

All criteria met; fixture output pasted; coverage diff shown; grep sweep output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
