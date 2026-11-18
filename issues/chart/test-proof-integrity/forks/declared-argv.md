# Declared argv (#672)

## Question

1. How does replay stop trusting a declaration that disagrees with its recording?
   - 1a (recommended) `replayRecording` refuses when a loaded declaration does not match its own recording's argv under the existing `patternMatches`, naming case and both argv lists. Limit: a literal broadened into a slot still matches.
   - 1b Store the matching pattern in each `case.json` at capture. Cost: a third argv copy and 53 recordings to migrate.

### Carries

Signposts 2a, 3a, 4a.

## Findings

- better-than-training · `recording-replay.ts` uses `decl?.argv ?? found.json.argv` (A,B,C,D,E).
- measured (B, offline fixture) · a phantom `{prefix}` in a declaration lets a never-recorded call replay as success, and the real recorded argv then fails `recording-missing` · a pass without proof.
- measured (A,B,C,D,E) · 53 declared argv, 0 drift today.
- better-than-training · `recording-capture.ts` runs the declared argv, so the declaration stays (E R6b, C R5).

## Taken

A's pick under full autopilot, not operator words: 1a. Decided by signpost 3a (the reader that already loads both files refuses at the point of use) and B's false-pass probe.

Binding decisions: refusal on the selected case, in both named and inferred selection, naming case, declared and recorded argv (E); a drifted declaration of another case does not block unrelated calls. Stated limit: a literal broadened into a slot still matches its recording (B R5).

Rejected: 1b capture-owned pattern copy. No standing dissent (D withdrew close).
