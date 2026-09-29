# Fix mechanism

## Question
Q1. How do inline pinned skills stop leaving a blocking failure?

Q2. Does contracts-verify reject any SKILL.md that pins effort without `context: fork`, so the class cannot return?

### Carries
- inline-effort-cause answer.
- Locks N3-A and effort-guard-false-blocks destination.

## Findings
- 8 inline pinned skills, all `lane: script`: admin-factory-update, admin-project-status, admin-apply-framework-update, admin-schema-sync, admin-project-init, admin-select-blueprint, admin-select-extensions, dev-build-redirects. Only admin-select-blueprint asks the operator.
- Options: fork every pinned skill (keeps N3-A); drop pins on inline skills (unguarded); treat inline mismatch as advisory (weakens N3-A).
- `opus-effort-tiers` N1-A verifier oracle hard-codes pin counts.
Research: better-than-training · code.claude.com/docs/en/skills (read 2026-09-29) · `context: fork` starts a subagent that "doesn't see your conversation history", runs in the background by default with a narrower background tool set · a forked skill cannot hold an operator dialogue, so interactive skills cannot fork.
Research: better-than-training · `.claude/schemas/skill.schema.yaml:181-188` · `lane: script` means "the orchestrator runs the skill itself with no worker", so script-lane skills are inline by design. All 8 inline pinned skills are `lane: script`, and no `lane: script` skill uses `context: fork`. Forking them contradicts the lane · removed "fork every pinned skill" as the recommendation.
Research: better-than-training · `admin-select-blueprint/SKILL.md:80,101-105` asks the operator for binding values and a yes/no per extension offer · confirms at least one of the 8 cannot fork.
Research: better-than-training · closed `opus-effort-tiers/chart/forks/effort-table.md:44` and `effort-enforcement.md:22` (N1-A) · the 5 W2-A lows include admin-project-status and admin-factory-update, and the verifier oracle hard-codes 6 high, 8 low · dropping pins changes a locked table and its oracle counts, so the operator decides.
- inline-effort-cause taken: inline pins are never honored in practice, so every inline pin today is a claim the host does not keep.
Research: measured · forked-worker evidence in live-replay consumer runs (`issues/worktrees/live-replay/.temp/satellite-live-replay/*/consumer/.spec/workspaces/seo/orchestrator/effort-evidence.jsonl`, read 2026-09-29) · 33 forked records, all `verified`, at pinned low and medium · forks do run at the frontmatter effort, so running a pinned skill as a fork honors its pin.
- Operator 2026-09-29 (explanation request, not a choice): "Basically what I want is I want the effort to be the effort that is defined in the skill front matter itself. Why is that a problem?"
- Reshaped: the operator's intent rules out dropping pins as the default. The question becomes how pinned script-lane skills run as forks, and what happens to the interactive one.
- Operator 2026-09-29 (explanation request): "But it never runs in line, right? Because we are using the skill tool and that skill has context fork. Look at the context fork in anthropic documentation in the context of skill frontmatter."
- Checked: the 8 skills' frontmatter has `lane: script` and `effort`, and no `context: fork`. Example: `write-content` has `effort: medium context: fork`, while `admin-factory-update` has `effort: low lane: script`. Docs (code.claude.com/docs/en/skills "Run skills in a subagent", read 2026-09-29): "Add `context: fork` to your frontmatter when you want a skill to run in isolation. Claude Code starts a new subagent". Without it, the Skill tool loads the skill into the current conversation, which is inline.
- Q1 answered 2026-09-29, operator: "Oh now I understand what you want. No, so in that case it if it's not isolated it should run whatever the orchestrator effort is. Does that make sense?" Skills without `context: fork` carry no effort pin and run at the orchestrator's session effort. Foreclosed: converting script-lane skills to forks, splitting admin-select-blueprint, advisory inline mismatch. Q2 still open.

## Taken
2026-09-29 operator, Q1: "Oh now I understand what you want. No, so in that case it if it's not isolated it should run whatever the orchestrator effort is. Does that make sense?"
Q1: skills without `context: fork` carry no `effort` pin and run at the orchestrator's session effort. The 8 script-lane skills (admin-factory-update, admin-project-status, admin-apply-framework-update, admin-schema-sync, admin-project-init, admin-select-blueprint, admin-select-extensions, dev-build-redirects) drop `effort`, and the N1-A oracle counts follow. Forked skills keep their pins. Reason: the host applies `effort` only to forked skills, so an inline pin is a promise nobody keeps. Foreclosed: converting script-lane skills to forks, splitting admin-select-blueprint, advisory inline mismatch.
2026-09-29 operator, Q2: "2a"
Q2: contracts-verify rejects an `effort` pin on any skill without `context: fork`, in the existing pin check. Reason: the class cannot return. Foreclosed: relying on review.
