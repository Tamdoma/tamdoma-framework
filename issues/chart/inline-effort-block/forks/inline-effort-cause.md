# Inline effort cause

## Question
Q1. Before choosing the fix, do we measure whether the current Claude Code host applies an inline skill's pinned effort, or settle without measurement?

### Carries
- Operator 2026-09-29: "ok, let's chart them out and cover them."
- Lock opus-effort-tiers N3-A: a confirmed mismatch fails, unverified never passes.
- Lock effort-guard-false-blocks destination: a finished skill run leaves no flag that blocks unrelated dispatches.

## Findings
Research: better-than-training · closed `opus-effort-tiers/chart/forks/slot-execution.md:9` citing code.claude.com/docs/en/skills (read 2026-09-23) · host docs say `effort` overrides session effort inline or forked · #104 observed medium on all 15 inline messages on host 2.1.282, so the docs and the observation conflict.
- If the host ignores inline effort, the fix is in skill context. If the transcript records session effort while the host honors the pin, the fix is in evidence reading (`effort-evidence.ts:341-365`).
- Measurement: run `/admin-project-status` (inline, pinned low) in a medium session and read the transcript `effort` fields. About 5 minutes.
Research: better-than-training · code.claude.com/docs/en/skills (read 2026-09-29) · frontmatter table: "`effort` | Effort level when this skill is active. Overrides the session effort level." It does not say whether inline or forked · the docs promise an override but do not settle inline behavior.

Research: better-than-training · measured, operator's own transcripts under ~/.claude/projects (read 2026-09-29), assistant-message `effort` during slash-invoked inline pinned skills:
- D-R Maintenance, 2.1.263: admin-project-init pin medium, session low, recorded low (15 msgs). admin-select-blueprint pin medium, session low, recorded low (375).
- D-R Maintenance, 2.1.274: admin-factory-update pin low, session medium, recorded medium (166).
- tamdoma-website, 2.1.278: admin-factory-update pin low, session medium, recorded medium (541).
- All-American Carpet Cleaning, 2.1.276: admin-factory-update pin low, recorded high (98).
- Stopsol, 2.1.268: admin-project-init pin medium, recorded high (18).
- Runs where pin and session already matched record the same value, so they prove nothing.
- Across hosts 2.1.263 to 2.1.278 the recorded effort follows the session, never the pin. This matches #104 on 2.1.282. Current host is 2.1.284 and has no sample. The segmentation runs from the command to the next slash command, so later counts include post-skill turns. The first messages already show session effort.
- Changed the question: the measurement the fork planned already exists in real history. What remains is whether a fresh 2.1.284 probe is needed.

## Taken
2026-09-29 operator: "1a"
Inline pinned skills run at session effort on real hosts, so the fix goes into how pinned skills run, not how evidence is read. Reason: 12 measured runs across hosts 2.1.263 to 2.1.278 plus #104 on 2.1.282. Foreclosed: a fresh 2.1.284 probe before choosing, and an evidence-reading fix.
