# Effort table · independent B round

Read 2026-09-23. No slot-A material read. Recommendations below are starting hypotheses, not measured results. This round assigns workloads. Invocation and enforcement mechanisms remain in their own forks.

## Findings

**F1 · Medium is the Opus 5.5 baseline.** Anthropic's model-specific [effort guidance](https://platform.claude.com/docs/en/build-with-claude/effort) overrides its generic table and recommends testing effort on the actual workload. Its [Opus 5.5 prompting guidance](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5) reports medium matching or exceeding the preceding Opus at high on coding and knowledge-work evaluations. Neither supports importing Opus 4.8's xhigh recommendation. The latter reserves xhigh/max for measured gains. Both primary docs read 2026-09-23.

**F2 · Inventory includes non-workloads.** The `*/SKILL.md` scan finds 83 files: 75 pinned live entries (63 opus-4-8, 11 fable-5-1, one sonnet), the separately pinned template, five unpinned pooled carriers, and two unpinned retired notices. All existing effort pins are medium. `_template/SKILL.md` is scaffolding. `meta-batch-slot-1/SKILL.md:3-15` delegates to a named worker. `admin-factory-update/SKILL.md:36` identifies the two notices. These must not become seven invented workload classifications. Paths below are relative to `.claude/skills/` unless stated otherwise.

**F3 · Classify the model's work, not the prefix or output label.** `arch-define-entity/SKILL.md:54-83` delegates generation, validation and writing to a deterministic runner. `test-content-quality/SKILL.md:69-92` invokes preflight and validation scripts. Conversely, `arch-differentiate-satellite-anatomy/SKILL.md:75-101` describes a multi-step generation procedure, and `design-bootstrap-image-slots/SKILL.md:105-117` requires coordinated schema/version handling and an intermediate model. A description saying “deterministic” alone does not establish a cheap wrapper. `dev-anonymize-dom/SKILL.md:53-63` also includes diagnostic and locally planned routes.

**F4 · Batch workers still perform intelligence-sensitive work.** `design-variant-batch/SKILL.md:3` builds HTML variants, `dev-assemble-batch/SKILL.md:3` assembles Astro pages, and `test-check-batch/SKILL.md:3` evaluates check categories. None deserves low merely because it is a subagent. [Claude Code model configuration](https://code.claude.com/docs/en/model-config), read 2026-09-23, describes low for short, scoped work that is not intelligence-sensitive. It also documents environment overrides and policy caps. A written effort value does not prove the effective effort.

**F5 · There is a separate generation model inside a skill.** `write-satellite-content/SKILL.md:55-58,77-98` includes an Anthropic provider and prose generation. `write-satellite-content/scripts/llm/anthropic.ts:22-33` sends `ANTHROPIC_MODEL_ID` or `claude-opus-4-7`, with no `output_config.effort`. Frontmatter changes cannot change that request. This affects the chart's “every executed path” destination, not just tuning.

**F6 · Practitioner evidence favors workload evaluation over universal tier rules.** Anthropic's teams describe repeated trials, outcome checks, and calibrated judgment in [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents). Their [April Claude Code quality postmortem](https://www.anthropic.com/engineering/april-23-postmortem) is a caution against relying only on aggregate quality/latency results when changing effort. These are first-hand production reports, read 2026-09-23. They support a local comparison, not a particular Opus 5.5 tier.

## W1 · What is the starting effort for every skill?

Research: **operator** · `issues/chart/opus-effort-tiers/INTAKE.md:10-11` and `issues/chart/website-run-defects/forks/model-effort-default.md:13` require workload differences and per-skill pins. **Primary docs** · F1 supports explicit medium as the baseline. No local Opus 5.5 effort measurements were supplied.

- **A (recommended): explicit medium baseline, with the five low candidates in W2.** Resolve every skill to a concrete pin. Test the high candidates in W3 before promoting them. This follows current model guidance without treating older model labels as equivalent.
- **B: preassign high to all creative, coding and evaluative skills.** Conservative about reasoning depth, but assumes higher effort improves those workloads and incurs unmeasured costs.

The following is an exhaustive starting map by directory name. “Other” excludes earlier rows. The categories describe workload, not an automatic runtime classifier.

| Workload | Skills | Starting recommendation |
|---|---|---|
| Narrow help/status or runner invocation | `admin-satellite-help`, `admin-project-status`, `admin-factory-update`, `arch-define-entity`, `test-content-quality` | Low, subject to W4 validation |
| State transitions, coordination and operator gates | All other active `admin-*` | Medium |
| Architecture, research and structured generation | All other `arch-*` | Medium |
| Reporting and editorial synthesis | Both `cast-*` | Medium |
| Visual design, component/composition reasoning and their batch workers | All `design-*` | Medium |
| Coding, extraction, deployment, diagnostics and connectors | All `dev-*` | Medium |
| Framework authoring | `meta-create-blueprint`, `meta-create-extension`, `meta-create-skill`, `meta-update-skill-subroutines` | Medium |
| Evaluation, verification and SEO workers | All other `test-*` | Medium |
| Copy, evidence-led content and link/cadence planning | All `write-*` | Medium |
| Authoring template | `_template` | Opus 5.5 / medium starting metadata, reviewed when creating the actual skill |
| Execution carriers | `meta-batch-slot-1` through `meta-batch-slot-5` | Effective tier of the worker being executed, resolved in slot-execution |
| Retired notices | `admin-apply-framework-update`, `admin-schema-sync` | Low if invoked through a model; no generation workload to benchmark |

Pitfalls: a single skill with multiple routes needs evidence covering its demanding routes. Do not choose its tier from its easiest route. This table does not introduce a global injector default, reopen the per-skill decision, or prescribe how carriers propagate it.

## W2 · Which workloads go below medium?

Research: **primary docs/code** · F3-F4 plus `admin-satellite-help/SKILL.md:24-42`, `admin-project-status/SKILL.md:20-33`, and `admin-factory-update/SKILL.md:17-32`. These five candidates have explicit bounded actions. The effort documentation notes that lower effort can also reduce tool calls, which matters for mandatory validation.

- **A (recommended): use the five-item whitelist in W1.** Validate normal and failure paths at low. Keep all other live skills at medium until comparable evidence supports another demotion.
- **B: low for all script-heavy skills, extraction workers and administrative commands.** Wider savings, but mixes narrow invocation with route planning, identity preservation, approval gates and exception handling.

Pitfalls: the updater being a script does not permit its model wrapper to add `--overwrite` or misreport a stopped run. A deterministic runner's unit tests do not test whether the model invokes it correctly and reports its result. Low effort never replaces state or authorization checks.

## W3 · Which workloads go above medium?

Research: **primary docs/code** · F1. Concrete medium/high comparison candidates are `dev-build-astro/SKILL.md:5-6` (integrated build and architecture), `design-create-mockup/SKILL.md:3-4` and `design-variant-batch/SKILL.md:3` (interactive visual construction), `meta-create-blueprint/SKILL.md:3-4` and `meta-create-skill/SKILL.md:3-4` (framework design), and `test-audit-journey-strategy/SKILL.md:5-6` (multi-part synthesis). These are workload-based candidates, not proof that medium fails.

- **A (recommended): promote individual skills to high when medium/high trials show a meaningful quality gain.** Start with the six candidates above. No xhigh/max defaults. Consider those only if a still-unsolved reasoning problem demonstrates added value beyond high.
- **B: pin those six to high immediately, then measure later.** Faster to produce three populated tiers, but labels a plausible hypothesis as a production choice before evidence exists.

Pitfalls: elapsed runtime, many files, expensive API calls and long copy are not evidence for more reasoning. Creativity and good judgment cannot be scored by output length. Do not use an effort increase to compensate for missing inputs or broken tools. An empty xhigh/max row is a valid outcome.

## W4 · How is the table proven?

Research: **practitioner** · Anthropic's eval teams, F6. **Primary docs** · Opus 5.5 effort guidance, F1. Recommendation: a focused paired sweep, not an exhaustive five-tier benchmark for every file.

- **A (recommended): measure before shipping non-medium assignments.** For each low candidate, compare low/medium on a normal case and a meaningful failure or refusal case. For each proposed promotion, compare medium/high on ordinary and difficult representative inputs. Repeat trials with the same inputs, tools and environment. Freeze success criteria before seeing outputs. Keep medium where the results are unclear.
- **B: ship the doc-based table as provisional and measure from actual runs afterward.** Less setup, but accepts unmeasured regressions and must not claim the tiers are validated.

Record effective model/effort, completed outcome, missing requirements, incorrect mutations, repair effort, elapsed time and tokens/cost. Check executable artifacts and state mechanically. Judge design, copy and analysis with a separate evaluator using task-relevant criteria and blinded effort labels. Report individual failures alongside aggregate numbers. Use isolated fixtures or mocked external effects for destructive workflows. Existing script tests remain necessary but are not an effort sweep.

Pitfalls: lower tokens with incomplete work is not a win. A single successful trial proves little. A capped or overridden run is not evidence for the requested tier. No benchmark was executed in this research round.

## W5 · Does “Opus 5.5 everywhere” include skill-owned API generation?

Research: **operator + primary code** · chart destination in `issues/chart/opus-effort-tiers/CHART.md:3-5`, and F5's concrete counterexample. This is a missing scope decision with direct implementation consequences.

- **A (recommended): include skill-owned text-generation API calls.** Give the satellite content generator the skill's approved model/effort and verify the actual request. Carry implementation and override handling into effort-enforcement. Otherwise the primary prose can still come from Opus 4.7 after all frontmatter passes.
- **B: explicitly restrict this chart to Claude Code skill execution.** Leave internal providers unchanged and record that exception to “every executed path.”

Pitfalls: the caller currently assumes every returned content block has text (`anthropic.ts:3-5,40-42`). Changing the API model requires checking the documented Opus 5.5 request/response contract, thinking behavior and token limits, not only replacing its model string. This question does not propose migrating unrelated image or voice providers.

Challenge check: the most defensible challenge is that five low assignments remain hypotheses. W4 deliberately requires evidence before shipping them. Medium for creative work is the current model's starting recommendation, not a claim that higher effort cannot improve it.
