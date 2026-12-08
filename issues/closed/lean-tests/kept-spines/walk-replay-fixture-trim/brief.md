# Brief: walk-replay-fixture-trim

## What

Trim `.claude/hooks/tests/fixtures/unit-outcome/` without touching any test: delete only candidates that neither a recording manifest (`rendered-review/*/recording/seeded-files.json`) nor a case-side capture manifest names, and whose removal leaves every reader green. Every manifest, transcript and manifest-named path stays.

## Why

Fixtures 1a with the D3 correction: the replay hashes manifest-named PNGs by path, and `loadRenderedReviewCase` also checks the case-side capture manifest (D F2); hiding one named file turns a case red. The folder is 67.8 MB today.

## Done-criteria

1. No candidate remains that no recording manifest or case-side capture manifest names and no test reads, shown by a deletion run; every manifest, transcript and manifest-named path stays.
2. Every retained reader of the folder (listed in the design) passes before and after with the same per-case output, recorded; no test file changes.
3. The report records the folder size before and after, including zero savings if that is the result (no target).
