# Brief 1: contract library + fixture runner

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/impeccable-pass-two`

## 1. Goal

Make `impeccable-design-contract` single-pass and update the fixture runner to match. Plan decisions D2, D4, D6.

## 2. Acceptance criteria

1. Deleted: `heuristics/` (all 7 files), `two-pass-audit.md`, `fixtures/06-pass-2-halt/`, `fixtures/pass-2-stability.json` under `.claude/skills/_shared/libraries/impeccable-design-contract/`.
2. `INDEX.md`: the 7 advisory rows removed from the rules table and their YAML entries removed; `pass_2_applicability` removed from the 8 remaining YAML entries; Severity Contract paragraph about `advisory` rules removed; Pass Contract rewritten to describe the single deterministic pass (no pass-2 halt text). `binds_to_pass: 1` stays on remaining rules.
3. `caveat.md`: the "Pass 2 is intentionally in HALT mode..." paragraph removed.
4. `NOTICE.md`: "pass-2 HALT integration" removed from the adaptations line (keep the rest of the sentence grammatical).
5. All 8 `rules/*.md` frontmatters: `pass_2_applicability: applicable` line removed; nothing else changed.
6. Fixture `04-non-applicable-svg-slot/` renamed to `04-non-renderable-svg/`; its `expected.json` becomes `{"blocking": false, "rule_ids": []}`; `fixtures/INDEX.md` row updated to describe a non-renderable artifact resolving without pass-1 findings; `06-pass-2-halt` row removed.
7. `test/run-fixtures.ts` (in `.claude/skills/test-audit-design-impeccable/test/`): remove `Pass2Applicability` type, `pass_2_applicability` from `ContractRule`, `pass_2_*` fields from `Expected`, `pass2Blocked` const, pass-2 comparisons in `runCase` (`pass2Matches`, `applicabilityMatches`, `nonApplicableReasonMatches` and their use in `status`), and pass-2 fields from `readInput` (keep html/svg file selection). Remove `'advisory'` from `Severity` union. Blueprint smoke functions unchanged.
8. `bun run test:audit-design-impeccable` passes from the worktree root.

## 3. Read-first

- `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md` (full file — table + YAML + prose)
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` (full file)
- `.claude/skills/_shared/libraries/impeccable-design-contract/fixtures/INDEX.md`
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and interfaces

- `INDEX.md` YAML block: `ContractRule` shape loses `pass_2_applicability`; keep `binds_to_pass: 1`, `severity`, `threshold`, `failure_output` as-is.
- `run-fixtures.ts` `Expected` shape: `{blocking, rule_ids, waived_rule_ids?}` only.
- `readInput` returns `{path, source}` only.
- `runCase` status = rule_ids match && blocking match && waived match.

## 5. Do-not, reasons and exceptions

- Do not touch `test-audit-backlink-portfolio` or `humanizer-contract` — separate contract with live pass-2.
- Do not renumber fixtures — existing gaps (10, 13) are accepted convention.
- Do not remove `binds_to_pass` — plan keeps it (D2).
- Do not edit SKILL.md, quickref, blueprints, or visual-validation files — brief-2 owns them.
- Do not edit anything under `issues/` in the worktree.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

Restated: scope is the contract library + fixture runner only; no renumbering, no `binds_to_pass` removal, no out-of-scope files, no `issues/` edits; mismatches return to B.

## 6. Ordered steps

1. Delete `heuristics/`, `two-pass-audit.md`, `fixtures/06-pass-2-halt/`, `fixtures/pass-2-stability.json` (criterion 1).
2. Rename `fixtures/04-non-applicable-svg-slot` → `04-non-renderable-svg`; rewrite its `expected.json`; update `fixtures/INDEX.md` (criteria 6).
3. Edit `INDEX.md` table, YAML, Severity Contract, Pass Contract (criterion 2).
4. Edit `caveat.md`, `NOTICE.md` (criteria 3, 4).
5. Strip `pass_2_applicability:` from all 8 `rules/*.md` (criterion 5).
6. Edit `run-fixtures.ts` per section 4 (criterion 7).
7. Run `bun run test:audit-design-impeccable` (criterion 8).
8. Grep the contract dir for `pass.2|pass_2|VALIDATION_BLOCKED|heuristic` — expect zero hits outside `reference/` (vendored upstream docs, untouched).

Advisory size: ~15 files, under 60 turns.

## 7. Commands

`bun run test:audit-design-impeccable` from the worktree root.

## 8. Done-when, evidence and report

All criteria met; fixture run output pasted showing all PASS lines including `04-non-renderable-svg` and the three blueprint smokes; grep evidence pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
