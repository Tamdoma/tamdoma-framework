# Slot B rebuttal: render-ready-loud

Both positions agree on the exported path-taking reader, one named error class, unchanged slug extraction and default call, an independent literal seven-slug expectation, and before/after content-quality fixture evidence. The remaining behavioral fork is whether the reader validates the table before applying its header skip.

## D1: Validate headers before skipping them

Retain B's recommendation. A's claim that header validation changes the locked skip list is incorrect. The design names “the two header rows,” not arbitrary first rows. Checking that the rows are headers establishes the named skip rule's applicability without adding a new skip rule.

Concrete failure: remove only the separator row from today's table. A's unchanged `splice(0, 2)` discards the header and `Homepage`, then returns six slugs. Every remaining row parses, and the proposed zero-slug guard does not fire. The live-file pin catches that particular committed edit, but the exported reader still silently accepts the malformed input. A temporary-file test for this case must throw the named error. Validate the two-column header and Markdown separator semantically, allowing ordinary spacing/alignment rather than requiring exact separator bytes.

Also reject malformed data-cell structure before parsing or applying a skip. Merely checking “fewer than two cells” still accepts extra cells because today's `slice(1, 3)` discards them. This is boundary validation of the consumed table, not pageType vocabulary validation.

## D2: Bind the table to its marker

Retain B's requirement that only blank lines may intervene before the classification table. Today's scanner continues across arbitrary prose until any later pipe-prefixed table. Removing the classification table while leaving a later valid table can therefore produce unrelated slugs instead of `missing-table`. Use a negative fixture with the marker, a different section, and a later parseable table. Do not broaden the reader into a general Markdown parser.

## D3: Prove behavioral failures before fixing them

A's missing-export collection failure does not prove the negative cases. The locked design requires “Each fixed behavior gets a test that fails before the fix and passes after it.” Make the minimal export/path change first, keeping the existing reader semantics. Run the negative tests and record their actual wrong results: empty/partial sets or an unnamed error. Then fix parsing and rerun the same tests. Missing imports can be noted separately, but cannot serve as evidence for every repaired behavior.

## Agreed simplifications and concessions

Accept A's single error class with a reason discriminant if useful for assertions. Require the path and failing condition in the message, without pinning exact prose. Accept its zero-slug guard for a table reduced entirely to skipped rows. This is consistent with rejecting empty output and does not replace table validation or the independent expected-set test.

Do not export the default path constant merely for convenience. The required explicit path argument lets the proof harness select either checkout, while the no-argument call retains today's resolution. The design permits narrow exports but does not require exposing a constant in addition to the reader and error class.

Either proposed test filename is acceptable. Use one file under `.claude/hooks/tests/` and keep the existing regex behavior, skip predicates and client-content verdict logic. A valid table missing an otherwise parseable data row remains detectable by the pinned test rather than by a production hardcoded slug inventory. No documentation change or additional runtime dependency is needed.

## Synthesis outcome requested

Adopt D1-D3 above, the agreed zero-slug guard and one named error class. Keep the two owned files and the previously identified proof commands: targeted reader test with `./`, before/after `bun run test:content-quality`, `bun run hooks:selftest`, and configured parity/contracts checks. No new whole-framework acceptance requirement.
