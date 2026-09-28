# Independent map B: Sonnet 5.5 in framework

Read on 2026-09-28. Repository inspection only. No model trials or repository edits were performed. Recommendations below are candidates for validation, not measured quality equivalence.

## Findings from primary sources

- **F1 — Cheaper per token: verified.** Standard API USD/MTok: Sonnet 5.5 input **$2**, output **$10**, 5-minute cache writes **$2.50**, 1-hour writes **$4**, cache reads **$0.20**. Opus 5.5: **$4 / $20 / $5 / $8 / $0.20**, respectively. Thus input/output are 50% cheaper, but cached reads are identical. Savings per accepted task depend on tokens, repairs and retries. API prices do not establish Claude subscription savings. [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing), read 2026-09-28.
- **F2 — Faster: qualified.** Anthropic calls it a faster complement to Opus, but its numerical **30%+ output-speed improvement compares with Sonnet 5**, not Opus 5.5. I found no primary Anthropic absolute tokens/second, time-to-first-token or controlled Opus/Sonnet 5.5 latency comparison. [Launch](https://www.anthropic.com/claude-sonnet-5-5), published/read 2026-09-28.
- **F3 — Strong writer: supported as a vendor claim, not proven for our copy.** Anthropic reports clearer writing than the previous generation. Tyler Nishida (Every) reports natural-writing improvements. No dedicated public long-form-copywriting evaluation found. GDPval-AA is broad occupational work, not a copy-quality test. Best-fit positioning: scoped everyday work, bug fixes, polished documents/slides/spreadsheets and design. Opus remains stronger for complex, open-ended sustained judgment. [Launch](https://www.anthropic.com/claude-sonnet-5-5), read 2026-09-28.
- **F4 — Practitioner evidence is encouraging but selected.** David Loker (CodeRabbit) plans simple/moderate reviews on Sonnet. Kevin Ngo (Creator) favors Opus architecture with Sonnet implementation. These are named first-hand reports hosted by Anthropic, not independent controlled studies. Search found no stronger named first-hand report specific to this framework's writing workload. [Launch](https://www.anthropic.com/claude-sonnet-5-5), read 2026-09-28.
- **F5 — Capabilities and effort.** ID `claude-sonnet-5-5`, **1M context**, **128K maximum output**. [Model overview](https://platform.claude.com/docs/en/models/sonnet-5-5/overview), read 2026-09-28. Supports `low`, `medium`, `high`, `xhigh`, `max`. API default is high. Anthropic recommends medium for specified agentic tasks, high for harder/longer tasks, and xhigh/max only after measured gains. Effort needs fresh calibration. `between_tools` replaces disabled thinking and only works through high. [Effort docs](https://platform.claude.com/docs/en/build-with-claude/effort), read 2026-09-28.
- **F6 — Weaknesses relevant here.** Low can skip verification. Low/medium can stop before completing long work. Higher effort can add unsolicited work. JSON reasoning can fail despite valid structure. The hardest long-horizon work still favors Opus. These are reasons to evaluate factual fidelity, completion and scope, not just prose fluency. [Sonnet prompting guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5), read 2026-09-28. FrontierCode scores decline from 52.1% at xhigh to 46.2% at max, versus Opus's 54.4%. [Launch](https://www.anthropic.com/claude-sonnet-5-5), read 2026-09-28.
- **F7 — System-card gap.** The launch links a public [Sonnet 5.5 system card](https://www.anthropic.com/claude-sonnet-5-5-system-card), but repeated retrieval failed. The [model-card index](https://platform.claude.com/docs/en/resources/overview) retrieved on 2026-09-28 did not yet list it. I cannot claim to have inspected its evaluation methods or limitations.

## Findings from the live mechanism

- **F8 — Count correction.** There are **85 operational skill files plus one template**, not 86 operational skills. Operational efforts: 69 medium, 10 low, 6 high. Including the template: 70 medium. All pin Opus 5.5. The live test explicitly counts 86 including the template (`.claude/hooks/tests/skill-effort-pins.test.ts:102`). The index's “87 skills” is stale (`docs/reference-index.md:5`). Grounding read: that index, `.claude/skills/AREA.md`, hook/workflow AREA files and `learnings/LESSONS.md`.
- **F9 — Static enforcement really is single-model.** `.claude/workflow/scripts/contracts-verify.ts:338` stores only effort/basis per exception, with global Opus at `:340`, rejection at `:414`, and template coupling at `:447`. Tests duplicate the global assignment (`.claude/hooks/tests/skill-effort-pins.test.ts:33`). A selective rollout needs explicit expected model **and** effort assignments, not merely an allowlist accepting either model anywhere. Preserve review evidence for exceptions. The existing paired-check record checks only existence/nonempty content (`contracts-verify.ts:462`), not substantive quality.
- **F10 — Runtime evidence is already model-agnostic.** Contrary to the intake's grouping, `.claude/hooks/infrastructure/effort-evidence.ts:197` and `.claude/workflow/scripts/lib/session-trace.ts:174` compare observed execution with a supplied expected pair. They do not hardcode Opus there. Keep those comparisons. `.claude/hooks/infrastructure/effort-guard.ts:93` already checks worker/slot equality, effort overrides/caps and model availability. Add mixed-model tests and verify callers resolve the correct expectation. Do not weaken evidence acceptance.
- **F11 — Pooled execution is the decisive fork.** `meta-batch-slot-1/SKILL.md:7` pins Opus/medium. `inject-context.ts:269` loads the handoff's worker, then **strips its frontmatter** at `:280`, injecting only its body. The worker's pin cannot change the slot's running model. Static validation requires every batch worker to match every slot (`contracts-verify.ts:431`), and the runtime guard blocks mismatches (`effort-guard.ts:99`). Slot generation hardcodes Opus/medium (`.claude/skills/_shared/scripts/make-batch-slots.sh:19`). Official skill docs describe model selection through skill frontmatter and injection as prompt preprocessing: [Claude Code skills](https://code.claude.com/docs/en/skills), read 2026-09-28.
- **F12 — Other coupled surfaces.** The scratch checker fixes Opus/medium (`.claude/workflow/scripts/check-slot-scratch-run.ts:22`). The skill template pins Opus/medium (`.claude/skills/_template/SKILL.md:25`). The agent template still pins **Opus 4.8/low** (`.claude/agents/_template/agent.md:10`), outside the skill scan. Decide its scope explicitly. Do not silently include all agents in a skill migration.

## Skill classification and candidate assignments

Notation: each `name:line` below means `.claude/skills/<name>/SKILL.md:<line>`, citing its description. All current models are Opus 5.5. “Keep” means preserve current effort. Candidate effort is a starting test setting. Batch candidates cannot move independently under F11.

### C1 — Script wrappers, status and retired notices

First pilot: Sonnet low. Test argument fidelity, refusal propagation and receipts. Retired notices offer negligible savings.

`admin-apply-framework-update:4`, `admin-schema-sync:4`, `admin-factory-update:5`, `admin-project-status:5`, `admin-satellite-help:7`, `admin-satellite-status:7`, `arch-define-entity:3`, `arch-differentiate-satellite-anatomy:7`, `arch-plan-satellite-network:5`, `test-content-quality:3`, `dev-render-satellite:5`, `dev-index-urls:5`, `write-satellite-content:7`, `write-satellite-publish-cadence:7`.

### C2 — Bounded state and integration workflows

Later pilot: Sonnet medium. These include approval, purchasing, deployment and destructive lifecycle actions, so low is not the starting setting. Preserve every existing operator gate.

`admin-activate-partner:5`, `admin-activate-workspace:7`, `admin-project-init:5`, `admin-satellite-approve:7`, `admin-satellite-decommission:7`, `admin-satellite-decommission-abort:7`, `admin-satellite-decommission-stage2:7`, `admin-satellite-network-decommission:6`, `admin-satellite-discard:5`, `admin-satellite-mark-handoff:7`, `admin-satellite-publish-cadence:7`, `admin-satellite-reject:7`, `admin-satellite-republish:5`, `admin-satellite-resume:7`, `admin-select-blueprint:5`, `admin-select-extensions:5`, `dev-cf-domain-purchase:5`, `dev-cf-pages-deploy:5`, `dev-cf-workers-deploy:5`, `dev-cf-workers-setup:5`, `dev-lens-connector:5`.

### C3 — Writing from defined inputs

First direct-writing pilot: Sonnet medium for changelog and pitch copy. Batch writing is a strong subsequent candidate at medium. Keep the landing-copy skill Opus/high initially, compare Sonnet high because it combines VOC research and conversion judgment.

`cast-draft-changelog:3`, `write-draft-pitch-copy:5`, `write-content:5`, `write-batch:3`, `write-satellite-batch:3`, `write-draft-landing-copy:5`.

### C4 — Structured extraction, schema and reporting

Sonnet medium candidates. Validate semantic mapping and provenance, not just JSON/schema validity. Reporting and metadata are not necessarily free of judgment.

`arch-discover-page-schema:3`, `design-bootstrap-image-slots:5`, `cast-satellite-status-report:5`, `design-shape-extraction-batch:3`, `dev-extract-batch:3`, `test-meta-tag-batch:3`, `test-schema-batch:3`.

### C5 — Bounded design and code production

Second-wave Sonnet medium candidates, starting with approved content/components and page-sized units. Compare high only if medium loses quality. Full skill routes include broader work than their batch units, so pass all used routes before changing a parent pin.

`design-create-components:3`, `design-create-compositions:3`, `design-create-mockup:3`, `design-compose-batch:3`, `design-variant-batch:3`, `dev-assemble-batch:3`, `dev-build-astro:5`, `arch-template-build-batch:3`.

### C6 — Research, planning and cross-artifact decisions

Keep Opus/current effort initially. Potential later Sonnet high experiments where inputs and acceptance criteria are frozen. Long research, identity accuracy, global coherence and costly downstream mistakes dominate.

`admin-create-resume-state:5`, `admin-design-mini-blueprint:5`, `arch-create-analytics-config:5`, `arch-create-ia:3`, `arch-create-wireframe:3`, `arch-design-landing-wireframe:3`, `arch-discover-providers:3`, `design-create-design-system:3`, `dev-build-redirects:5`, `dev-create-pitch:5`, `write-network-link-plan:5`, `meta-create-blueprint:3`, `meta-create-extension:3`, `meta-create-skill:3`, `meta-update-skill-subroutines:7`.

### C7 — Audit and judgment

Keep Opus/current effort initially. test-verify is a later Sonnet medium candidate for narrow cross-reference routes. Do not classify all test-* as deterministic: rendered-site and design reviews judge quality.

`test-audit-backlink-portfolio:5`, `test-audit-deliverable:5`, `test-audit-design-impeccable:5`, `test-audit-journey-strategy:5`, `test-audit-satellite-network:5`, `test-audit-technical-seo:5`, `test-check-batch:3`, `test-rendered-satellite-batch:3`, `test-verify:5`.

### C8 — Pooled orchestration shells

Keep all five Opus/medium until D2 is decided. They execute the heterogeneous workers above, including quality reviewers.

`meta-batch-slot-1:3`, `meta-batch-slot-2:3`, `meta-batch-slot-3:3`, `meta-batch-slot-4:3`, `meta-batch-slot-5:3`.

## Material forks, ordered

1. **D1 — Selective assignment or one global model?** Recommend per-skill model/effort assignments, leaving Opus as the default for untested skills. Global Sonnet makes open-ended planning and final judgment depend on unproven equivalence. First pilot: C1 plus direct C3 changelog/pitch writing. Use the existing assignment oracle as the reviewed expectation and frontmatter as executable configuration, with validation checking agreement. No new policy system is needed. Evidence: F3, F9.
2. **D2 — How should pooled workers run different models?** Recommend leaving the current pool untouched for the first pilot. If batch writing/assembly savings justify a second change, use explicitly pinned pools by supported model/effort pair and select a compatible free slot. Retain exact worker-slot equality and overall concurrency limits. Compare workers only against their eligible pool, replacing the current all-to-all rule. Update generator, slot identity recognition, dispatch selection, pool-size handling, scratch checks and tests together. Do not rewrite shared slot frontmatter during concurrent execution. A single Sonnet pool is simpler only if **every** worker, including final reviewers, passes at the same setting. Evidence: F11, `.claude/hooks/infrastructure/hook-state-tracking.ts:163`, `.claude/skills/_shared/scripts/batch-lane.ts:210`, `.claude/workflow/orchestrator/parallel.md:88`.
3. **D3 — Which effort settings and rollout boundary?** Recommend low only for C1's short prescribed work, medium for scoped writing/implementation, Opus unchanged for C6/C7. Test Sonnet high for landing copy and any longer candidate that loses quality at medium. No xhigh/max rollout now. The local oracle type only allows low/medium/high (`contracts-verify.ts:332`), so adding further levels would be separate scope. Same-named effort levels are not quality equivalence. Evidence: F5/F6 and C1–C8.
4. **D4 — What proves a switch is worthwhile?** Recommend paired runs on the same frozen inputs, comparing current Opus pins against proposed Sonnet pins. Include multiple representative tasks and repeat runs, with clean isolated outputs. A thinking reviewer judges blind factual fidelity, completeness, voice, visual quality and scope. Mechanical gates check real contracts, artifact coverage and build/runtime behavior. Record cost per accepted result, total duration, cache categories, tool calls, repairs and operator intervention. Require no new critical failures and a material measured saving before promotion. The operator must choose acceptable quality loss, minimum savings and corpus size before the trial. Existing nonempty evidence files alone are insufficient (F9).
5. **D5 — Templates and defaults?** Recommend keeping the skill template Opus/medium until explicit classification, while permitting reviewed Sonnet exceptions. Explicitly decide whether correcting the agent template's older pin belongs in this change. It is relevant drift, not permission for an agent-wide migration. Evidence: F12.

## Practitioner questions for the operator

- **Q1 — Where is actual spend/time concentrated?** Bring recent execution receipts split by worker, parent and cache usage. If nearly all cost is batch writing, a direct-only pilot proves mechanics but will not deliver most savings. F1 and F11 prevent an honest blanket “50% cheaper” forecast.
- **Q2 — What copy and design must survive unchanged in quality?** Select real long/short pages, multiple site identities, evidence-heavy comparisons, target languages and repair cases. Have the editor judge unsupported claims, voice and usefulness blind. Named practitioner writing reports in F3 cannot answer this locally.
- **Q3 — Which runtime is authoritative?** Identify the consumer checkout, Claude Code version, account/provider, model availability and effort caps used in production. Verify direct forks and every eligible slot from a deliberately different parent model/effort. Capture actual child model/effort through completion, not only the startup declaration. Existing guard/evidence mechanisms in F10 support this.

## Pitfalls and validation boundary

- **R1 — A worker pin is not execution routing.** Updating `write-batch` alone causes a mismatch; changing all slots changes audit workers too. Generated slots must survive regeneration. Keep the generator test.
- **R2 — Parent savings can be tiny.** `write-satellite-content` coordinates scripted preparation/finalization, while `write-satellite-batch` authors prose. `write-content` and design/build parents also dispatch workers. Measure the executed unit, not the skill prefix.
- **R3 — “Low” does not mean deterministic.** A deterministic underlying script can be surrounded by model-selected paths, arguments or lifecycle transitions. Validate failures, missing inputs, halted runs and authorization preservation, not only the happy path. A run with no model request proves no model-quality improvement.
- **R4 — Cheap fluent output can still be wrong.** Test false audit passes, omitted sections, invented identity/citations, early stopping and unrequested edits. JSON validity and humanizer passes cannot substitute for editorial or domain review. See F6.
- **R5 — Benchmarks and prices are not workflow economics.** Compare complete accepted outcomes. More reasoning or repair can erase rate savings. Keep API Batch discounts separate from this repo's pooled “batch” forks. The latter do not establish use of Anthropic's Batch API.
- **R6 — Static checks cannot prove host behavior.** After an implementation, run the contract/pin tests, guard/evidence and slot-dispatch tests, generator check, and relevant typechecks. Then perform isolated real-host dispatch probes and paired quality runs. Do not run live hooks against the framework checkout. `learnings/LESSONS.md` records destructive hook-test behavior (2026-09-12) and serialized `claude -p` slot fanout (2026-09-26), so concurrency needs separate launcher processes to be measured reliably.

Recommendation: first validate Sonnet low on prescribed wrappers and Sonnet medium on direct writing. Preserve Opus for planning and final judgment. Treat heterogeneous batch routing as its own explicit decision before moving the high-volume writers.
