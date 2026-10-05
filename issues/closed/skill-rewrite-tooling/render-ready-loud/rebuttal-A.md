# Rebuttal A: render-ready-loud

## Verdict

Two real forks, both resolved in B's favor on live evidence. My header-validation objection (R1 in positions-A) is withdrawn. Everything else is agreement; the remaining differences are synthesis choices, not forks.

## F1: Table placement — conceded to B

B requires the classification table to follow the marker after only blank lines. I accepted the current scan-past-prose loop as correct posture. Verified live: the loop `continue`s on any non-`|` line until a `|` starts, so marker + prose + unrelated table yields `tableRows = [unrelated table]` — a believable wrong parse, not a loud miss. B's blank-lines-only requirement converts that case into `missing-table`. Cost is one skip-while-blank step. Conceded.

## F2: Header row validation — conceded to B

I proposed keeping blind `splice(0, 2)` to stay inside the locked named-skip list. B proposes validating the first two `|` rows as header + separator before skipping. Verified live: with the header row deleted, blind splice eats `| Homepage | CUSTOM |` and the home slug is lost silently — precisely the "lost expected slugs" failure the locked design names. Validation does not extend the skip rules; it checks that the two rows the named rule skips actually are header/separator (`≥2 cells`, separator matches `^\|[\s:-]+\|[\s|:-]*$` shape). Conceded; my R1 risk is retired by this check.

## Non-forks (agreement, for the record)

- Export `standardPageSlugs` with the module-relative default path; keep the `:39` call unchanged; export the error class. Same on both sides.
- Skip rules kept verbatim: header+separator, `Named template`, exact `When uncertain`. Extraction regexes byte-identical. Same.
- Pin test as a literal list, independent of the parser; `bun run test:content-quality` before/after for criterion 4. Same.
- No Markdown dependency, no IA text edit, no caching, no other readers. Same.
- B's recorded limitation stands and goes in the plan: a syntactically valid table with a row deleted produces a smaller runtime set without error; only the pinned literal test catches it. Real and worth preserving rather than papering over.

## Left for synthesis (not forks)

- Error granularity: B says "a specific `RenderReadyTableError` class", leaves shape open; mine is one class with a `reason` field. Synthesis picks one class + `reason` unless B's rebuttal names subclasses — same distinguishability, less surface.
- Test sequencing: B's export-first-then-fail-behaviorally is better evidence discipline than my "fails at collection". Adopted.
- Filesystem errors propagate natively, not wrapped in the table error. Adopted.
- My `no-slugs` throw and B's "reject header-only tables" are the same guard; keep it.
