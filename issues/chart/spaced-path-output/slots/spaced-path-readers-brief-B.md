# Fork notes brief: spaced-path-readers (slot B)

You are consultant slot B for the chart door. Work independently. Do not read other slots' files under /home/ivan/Work/infra/tamdoma/framework/issues/chart/spaced-path-output/slots/ and do not read /home/ivan/Work/infra/tamdoma/framework/issues/chart/spaced-path-output/forks/.

## Reading rule

Read process text by named section for the step you answer: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Code under study is the subject of the work and may be read in full.

## Context

- Intake (reports #345 and #356 verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/spaced-path-output/INTAKE.md
- Live surfaces (repo /home/ivan/Work/infra/tamdoma/framework, main ff9c9a8ea): .claude/skills/_shared/scripts/batch-lane.ts (`create`, `repair` stdout); .claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts (`prepareRenderedReview`, `main`) and .claude/skills/test-audit-satellite-network/test/run-fixtures.ts; .claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md; the `create` stdout readers under .claude/workflow/scripts/ (grep `split(' ')[0]` and `lastIndexOf(' ')`); .claude/hooks/scripts/checkout-guard-shared.ts (`snapshotIgnoredEntries`), run-with-checkout-guard.ts (`readPorcelain`), run-with-root-state-guard.ts, and their tests under .claude/hooks/tests/; package.json scripts hooks:verify, hooks:selftest.
- Locks: the destination: from a checkout whose path or ignored file names contain spaces, prepare-rendered-review prints each full handoff path and hooks:verify passes its checkout guard.

## Fork

Q1. How does prepare-rendered-review.ts get each full handoff path from `batch-lane.ts create`, whose stdout is one `<absolute handoff path> <count>` line per handoff? Options seen so far: (a) take the text before the last space, as run-satellite-live-replay.ts already does; (b) export one line parser from batch-lane.ts and call it; (c) change the producer to print a format that cannot be mis-split (path only, or JSON lines) and update every caller.

Q2. Do the other `split(' ')[0]` readers of create output under .claude/workflow/scripts/ join this work? Options: (a) no, only the reported consumer-facing script; (b) yes, every reader moves to the Q1 answer.

Q3. How does `snapshotIgnoredEntries` read ignored paths so a name with a space or other quoted byte is used as-is? Options seen so far: (a) `git status --porcelain=v1 -z --ignored`, split on NUL, keep `!! ` rows and consume a rename/copy row's source field, as `readPorcelain` does; (b) one NUL row reader in checkout-guard-shared.ts used by both `readPorcelain` and `snapshotIgnoredEntries`; (c) `git ls-files --others --ignored --exclude-standard --directory -z`.

Q4. `snapshotIgnoredEntries` returns an empty set when git status exits non-zero, so the guard compares two empty sets and passes. Does the changed call keep that, or throw with git args, exit code and stderr as `readPorcelain` does?

## Task

Write blind notes per question (Q1-Q4) with five parts each: your pick with reason and cost; each rejected option with reason; evidence with tier (operator, practitioner, better-than-training, model-knowledge), source path or URL and date; pitfalls with what removes each; any question you would ask that the fork does not ask. Also say: how a done-criterion for each outcome is proven with the repo's existing tests (fixture at a path containing a space; ignored file named with a space), whether any existing test runner or fixture can already run at a spaced root, and whether one leaf or two parallel leaves fits. Say whether anything needs a live or outside call. Inspect code yourself. Keep it compact.

## Return

Write your notes to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/spaced-path-output/slots/spaced-path-readers-B.md
