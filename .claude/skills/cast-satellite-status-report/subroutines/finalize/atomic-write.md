---
name: finalize/atomic-write
parent_skill: cast-satellite-status-report
version: "1.0.0"
description: Write STATUS.html atomically with content-hash no-op behavior.
---

# Subroutine: finalize/atomic-write

## Purpose

Persist the validated report without touching the file when rendered content is unchanged.

## Inputs

- Handoff JSON path from `$ARGUMENTS`
- Validated HTML
- Resolved output path

## Steps

1. Run `scripts/atomic-write.ts` with the handoff path.
2. Compare the next `_renderer_content_hash` with the existing file hash.
3. Write to a temp file and rename into place when content changed.
4. Retry Windows locked-file rename failures three times before halting.

## Outputs

- Write result JSON with `written`, `output_path`, `reason`, and `renderer_content_hash`

## Halt Conditions

- `STATUS_HTML_LOCKED`
- `SIMULATE_LOCKED_WRITE_OUTSIDE_TEST_MODE`
- Unrecognized filesystem errors
