# Design: handoff-path-lines

## Binding decisions, verbatim

From [spaced-path-readers](issues/chart/spaced-path-output/forks/spaced-path-readers.md) Taken, A's pick under autopilot, 2026-10-21:

- Q1c: `batch-lane.ts` `emitHandoffs` prints each handoff's absolute path alone on its line, for `create`, `rewrite` and `repair`; the header comment says so. Reason: no reader uses the count, and a line holding only the path cannot be mis-split by any reader, script or agent. Rejected 1a (keeps the ambiguous format; 10 of 11 readers got it wrong) and 1b (same reader edits, still a format that needs a parser). JSON lines rejected: more code per reader, newline-in-path stays unsupported one level up.
- Q2b: every reader of that stdout takes the whole line of `.json` lines: `prepare-rendered-review.ts`, the eight `.claude/workflow/scripts/` sites, `run-satellite-live-replay.ts` (repair), and the fixture capture scripts. `prepare-briefs.ts` stays pass-through. A closing grep shows no first-space, last-space or `\.json \d+$` read of batch-lane output. Rejected 2a: leaves the same defect and, under 1c, zero-match filters.

Excluded here: Q3b and Q4a (ignored-path reader and git-failure throw) belong to the sibling leaf `ignored-path-reader`.

Off route (chart): `gate-repairs.ts` `WRITTEN <path> <unit-count>` is another producer and stays unchanged; newline and non-UTF8 bytes in paths stay unsupported.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: criteria 1 and 2 are bug fixes, so each test fails on the base and passes after. The smallest real boundary is the batch-lane CLI in a scratch consumer and `prepareRenderedReview` under the existing capture stub; no browser, model or outside call. No new machinery: the existing `createScratchRepo(prefix)` harness and `run-fixtures.ts` scratch setup take a spaced prefix. Existing expectations of `<path> <count>` lines are false after Q1c and are deleted with that reason. The workflow drivers and fixture capture scripts run live sessions or re-record fixtures, so no run proves them here; their proof is criterion 3's grep plus `hooks:typecheck` for the workflow readers (`tsconfig.hooks.json` includes `.claude/workflow/**` and excludes `.claude/**/tests/**`, so the fixture capture scripts are grep-only) (C), and committed recordings are not re-recorded.

## Leaf architecture

Owned surfaces:

- `.claude/skills/_shared/scripts/batch-lane.ts`: `emitHandoffs` writes `join(opts.handoffDirAbs, file) + '\n'`; header comment states one absolute handoff path per line. `repair` keeps its `OPERATOR_DISPOSITION:` lines on the same stdout.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` `prepareRenderedReview`: handoffs are the trimmed non-empty lines ending `.json`.
- Readers moved to the whole `.json` line: `.claude/workflow/scripts/record-composition-spine.ts` (two sites), `record-mockup-bundle.ts`, `record-mockup-video.ts`, `run-extract-worker-reads-proof.ts`, `run-lookup-tools-proof.ts`, `run-variant-count-proofs.ts`, `run-batch-lane-trace.ts` (create and repair), `run-satellite-live-replay.ts` (repair); `.claude/hooks/tests/fixtures/composition-spine/scripts/capture-landing-composition.ts`, `client-voice-spine/scripts/capture-website.ts`, `schema-spine/scripts/capture.ts` (the create-output site; its `line.split(' ')[0]` that reads a different list is checked, not assumed).
- Tests: `.claude/hooks/tests/batch-scripts.test.ts`, `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts`.

Pass-through, unchanged: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` re-prints `batchLaneMain(['create', ...])` stdout.

Consumers that relied on the old line shape: every reader above. Agents reading handoff paths from `prepare-rendered-review.ts` output (`rendered-review-prep.md`) already expect bare paths.

Open for the plan: whether the spaced prep case in `run-fixtures.ts` gets its own scratch root or the shared module root becomes spaced, given that spacing the shared root runs every case at a spaced path.
Open for the plan: whether any recorded fixture or replay test string-compares a recorded `create` stdout (`create.txt` or similar) and needs its expectation changed.
