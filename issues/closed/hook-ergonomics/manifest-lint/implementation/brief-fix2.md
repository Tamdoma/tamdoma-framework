# Implementation brief: manifest-lint repair round 2

## 1. Goal

Repair the post-rebase red check: upstream `render-census-and-meta` commits added `_shared/libraries/render-paragraph-coverage` and extended `mockup-paragraph-coverage` after this leaf's base. The lint correctly flags 6 new undeclared runner reads; catalogue them in `KNOWN_RUNNER_KEY_DEFECTS`.

## 2. Acceptance criteria

1. `KNOWN_RUNNER_KEY_DEFECTS` in `.claude/hooks/tests/validate-handoff-schema.test.ts` gains exactly these entries (sorted position):
   - `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:phase_handoff_path`
   - `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts:pages`
   - `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:composition_maps_path`
   - `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:dist_path`
   - `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:output_path`
   - `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts:project_path`
2. `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` exits 0 — no unlisted, no stale.
3. `checksums.json` regenerated after the test edit.

## 3. Read-first list

- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `KNOWN_RUNNER_KEY_DEFECTS` set (~line 1560s) and the live runner-key test.
- `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/lib/handoff.ts` — confirm the four reads exist.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/coverage-core.ts` — confirm the two new reads.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

**File 1** `.claude/hooks/tests/validate-handoff-schema.test.ts` — add the six entries to `KNOWN_RUNNER_KEY_DEFECTS`. Nothing else.

**File 2** `.claude/hooks/checksums.json` — regenerate via `bun .claude/hooks/scripts/generate-checksums.ts`.

## 5. Do-not, reasons and exceptions

- Do not retype, rename, or fix the flagged reads — upstream debt, catalogued not fixed, same as the rest of the set. Exception: none.
- Do not change the runner-key extraction regexes or owner resolution — the lint is working as designed. Exception: none.
- Do not touch any other allowlist or test. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

Restated: six allowlist lines plus checksum regeneration; nothing else moves.

## 6. Ordered steps

1. Add the six entries (criterion 1); run the test file — green (criterion 2).
2. Regenerate `checksums.json` (criterion 3).
3. Run section 7 commands; fill section 8.

Advisory size: 2 files, under 8 turns.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts
AKROGON_BASE=b0f134fd6eeee92c99145abf705c84e045d8ab47 bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when the six entries are catalogued, the test file passes, checksums are regenerated, and section 7 commands exit 0.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
