# Implementation brief-1: proper-noun-consistency frontmatter + criterion-1 tests

## 1. Goal

`test-verify/subroutines/verify/proper-noun-consistency.md` declares its evidence inputs in frontmatter so dispatch blocks when they are missing. Plan D1, D7a, D7b.

## 2. Acceptance criteria

1. The file gains YAML frontmatter with `name`, `parent_skill`, `version`, `description`, and `inputs.required` containing exactly `phase_handoff_path`, `previous_phase_handoff_path`, `proper_noun_evidence_path`, each `type: path` with a non-empty `description`. `previous_phase_handoff_path` is required because its read condition is content-dependent and `variants.when` cannot express it (plan D1).
2. New test in `validate-handoff-schema.test.ts` (`handoff-schema-subroutine-contracts` describe): a direct-mode handoff `skill: 'test-verify'`, `route: 'writing'`, with `phase_handoff_path` pointing at a `createPlaceholder` file and `proper_noun_evidence_path` omitted, produces an error containing `Missing required input: proper_noun_evidence_path`. Supply `previous_phase_handoff_path` and `business_data_path` placeholders and `verified_inputs` listing the supplied path keys so the only missing-required error is the evidence path.
3. New test: `resolveEffectiveInputManifest(handoff, ['verify/proper-noun-consistency'])` returns a manifest whose `required` lists all three keys — retention proven before any union.
4. Both tests fail before the frontmatter edit (red), pass after (green). Paste both outputs.

## 3. Read-first

- `issues/open/evidence-input-contracts/frontmatter-evidence-inputs/plan.md` (authoritative checkout)
- `.claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md`
- `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md` — existing frontmatter shape to copy
- `.claude/skills/test-verify/SKILL.md` — `inputs:` manifest and `routes:` map (`writing` route)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `handoff-schema-subroutine-contracts` describe :2832, `createPlaceholder` :3046, `assertContains` :2906, `makeSubroutineHandoff` :3331
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest` :1169, `validateVerifiedInputs` :938
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `.claude/skills/test-verify/subroutines/verify/proper-noun-consistency.md`: prepend frontmatter block.
- `.claude/hooks/tests/validate-handoff-schema.test.ts`: two tests inside `describe('handoff-schema-subroutine-contracts')`.
- `resolveEffectiveInputManifest(handoff: HandoffObject, subroutineEntries: string[]): InputManifest | null` — already exported.
- Handoff shape: `{ $schema: 'handoff-v1', id, skill: 'test-verify', mode: 'direct', route: 'writing', inputs: {...}, outputs: { log_path }, verified_inputs: [...], user_confirmation: { proceed: true } }`. `business_data_path: '.spec/shared/business/'` avoids the missing-business-data warning path.

## 5. Do-not, reasons and exceptions

- Do not declare `previous_phase_handoff_path` optional: rule B makes it required (content-dependent condition). Exception: none.
- Do not touch `resolveEffectiveInputManifest` or the variant resolver: locked design. Exception: none.
- Do not add `inputs` keys the subroutine does not read (e.g. `subroutines`, redirect-continuity paths): the block is the complete contract for this entry, not the skill manifest copied. Exception: none.
- Do not edit other subroutine files: later briefs own them. Exception: none.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Write the two tests; run `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t proper_noun` (or the test names) and capture red output (criterion 4).
2. Add the frontmatter to `proper-noun-consistency.md`.
3. Rerun the same tests; capture green output.
4. Run the full file once: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`.

Advisory size: 2 files, under 20 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec` then `bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Frontmatter present, both tests red-then-green with pasted output, full file green, test_changed green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
