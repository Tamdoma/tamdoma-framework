# Map A: Sonnet 5.5 swap

## Claims checked (read 2026-09-28)
- F1 Cheaper: true per token. Sonnet 5.5 $2 in / $10 out, cache write $2.50; Opus 5.5 $4 / $20, cache write $5. Cache reads are equal at $0.20 (Opus 5.5 reads are 5% of input, Sonnet 10%). Sources: platform.claude.com/docs/en/models/overview; anthropic.com/claude-sonnet-5-5. Framework skills re-read large kits from cache, so real per-task saving is under 50%.
- F2 Faster: supported only qualitatively vs Opus 5.5. Overview labels Sonnet 5.5 "Fast", Opus 5.5 "Moderate". The "30%+ faster" launch number is vs Sonnet 5, not Opus 5.5. No published Sonnet-vs-Opus 5.5 latency figure found.
- F3 Good writer: partly supported. Launch: "writes more clearly than our previous generation", "strongest at well-scoped everyday tasks, fixing bugs, and creating polished documents, slides, and spreadsheets". GDPval-AA 1844 vs Opus 1846 (tie on knowledge-work deliverables). No writing benchmark shows it beating Opus 5.5. Launch: "Opus 5.5 remains clearly stronger at complex, open-ended work requiring sustained judgment."
- F4 Benchmarks vs Opus 5.5: Terminal-Bench 4.0 70.6 vs 66.4 (Sonnet wins); FrontierCode 46.2 (Sonnet at max) vs 54.4; CursorBench 55.5 vs 57.8; OSWorld 80.1 vs 81.8; Chartography 61.6 vs 64.4; HLE 64.5 vs 67.7.
- F5 Effort: Sonnet 5.5 API default `high`, levels recalibrated. Doc starting points: `medium` for well-specified agentic/multistep tool use, `high` for harder or longer; `low` for content generation, classification, extraction. At `low` it may skip verification and stop to check in on long agentic tasks. From `medium` up it thinks before every reply. Opus 5.5 default is `medium`. Same label does not mean same thinking across models. (bundled claude-api skill shared/model-migration.md "Migrating to Claude Sonnet 5.5"; whats-new-sonnet-5-5)
- F6 Anthropic guidance: "Tuning effort is often a better lever than switching models" (choosing-a-model). Cost guide: measure the stronger model at lower effort before a multi-model cascade; caches are model-scoped.

## Live surface
- F7 86 SKILL.md, all `claude-opus-5-5`; 6 high, 10 low, rest medium.
- F8 Hardcoded single model: contracts-verify.ts:340 EXPECTED_MODEL, :415 model-mismatch, :447 template-pin-mismatch, slot-worker equality :433-437; check-slot-scratch-run.ts:22; skill-effort-pins.test.ts:31; meta-create-skill scaffolds. Runtime effort-guard reads pins generically (no hardcoded model); no availableModels restriction set.
- F9 Batch: 12 `batch:` workers share 5 pooled slots; every worker must equal every slot's model+effort (contracts-verify.ts:433). Moving one worker forces all workers or a second pool.
- F10 Prior locks, issues/closed/opus-effort-tiers (2026-09-23): destination "All skills on claude-opus-5-5"; W4-A paired side-by-side check before any later change (named exceptions only by operator); X1-A tiered slot pools foreclosed, "a future worker on another tier needs an explicit pool decision"; H-A high list; S-A satellite lows. This intake reopens the destination.
- F11 Eight skills run inline (no `context: fork`): admin-apply-framework-update, admin-factory-update, admin-project-init, admin-project-status, admin-schema-sync, admin-select-blueprint, admin-select-extensions, dev-build-redirects. A model switch inline loses the main session's model-scoped cache and thinking blocks.

## Candidate classes (A)
- C1 Strong: forked script-gated admin/satellite commands (approve, reject, discard, resume, status, help, mark-handoff, publish-cadence, republish, activate-*, create-resume-state), cast-satellite-status-report, dev-index-urls. Low risk, small absolute savings.
- C2 Writing volume: write-content, write-draft-pitch-copy, cast-draft-changelog, write-satellite-content, write-satellite-publish-cadence, write-network-link-plan; plus batch writers write-batch, write-satellite-batch (pool fork). Biggest savings, matches F3.
- C3 Mechanical batch workers: dev-extract-batch, test-meta-tag-batch, test-schema-batch, test-check-batch, test-rendered-satellite-batch (pool fork).
- Keep Opus: H-A high list, design-* (vision-heavy, Opus stronger on charts/vision), dev-build-astro + dev-assemble-batch (long agentic build), judgment audits (test-audit-*), meta-create-*, deploys/domain purchase/decommission (irreversible), inline skills (F11).

## Forks
- Q1 Destination: allow per-skill model pins (two models) or stay single-model and lower effort? Recommend per-skill model via an oracle like effort, because writing volume is where Sonnet's documented strength and the price gap meet.
- Q2 Evidence: does W4-A paired check gate each swap? Recommend yes per class (one representative skill per class), because F2/F3 are not proven vs Opus 5.5 and the lock exists.
- Q3 Batch pool: second Sonnet slot pool vs move all workers vs keep batch on Opus. Recommend second pool only for writers after Q2 passes, since design/dev workers should stay Opus.
- Q4 Skill list and effort per skill (table).
- Q5 Probe: does Claude Code honor `model: claude-sonnet-5-5` in a forked skill? Required operation proof (reuse run-slot-scratch/check-slot-scratch-run).

## Pitfalls
- Equal cache-read price shrinks savings on cache-heavy skills.
- Effort labels are not portable across models; Sonnet `low` skips verification.
- Inline skills switching model lose cache and thinking.
- Sonnet refusal categories include `general_harms` (benign can trigger).

## Addendum after operator corrections (A, written before reading B/C)
- Allowed Sonnet efforts: low, medium, high. Bar: no quality loss vs current Opus 5.5 pin, shown by the W4-A paired check (same inputs, repeated trials, fixed criteria, blind judge for design/copy, time and tokens).
- Design, Sonnet-fit: design-create-design-system (records client-supplied brand facts, invents no aesthetic), design-bootstrap-image-slots (deterministic SVG + manifest), design-create-components and design-shape-extraction-batch (extraction from a chosen mockup), design-create-compositions and design-compose-batch (maps written content to existing components as JSON). All well-scoped, inputs fixed upstream.
- Design, keep Opus: design-create-mockup and design-variant-batch (open-ended aesthetic direction, distinctiveness is the product; launch says Opus "clearly stronger at complex, open-ended work"), test-audit-design-impeccable (visual judgment on screenshots; Opus leads Chartography 64.4 vs 61.6, docs list "vision-heavy workflows" under Opus).
- Batch effect: design-compose-batch and design-shape-extraction-batch fit Sonnet, design-variant-batch does not. So the pool fork cannot be "all workers move" without taking design-variant-batch and dev-assemble-batch along.
