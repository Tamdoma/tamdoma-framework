# Review A — transcript-positions (check.review)

- Base: dbeb9a1de9af1debb099c1b2defd47e2971e4d54
- Head: 329db720af9a15d9b54854091f4174b0a83af9fe
- Diff: 20 files, +1790/−182

## Verification evidence

- `check tp-final-1: 0` — 12 test files under `bun test --isolate`: 288 pass, 0 fail (implementation/check-tp-final-1-1793266103338-3338482.log).
- `check cheap: 0` — full cheap suite green (implementation/check-cheap-1793266060738-3277132.log).
- `akrogon verify` on head: green receipt.
- Diff reviewed file by file against plan decisions D1–D8, brief criteria 1–7 and the design corrections.

## Findings

### Fix

- **F1 — `reconcilePendingEntry` never threads `entry.start_position`: the pending-inline reconcile still reads the whole transcript.** `.claude/hooks/scripts/effort-evidence-reconcile.ts:213` builds the `InlineObservationInput` without `startPosition`, so `buildInlineEvidence` → `findInlineInterval` takes the `startPosition === undefined` legacy branch (`readTranscriptEntries` whole-file parse) for every pending entry, including entries that carry a valid admission stamp. Realistic source: the leaf's own command path — `akrogon evidence reconcile` (this script's main) iterates `state.pending_inline_completions` and calls `reconcilePendingEntry` on each; a deferred inline entry (created whenever posttool defers evidence) on a large transcript reproduces it today. Consequence: criterion 7's bounded read never reaches this code path — the whole-history re-read the leaf exists to remove still runs on the reconcile command, unbounded. Criteria hit: brief 7 (the interval must be found by parsing forward from the admission position its pending entry carries); plan D7 names `effort-evidence-reconcile.ts reconcilePendingEntry` as a required threading site, and no test covers it there. Repair: add `startPosition: entry.start_position` to the input plus a bounded-read case for a stamped pending entry on this path.

### Nits

- **N1 — Apply does not re-validate the live position against the collect-time one.** Plan D2 says the apply re-validates live `scan_position` == collect position; the code floors `scan_position` advances at the pre-read value instead (`hook-state-tracking.ts` apply loop). Consequence today: only a record that is replaced and re-stamped between collect and apply can receive a `scan_position` whose dev/ino name the collected (old) file — `positionHolds` then fails on the next pass and routes it to the same-key refusal naming the command, which the bootstrap recovers. Deferred: the floor covers the real races (concurrent advance, path change, replacement), the leftover is a conservative self-invalidating stamp in a sub-mutation window. Promote if a caller ever reads `scan_position` without `positionHolds`.
- **N2 — Dead fallback in `claimSlotDispatch`.** `deriveAgentTranscriptPath(...) ?? input.transcript_path` can never return null when both inputs are given (the derive is pure path math), so the `??` arm is unreachable. Deferred: harmless and self-documenting of intent. Promote if `deriveAgentTranscriptPath` grows an existence check.
- **N3 — `recordTranscriptPath` exported from tracking but not re-exported by the `hook-state.ts` facade.** Only bootstrap uses it and imports `callingTranscriptPath` instead. Deferred: no consumer today. Promote if a second caller needs it.

## Docs check

Changed behavior: the new outside-hooks reconcile command and the three refusal messages that name it. No doc page lists hook scripts or refusal texts; `.claude/docs/validation.md` describes window keying (unchanged semantics for the paths it documents — the new refusal fires where a retry previously proceeded past an unpositioned record, which the doc does not cover). AREA.md paths checked from repo root: all exist. No documented behavior changed.

## Verdict

fix — F1 alone. Everything else verified: bound reads (tail-only, mid-line normalization, half-line non-consumption), dev/ino invalidation on shrink/replace, scoped refusals naming the command, claim stamping (tool_use-line position), bootstrap end-to-end (records, claims, pending entries, unresolvable marking, exit codes), and the collect/apply split under `withLeaseLock`/`withProgression`.
