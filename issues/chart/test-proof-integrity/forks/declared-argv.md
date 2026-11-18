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

Correction 2026-11-18 (A under autopilot, leaf review): the refusal must not trigger the Workers wrapper's "ambiguous" retry (E). The proof is the named replay suites plus the static all-declaration check (C, D, E). Held: B (replay every pair).

## Charting observations

- a drifted declaration produces a false pass at replay (leaf declared-argv-refusal): command `offline probe by slot B (phantom {prefix} added to one declaration, replay a never-recorded call, then the true recorded argv)`; identity door A local shell (t1xr); target scratch copy of one recording pair; version 9ed11cb185; date 2026-11-18; result never-recorded call replayed as success; true recorded argv failed recording-missing; cleanup scratch copy removed; limits one case; does not cover broadened literals.
- no committed declaration drifts today (leaf declared-argv-refusal): command `all 53 declared argv checked against their recording with patternMatches (slots A-E)`; identity door A local shell (t1xr); target framework repo at 9ed11cb185; version 9ed11cb185; date 2026-11-18; result 0 drift; cleanup none, read only; limits head only.
