# Brief: apply-change-rerecord

## What

Re-record the committed apply-change recordings (`.claude/hooks/tests/fixtures/apply-change-routes/recordings/write-content` and `compositions`) on the context delivered by leaf apply-change-skeleton-in-context (the shared skeleton injected, the no-change rule added), and add one write-content case whose objective finds nothing left to change. Recordings are replaced whole through the existing capture command, never hand-patched. Consumes leaf apply-change-skeleton-in-context's render.

## Why

#731: workers skipped the log when the shared log step was absent from their context; the committed recordings passed only because their workers chose to Read the shared file, and their logs predate the log-facts header. After the skeleton is injected, the recordings' model-facing input has changed and they are stale.

## Done-criteria

1. Each re-recorded case's worker log parses as log facts with `result: DONE` and `coverage: complete`, and the case's completion through the real hook passes.
2. The no-change case's worker writes its log (criterion 1's facts) and changes no file. (A,B)
3. The recorded child transcripts show the shared skeleton in the first prompt. (A,B)
4. The existing replay test (handoff validates, diff touches only the target) passes on the new recordings.

Stated limit: three passing runs do not prove the 3-in-6 skip rate is gone.
