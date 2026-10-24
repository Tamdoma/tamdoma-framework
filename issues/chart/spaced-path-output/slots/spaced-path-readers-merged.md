# Merged notes: spaced-path-readers

Sources: A (fork Findings), [B](spaced-path-readers-B.md), [C](spaced-path-readers-C.md). Main ff9c9a8ea, 2026-10-21.

## Q1 create stdout

- (a) before-last-space: correct today, one line, precedent in `run-satellite-live-replay.ts` (A,B,C). Rejected: keeps the ambiguous format, every future reader must re-derive it; 1 of 11 readers got it right (C).
- (b) exported line parser in batch-lane.ts: one contract owner, stdout unchanged (B pick). Cost: export, imports at each site, tests. Rejected by C: touches the same sites as (c), keeps a format that needs a parser, no help for agent or shell readers.
- (c) producer prints path only (C pick, A leans): no reader uses the count value (C grep; A confirmed no doc names `<count>` beyond the batch-lane header comment); path-only cannot be mis-split by any reader. Cost: every reader's filter/parse changes; recorded `create.txt` evidence loses the count column (C). B rejected: changes the public CLI contract, needs shell/doc audit; path-only discards counts.
- JSON lines rejected (B,C): more code at each site, newline-in-path still broken one level up in `prepare-rendered-review.ts` `main` (C).
- `create`, `rewrite`, `repair` share `emitHandoffs`; `repair` also prints `OPERATOR_DISPOSITION:` lines, so readers still filter to `.json` lines (B,C).

## Q2 other readers

- (b) every reader moves (A,B,C). Sites: `record-composition-spine.ts` (2), `record-mockup-bundle.ts`, `record-mockup-video.ts`, `run-extract-worker-reads-proof.ts`, `run-lookup-tools-proof.ts`, `run-variant-count-proofs.ts` (`/\.json \d+$/` filter), `run-batch-lane-trace.ts` (create and repair), `run-satellite-live-replay.ts` (repair, lastIndexOf) (B,C). Under (c) the live-replay reader breaks at spaced paths and the `\d+$` filters match nothing, so they must change (C).
- Fixture capture scripts under `.claude/hooks/tests/fixtures/` (`schema-spine` `\d+$` filter; `client-voice-spine`, `composition-spine` first-space) parse create output; replays stay green, the next re-record breaks (C).
- `prepare-briefs.ts` re-prints `batchLaneMain(['create',...])` stdout verbatim; pass-through, no edit (C).
- Workflow drivers need live sessions to run; their proof is a closing grep plus typecheck (C). B: a focused parser test covers them under (b).
- Not asked: `gate-repairs.ts` prints `WRITTEN <path> <unit-count>`, same shape, different producer (C).

## Q3 ignored reader

- (a) inline `-z` loop in `snapshotIgnoredEntries` (B pick): smallest, no change to working `readPorcelain`.
- (b) one pure NUL row parser in `checkout-guard-shared.ts` used by both (C pick, A leans): the bug exists because the reader was written twice and only one copy got `-z`. Cost: touches `readPorcelain`; its tests must pass unchanged.
- (c) `ls-files` rejected (A,B,C): changes the snapshot set (dir plus child, empty ignored dirs, cwd-scoped paths from a subdirectory) (A,C measured).
- Keep the exact `--ignored` mode, add only `=v1 -z`; `--ignored=matching` floods (C). Consume rename/copy source fields (A,B,C). Non-UTF8 bytes decode lossily, shared known limit (C).
- Test setup trap: with only `.temp/` ignored and nothing tracked inside, git collapses to `!! .temp/` and the current code passes; the fixture must force an individual ignored file row (tracked file inside `.temp/`, or a file-pattern ignore) (B,C).

## Q4 git failure

- Throw with args, cwd, exit code, stderr (A,B,C).
- Unconditional throw, also for `rev-parse` failure, rewriting the check-scratch test "non-git cwd yields an empty snapshot" (B pick, A leans: `--check-scratch` has no caller outside tests, per grep of package.json and `.claude`).
- Gated: non-repo (`rev-parse` fails) keeps empty set, in-repo status failure throws (C pick): keeps the tested non-git no-op.
- Throw message never includes stdout (C).

## Proof and split

- Two parallel leaves, no file overlap, no live or outside call (B,C).
- Outcome 1: real `batch-lane.ts create` in `batch-scripts.test.ts` scratch with a spaced prefix (C); `run-fixtures.ts` prep cases assert each returned handoff path exists (B,C). Spacing the shared run-fixtures root may surface unrelated spaced failures (C); B ran the 23-site fixture at a spaced TMPDIR and saw it fail on cut paths.
- Outcome 2: guard tests already build mkdtemp repos; add a spaced root and a forced individual ignored row with spaced, tab and non-ASCII names; clean child passes, planted spaced file fails naming it (B,C). B: 46 guard tests pass at a spaced TMPDIR today. Q4: corrupt `.git/index` so status fails (C).

## Where slots differ

- Q1: B (b) vs C (c).
- Q3: B (a) vs C (b).
- Q4: B unconditional vs C gated.
