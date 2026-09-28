# Effort table, merged (A + B)

## Findings
- F1 Opus 5.5 medium is the doc default and matches or beats Opus 5 at high. Docs say sweep on your own evals and reserve xhigh/max for measured gains. Opus 4.8's "start at xhigh" advice does not carry over. (both)
- F2 83 SKILL.md files: 75 live pins, `_template`, 5 pooled carriers (`meta-batch-slot-N`) and 2 retired notices (`admin-factory-update/SKILL.md:36`). Carriers and notices are not workloads. (B)
- F3 Grouping by name prefix is wrong. `arch-define-entity/SKILL.md:54-83` and `test-content-quality/SKILL.md:69-92` only run scripts, while `arch-differentiate-satellite-anatomy/SKILL.md:75-101` and `design-bootstrap-image-slots/SKILL.md:105-117` do real multi-step work. A's name-based "mechanical ops" group included gated state changes (approve, reject, decommission). (B; A accepts)
- F4 Batch workers build client-facing HTML, pages and checks (`design-variant-batch/SKILL.md:3`, `dev-assemble-batch/SKILL.md:3`, `test-check-batch/SKILL.md:3`). Being a subagent is no reason for low. (both)
- F5 `write-satellite-content/scripts/llm/anthropic.ts:22-33` calls the API with `ANTHROPIC_MODEL_ID` or `claude-opus-4-7` and no effort. Frontmatter pins cannot reach it. (B)
- F6 The framework has no effort eval harness. Anthropic's eval guidance favors repeated paired trials with fixed success criteria over single runs (anthropic.com/engineering/demystifying-evals-for-ai-agents, read 2026-09-23). (both, B source)
- F7 The destination moves the 11 Fable 5.1 pins and the one Sonnet pin to Opus 5.5 too. (A)

## W1 · Starting effort
- A (recommended, both): explicit medium for every live skill. Carriers take the worker's effort (slot-execution fork). `_template` starts at opus-5-5/medium. Retired notices go low.
- B: high for all creative, coding and review skills. Assumes more effort helps, with unmeasured cost.

## W2 · Which go low
- A (recommended, B; A accepts): only 5 bounded skills: `admin-satellite-help`, `admin-project-status`, `admin-factory-update`, `arch-define-entity`, `test-content-quality`. Everything else stays medium.
- B: low for all script-heavy, extraction and admin skills (A's first draft). More savings, but it mixes simple calls with approval gates and identity handling.

## W3 · Which go above medium
- A (recommended, B; A accepts per D1): high ships for a skill only when its paired check (W4) shows a real gain before release. Unmeasured promotions wait. High candidates: `dev-build-astro`, `design-create-mockup`, `design-variant-batch`, `meta-create-blueprint`, `meta-create-skill`, `test-audit-journey-strategy`. No xhigh/max without a gain measured over high. An empty xhigh row is fine.
- B: pin those 6 to high now and measure later.

## W4 · How the table is proven (A and B differed)
- A (recommended, merged): medium ships without a sweep, since it is the doc default. Any move away from medium needs a paired check first: each low candidate runs low vs medium on a normal case and a failure case, and a high promotion needs medium vs high on the same inputs, with success criteria fixed first and a blind judge for design and copy. Unclear result means medium stays. Each check records the effective model and effort (not just the pin), repeated trials, completed outcome and failures, and time plus tokens or cost including repairs. (B)
- B: ship the table as provisional and move skills up or down from real lifecycle runs (usage, time, failures). Cheaper, but the 5 lows ship unchecked and nothing can be called validated. (A's first draft)

## W5 · Skill-owned API calls (new, B)
- A (recommended, B): include them. The satellite content generator gets the skill's model and effort, and the real request is checked. Its response handling needs checking too, because it assumes every content block is text (`anthropic.ts:3-5,40-42`) and Opus 5.5 can return thinking blocks.
- B: limit this chart to Claude Code skill execution and record the exception.

## Rebuttal resolution (slots/effort-table-rebuttal-B.md)
- D1 accepted: W3-A now lets high ship before release when its paired check passes. Only unmeasured promotions wait. The "narrowed by A" label was wrong: B already limited measurement to non-medium assignments.
- D2 accepted: W4-A requires proof of effective model/effort, repeated trials, outcomes and failures, and time plus tokens/cost including repairs. Because slots strip the worker pin today (`inject-context.ts:227-238`), a check through a slot is invalid until slot-execution is fixed.
