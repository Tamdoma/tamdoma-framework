# Repair brief R2: request-log scoping, evidence order, op docs

## 1. Goal

Fix review-B F2 + F3 and review-A F1 per the 2026-09-23 plan implementation note. Three small independent repairs.

## 2. Numbered acceptance criteria

1. `failed_requests` is scoped per variant: in a two-variant run where only variant-01 references a missing asset, `variant-02.json` has empty `failed_requests` while `variant-01.json` still lists the 404.
2. The review `--self-test` gains a two-variant case proving criterion 1 (runs in real headless Chromium like the other cases).
3. `check-review-evidence.ts` reports `HALT: REVIEW_EVIDENCE_MISSING` when the summary is missing/unreadable even if the staged set also has no variant HTML; the no-variant-HTML case with a present summary still fails as before.
4. `.claude/docs/browser-pack-authoring.md` (op list + count 29→32), `.claude/docs/browser-default.md` (canonical surface list), and `.claude/browser-core/SKILL.md` (operations table) list `emulate_media`, `set_script_enabled`, `wheel` with correct signatures.
5. `bun run test:variant-review`, `bun run test:lens-connector`, and `bun run test:audit-design-impeccable` still exit 0.

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` `run()` + `reviewVariant()` (shared `started.requests` array is the leak)
- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts` (check order) and its cases in `verify-connector-fixtures.ts`
- The three doc pages named in criterion 4
- /home/ivan/.pi/agent/skills/implement-issue/ponytail.md

## 4. Change list and needed interfaces

- `review-variants.mjs`: scope the server request log per variant (record `requests.length` before `navigate`, pass only later entries into `failed_requests`; or equivalent). Add a `two-variants` self-test case: temp case dir with a 404-referencing variant-01 and a clean variant-02, asserting the split from criterion 1.
- `check-review-evidence.ts`: move the summary existence/readability check above the no-variant-HTML check. Add/adjust a `verify-connector-fixtures.ts` case for missing-summary-plus-empty-set expecting `REVIEW_EVIDENCE_MISSING`.
- Doc pages: insert the three ops (with the adapter signatures: `emulate_media <target> <reduced-motion|none>`, `set_script_enabled <target> <true|false>`, `wheel <target> <dx> <dy>`) and fix the 29 count to 32 in the authoring doc.

## 5. Do-not, reasons and exceptions

- Do not change any measured field shape or HALT literal (contracts pin them). Exception: none.
- Do not touch browser-core scripts (R1 owns `wheel`). Exception: none.
- Do not change scope or an interface; return a mismatch with evidence instead. Exception: a revised brief from B authorizing the change.
- Restated: shapes and literals frozen, browser-core untouched, mismatches return with evidence unless B revises this brief.

## 6. Ordered steps

1. Reproduce the leak with the reviewer's two-variant scenario (criterion 1, red), then scope the log and re-verify the split (green).
2. Add the `two-variants` self-test case; run `bun run test:variant-review` green (criteria 1-2).
3. Reorder the evidence checks; add/adjust the fixture case; run `bun run test:lens-connector` green (criterion 3).
4. Edit the three doc pages (criterion 4).
5. Run section 7 commands (criterion 5).

Advisory size: 5 files, under 12 turns.

## 7. Commands

- `export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c && bun run hooks:parity && bun run contracts:verify`
- Targeted: `bun run test:variant-review`, `bun run test:lens-connector`, `bun run test:audit-design-impeccable`

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted output of the two-variant reproduction, the reordered-check case, and all commands.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
