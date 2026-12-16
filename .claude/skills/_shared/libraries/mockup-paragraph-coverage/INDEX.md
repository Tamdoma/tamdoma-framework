# Mockup Paragraph Coverage

This shared verifier checks that writer sentences survive into `design-create-mockup` HTML deliverables.

## Contract

The executable entrypoint is:

```bash
bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <handoff-path> [--pages <page-id,page-id,...>]
```

`--handoff` accepts either handoff shape:

- **Producer handoff** (`design-create-mockup`): detected by `inputs.content_path` + `outputs.deliverable_dir`. Used directly.
- **Test-verify handoff**: detected by `inputs.phase_handoff_path` + `outputs.log_path`. The referenced handoff must be the mockups-prep `design-create-mockup` handoff. The runner halts with `MISSING_INPUT` if the handoff lacks the producer fields or declares `phase: mockups-finalize` or `scope: finalize`.

`--pages` is a comma-separated page-id filter. When omitted, the runner falls back to `inputs.pages` on the producer handoff, then to all manifest units. In `per-page-mockup` mode the filter scopes both sides: HTML files outside the filter are skipped, and only in-filter writers must have a matching `<page-id>.html`. In `variant-fan-out` mode it filters writers only.

The test-verify handoff may also carry `inputs.assignments_path` and `inputs.state_path`; when present they override the default assignments/state resolution described below. The producer handoff does not supply them.

On a coverage result, the runner writes the JSON report to `<deliverable_dir>/_coverage-report.json` and prints one stdout line.

```
COVERAGE <pass|fail> matched=N missing=N invented=N
```

The runner never writes `outputs.log_path`; the skill run owns the log.

## Algorithm

1. Read `manifest.yaml` from `inputs.content_path`.
2. Read every `units[].path` writer file (filtered by `pages` when set).
3. Strip YAML frontmatter and ignore everything after `<!-- METADATA -->`.
4. Split body copy into blocks on blank-line boundaries. Headings, fenced code blocks, and single-line `<!-- ... -->` comments are excluded. Each table row is one unit (header and separator rows skipped). A blockquote is split into parts at blank `>` lines; each part is one unit. List items are individual units.
5. Split each block into sentences on `(?<=[.!?])\s+`. Sentences are the comparison unit on both sides.
6. Normalize writer sentences and mockup HTML text by stripping markdown (`[text](url)` → `text`, `![alt](src)` → `alt`, inline `` ` ``/`*`/`_` removed, leading `>` and table `|` removed), collapsing whitespace, lowercasing, and trimming outer punctuation.
7. For `variant-fan-out` mode, compare the full writer sentence set against the active set — the artifacts declared in `_variant-assignments.yaml` (`variants[].path`, plan order), resolved through `_shared/scripts/active-set.ts`. The directory is never censused: stray `.html` files are ignored, a declared artifact with no output file halts with `PAIRING_UNMATCHED_FILE`, and a recorded selection (`selected_artifact_path` in the workspace `state.md`) narrows the set to the selected artifact. Planned artifact names must match `variant-\d+-*.html`; admitted operator artifacts use their recorded filenames and pair with the same writer requirements. A flat `deliverables/design/mockups/` directory without an explicit or in-directory plan raises `MOCKUPS_FLAT_DIR`. When the active-set lookup returns no artifacts, coverage halts with `MISSING_INPUT`.
8. For `per-page-mockup` mode, pair each `<page-id>.html` file with the matching manifest unit. An HTML file or writer unit without a counterpart halts with `PAIRING_UNMATCHED_FILE`.
9. For `mockup-refine` mode (a producer handoff with `chosen_variant_path` and `annotations_path` and no `composition_maps_path`), compare the full writer sentence set against `final.html` only. A missing `final.html` halts with `PAIRING_UNMATCHED_FILE`.
10. A piece shorter than `MIN_PROSE_CHARS` that the splitter cut inside a name is checked as the whole joined name instead of being skipped: the piece ends in a title (`dr`, `mr`, `mrs`, `ms`, `prof`) or a single letter plus a period, preceded by the start of the piece or by any character other than a letter, a digit or a period, and a following piece exists. Pieces are joined while the joined text still ends in a title or an initial, truncated at the first `: `, with outer punctuation stripped (`dr. smith`, `john d. smith`, `dr. john d. smith`). The following pieces are still checked as today, and a skip marker still wins over the join. A joined name below the floor is still checked, so a mockup showing only `Smith` misses `dr. smith`.
11. PASS only when every non-skipped writer sentence is contained in every paired mockup corpus. When a sentence is not contained verbatim, one fallback applies: a normalized sentence with exactly one `: ` separator, a label side of at most 80 characters holding no real sentence end, and both sides non-empty matches when both sides appear anywhere in the corpus. A real sentence end is any `!` or `?`, or a period followed by whitespace, with closing quotes or brackets allowed between the period and the whitespace. A period after dr, mr, mrs, ms or prof, and a period just before the colon, are not sentence ends. The label side also counts when it is the last text in the corpus, compared at the corpus end with its closing punctuation removed, because the corpus text loses its own closing punctuation at its end. This covers a writer item written `Label: body` (or `**Label:** body`, which normalizes identically) that the mockup renders as two separate elements, such as a heading plus a paragraph; deleting either side still fails because both must render.

## Invented Sentences

Each mockup sentence at or above `MIN_PROSE_CHARS` that is absent from the paired writers' normalized body text is reported as `invented` per file and counted in the stdout line. It is informational — nav and footer boilerplate counts as invented — and never changes pass/fail.

## Skip Markers

Place `<!-- mockup-skip: <reason> -->` immediately above the block it suppresses. The reason must be non-empty after trimming. A blank line between the marker and its target is invalid; a comment line between them is allowed.

Malformed markers halt with:

- `MARKER_EMPTY_REASON`
- `MARKER_NO_TARGET`

## Exit Codes

- `0`: PASS
- `1`: FAIL with a coverage summary, or `MOCKUPS_FLAT_DIR` with the required project path on stderr.
- `2`: HALT

HALT codes are `MARKER_EMPTY_REASON`, `MARKER_NO_TARGET`, `PAIRING_UNMATCHED_FILE`, `MANIFEST_SHAPE_MISMATCH`, and `MISSING_INPUT`.

## Prose Floor

`MIN_PROSE_CHARS = 12`. Sentences below that normalized length are reported as `SKIPPED:BELOW_MIN_PROSE_CHARS`; substantive list items at or above the floor are checked normally. The one exception beside the floor is a name start (step 10): a below-floor piece ending in a title or an initial is checked as its joined whole name, while the next piece keeps its own check as today.

## Known Limitations

- Multi-line `<!-- ... -->` comments in writer files can leave residue text; only single-line comments are skipped.
