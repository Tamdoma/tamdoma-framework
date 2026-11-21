# Pin-test duplicates

## Question

Q1. Are the tests that duplicate the effort oracle and compare recordings with live pins deleted (contracts-verify the sole pin oracle; recordings checked against their own recorded pin), or only edited when a pin moves?

### Carries

- Signpost 7a: #734 lands verbatim; #729's pin-test removals are a fork here, blocked by the #734 leaf where they share files.
- Standing design: delete a duplicate only after naming the test that still catches the same bug; judge a batch of deletions as a batch; a test never keeps a hand-copied list of another file's entries.
- fable-design-pins (#734, handed) owns the slot count in skill-effort-pins.test.ts and the recorded-pin pattern in declared-surfaces.test.ts and media-intake-spine.test.ts.

## Findings

Merged notes: slots/map-merged.md Q3.

- Research: better-than-training · skill-effort-pins.test.ts:19-154 re-implements collectEffortOracleFindings (contracts-verify.ts:559-683) and hand-copies slot and unpinned lists (:107-143); test-satellite-network-blueprint.ts:457-476,788 validateV2SkillPins hand-copies pin lines; client-voice-spine.test.ts:1770,1877,2013,2026,2468 and local-area-facts.test.ts:63 compare recordings with the live pin; contracts-verify.test.ts:232-274 covers the oracle (B,C), read 2026-11-19 · the lists break standing design now, independent of a pin move · A moved from "edit what breaks" to delete.
- C option to migrate website-rewrite.test.ts:33 and landing-writer-voice.test.ts:35 rejected by C: they already hold recorded constants.

## Taken

A's pick under full autopilot (signposts: A), 2026-11-19, not operator words:

- a: one deterministic leaf deletes, as one batch, the oracle-duplicating tests and hand-copied lists in skill-effort-pins.test.ts (keeping the slot byte-identity test and whatever the #734 leaf sets there) and validateV2SkillPins with its helpers, naming collectEffortOracleFindings run by `contracts:verify` with its own cases in contracts-verify.test.ts as what still catches the bug; client-voice-spine.test.ts and local-area-facts.test.ts check each recording against its meta.json pin, the #734 pattern. Blocked by fable-design-pins (shared skill-effort-pins.test.ts). Reason: standing design's hand-copied-list and duplicate lines; signpost 7a. No paid run.
- Rejected: edit only what a pin move breaks (keeps lists standing design forbids); migrate constants that already read recorded pins (unasked churn).
