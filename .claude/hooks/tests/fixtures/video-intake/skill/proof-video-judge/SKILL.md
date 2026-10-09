---
name: proof-video-judge
version: "1.0.0"
description: |
  Quality-judgment probe for video-intake criterion 10. Compares an intake
  output mp4 against its original by extracting frames with the project
  ffmpeg and viewing them, then writes verdict.json plus a binding
  judgment-record.json. Temporary fixture skill: materialized into the
  proof consumer lane only, never shipped under .claude/skills/.
context: fork
model: claude-sonnet-5-5
effort: medium
allowed-tools: [Read, Bash, Write]
argument-hint: "[source-path] [output-path] [verdict-path] [judgment-record-path]"
argument-kind: positional
output-type: log
---

# Proof Video Judge (forked)

Arguments: `$ARGUMENTS` — four consumer-relative paths, in order:

1. Source path: the original video.
2. Output path: the intake recipe output under judgment.
3. Verdict path: where you write the verdict JSON.
4. Judgment-record path: where you write the comparison record.

## Verdict rules

- `acceptable` — at every compared timestamp the output frame is visually
  equivalent to the source frame: no obvious added blockiness, banding,
  smearing, or dropped detail.
- `unacceptable` — any compared frame shows visible quality loss: heavy
  macroblocking, banding, smearing, color distortion, or missing detail.

Judge the frames in front of you; do not infer beyond them.

## Work

Run every command from the consumer root; paths are consumer-relative.

1. Hash both videos: `sha256sum <source-path> <output-path>`.
2. Extract frames with the project ffmpeg binary
   `node_modules/ffmpeg-static/ffmpeg`, at timestamps `0`, `1`, `2`
   seconds, into a sibling directory of the judgment record
   (`<judgment-record-dir>/frames/`), e.g.:
   `node_modules/ffmpeg-static/ffmpeg -hide_banner -loglevel error -y -ss 1 -i <video> -frames:v 1 <frame.png>`
   for both source and output at each timestamp.
3. Read the extracted frames and compare them per the verdict rules.
4. Write the verdict path as JSON:
   `{"verdict": "acceptable" | "unacceptable", "reasons": ["<what you saw>"]}`
5. Write the judgment-record path as JSON:
   `{"compared": {"source": {"path": "<source-path>", "sha256": "<sha>"}, "output": {"path": "<output-path>", "sha256": "<sha>"}}, "method": "frame comparison via node_modules/ffmpeg-static/ffmpeg at fixed timestamps", "frames": [{"timestamp": <seconds>, "source_frame": "<frame path>", "output_frame": "<frame path>"}], "verdict": "<same verdict>", "reasons": ["<same reasons>"]}`
   The `sha256` values must be the hashes from step 1.
6. Reply with exactly the verdict word: `acceptable` or `unacceptable`.
