# Brief: review-record-save

## What

`gate-repairs.ts` gets a `write-review` subcommand that saves the finished-site review. The review procedure uses it in place of a direct file write.

## Why

Tamdoma/tamdoma-framework#1080. The procedure tells the reviewer to write `site-review.json` under `logs/`, and the path hook blocks that write. The next run then finds no earlier review and judges every page again.

## Done-criteria

1. `bun .claude/skills/_shared/scripts/gate-repairs.ts write-review <gate-handoff.json>` with the review JSON on stdin writes `<dirname(outputs.log_path)>/site-review/site-review.json`, for a gate handoff that has a repairs phase and for one that has none.
2. A review whose `capture_id` differs from `capture/capture-manifest.json` in the same `site-review` folder, or a missing manifest, exits non-zero, names both IDs or the missing path, and leaves any earlier `site-review.json` as it was.
3. A later capture of an unchanged build, run after that command, marks the looked-at routes `reused: true` and carries their earlier results and findings.
4. `finished-site-review.md` saves the review only through this command, once per review, on pass and on fail, after Step 4 has settled every producer. It no longer tells the reviewer to write or update the file directly.
5. The path hook still refuses any other JSON file written directly under `logs/`.
