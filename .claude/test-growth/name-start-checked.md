# name-start-checked — test census reason

Areas touched: `.claude/skills/_shared`.

The leaf pins the name-start rule (criteria 1-4) in kept tests: items and mockups in the `split-label-body` fixture and per-mockup verdict steps in its CLI command test in `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` (a later splitter or prose-floor edit that skips a title or initial piece again turns the dropped-name MISSING cases back to a pass while the Marine G. and Meridian cases stay green, and an edit that joins every short piece instead of a name start is caught by the kept short-copy fixtures). No new test file is added.
