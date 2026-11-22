# effort-from-transcript fixtures

`buffalo-taskstop.jsonl` — projection of the real fork transcript behind
Buffalo effort-evidence record `8e7cf6e0-1ef3-47aa-ba05-eee9585bb847`
(skill `test-verify`, dispatch `3b1c7061-d985-437f-a0c4-53da791f3c4e:toolu_011Uii61ngJn7bVwJxA6UtgS`,
agent `a3e36ffc5b9c10ce9`). The record was written `mismatch` with reason
`hook-effort-mismatch` on 2026-11-22 (host `effort.level: high`, pin
`claude-opus-5-5/medium`) although all 172 transcript entries ran at the
pin (issue effort-from-transcript, Tamdoma/tamdoma-framework#822).

The projection keeps every field the classifier reads (entry type,
`agentId`, `sessionId`, `isSidechain`, `isMeta`, `uuid`, `timestamp`,
`version`, `effort`, `message.model`, `message.stop_reason`, `tool_use` /
`tool_result` block shape, `toolUseResult.success`, `toolEndsTurn`) with
all text blanked; the first prompt's `tamdoma-context` fingerprints are
rewritten to `length=0` with the empty sha256 so blanked content still
passes context delivery. Never hand-patched; re-record instead.

## Capture command

```
bun .claude/hooks/tests/fixtures/effort-from-transcript/capture-projection.ts \
  --input "/home/ivan/.claude/projects/-home-ivan-Work-personal-Net-Reach-Consulting-Buffalo-Exterminators/3b1c7061-d985-437f-a0c4-53da791f3c4e/subagents/agent-a3e36ffc5b9c10ce9.jsonl" \
  --output .claude/hooks/tests/fixtures/effort-from-transcript/buffalo-taskstop.jsonl
```

Source revision: transcript of session `3b1c7061-d985-437f-a0c4-53da791f3c4e`,
host `2.1.325`, captured 2026-11-22. Re-record when the classifier reads a
new field, the delivery check's prompt contract changes, or a fresher
record of the same false-mismatch class is preferred.
