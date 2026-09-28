# Map C: Sonnet 5.5 swap territory (framework repo)

Date read for every URL: 2026-09-28. Repo state: main at ccf636557.
Operator corrections applied: design skills classified per part; Sonnet efforts limited to low, medium, high; bar is no quality loss vs current Opus 5.5 pin, with the evidence method stated per candidate.

## 1. Research findings

### F1. Cheaper per token: verified, 2x on base tokens, 1x on cache reads
| Model | Input | Output | 5m cache write | Cache read | Batch in/out |
|---|---|---|---|---|---|
| Opus 5.5 | $4 | $20 | $5 | $0.20 (5%) | $2 / $10 |
| Sonnet 5.5 | $2 | $10 | $2.50 | $0.20 (10%) | $1 / $5 |

Source: https://platform.claude.com/docs/en/about-claude/pricing. Cache reads cost the same on both models. Framework skills inject large kits (write-content SKILL.md is 483 lines plus libraries), so the cached share of input gets no discount. Savings come from uncached input and output tokens only.

### F2. Faster: verified as a relative claim, no published tokens/second
- Models overview lists comparative latency: Opus 5.5 "Moderate", Sonnet 5.5 "Fast". https://platform.claude.com/docs/en/models/overview
- Launch post: "Sonnet 5.5 generates outputs 30%+ faster than Sonnet 5" and "costs up to 30% less per task than its predecessor". Both comparisons are against Sonnet 5, not Opus 5.5. https://www.anthropic.com/claude-sonnet-5-5
- No throughput number vs Opus 5.5 published anywhere I found. Opus 5.5 has fast mode (2.5x, $8/$40); Sonnet 5.5 does not.

### F3. Strong writer: partially supported, only vs Sonnet 5
- Launch post: "writes more clearly than our previous generation of models" and early testers call it "a better partner for collaboration than Sonnet 5". Trained for "document generation, summarization, spreadsheets"; "strong eye for design", "follow templates to create slides that need minimal editing" (launch post, also reported by SiliconANGLE https://siliconangle.com/2026/09/28/anthropic-debuts-claude-sonnet-5-5-running-30-faster-than-the-previous-generation-ai-model/).
- No published writing eval vs Opus 5.5. GDPval-AA v2.1 (knowledge work, 44 occupations): Sonnet 5.5 1844 vs Opus 5.5 1846. AA-Briefcase 1811 vs 1822. Launch post.
- Explicit caveat in the launch post: "Opus 5.5 remains clearly stronger at complex, open-ended work requiring sustained judgment."
- System card summary (search result; the PDF exceeded the fetch size limit, so I could not read it directly): Sonnet 5.5 is "broadly less capable than Opus 5.5 across domains" and "shows more illegible thinking than many previous models". https://www.anthropic.com/claude-sonnet-5-5-system-card

### F4. What Anthropic says it is best for
- Model selection matrix: "Speed and capability for everyday coding, agent, and enterprise workloads. Code generation, data analysis, content creation, visual understanding, agentic tool use." Opus 5.5: "Multihour autonomous coding agents, large-scale refactoring, complex systems engineering." "Most workloads start with Claude Opus 5.5." https://platform.claude.com/docs/en/about-claude/models/choosing-a-model
- Prompting guide: "For the hardest long-horizon work, an Opus model is the better choice." https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-sonnet-5-5
- Benchmarks where Sonnet 5.5 beats Opus 5.5: Terminal-Bench 4.0 70.6 vs 66.4. Where it trails: FrontierCode 46.2 vs 54.4, CursorBench 55.5 vs 57.8, HLE 64.5 vs 67.7, OSWorld 80.1 vs 81.8 (launch post).

### F5. Effort: levels recalibrated, default differs, pins do not transfer
- Sonnet 5.5 default effort is `high`; Opus 5.5 default is `medium`. https://platform.claude.com/docs/en/build-with-claude/effort
- "Its levels are recalibrated, so a level doesn't produce the same amount of thinking as the same level on Claude Sonnet 5. Run a fresh effort sweep." Guidance: "Start with high unless your workload is agentic or latency-sensitive. For agentic coding and multistep tool use, start with medium for well-specified tasks and move to high for harder or longer ones."
- At `low` it "can skip verifying a change"; at `low` and `medium` on long agentic tasks it is "more likely to stop and check in with the user before it finishes" (prompting guide). This matters for forked workers that must finish without an operator.
- Operator constraint: xhigh and max are out of scope. That also removes the `between_tools` interaction (only relevant at xhigh/max) from consideration.

### F6. Context, output, API changes
1M context, 128K output, adaptive thinking, same tokenizer as Sonnet 5 (Opus 5.5 uses the 4.7 tokenizer; token counts differ, so re-baseline any token budget). Breaking changes vs Sonnet 5: forced tool_choice 400, thinking blocks bound to model and conversation, computer_20251124 rejected, advisor pairings. https://platform.claude.com/docs/en/models/sonnet-5-5/whats-new-sonnet-5-5. Thinking-block binding does not matter for Claude Code forks: each forked worker is its own conversation.

### F7. Practitioner reports (first-hand, single-task, low sample)
Hacker News thread https://news.ycombinator.com/item?id=49881850:
- simonw: cost per run of his SVG benchmark low $0.016, medium $0.018, high $0.023, xhigh $0.057; "Low and medium both used 0 thinking tokens." Max ran out of tokens.
- datadrivenangel: "Opus 5.5 on Low seems smarter, cheaper, and faster than sonnet on medium."
- wkcheng: Opus 5.5 high gave "better results (higher score, cheaper cost)" than Sonnet configurations.
These are the only named first-hand comparisons I found. TechCrunch and the listicles contain no named testers. The two Opus-favoring reports mean the cost case must be measured per completed task, not assumed from the 2x token price.

### F8. Claude Code frontmatter supports the swap mechanically
`model:` in SKILL.md with `context: fork` sets the forked subagent's model; `effort:` accepts low, medium, high, xhigh, max. Pitfall stated in the docs: "In auto mode ... a model that auto mode doesn't support also isn't used, and the session keeps its current model." https://code.claude.com/docs/en/skills. The repo runs auto mode (`.claude/settings.json` has an `autoMode` block). If Claude Code's auto mode does not yet support Sonnet 5.5, every fork silently runs Opus and the evidence hook reports model-mismatch. Could not verify auto-mode support from docs.

## 2. Live surface findings

### F9. Single-model enforcement is one constant plus mirrors
- `.claude/workflow/scripts/contracts-verify.ts:340` `EXPECTED_MODEL = 'claude-opus-5-5'`; `:416` model-mismatch; `:448` template-pin-mismatch. `Effort` type at `:332` is `'low' | 'medium' | 'high'`, so xhigh/max are already unrepresentable there (matches the operator constraint).
- Mirrors: `check-slot-scratch-run.ts:22`, `run-effort-guard-live.ts:70`, `.claude/hooks/tests/skill-effort-pins.test.ts:32`. Total 5 source occurrences in 3 files, 70 occurrences across 15 test files, plus `_template/SKILL.md`, 3 meta-create-skill templates (`kit/skill-template.md:7`, `kit/partitioned-skill-template.md:7`, `subroutines/phases/whole-skill-default.md:128`), `make-batch-slots.sh`, and a fixture at `test-audit-satellite-network/test/run-fixtures.ts:2770`.
- Runtime hooks compare the transcript's `message.model` string to the pin exactly: `effort-evidence.ts:199`, `session-trace.ts:196`. A Sonnet pin works only if Claude Code reports `claude-sonnet-5-5` verbatim. Verify on the first pilot dispatch.
- `.claude/agents/_template/agent.md` pins `claude-opus-4-8`. Pre-existing drift, unrelated to this change; note only.

### F10. The effort oracle is the existing per-skill exception mechanism
`EFFORT_ORACLE` (`contracts-verify.ts:342`) records per-skill non-default effort with a basis (`operator-2026-09-23` or `paired_check` with a record path). No `paired_check` record exists yet. Extending the oracle entry to carry `model` is the smallest change that keeps "non-default requires a basis" intact.

### F11. Pooled batch slots force one model for all 12 batch workers
- The slot (`meta-batch-slot-N`) is the skill Claude Code forks, so the slot's `model:` is what runs. The worker's pin is a contract, not the running model.
- Enforcement requires every worker to equal every slot: `contracts-verify.ts:432-435` and `effort-guard.ts:101-106`, blocked at dispatch by `pretool-skill.ts:171-178`.
- Consequence: write-batch, dev-assemble-batch, dev-extract-batch, design-compose-batch, design-variant-batch, design-shape-extraction-batch, arch-template-build-batch, write-satellite-batch, test-check-batch, test-meta-tag-batch, test-schema-batch, test-rendered-satellite-batch move together or not at all, unless the pool is split.

### F12. Script-lane skills have inert pins
8 skills carry `lane: script` (admin-apply-framework-update, admin-factory-update, admin-project-status, admin-project-init, admin-select-blueprint, admin-schema-sync, admin-select-extensions, dev-build-redirects). The orchestrator runs them; no fork, so the pin never selects a model. Repinning them changes cost by zero.

## 3. Classification and Sonnet candidates

Effort shown is the proposed Sonnet pin. Evidence column says how "no quality loss" is shown. Existing deterministic gates: test-content-quality (humanizer contract), test-verify (coverage cross-checks), test-audit-deliverable, test-audit-design-impeccable.

### C1. Deterministic script wrappers in a fork (Sonnet low; 21 skills)
admin-satellite-* (14: approve, decommission, decommission-abort, decommission-stage2, discard, help, mark-handoff, network-decommission, publish-cadence, reject, republish, resume, status), admin-activate-partner, admin-activate-workspace, admin-create-resume-state, cast-satellite-status-report, dev-cf-pages-deploy, dev-cf-workers-deploy, dev-render-satellite, dev-index-urls.
Work: read handoff, run a repo script, write a log. Evidence: the skill's own script exit codes and declared-output checks already in the hooks. Zero-quality-loss shown by identical script outcomes on a replayed handoff. Cost impact small (few tokens per run).

### C2. Deterministic gates (Sonnet low; 2 skills)
test-content-quality (already low), test-verify. Rule packs are scripts; the model relays results. Evidence: same PASS/FAIL set on the same inputs.

### C3. Long-form writing (Sonnet medium or high; conditional)
- write-batch, write-satellite-batch (pool-coupled, see F11), write-content parent (dispatches slots, does little writing itself), write-satellite-content (low today), write-draft-pitch-copy, cast-draft-changelog.
- Proposed effort: `high` for write-batch and write-draft-pitch-copy (Sonnet default; Anthropic's "start with high" for non-agentic work), `medium` for write-satellite-content and cast-draft-changelog (templated, short).
- Keep Opus: write-draft-landing-copy (high, conversion copy, operator-rated high on 2026-09-23), write-network-link-plan (judgment over a link graph).
- Evidence: run the same batch handoff on both models, compare test-content-quality violation counts per page and test-audit-deliverable verdicts, plus an operator read of 3 pages blind. No quality loss = equal or fewer gate violations and no blind-read preference for Opus.

### C4. Design (per part, per correction 1)
Fits Sonnet:
- design-shape-extraction-batch (medium): extracts content shapes from a chosen mockup. Mechanical. Evidence: test-verify component-file and shape coverage identical.
- design-compose-batch (medium): maps content to existing components per page with rationale. Bounded choice over a fixed component set. Evidence: test-verify coverage plus test-audit-deliverable composition rules.
- design-bootstrap-image-slots (low): deterministic SVG and manifest emission, "without model-emitted SVG". Evidence: byte-identical manifests on replay.
- design-create-components (high): extracts comp-* blocks and the Astro map from one chosen variant. Anthropic's "strong eye for design ... add polish to user interfaces" claim fits. Evidence: test-audit-design-impeccable pass with no new hard-fail findings, test-verify component coverage.
Does not fit Sonnet (keep Opus):
- design-create-mockup and design-variant-batch: open-ended aesthetic direction across brutalist, luxury, minimal, editorial. This is the "open-ended work requiring sustained judgment" Anthropic reserves for Opus, and test-audit-design-impeccable exists precisely to catch generated-interface tells in these outputs. Pool coupling also applies to design-variant-batch.
- design-create-design-system: brand identity and token decisions consumed by every later phase; an error propagates to the whole build. Low volume, so savings are small.
- design-create-compositions parent and test-audit-design-impeccable: judgment and audit roles.
- arch-create-wireframe (high) and arch-design-landing-wireframe: structural authority artifacts; operator already rated wireframe high.

### C5. Code generation (Sonnet medium; conditional)
dev-extract-batch (medium, mechanical extraction), dev-assemble-batch (medium, page assembly from components and data), arch-template-build-batch (medium), dev-cf-workers-setup (medium), dev-lens-connector (medium), dev-create-pitch (medium). Keep Opus: dev-build-astro parent (orchestrates, holds the architecture gates), dev-cf-domain-purchase (irreversible spend).
Evidence: test-verify rendered HTML body and meta slices, `bun run hooks:verify` green on the built site, Terminal-Bench-style completion without check-ins (F5 caveat at medium).

### C6. Audit and judgment (keep Opus; 12 skills)
test-audit-deliverable, test-audit-design-impeccable, test-audit-journey-strategy (high), test-audit-technical-seo (high), test-audit-backlink-portfolio, test-audit-satellite-network, arch-create-ia (high), arch-discover-page-schema, arch-discover-providers, arch-plan-satellite-network, arch-create-analytics-config, arch-define-entity, arch-differentiate-satellite-anatomy. Reason: F3 and F4; audits gate everything downstream. Exception candidates once the pool splits: test-schema-batch, test-meta-tag-batch, test-rendered-satellite-batch (medium) are rule checks per unit, evidence = identical findings on replay.

### C7. Orchestration and meta (keep Opus; 8 skills)
meta-create-blueprint, meta-create-extension, meta-create-skill, meta-update-skill-subroutines, admin-design-mini-blueprint (high), admin-select-blueprint, admin-select-extensions, admin-project-init. These edit the framework itself; run rarely; savings negligible.

### C8. Script-lane (repin freely, no effect; 8 skills, F12)

Summary count: Sonnet now (C1, C2, C8) 31 skills at low; Sonnet after paired evidence (C3, C4-fits, C5) about 16 skills at medium/high, 8 of them pool-coupled; keep Opus about 39.

## 4. Forks for the operator

### D1. One global model or per-skill pins?
Options: O1 flip EXPECTED_MODEL to Sonnet for all 86 (smallest diff, keeps single-model enforcement intact). O2 per-skill pins with a model field in the effort oracle (F10). Recommended: O2. O1 puts audits, IA, mockups, and blueprint work on a model Anthropic says is "broadly less capable" and "clearly" weaker at open-ended judgment, which fails the no-quality-loss bar for C6 and C7.

### D2. How does single-model enforcement change?
Recommended: replace `EXPECTED_MODEL` with a default model plus an oracle entry `{ model, effort, basis }` per exception. Findings become `model-mismatch` when the pin differs from oracle-or-default. Update `skill-effort-pins.test.ts` to read the same oracle rather than its own copies (`EXPECTED_HIGH`, `EXPECTED_LOW`, `EXPECTED_MODEL` at lines 9-32). Mirrors in `check-slot-scratch-run.ts` and `run-effort-guard-live.ts` take the slot's pin from the oracle. Keep the exact-string model check in the runtime hooks unchanged.

### D3. What happens to the batch pool?
Options: O1 keep the pool Opus and move only non-batch skills (no structural change, forgoes the largest volume: write-batch, dev-assemble-batch). O2 move the whole pool and all 12 workers to Sonnet (blocks C6 batch workers that should stay Opus only if they fail evidence; design-variant-batch stays Opus per C4, so this option contradicts C4). O3 two pools: `meta-batch-slot-N` (Opus) and a second pool (Sonnet), dispatcher chooses by worker pin; touches `isSlotSkillName` (`contracts-verify.ts:379`), `make-batch-slots.sh`, `batch-slot-pool.json`, slot claim in `pretool-skill.ts`, and every `parallel_max` comment. Recommended: O1 first (ship C1, C2, C8 now), then O3 once C3 evidence passes. O2 fails C4.

### D4. Which effort per moved skill?
Recommended: C1, C2, C8 at low. C3 writing at high (Sonnet default, non-agentic). C4-fits and C5 at medium, with the prompting-guide "keep working until done" paragraph added to the worker brief because medium "is more likely to stop and check in" (F5). Never carry the Opus `medium` pin over as-is: on Sonnet it is below default and recalibrated (F5, F7 zero-thinking report).

### D5. How to show no quality loss before switching?
Recommended: paired replay. For each candidate, rerun one archived handoff under Sonnet in a scratch consumer (the harness in `run-effort-guard-live.ts` already builds one), collect: gate outcomes (C-section evidence), effort-evidence records for model verification, and output tokens from the child transcript. Write the comparison as the `paired_check` record the oracle basis already expects. Rule: equal or better gate outcome and lower cost per completed task, otherwise the skill stays Opus. Sample size: 2 handoffs per skill, 5 pages per batch, blind operator read for C3 only.

### D6. Order of rollout
1. Land D2 enforcement change with zero pin changes (tests green, `bun run hooks:verify`).
2. Pilot one C1 skill live to confirm auto-mode support (F8) and the transcript model string (F9).
3. Repin C1, C2, C8 (31 skills, low).
4. Paired checks for C3 and C4-fits, then C5.
5. D3 O3 pool split only if step 4 passes for at least write-batch.

## 5. Questions

- Q1. Is this account billed per token (API) or via a Claude subscription? On a subscription the saving is rate-limit headroom, not dollars, which changes whether D5's cost column matters.
- Q2. Does the installed Claude Code version support Sonnet 5.5 in auto mode (F8)? `HOST_VERSION_FLOOR` is 2.1.280 (`effort-guard.ts:10`); the docs do not state a version.
- Q3. Does the operator accept Sonnet `high` for writing given it is the model default, or does the "up to high" constraint mean high is the ceiling to avoid, not the target?
- Q4. Is the 2026-09-23 effort decision (operator list in `contracts-verify.ts:361`) to be re-derived for Sonnet skills, since those levels were chosen on Opus 5.5?

## 6. Risks and pitfalls

- R1. Silent model fallback in auto mode (F8): pins look moved, Opus keeps running, hooks flag mismatch on every dispatch and block work. Mitigate with step 2 of D6.
- R2. Per-token savings overstated: cache reads cost the same, and two first-hand reports say Opus 5.5 at low beats Sonnet at medium on cost per task (F7). Measure per completed task (D5).
- R3. Effort pin transfer: Opus `medium` is the Opus default; Sonnet `medium` is below the Sonnet default and recalibrated. A blind swap lowers effort twice (F5).
- R4. Check-in behavior at low and medium on long agentic runs stalls forked workers that have no operator (F5). Add the prompting-guide paragraph to worker briefs or pin high.
- R5. Pool coupling (F11): moving one batch worker alone fails contracts-verify and is blocked at dispatch. Do not attempt a partial pool move.
- R6. Test surface: 70 hardcoded model strings across 15 test files. Half-updated tests will give a false green or a wall of red; do D2 as one change.
- R7. Tokenizer differs between the two models. Any token budget or `max_tokens` assumption tuned on Opus 5.5 needs re-checking on Sonnet.
- R8. Safeguards: Sonnet 5.5 runs cyber classifiers with fallback to Sonnet 5 and flags some biology requests in error (launch post). Client verticals in medical or security niches may see refusals the Opus pin did not.
- R9. Writing claim provenance: the "good writer" evidence is Anthropic marketing against Sonnet 5 plus knowledge-work Elo within 2 points of Opus. No independent writing comparison exists yet; the framework's own gate (C3 evidence) is the only real test.
