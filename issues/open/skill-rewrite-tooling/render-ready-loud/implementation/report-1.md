# Brief 1 report: render-ready-loud — loud slug reader + tests

Commits:
- 8c6c0171d refactor(test-content-quality): export standardPageSlugs with skillPath param
- 48b7b90a6 fix(test-content-quality): throw RenderReadyTableError on missing or malformed classification table

## Fail-first evidence (criterion 8)

Test file run uncommitted against commit 1 (export-only intermediate state):

    bun test --isolate ./.claude/hooks/tests/render-ready-core.test.ts

All 7 negative tests failed with wrong results — the silent reader returned
empty or partial Sets instead of throwing:

    error: expected standardPageSlugs to throw RenderReadyTableError, returned []
    (fail) missing classification marker throws missing-marker with path
    error: expected standardPageSlugs to throw RenderReadyTableError, returned [home]
    (fail) prose between marker and table throws missing-table
    error: expected standardPageSlugs to throw RenderReadyTableError, returned []
    (fail) table without separator row throws malformed-table
    error: expected standardPageSlugs to throw RenderReadyTableError, returned [home]
    (fail) row with one cell throws unparseable-row
    error: expected standardPageSlugs to throw RenderReadyTableError, returned [home]
    (fail) row with three cells throws unparseable-row
    error: expected standardPageSlugs to throw RenderReadyTableError, returned []
    (fail) row with reworded uncertainty throws unparseable-row
    error: expected standardPageSlugs to throw RenderReadyTableError, returned []
    (fail) marker with header and separator but zero data rows throws no-slugs
     3 pass / 7 fail

Full output: implementation/fail-first-output.txt

## Post-fix run

    bun test --isolate ./.claude/hooks/tests/render-ready-core.test.ts
     10 pass / 0 fail / 12 expect() calls

## Changed-test command

    AKROGON_BASE=852bf22ef1aa098c56bb8cb4c19f2c962e9ff21c bun run hooks:parity
     17 pass / 0 fail
    bun run contracts:verify
     contracts: ok (pre-existing outputs_written warnings only)

Also ran bun run test:content-quality (fixture suite consuming the reader): all PASS.

## Criteria mapping

1. missing-marker — pass; error.path equals the written variant path, message contains it.
2. missing-table — pass (prose line breaks blank-line skip).
3. malformed-table — pass (row 2 fails /^:?-{3,}:?$/ on every cell).
4. unparseable-row — pass for 1-cell, 3-cell, and reworded `When unsure` rows.
5. no-slugs — pass (header + separator, zero data rows).
6. Named template + exact `When uncertain` rows skip cleanly — pass.
7. Real SKILL.md pinned Set{'home','about','pricing','404','privacy','terms','contact'}
   via explicit URL path and no-arg default — pass. Path math verified:
   tests/ -> ../../ -> .claude/, then skills/arch-create-ia/SKILL.md.
8. Fail-first output pasted above.
9. taxonomyParticleViolations, extractRenderReadyFields, both extraction regexes
   and slugify byte-identical; diff touches only the reader body plus the new
   tableCells helper.

## Section 8 fields

Changed files and reasons:
- .claude/skills/test-content-quality/scripts/render-ready-core.ts — exported
  standardPageSlugs(skillPath) + RenderReadyTableError; reader now throws named
  errors per D1/D2 semantics.
- .claude/hooks/tests/render-ready-core.test.ts (new) — 10 tests covering all
  reasons and the pinned seven-slug output.

Tests run: commands and results above; all green.

Known limitations: none known.

Unverified criteria: none.
