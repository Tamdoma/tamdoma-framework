# Brief: backlink-audit-spine

## What
A capture script runs the backlink skill's analysis phase in real Claude Code (`claude -p` via `launchSkillSession`) on a scratch consumer from `createReplayConsumer`, seeded with a run folder holding the scrubbed pull slice, and records the sessions in-repo with provenance. A replay spine test runs every deterministic stage for real and replays the recorded agent outputs, from raw CSVs to an analysis that passes the completion check and is ready for `backlink-review`. No Ahrefs call: the pull stage is the recorded slice. Consumes: the slice and rebuild entry from pull-rebuild-scripts, the completion check from pass-two-review-notes.

## Why
Leaf review B F1 and C: the backlink audit is agent prose (`.claude/skills/test-audit-backlink-portfolio/subroutines/phases/whole-skill-analysis.md:50-70`) and the only end-to-end check fabricates its artifacts (`scripts/smoke-promotion.ts:228-326`), so no stage leaf can prove its stage in a whole run. Operator spine 1a: Claude Code must run the audit.

## Done-criteria
1. Known good: the spine test, on the committed recordings, runs the rebuild, the deterministic analysis scripts present at this leaf's base and the completion check for real, replays the agent-written reports, notes and findings, and passes.
2. Deliberate break: changing one recorded agent output so it no longer matches the deterministic output it cites, or breaking one deterministic stage, turns the spine test red and names the stage.
3. The recordings come from one real capture run of the analysis phase on the slice, each with source, framework revision, date, model, effort and the capture command, and the capture leaves no consumer or trust entry behind.
4. The spine test makes no model or network call and runs inside `selftest`.
5. Repair scope: a capture failure in another leaf's stage is fixed in-branch only when no locked decision or acceptance rule changes and no feature is added, with a fail-first test in that code's own tests; otherwise the leaf ends failed and names the stage. Final proof: the recordings and the spine test are valid at the final commit.
