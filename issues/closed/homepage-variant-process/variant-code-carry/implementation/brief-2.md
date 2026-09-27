# Brief 2: components alignment docs + refine carry

## 1. Goal

Implement the rest of plan D4 (components whole-skill-default, tailwind-rule, SKILL.md, visual-validation) and D5 (refine Step 6 keeps variant code).

## 2. Numbered acceptance criteria

1. Components `whole-skill-default.md` 137 reads the variant's CSS and scripts (not a Tailwind config); gate 372-384 matches the `STYLING_UNRESOLVED` gate.
2. `tailwind-rule.md` applies only when the variant uses Tailwind; rest of rule vocabulary unchanged.
3. Components `SKILL.md` 153/166 list new outputs, 199 styling row and 211 scoped-CSS row reflect Tailwind-optional, 218 completion check matches.
4. `visual-validation.md` Step 5 (129-131) references the renamed gate; typography plugin lines 152-167 unchanged.
5. Refine Step 6 (157-161) keeps every base variant `<style>`/`<script>` and local files they use unless a design annotation targets them.
6. `bun run skills:scan` and `bun run contracts:verify` exit 0.

## 3. Read-first list

- `.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md` (130-145, 365-390)
- `.claude/skills/design-create-components/libraries/tailwind-rule.md`
- `.claude/skills/design-create-components/SKILL.md` (145-225)
- `.claude/skills/design-create-components/subroutines/validation/visual-validation.md` (120-140)
- `.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md` Step 6 (150-165)
- Copy pattern: brief-1's gate wording in component-construction.md (read it first for exact literal).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Five doc edits per criteria 1-5. HALT literal `STYLING_UNRESOLVED` must match brief-1 exactly; grep it.
- No code changes. No interface changes.

## 5. Do-not, reasons and exceptions

- Do not touch components whole-skill-default 141, component-construction 71-72, or add refine Step 6.1: client-font-delivery owns them. Exception: none.
- Do not rewrite surrounding prose beyond the named rows: minimal diff keeps review cheap. Exception: a sentence that directly contradicts the new gate.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: font lines off-limits (sibling leaf); minimal diffs (review cost); mismatch-not-scope-change unless B revises.

## 6. Ordered steps

1. Read brief-1's gate wording, then edit whole-skill-default.md (criterion 1).
2. Edit tailwind-rule.md (criterion 2).
3. Edit SKILL.md rows (criterion 3).
4. Edit visual-validation.md Step 5 (criterion 4).
5. Edit refine Step 6 (criterion 5).
6. Run `bun run skills:scan`, `bun run contracts:verify` (criterion 6).
Advisory size: 5 files, under 20 turns.

## 7. Commands

```bash
AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run hooks:parity && AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold. Paste skills:scan + contracts:verify + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
