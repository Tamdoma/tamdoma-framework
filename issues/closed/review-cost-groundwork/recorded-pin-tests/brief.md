# Brief: recorded-pin-tests

## What

`contracts:verify` is the one check that compares live skill pins with the effort oracle. `skill-effort-pins.test.ts` keeps only its slot byte-identity test (with whatever slot count the fable-design-pins leaf sets); its oracle re-implementation and hand-copied slot and unpinned lists go. `validateV2SkillPins` and its helpers leave `test-satellite-network-blueprint.ts`. `client-voice-spine.test.ts` and `local-area-facts.test.ts` check each recorded session against the pin in its own `meta.json`, the pattern the fable-design-pins leaf set in `declared-surfaces.test.ts`.

## Why

A model pin change turns these tests red although the recordings are still valid at the pin they were made at, and the hand-copied lists break standing design (Tamdoma/tamdoma-framework#729 change set). review-pin-test, waiting on its grant, may move the write-review-copy pin and needs this first.

Blocked-by fable-design-pins: both edit `skill-effort-pins.test.ts`; this leaf consumes that leaf's slot count and recorded-pin pattern.

## Done-criteria

1. With one skill's live `effort` changed in the leaf's worktree, `bun run contracts:verify` reports an effort mismatch naming that skill, and with the change reverted it passes. This is the deliberate break showing the removed tests' bug is still caught.
2. Each recorded session is checked against the pin in its own `meta.json`: with one recorded skill's live pin changed in the worktree, the checks on its recordings still pass; with one recording's `meta.json` pin changed instead, the check on that recording fails. Both changes reverted.
3. No test or verification script compares a live pin with a hand-copied pin, slot list or unpinned list; `contracts:verify` is the only comparison of live pins with the effort oracle. Read by the reviewing seat.
