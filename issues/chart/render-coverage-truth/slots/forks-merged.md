# Merged notes: render-coverage-truth forks (2026-11-20)

Sources: blind maps slots/map-A.md, map-B.md, map-D.md (each written without the others). The maps covered these forks' questions, so they stand as the blind notes; this file merges them. Tags name the slots whose map holds the line.

## Settled by agreement (no fork)

- Locks #770, #771 D1-D4, #774 port as written; main lacks every hunk; Buffalo copy = main + lock hunks only (A,B,D). Port six files and three fixtures by name; never copy `mockup-paragraph-coverage` from Buffalo, it is an older install (D).
- Lock text hides two hunks to port: ordered-list strip in `toTypedParagraph` and prose `withLabelBodyPair` in `buildParagraphs` (D); INDEX archetype key list must add `home` (D).
- #774 verbatim claims safe on main: page-assembly records `_approved` paths, status pages their `src/data/pages/` path, offers never rewritten, `pass-approved-mirror-boundary` passes either way (A,B,D). Proof must use differing working and approved copies so a pass shows which file was read (B).
- #767 needs fixtures only: both Korvat trails pass under D3, a removed crumb fails, swapped crumbs fail (A,B,D; probes B, D P1/P2/P2b).
- Off route: 163 Shopify-left product lines and 5 site-only markers are consumer data (A,B,D); short trails under 12 stream letters (`Home / About`) stay false misses by the lock's floor (D P3); link-shaped copy `/month`, `#1` unchecked by D1 is the lock's cost (A,D P8).
- Proof: fixtures through `verify-fixtures.ts` (`validators:verify-render-coverage-fixtures`, not part of `hooks:verify`, run by name), the two hook tests, `hooks:verify`, `skills:typecheck`; no paid or live run, no recording change (A,B,D). Done-criteria are fixtures, never "Korvat passes render-verify" (D Q2).

## Fork action-ids (#766)

Cause (B,D): data leaf hits `classifyLeaf`'s bound-entry copy default, and `appendLiteralValues` walks the shown literal through the same path: two misses per id. Composition is correct: `shown` means "design uses this prop"; `action-check.js` requires the action in `shown` (B,D). Vocabulary role is costly: `section-field-roles.test.ts` ties `field_roles` keys to `fields`, which drive extraction (D); putting ids in the shared link role would feed `check-extracted-entries.js` link checks (B). Same miss on local sites: shown literal `action: formspark` (D P9).

- O1 field name `action` or camelCase suffix `…Action` is non-copy, after vocabulary lookup (D pick). Cost: a label field named `callToAction` goes unchecked; contract labels use `text`/`label`/`title` suffixes, only `potentialAction`, `formAction` found (D).
- O2 the two evidenced prop paths only, `action` and `reviewCtaAction`, non-URL string values (B pick). Cost: each new composer name re-opens the leak.
- O3 exact `action` only (rejected A,B,D): leaves `reviewCtaAction`, 300 of 600.
- O4 kebab value shape (rejected B,D): Buffalo's visible `716-800-2847` would stop being checked; `formspark` not reached (D).
- O5 vocabulary role (rejected B,D), O6 producer drops from `shown` (rejected B,D: contract forbids, data leaf still counts), O7 match attribute values (rejected B,D: a missing visible label could pass via an attribute).
- A's merge candidate (A): O1 narrowed by value: name `action` or ending `Action` AND the whole value is one token with no whitespace. A label with spaces stays checked even under an `…Action` name.

## Fork lock-corrections

Q1 D5 typed blank-line split: adopt as dated correction (A,B,D). Evidence: Korvat trace toggled 12 misses (seed #771), probe reproduces with Buffalo code (B, D P6), split passes and a removed part fails, 19/19 fixtures (D). Rule: split at blank lines after CRLF normalize, each non-empty part typed and atomic, unique ids (B). Cost: a part under the floor whose inner punctuation the page redraws may newly miss (D).

Q2 D3 decimal punctuation (B only; A and D did not test it). Evidence: Buffalo `matchParagraph` returns MATCHED for data `25,5 cm` against page `255 cm`; exact matcher MISSING (B probe). Fix: keep `.`/`,` between two digits in the stream on both sides; decorative punctuation still dropped (B). Cost: a number formatted differently between data and page (`14,250` vs `14250`) misses, as the exact matcher already does (A).

## Fork leaf-split

- One leaf (B,D): one library, same `classifyLeaf` lines for #766 and #771 D1, #767 proven by D3, shared fixture root; separate leaves duplicate fixture setup and conflict on lines.
- Two or three leaves by outcome (A map lean): pairing #774 is independently checkable; cost a second lifecycle run.

## Open questions

- R1 collection-entry step in `page-assembly.md` says "the entry's data file", not the mirror path; a claim naming a working copy reads a file the build did not load. Owner: assembly-finalize chart, not a checker guard (D).
- Does another open chart touch these files? None open: every chart naming the library is handed off; open leaves checkout-snapshot-scope, gate-drift-recorded-pin do not touch it (A, checked `akrogon status`).
