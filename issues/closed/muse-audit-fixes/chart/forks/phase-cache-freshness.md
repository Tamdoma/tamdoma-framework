# Phase cache freshness

## Question
Q2 Must phase resolution notice blueprint and extension edits immediately, or may P2 cache on state.md mtime?

### Carries
Three tests already call invalidatePhaseSkillCache (manifest-enforcement, shared-promotion, validate-orchestrator-work).

## Findings
(both) phase-actor.ts:592-609 computes the full snapshot before the cache check; the snapshot depends on state.md, the blueprint and every extension.yaml plus schema (:415, :449). (both) A state-mtime key masks an invalid extension for the 2 s TTL. (B) No evidence for the audit's 'mtime already invalidates'.

## Taken
Operator 2026-09-14: "2a". P2 dropped, current freshness kept. P1 and P3 remove the repeated reads inside the snapshot. Foreclosed: a named staleness window as its own leaf.
