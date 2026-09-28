# Brief 5: owned external test references

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-apply`. Plan checklist items 11-13.

## 1. Goal

Update the three owned inventory references outside the skill so the new engine passes its external callers.

## 2. Numbered acceptance criteria

- F1 `test-satellite-network-paths.ts` writes no inventory config keys or file, writes a halted-site sitemap instead, and its suite passes with the engine exiting 0.
- F2 `cast-satellite-status-report/test/run-fixtures.ts` keeps the two `drip_cadence` keys untouched and its suite passes.
- F3 `validate-handoff-schema.test.ts` renames the row to `prep/load-site-pages` with inputs unchanged, and the single-file run passes.
- F4 Section 7 command passes.

## 3. Read-first list

- `.claude/hooks/tests/test-satellite-network-paths.ts` (drip section), `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` (`writeConfig`), `.claude/hooks/tests/validate-handoff-schema.test.ts` (cadence rows).
- New engine page-source behavior in `scripts/run-drip-cadence.ts` (typed-empty needs sitemap only, persona still required).
- Pattern to copy: the test's own `writeJson` helpers; keep diffs to the referenced lines.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `test-satellite-network-paths.ts`: delete `page_inventory_freshness_threshold_days`, `page_inventory_path_pattern`, and the `page-inventory.json` write; add `03-ia/sitemap.json` for halted site-1 (two pages with `url_path`, `slug`, `page_kind`, `display_title`); persona already exists from the gather section; domain stays null (typed-empty builds no urls).
- `run-fixtures.ts`: no change (revised 2026-09-28: cast preflight validates the fixture config against the operator schema, which still requires both keys per D19; deleting them breaks the suite, so the dead keys stay until follow-up L1).
- `validate-handoff-schema.test.ts`: rename the one `entry` string only.
- No interface changes.

## 5. Do-not, reasons and exceptions

- Do not touch the skill tree, workspace schemas, examples, or README; reason: other briefs own them; exception: none.
- Do not alter test logic beyond the referenced lines; reason: minimal diff; exception: none.
- Do not change scope on conflict; return a mismatch with evidence instead; exception: a revised brief from B.
- Reasons restated: three reference fixes only, minimal lines, and mismatches come back to B.

## 6. Ordered steps

1. Paths test edit (F1); run `bun run test:satellite-network-paths`.
2. Cast fixture: confirm no diff on the file (F2); run `bun run test:cast-satellite-status-report`.
3. Handoff row edit (F3); run `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` (note `./`).
4. Section 7 (F4). Advisory size: about 3 files, under 12 turns; beyond that return a mismatch, not a cutoff.

## 7. Commands

`export AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when F1-F4 hold with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
