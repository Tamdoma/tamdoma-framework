# Brief: ia-known-routes

## What

The composition binding check (`.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`, Gates 12/13) and the post-extraction check (`.claude/skills/dev-build-astro/scripts/check-extracted-entries.js --ia`) take IA routes from one routes-only reader owned by `.claude/skills/arch-create-ia/scripts`, built on the IA contract parser `parseIaRows`. Every route `parseIaRows` returns from the `## Page Hierarchy` rows becomes a known route in either URL policy spelling, and text outside those rows supplies none. A row whose route cell is the legend placeholder `/url/` is skipped, as `parseIaRows` does today. The composition spine test reads its IA routes through the same reader. The three regex `iaRoutes` copies are deleted, and the 48 extraction fixture `ia.md` files become `## Page Hierarchy` trees holding the same routes.

## Why

Tamdoma/tamdoma-framework#1088. Gates 12/13 reported `unresolved-ref /privatnost/` for links to a route the consumer's IA lists. The `iaRoutes` regex takes only slash-terminated paths followed by `|` or `)`, anywhere in the file, while the IA contract (`.claude/skills/arch-create-ia/kit/contracts.md`, Site Tree Format Specification) writes routes only as `## Page Hierarchy` rows and slash-free under the default URL policy. Default-policy routes are missed and Notes links are taken. The reporter's own line, a backticked `/privatnost/` followed by an em dash, is not a contract row and stays unread; the consumer writes the route as a hierarchy row.

## Done-criteria

"Tree IA" below means an IA file whose `## Page Hierarchy` section holds contract rows (`Name | /route | TYPE | pageType | "keyword"`). "Hierarchy routes" means the routes `parseIaRows` returns for it.

1. `check-candidate-bindings.js` run with a tree IA whose hierarchy has the row route `/privatnost` reports no `unresolved-ref` for a bound link `/privatnost/`, and with the row route `/privatnost/` none for a link `/privatnost`. On the base revision the `/privatnost` row gives `unresolved-ref /privatnost/` for the same input.
2. `check-extracted-entries.js --ia` run with the same two tree IAs reports no `unresolved-ref` for those links, on a base unit and on a secondary (legal page) unit. On the base revision the `/privatnost` row gives `unresolved-ref` for the same input.
3. With a tree IA whose hierarchy does not list `/kontakt`, a link to `/kontakt/` is reported `unresolved-ref` by both checkers when the IA holds `/kontakt/` only outside the hierarchy rows: as a Markdown link in a Notes section, and as a backticked `/kontakt/` followed by an em dash. On the base revision the Notes link gives no finding.
4. Both checkers give the same findings and exit code as on the base revision when the IA argument is omitted, is `-`, or names a missing file. When it names an existing file with no `## Page Hierarchy` section, each checker exits non-zero with the `IA_TREE_INVALID` message and prints no link findings.
5. Every fixture `ia.md` under `.claude/skills/dev-build-astro/test/check-extracted-entries/` is a tree IA whose normalised hierarchy routes equal the normalised route set the base revision's `iaRoutes` scan took from the same fixture, for all 48 files, shown by one recorded run comparing the two per file; and `bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` passes with every fixture's expected results unchanged.
6. `check-candidate-bindings.js`, `check-extracted-entries.js` and `.claude/hooks/tests/composition-spine.test.ts` each take IA routes from the arch-create-ia routes reader's export and hold no IA route regex or tree-row parsing of their own, read by the reviewing seat in the diff; the composition spine test passes with its known routes taken from the reader, and the arch-create-ia parser-ownership test in `.claude/hooks/tests/page-identity.test.ts` still passes.
