# Brief 3: principles, contract metadata, audit SKILL, deliverable rules, visual validations

## 1. Goal

Flip the five taste rules to advisory and strip Google-only wording from audit surfaces per plan D6, D7, D8, D13.

## 2. Numbered acceptance criteria

1. `_principles/principles-design.md` covers only accessibility, brand fidelity, readable content, working interactions, and fidelity to the selected artifact; taste sections and "absolute" hard-fail wording are gone; "Fidelity Over Interpretation" stays verbatim.
2. `impeccable-design-contract/INDEX.md` table + YAML and each of the five rule files (`side-tab`, `gradient-text`, `ai-color-palette`, `overused-font`, `gray-on-color`) carry `severity: advisory`, `binds_to_pass: 1`, `failure_output.blocks_phase: false`.
3. The three density-capped rules (`nested-cards`, `monotonous-spacing`, `icon-tile-stack`) are byte-untouched in INDEX and rule files.
4. `overused-font.md` body exempts families listed in the design system `client_fonts`.
5. `test-audit-design-impeccable/SKILL.md` severity table says pass-1 `advisory` rules are loaded and reported and never block; `advisory` row replaces the "Not loaded" row.
6. `test-audit-deliverable/libraries/rules/design.md` Google-only sections (19-26, 73-75) rewritten to delivered/client-font wording with no Google mandate and no rejected-fonts rejection outside nothing.
7. Both `visual-validation.md` typography rows (mockup :95, components :104) say delivered/client fonts instead of Google Fonts.
8. Owned-files Google grep returns nothing in all files above.

## 3. Read-first list

- `.claude/skills/_principles/principles-design.md` (full, 28 lines)
- `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md` (table + YAML)
- `.claude/skills/_shared/libraries/impeccable-design-contract/rules/overused-font.md`
- `.claude/skills/test-audit-design-impeccable/SKILL.md` (Rule Contract section, ~72-82)
- `.claude/skills/test-audit-deliverable/libraries/rules/design.md` (lines 19-26, 73-75)
- Copy this existing pattern: the `05-waived-finding` non-blocking expectation shape is not needed here; for YAML frontmatter edits copy the exact indentation already in each rule file.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `_principles/principles-design.md`: rewrite top sections to function-only; keep "Show, Don't Describe" only if it fits readable-content/working-interactions framing, else cut; keep "Fidelity Over Interpretation" byte-identical. Advisory named-avoid hint sentence for the five rules may be one line.
- `INDEX.md`: five table cells `hard-fail` -> `advisory`; five YAML entries `severity: hard-fail` -> `advisory`, `blocks_phase: true` -> `false`.
- Five rule files: frontmatter `severity: hard-fail` -> `advisory`, `blocks_phase: true` -> `false`; bodies untouched except `overused-font.md` gains one exemption sentence naming `client_fonts`.
- Audit SKILL severity table: `advisory` row reads loaded, reported, never blocks.
- Deliverable `design.md`: "Google Fonts Only" rule becomes client-font delivery check (fonts recorded in design system from any source); "Google Fonts Import" rule becomes embed-URL/delivery check; "Google Fonts in HTML" rule becomes delivered-fonts-loaded check. Keep severity levels and structure.
- Visual validations: "Correct fonts loaded (Google Fonts)" -> "Correct fonts loaded (design-system client fonts)".

## 5. Do-not, reasons and exceptions

- Do not touch `test/run-fixtures.ts` (brief 4 owns it); reason: avoid collisions; exception: none.
- Do not touch fixture dirs or `expected.json` (brief 5 owns them); reason: same; exception: none.
- Do not alter density-capped rule text or thresholds; reason: plan keeps them; exception: none.
- Do not touch model/effort pins in the audit SKILL (`:7-8`) or the Execution section/steps owned by rendered-variant-review; reason: excluded by design; exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: the runner, fixtures, density-capped rules, and excluded SKILL lines are all out; scope or interface conflict means mismatch, fixed only by a revised brief from B.

## 6. Ordered steps

1. Principles rewrite (criterion 1). Diff-check the Fidelity section is byte-identical.
2. INDEX + five rule frontmatter edits + overused body sentence (criteria 2-4). Verify density-capped untouched via `git diff --stat`.
3. Audit SKILL table, deliverable rules, visual-validation rows (criteria 5-7).
4. Owned-files Google grep over all touched files; expect zero matches (criterion 8). Red evidence: grep before edits, paste matches.
5. Run section 7 command. Note: the fixture runner will fail until briefs 4-5 land; that failure is expected and not yours to fix. Paste the section 7 result only.

Advisory size: about 12 files, under 20 turns. If the turn budget presses, finish criteria 1-4 first and report the remainder explicitly.

## 7. Commands

In `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/design-facts-only`, with `AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c`:

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run only this command plus the section 6 grep. Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-8 hold and the section 7 command passes. Paste the grep output (before/after), the `git diff --stat` proving density-capped files untouched, and the command result.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
