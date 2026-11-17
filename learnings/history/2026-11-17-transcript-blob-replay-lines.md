# Transcript replay lines carry tool calls with no timestamp

## Case
competition-read-skill, capture 18 (Buffalo competition reads, 2026-11-16). The Haiku reader's session transcript (`.claude/hooks/tests/fixtures/ia-spine/reads/buffalo/session/transcript-child.jsonl`) holds 137 `"type":"api-request-blob"` lines. They appear after context compactions and replay earlier `tool_use` and `tool_result` blocks with the same ids and no `timestamp`.

## Evidence
- Line 368 replays `toolu_01QMqQ5nipC8F1NAyWrCKLtm`, the first Niagara Falls `browser_batch`. Criterion 3 read load times from every line with a batch. `Date.parse(undefined)` gave NaN, so `Math.min` over the loads was NaN and the test failed with `niagara-falls-ny: first load is in the transcript` (`check spine-after-buffalo-r4: 1`).
- The same replays had already made the capture driver count 73 navigates for 66 real loads. Commit `5dfc3c6129` dedupes by `tool_use` id. Test fix: commit `265b59f14a`.

## Learning
A count or time taken from a Claude Code session transcript must read only the real event lines: `assistant` and `user` messages, deduped by `tool_use` id. Replay lines repeat calls and carry no time. Judgment lesson.
