# Review A: apply-change-rerecord

Base 3e5b444c8. Reviewed head a54e04016 (tree identical to 440be4b3e).

## Verification evidence

The proof logs were reused from implement because no code changed since they ran. Every proof ran on 440be4b3e, and a54e04016 is empty.

- `implementation/check-c1-c3-recordings-1795164396168-1530677.log`: 11 pass, 0 fail.
- `implementation/check-c4-routes-1795164397941-1531085.log`: 31 pass, 0 fail.
- `implementation/check-c4-checker-record-1795164388687-1530092.log`: PASS on 3 cases.
- `akrogon verify` on 440be4b3e: green.

## Criteria

1. Each re-recorded worker log has `result: DONE` and `coverage: complete` frontmatter. The replay through the real pretool, receipt and SubagentStop hooks gives `completion_outcome: passed`. At planning, the old log on that same replay gave `LOG_FACTS_UNRESOLVED`, so the test catches a missing facts header. Met.
2. The no-change `changed-files.json` is `{}`, its log was written, and `## Affected Files` is empty. Met.
3. Each recorded first prompt holds `## Shared subroutine: targeted/apply-change` with Step 6 after it. All three transcripts are on Claude Code 2.1.329, and each meta `leaf_revision` is c320684b7. Met.
4. The existing replay test passes over the three folders. Met.

## Grant count

3 launches. This matches the 3 count lines in the report, the 3 `check-capture-*` logs, and the 3 `capture-*` check_start/check_end pairs in `issues/timings.jsonl`. It is within the bound of 2 per case.

## Docs

No documented behavior changed. The fixtures README lists fixture inputs and edit targets, and the no-change case adds no edit target.

## Test-Change trailers

- 845ece1ab: adds cases to `apply-change-routes.test.ts` and changes its folder list, citing criterion 2's new recording.
- 440be4b3e: cites the capture command and #731 for each re-recorded file.
- a54e04016: cites the 5 added no-change files.

Every changed old test file has a cited real source.

## Nits

- N1: `apply-change-proof.test.ts:9` hand-copies `['compositions', 'write-content']`, so it does not test a missing `write-content-no-change` evidence folder. Deferred because the file is outside the design's owned paths and the checker's `required-cases-missing` covers the new name by its set. A red run that records with that case missing would promote this to a Fix.
- N2: The handback branch in `apply-change-recordings.test.ts` `completeThroughHooks` is never taken. None of the three 2.1.329 transcripts has a `SubagentHandback`. Deferred because it is harmless test setup. A recording that carries a handback and fails the replay would promote it.
- N3: The compositions objective asks for `alt`, which the worker logged as outside the contract's variants (`base` or `image`). This was carried over from the original proof leaf and is not this leaf's scope. A consumer that validates variants on this fixture would promote it.

## Verdict

nits
