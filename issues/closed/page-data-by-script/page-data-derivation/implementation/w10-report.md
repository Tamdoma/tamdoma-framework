# w10-report — check.fix U10 (Frodo)

Head before work: `428b9c0be0` (lane head, includes B's F14 test commit). Lane head now `61a4df7a5`.

## Commits

- `61a4df7a5` fix(page-data): member-scoped halts carry writer file:line and attribute to the member
  - Test-Change: .claude/hooks/tests/check-review-edit-derivation.test.ts review-B F11 — member-scoped halt finding names the member and its writer file:line; an unselected member's halt adds no finding and does not fail the selection; family-wide COMPOSITION_IGNORED still fails the selection

## Per-finding changes (review-B F11)

### R1 — halt lines carry writer file and line

`.claude/skills/dev-build-astro/scripts/extract-template-family.ts`:

- `memberHalt(page, code, line, detail)` (L118) emits `HALT: <code>: <slug> <relFile>:<line> <detail>`, built on the unchanged `halt()`. `file` is `page.relFile` — the manifest path relative to the members dir, same form misfits use.
- `sectionAnchor(sources)` (L446) picks the line: first present declared source's `markerLine` (covers "the section's marker line when the source exists" and "nearest present sibling source's marker line" for multi-source sections), else the page's first section marker, else 1.
- `declaredSources(section)` (L207) reads `content_source ?? content_mapping` raw so failures during authority normalization still anchor.
- Member-scoped conversion: `N1_SOURCE_UNRESOLVED` (L354, anchored on the shared source's marker), both `CONTENT_AUTHORITY_*` catches (L482, L505), `UNRESOLVED_CONTENT_SOURCE` (L516), `CONSUMER_ID_INVALID`/`CONSUMER_ID_REQUIRED` (L532), `CONSUMER_ID_COLLISION` (L535). `resolveSharedSourceSlices` now takes the `WriterPage` instead of the slug.
- Family-wide halts keep the old format: `INVALID_INPUT` (args, composition, missing component, missing route), `COMPOSITION_IGNORED` (L599), `INVALID_INPUT` missing-component inside the loop stays a composition defect with no member claim.

### R2 — check-review-edit attributes halts to members

`.claude/skills/write-review-copy/scripts/check-review-edit.ts` (L346-460):

- New `MEMBER_HALT` grammar `/^HALT: \S+: (\S+) (\S+:\d+)/` (L349) — a HALT line is member-scoped iff its detail begins `<slug> <file>:<line>`.
- L452-458: a member-scoped halt becomes `binding_drift` on the named member only when `reviewed(slug)`; an unreviewed member's halt adds no finding (and the extractor stderr passthrough is skipped with it, so a suppressed halt fails nothing). Any other HALT — or non-zero exit with zero parseable misfits — stays the family finding on `template.key`. `COMPOSITION_IGNORED`'s `<slug>: …` detail does not match the grammar, so it stays family-wide by construction.

### R3 — findings carry the writer location

- Member-scoped halt findings keep the verbatim HALT detail, which now contains `<file>:<line>` (e.g. `REVIEW_EDIT_FINDING binding_drift beta HALT: UNRESOLVED_CONTENT_SOURCE: beta service-pages/beta.md:7 …`).
- Generic marker check: `WebsitePage` gains `section_marker_lines` (L73) collected in the same line pass as `section_ids`. `changedMarkerLine` (L224) picks the first position where marker ids diverge (a rename counts), else the last current marker, else 1. The `section_markers_changed` finding (L254) now emits `page = <file>:<line>` — e.g. `service-pages/wheatfield.md:26`. Location comes from the writer text `recordLane` already loads; no second parse.

### Tests

`.claude/hooks/tests/check-review-edit-derivation.test.ts`:

- Fixed: "reviewed member's binding rename…" now expects `binding_drift beta` with `service-pages/beta.md:7` (the page's first section marker — the renamed `pest-types` marker itself, since the section's only source is absent).
- Fixed: "selected member's own findings survive a later member's structural halt" — selecting delta with unselected zeta halting now asserts delta's copy_shape finding prints and no HALT finding or passthrough appears (`out` contains no `HALT:`).
- Added: selecting clean beta while unselected alpha halts (UNRESOLVED_CONTENT_SOURCE) exits 0 with no finding — the East-Amherst/Wheatfield case.
- Added: `COMPOSITION_IGNORED` via an all-conditional composition over a marker-less page stays a `binding_drift proj` family finding and exits 1. Fixture gains `barePage` and a `template` override on `FixtureSpec`.

## Checks

- `bun test ./.claude/hooks/tests/check-review-edit-derivation.test.ts` → 13 pass / 0 fail, exit 0
- `bun run test:extract-template-family` → 56 fixtures PASS + 28 snapshot/item tests pass, exit 0 (no fixture expected the old HALT text; nothing trailer-needed beyond the test file)
- `bun run hooks:typecheck` → exit 0

## Mismatches / notes

- The UNRESOLVED_CONTENT_SOURCE anchor for the fixture is `:7` (page's first section marker), not the sibling `related` marker — `related` is a different composition section's source; sibling fallback applies only within the halting section's declared sources. The brief's chain is honored: section's own sources first, then page's first marker.
- `parseWriterSections` throws a bare `INVALID_INPUT` on duplicate markers (uncaught, exits 1 without a HALT line) — pre-existing, out of scope; the lane's `status≠0 && misfitLines===0` fallback still lands it as a family finding.
- Old before-records lack `section_marker_lines`; it is only read on the freshly recorded `after` side, so old records still compare.
