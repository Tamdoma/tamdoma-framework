# Design: recorded-pin-tests

## Binding decisions, verbatim

Copied from the chart `issues/chart/review-copy-cost/`. A's picks are A's under the operator's full-autopilot grant (operator door message 2026-11-19), never operator words. #729 has no operator decision section.

### Pin-test duplicates (forks/pin-tests.md, Taken)

A's pick under full autopilot (signposts: A), 2026-11-19, not operator words:

- a: one deterministic leaf deletes, as one batch, the oracle-duplicating tests and hand-copied lists in skill-effort-pins.test.ts (keeping the slot byte-identity test and whatever the #734 leaf sets there) and validateV2SkillPins with its helpers, naming collectEffortOracleFindings run by `contracts:verify` with its own cases in contracts-verify.test.ts as what still catches the bug; client-voice-spine.test.ts and local-area-facts.test.ts check each recording against its meta.json pin, the #734 pattern. Blocked by fable-design-pins (shared skill-effort-pins.test.ts). Reason: standing design's hand-copied-list and duplicate lines; signpost 7a. No paid run.
- Rejected: edit only what a pin move breaks (keeps lists standing design forbids); migrate constants that already read recorded pins (unasked churn).

### Signposts (forks/signposts.md, Taken), applicable lines

A's picks under full autopilot (signposts: A), 2026-11-19, not operator words:

- 2a locked decisions land verbatim; other patches are evidence, adopted per mechanism after inspection on main, stale or unrelated hunks dropped. Reason: locks are operator answers; whole consumer patches carry stale hunks (C).
- 3a at the point the wrong state is created; no new script gate unless a decision names it or it checks text with one right answer; a script may compute evidence (for example repeated passages) that a model decides on. Reason: removing over adding; standing-design script-check line.
- 4a recordings and synthetic fixtures; a model stage is re-recorded by one real run only when a leaf changes its model-facing input, under an operator-approved grant; deterministic work is split from re-record work so a refused paid launch parks only the re-record leaf. Reason: price and speed.
- 5a one leaf per independently checkable outcome; blocked-by only where a leaf consumes another's output.
- 6a consumer repos are read as evidence and never edited.
- 7a #734 lands verbatim; #729's pin-test removals are a fork in review-copy-cost, blocked by the #734 leaf where they share files.

Hard limits: no edit in any consumer repo; no live mutating outside call; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: repeat-decider, review-pin, review-process, writer-outcomes, agent-launches, ledger-order (other leaves). The write-review-copy pin itself (review-pin-test).

/home/ivan/.akrogon/releases/5daa962e1c4ef03a80f0209a5c5520145f57ab61/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: deleting duplicates is judged as one batch, naming `collectEffortOracleFindings` run by `contracts:verify` (contracts-verify.ts:559-683, with its cases in contracts-verify.test.ts:232-274) as what still catches the bug; criteria 1-2 are the deliberate breaks. Recordings are not re-recorded or edited. No model stage, no paid call.

## Leaf architecture

Owned surfaces: `.claude/hooks/tests/skill-effort-pins.test.ts` (oracle tests and lists at :19-154 removed; slot byte-identity test kept), `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`validateV2SkillPins`, `V2_MOVED_PIN_LINES` and helpers, :361-362, :457-476, :788), `.claude/hooks/tests/client-voice-spine.test.ts` (`declaredPin` expectations at :1770, :1877, :2013, :2026, :2468), `.claude/hooks/tests/local-area-facts.test.ts` (:63).

Kept: the capture scripts' `declaredPin` (capture-review.ts:480,560), since a new recording is made at the live pin; `website-rewrite.test.ts:33` and `landing-writer-voice.test.ts:35`, which already use recorded constants.

Exclusions: everything fable-design-pins owns (pool, slot files, design pins, `ExpectedModel`, `EFFORT_ORACLE`, `declared-surfaces.test.ts`, `media-intake-spine.test.ts`, slot count).

Open for the plan: any other test comparing a recording with a live pin (grep `declaredPin` and `skillPin`), handled the same way.

