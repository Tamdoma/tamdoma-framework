# Which skills run as forks, which as scripts, and which stay user-only?

## Question
Seed D1: `lane: script` (orchestrator runs the script, no agent tokens) versus `lane: fork`. Also: the 8 admin skills without `context: fork`, and which skills keep `disable-model-invocation: true` as user-only.

### Carries
- Seed A13: drop the flag everywhere except user-only destructive admin skills. A23: one-script skills are not fork targets.

## Findings
- (A, correcting B) All 69 SKILL.md still carry `disable-model-invocation: true`. The harness refuses every Skill-tool call before any hook runs. Nothing on the Skill lane can be exercised until this changes.
- (B) `lane` frontmatter field does not exist. It is a schema addition plus a per-skill audit.
- (B) Live script candidates: test-content-quality, test-verify subroutines with runnable scripts.
- (A, F15) Forking a one-script skill cost $2.96 and 30 turns, the script run by the orchestrator cost $0.
- (B, Q5) The 8 admin skills: fork, stay inline, or script lane.
- (A) The 7 non-forked skills are all admin: factory-update, fetchmerge, pre-update-check, project-init, project-status, schema-sync, select-blueprint. They run git, scan diffs, print status or pick a blueprint. None writes deliverables. admin-apply-framework-update is forked and mutates project state.
- (A) test-content-quality already ships 8 runnable scripts under scripts/ (run-test-content-quality.ts and per-check cores). test-verify has a scripts/ folder too. Both are script-lane candidates.

## Resolution
Operator 2026-09-12: "5a | 6a | 7a". Drop `disable-model-invocation` from every skill and `_template`, no user-only list. Add a `lane: script` frontmatter field; the orchestrator runs script-lane skills itself with no worker, audited per skill in the injection issue. The 8 non-forked admin skills (factory-update, fetchmerge, select-extensions, pre-update-check, project-init, project-status, schema-sync, select-blueprint) go script lane where they are one script. Foreclosed: user-only exceptions; forking everything; leaving admin skills inline.
