# Issue: run-unblock

a real audit runs through analysis, review and promotion, proven by a replayed Claude Code spine (#226, #227, #230)

- [pass-two-review-notes](pass-two-review-notes/brief.md): Analysis stops blocking on anti-ai-smell pass 2
- [backlink-audit-spine](backlink-audit-spine/brief.md): A capture script runs the backlink skill's analysis phase in real Claude Code (`claude -p` via `launchSkillSession`) on a scratch consumer from `createReplayConsumer`, seeded with a run folder holding the scrubbed pull slice, and records the sessions in-repo with provenance
- [promotion-script](promotion-script/brief.md): Promotion becomes a script called by the review route after approval
