# Design: admission-reads

## Binding decisions, verbatim

Source fork: issues/chart/hook-budget/forks/hook-work.md (A's picks under autopilot, 2026-10-29, with standing consultant dissent: none). Corrections below are binding over the Taken lines they change.

- Q2 = 2a: `sessionTranscriptEnded`, `latestVersionStamp` and `findInlineInterval` read backward from the end until their boundary, growing the window to a complete line; skill catalog discovery at its two fixed depths, recursive walk deleted; baseline keeps SHA-256 of actual dirty bytes, roots narrowed only through the existing `resolveStepOutputs` work-item selection where the write contract permits; transcript reads outside `mutateHookStateStrict`; admission emits one structured timing warning through the hook logger when it passes a stated fraction of its timeout. Historical attempt-record retention: rule and implementation belong to phase-validity. Reason: each growing read removed at its cause, no new cache files, a sensor so growth is seen before it blocks. Rejected: registry cache file, metadata-keyed hash reuse (B proof), pruning here.

Correction 2026-10-29:

- Q2 baseline (C, D4; replaces "roots narrowed"): baseline hashing is unchanged in this chart; its cost under a `deliverable_dir` root is a named residual watched by the timing warning, not claimed as removed.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md: bugs fixed here show the failing case on the base first; proofs run at the real module/CLI boundary with scratch transcripts and state built in the test, no live model call and no new proof machinery; expected results come from the base run or independent fixtures, never from the code under change; no hand-copied lists of skills or gates.

## Leaf architecture

Owned surfaces: `.claude/hooks/infrastructure/hook-state-tracking.ts` (`sessionTranscriptEnded`), `.claude/hooks/infrastructure/effort-evidence.ts` (`latestVersionStamp`, a shared backward line reader), `.claude/hooks/infrastructure/skill-registry.ts` (catalog discovery reads `.claude/skills/<dir>/SKILL.md` at that one depth, following symlinked skill dirs, skipping `_template`, in the same directory order so first registration still wins; the `_shared/libraries` SKILL.md files are not at catalog depth and are no longer read; Taken's "two fixed depths" resolves to this one catalog depth) (C), `.claude/hooks/pretool/pretool-skill.ts` (timing warning through the existing hook logger), and tests.

Excluded: `findInlineInterval` and the denial/slot reads (transcript-positions); baseline hashing stays unchanged and is a named residual watched by the timing warning; historical attempt-record retention (phase-validity chart).

State relied on: registry semantics (names, aliases, first registration wins, symlinked fixture skills) unchanged; `getSkillRegistry` per-process memo kept. The warning fraction is 0.75; stage_durations_ms records the measured admission stages without overlapping inclusive times (B).
