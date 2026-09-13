# Brief: mockup-coverage-library

## What
Fix the mockup-paragraph-coverage library so the gate compares sentences and works on real mockups, and make design-create-mockup run it itself.

## Why
Intake F21 A47-A49. The gate compared paragraphs, ignored the `pages` filter, counted section comments and table rows as prose, kept markdown syntax, and printed nothing.

## Done-criteria
1. `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{coverage-core,writer-extractor,normalizer,pairing}.ts` compare at sentence granularity: honor the handoff `pages` filter, skip `<!-- section:` comments, treat table rows and blockquotes as units, strip markdown syntax before comparing. Fixtures under `kit/fixtures/` cover each of the four defects with a failing and a passing case.
2. `scripts/run-coverage.ts` prints a one-line summary (matched, missing, invented counts) to stdout and writes the JSON report to a `report_path` under the deliverable directory; it never writes to `log_path`.
3. `design-create-mockup` subroutines `build/page-builder.md` and `finalize/page-assembler.md` invoke `run-coverage` on their own output; a failed gate is a finding in the mockup skill, not deferred to design-create-components.
4. `bun test` over the library fixtures passes; the four defect fixtures fail before the change and pass after.
