# Render Paragraph Coverage

This shared verifier censuses every paragraph extracted from per-page `src/data/**/*.json` files against that page's built HTML under `dist/`.

## Contract

The executable entrypoint is:

```bash
bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/run-coverage.ts --handoff <test-verify-handoff-path>
```

The handoff path is the `test-verify` handoff, not the producer handoff. The runner reads `inputs.phase_handoff_path` to locate the producer handoff, resolves `project_path` and `dist_path` from verifier-then-producer handoff fields, and writes the JSON coverage report to `<log_path>.render-coverage.json` next to the verifier handoff's `outputs.log_path`. The runner never writes `outputs.log_path` itself; the skill run owns the log.

## Algorithm

1. Resolve `project_path` and `dist_path`. Missing dist is a halt, not a rebuild; there is no build fallback.
2. Enumerate every `.html` file under `dist_path` and derive its route.
3. Walk `src/data/**/*.json`, skipping `shared/`, `_*` files, and `.ts` data modules into `skipped_files`.
4. Collect `blocks[].content` strings recursively (under `sections`, top-level section entries, and nested entries) plus top-level `content` for SECONDARY prose pages.
5. Strip HTML comments and inline markdown (`[t](u)` to `t`, `![alt](u)` to `alt`, `**`/`__`/`~~`, paired `*`/`_` emphasis, backticks), split on blank-line paragraph boundaries, and normalize.
6. Pair each data file to one built route (see Pairing).
7. PASS only when every extracted paragraph at or above the prose floor appears in its paired route's normalized HTML text.

## Pairing

Pairing is map-only. `pairDataFilesToRoutes` reads `.page-map.json` at the project root through the shared `page-map` library and pairs each data file with the map entry whose `data_file` equals the file's repo-relative POSIX path. Each paired data file verifies against the built HTML page at its entry's `route`.

- Absent or unreadable `.page-map.json` halts `MISSING_PAGE_MAP`; a malformed map halts `MANIFEST_SHAPE_MISMATCH`.
- A data file no map entry claims halts `PAIRING_UNMATCHED_FILE`; a map entry route with no built HTML page also halts `PAIRING_UNMATCHED_FILE`.
- Two map entries claiming the same data file halt `PAIRING_AMBIGUOUS_ROUTE`.

## Exit Codes

- `0`: PASS
- `1`: FAIL (at least one route misses paragraphs)
- `2`: HALT

HALT codes are `MISSING_INPUT`, `MISSING_DIST`, `MISSING_PAGE_MAP`, `PAIRING_UNMATCHED_FILE`, `PAIRING_AMBIGUOUS_ROUTE`, and `MANIFEST_SHAPE_MISMATCH`.

## Report Shape

`{status, checked_routes, failed_routes, skipped_files, skipped, reports: [{route, data_file, status, missing_count, paragraphs}]}`

## Prose Floor

`MIN_PROSE_CHARS = 12`, shared with the mockup gate. Paragraphs below that normalized length are reported as `SKIPPED:BELOW_MIN_PROSE_CHARS`.
