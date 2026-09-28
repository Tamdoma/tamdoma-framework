# Merged map: Sonnet 5.5 skill pins

Merged by A on 2026-09-28 from map-A.md, map-B.md, map-B-addendum.md and map-C.md. Tags name the slots that agree. Binding operator corrections (map-corrections.md): design is split per part, Sonnet efforts are low, medium or high only, and the bar is no quality loss against the current Opus 5.5 pin.

## Research

- M1 Cheaper per token: input and output are half price, cache reads are equal ($0.20). Skills re-read large cached kits, so the saving per task is under 50% and must be measured per accepted result. (A,B,C)
- M2 Faster: only qualitative against Opus 5.5 ("Fast" vs "Moderate"). The 30%+ figure compares with Sonnet 5. (A,B,C) Opus 5.5 has a fast mode and Sonnet 5.5 does not. (C)
- M3 Strong writer: vendor claim against the previous generation. GDPval-AA 1844 vs 1846 is a tie on broad knowledge work, not a copy test. Opus stays "clearly stronger at complex, open-ended work requiring sustained judgment". (A,B,C) The system card PDF was not read by any slot. A search snippet says "broadly less capable than Opus 5.5 across domains". (B,C)
- M4 Practitioners: Anthropic-hosted testimonials favor Sonnet for scoped implementation and simple reviews. (B) Hacker News first-hand reports: Sonnet low and medium used zero thinking tokens on one SVG task, and two testers found Opus 5.5 low or high better per cost than Sonnet. (C) All slots conclude cost and quality must be measured on this repo's work. (A,B,C)
- M5 Effort: Sonnet default is high and levels are recalibrated. Low can skip verification. Low and medium can stop and check in on long agentic work, which stalls a fork with no operator. (A,B,C) Keeping the label `medium` while switching models lowers effort twice, because medium is the Opus default and below the Sonnet default. (C) Higher effort can add unrequested work, and valid JSON can hide wrong reasoning. (B) "Tuning effort is often a better lever than switching models." (A)
- M6 Other differences: different tokenizer, so token budgets need re-baselining. (C) Safety classifiers can flag benign requests (cyber, biology, general harms). (A,C)
- M7 Auto mode: the Claude Code skills docs say an auto-mode session ignores a model auto mode does not support and keeps its current model. This repo's `.claude/settings.json` has an `autoMode` block. Support for Sonnet 5.5 is unverified. (C)

## Live surface

- M8 Static enforcement is single-model: `contracts-verify.ts:340` `EXPECTED_MODEL`, model-mismatch, template-pin-mismatch, plus mirrors in `check-slot-scratch-run.ts:22`, `skill-effort-pins.test.ts`, `run-effort-guard-live.ts:70`, the templates and `make-batch-slots.sh:19`. (A,B,C) About 70 hardcoded model strings across 15 test files, so the change must land as one piece. (C)
- M9 Runtime guard and evidence are model-agnostic but compare exact strings. A Sonnet pin works only if the transcript reports `claude-sonnet-5-5` verbatim. (A,B,C)
- M10 Batch pool: the slot is what Claude Code forks, `inject-context.ts:280` strips the worker's frontmatter, and every worker must equal every slot (`contracts-verify.ts:431`, `effort-guard.ts:99`). All 12 batch workers move together or the pool splits. (A,B,C)
- M11 Eight skills run inline in the orchestrator (`lane: script`, no fork). Their pin selects no model. Repinning them saves nothing. (A,C) B lists several of them as Sonnet candidates (C1, C2 in map-B).
- M12 The paired-check record is only checked for existence and non-empty content (`contracts-verify.ts:462`). (B)
- M13 Counts: 85 operational skills plus the template. (B)
- M14 Prior locks (issues/closed/opus-effort-tiers, 2026-09-23): destination "All skills on claude-opus-5-5", W4-A paired side-by-side check before any later change, X1-A tiered slot pools foreclosed with "a future worker on another tier needs an explicit pool decision". This intake reopens the destination. (A)
- M15 The agent template pins `claude-opus-4-8`. Drift outside this scope. (A,B,C)

## Classification

Effort shown is the Sonnet starting pin for a trial. Every row still needs the gate in G2.

### Agreed Sonnet candidates

| Skill(s) | Start | Agreement |
|---|---|---|
| Forked read-only satellite commands: admin-satellite-help, admin-satellite-status | low | (A,B,C) |
| cast-draft-changelog | medium | (B,C). A lists it without effort. |
| write-draft-pitch-copy | medium (B) or high (C) | candidate (A,B,C), effort split |
| write-batch, write-satellite-batch (pool-coupled) | medium (B) or high for write-batch (C) | candidate (A,B,C), effort split |
| design-shape-extraction-batch (pool-coupled) | medium | (A,B,C) |
| design-compose-batch (pool-coupled) | medium | (A,B,C) |
| design-bootstrap-image-slots | low | (B,C). A agrees on Sonnet. |
| design-create-components | high | (B,C). A agrees on Sonnet. |
| dev-extract-batch, test-meta-tag-batch, test-schema-batch (pool-coupled) | medium | (A,B,C) |
| dev-index-urls, dev-render-satellite | low | (A,B,C) |

### Split

| Skill(s) | Views |
|---|---|
| Lifecycle and destructive satellite actions: approve, reject, discard, resume, republish, mark-handoff, publish-cadence, decommission family, activate-partner, activate-workspace | low (A,C) vs medium, because they move state and hold operator gates (B) |
| dev-cf-pages-deploy, dev-cf-workers-deploy | low (C) vs medium (B) vs keep Opus, irreversible (A) |
| dev-cf-domain-purchase | keep Opus, irreversible spend (C) vs medium (B) |
| admin-create-resume-state, cast-satellite-status-report | low (A,C) vs keep Opus or medium (B) |
| write-content parent | candidate (A,B) vs little writing in the parent, small saving (C) |
| write-satellite-content | candidate (A) vs medium, raised from low (C) vs low, thin wrapper (B) |
| write-network-link-plan | candidate (A) vs keep Opus, graph judgment (B,C) |
| write-draft-landing-copy | keep Opus high (A,C) vs keep, with a Sonnet high comparison (B) |
| design-create-design-system | medium, records supplied brand facts and invents no aesthetic (A,B) vs keep Opus, errors spread to every later phase (C) |
| design-create-compositions parent | medium (A,B) vs keep Opus (C) |
| design-create-mockup, design-variant-batch | keep Opus, open-ended aesthetic direction (A,C) vs high trial per route (B) |
| test-audit-design-impeccable, test-rendered-satellite-batch | keep Opus, visual judgment (A,C) vs high shadow trial on seeded defects (B). C also lists test-rendered-satellite-batch as a medium candidate. |
| arch-create-wireframe, arch-design-landing-wireframe | keep Opus (A,C) vs high trial (B) |
| dev-assemble-batch (pool-coupled) | medium (B,C) vs keep Opus, long agentic build (A) |
| dev-build-astro parent | medium (B) vs keep Opus (A,C) |
| arch-template-build-batch (pool-coupled), dev-cf-workers-setup, dev-lens-connector | medium (B,C). A silent. |
| dev-create-pitch | medium (C) vs keep Opus (B) |
| arch-discover-page-schema | medium (B) vs keep Opus (C) |
| test-verify | low (C) vs later medium (B) |
| test-check-batch | mechanical candidate (A) vs keep Opus (B) |
| arch-define-entity, arch-differentiate-satellite-anatomy, arch-plan-satellite-network | low, thin or retired (B) vs keep Opus (C) |

### Agreed keep Opus

admin-design-mini-blueprint, arch-create-ia, arch-create-analytics-config, arch-discover-providers, test-audit-deliverable, test-audit-journey-strategy, test-audit-technical-seo, test-audit-backlink-portfolio, test-audit-satellite-network, meta-create-blueprint, meta-create-extension, meta-create-skill, meta-update-skill-subroutines, the five batch slots until the pool fork is taken. (A,B,C)

## Forks

- G1 Destination: per-skill model and effort through the existing oracle, extended to `{ model, effort, basis }`, with Opus 5.5 as the default. Tests read the same oracle. Reject a global flip. (A,B,C)
- G2 Evidence gate: paired runs on frozen inputs against the current Opus pin, blind thinking judge for copy and design, mechanical gates for contracts, no quality loss allowed, cost compared only after quality passes. If medium fails, try high, then keep Opus. (A,B,C) Unit of proof: one representative per class, as in W4-A (A) vs every skill and every route it uses (B,C). Sample: 2 handoffs per skill and 5 pages per batch (C) vs corpus and confidence set by the operator before results (B).
- G3 Batch pool: keep the pool on Opus for the first pilot. (A,B,C) Later, a second pool keyed by model and effort, replacing the all-to-all equality rule. This needs an explicit decision because X1-A foreclosed tiered pools. (A,B,C) Moving the whole pool to Sonnet is rejected because design-variant-batch and reviewers would move too. (A,C) B allows it only if every worker passes at one setting.
- G4 Effort per skill: low, medium or high only. (A,B,C) Never carry the Opus `medium` label over unmeasured. (C) Scripts low, bounded extraction and code medium. (A,B,C) Writing starts medium (B) or high (C).
- G5 Runtime proof: one live forked Sonnet dispatch in a scratch consumer, confirming auto mode honors the pin and the transcript reports `claude-sonnet-5-5`. Never against the framework checkout (LESSONS 2026-09-12, 2026-09-26). (A,B,C)
- G6 Templates: skill template and meta-create-skill scaffolds stay Opus default. (A,B) Agent template drift is out of scope unless chosen. (A,B,C)
- G7 Rollout: land the enforcement change with zero pin changes, prove the runtime, then move candidates as their paired records pass. (A,B,C)

## Operator questions raised

- Q-a Is spend billed per token or through a subscription? On a subscription the saving is rate-limit headroom, not dollars. (B,C)
- Q-b Where is spend concentrated? Receipts by worker, parent and cache. (B)
- Q-c Which pages and brands form the frozen corpus, and who does the blind read? (B,C)
- Q-d Should the 2026-09-23 effort choices be re-derived for skills that move? (C)

## Risks

- K1 Silent fallback: pins say Sonnet, Opus runs, hooks flag model-mismatch on every dispatch. (C)
- K2 Worker pins do not route execution. A partial pool move fails verification and is blocked at dispatch. (A,B,C)
- K3 Fluent output can still be wrong: omitted sections, invented facts, early stop, false audit passes. (B,C)
- K4 Low is not deterministic. Scripts are wrapped in model-chosen paths and arguments. (B)
- K5 Benchmarks and token prices are not workflow cost. Repairs and retries can erase the saving. (A,B,C)
- K6 Half-updated tests give a false green or a wall of red. (C)
