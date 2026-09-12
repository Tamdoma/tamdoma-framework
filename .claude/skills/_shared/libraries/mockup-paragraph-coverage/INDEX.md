# Mockup Paragraph Coverage

This shared verifier checks that writer paragraphs survive into `design-create-mockup` HTML deliverables.

## Contract

The executable entrypoint is:

```bash
bun .claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/run-coverage.ts --handoff <test-verify-handoff-path>
```

The handoff path is the `test-verify` handoff, not the producer handoff. The runner reads `inputs.phase_handoff_path` from the verifier handoff to locate the `design-create-mockup` handoff, then writes the JSON coverage report to `<log_path>.mockup-coverage.json` next to the verifier handoff's `outputs.log_path`. The runner never writes `outputs.log_path` itself; the skill run owns the log.

## Algorithm

1. Read `manifest.yaml` from `inputs.content_path`.
2. Read every `units[].path` writer file.
3. Strip YAML frontmatter and ignore everything after `<!-- METADATA -->`.
4. Split body copy on blank-line paragraph boundaries.
5. Exclude headings and fenced code blocks.
6. Normalize writer paragraphs and mockup HTML text by collapsing whitespace, lowercasing, and trimming outer punctuation.
7. For homepage variant mode, compare the full writer paragraph set against every `variant-NN-*.html`.
8. For page mockup mode, pair each `<page-type>.html` file with the matching manifest unit.
9. PASS only when every non-skipped writer paragraph is contained in every paired mockup corpus.

## Skip Markers

Place `<!-- mockup-skip: <reason> -->` immediately above the paragraph it suppresses. The reason must be non-empty after trimming. A blank line between the marker and its target is invalid.

Malformed markers halt with:

- `MARKER_EMPTY_REASON`
- `MARKER_NO_TARGET`

## Exit Codes

- `0`: PASS
- `1`: FAIL
- `2`: HALT

HALT codes are `MARKER_EMPTY_REASON`, `MARKER_NO_TARGET`, `PAIRING_UNMATCHED_FILE`, `MANIFEST_SHAPE_MISMATCH`, and `MISSING_INPUT`.

## Prose Floor

`MIN_PROSE_CHARS = 12`. Paragraphs below that normalized length are reported as `SKIPPED:BELOW_MIN_PROSE_CHARS`; substantive list items at or above the floor are checked normally.
