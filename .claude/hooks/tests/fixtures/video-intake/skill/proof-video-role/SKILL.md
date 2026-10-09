---
name: proof-video-role
version: "1.0.0"
description: |
  Role-recording probe for video-intake criterion 10. Reads a fixture brief
  and records each declared video use's role under the leaf's role rules.
  Temporary fixture skill: materialized into the proof consumer lane only,
  never shipped under .claude/skills/. Writes role-record.json and replies
  one word.
context: fork
model: claude-sonnet-5-5
effort: medium
allowed-tools: [Read, Write]
argument-hint: "[brief-path] [role-record-path]"
argument-kind: positional
output-type: log
---

# Proof Video Role (forked)

Arguments: `$ARGUMENTS` — two consumer-relative paths, in order:

1. Brief path: the fixture brief declaring the video uses.
2. Role-record path: where you write the result.

## Role rules

These are the video-intake leaf's role instructions; apply them as written:

- `background` — the video is a decorative, muted visual loop only. It
  carries no meaning and no meaningful sound.
- `content` — the video carries meaning, or its sound matters (speech,
  narration, meaningful audio).
- `uncertain` — the brief does not settle the role. Uncertain keeps the
  audio-keeping recipe, so never guess a role when the signal is missing.

Record every use the brief declares, exactly once, by its `use-id` token.

## Work

1. Read the brief at the first path.
2. Decide each use's role under the rules above.
3. Write the role-record path as JSON:
   `{"uses": [{"use_id": "<use-id>", "role": "background" | "content" | "uncertain"}]}`
4. Reply with exactly the word `recorded`.
