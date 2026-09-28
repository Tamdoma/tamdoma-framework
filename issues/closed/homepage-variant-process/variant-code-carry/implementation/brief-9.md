# Brief 9: parity fixture set (6 pass + 7 fail)

## 1. Goal

Implement plan C18-C19: the full `variant-parity-fixtures/` set exercised by brief-8's `--self-test`.

## 2. Numbered acceptance criteria

1. Six passing fixtures, each a hand-made variant + dist pair with manifest + record matching what components/build must produce: plain CSS no Tailwind; interaction-triggered scenario; scroll scenario; external dependency; relative asset URL; empty record (zero scenarios checked).
2. Seven failing fixtures, each failing on exactly its named field: changed layout box; changed end state; fallback path never runs; unresolvable scenario target; script initialised twice after navigation; content hidden with JS off; content hidden under reduced motion.
3. `--self-test` runs every fixture, expects pass/fail per fixture, exits 0 only when all expectations hold; the self-test names each fixture and its verdict in output.
4. Failing fixtures verified fail-first: each red against the script with the failure attributed to its named field in the JSON report.

## 3. Read-first list

- Brief-8's `verify-variant-parity.ts` (fixture dir layout, expectation mechanism; extend it if it lacks per-fixture pass/fail expectations).
- One brief-8 smoke fixture (copy shape).
- Plan C18-C19 in leaf plan.md.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- New dirs under `.claude/skills/dev-build-astro/test/variant-parity-fixtures/<name>/` with `variant.html`, `dist/`, `manifest.json`, `record.json`. Keep each HTML tiny (one `data-section` or two).
- Small edits to the script's `--self-test` only if needed for per-fixture expectations; no CLI or check-logic changes.
- Double-init fixture: dist page whose script increments a counter on load without pageshow guard; test navigates away/back and asserts counter 1 (script support for this check must already exist from brief-8; if missing, return a mismatch, do not redesign the script).

## 5. Do-not, reasons and exceptions

- Do not change check logic or tolerances in the script: brief-8 owns them. Exception: per-fixture expectation wiring only.
- Do not share files between fixtures: each dir self-contained so failures attribute cleanly. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: no logic changes (owned elsewhere); self-contained fixtures (clean attribution); mismatch-not-scope-change unless B revises.

## 6. Ordered steps

1. Write the 6 passing fixtures, run `--self-test`, all green (criterion 1).
2. Write the 7 failing fixtures one at a time, each red on its named field before moving on (criteria 2, 4).
3. Confirm full `--self-test` exit 0 with per-fixture verdicts (criterion 3).
4. Run section 7.
Advisory size: ~13 dirs, under 30 turns. If clearly beyond, return a mismatch with evidence, not a hard stop.

## 7. Commands

```bash
AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run hooks:parity && AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold. Paste full --self-test output + per-fixture verdicts + section 7 output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
