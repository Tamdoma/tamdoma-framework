# Consent and operator inputs

## Question
Q1: Collect consent/Clarity decisions at an intake checkpoint and pass them as inputs (Step 0 merges over derived goals), or let the analytics skill ask questions itself?

### Carries
- Standing lens (operator 2026-10-06, issues/chart/composition-contract/forks/shape-acceptance.md Taken 3a): scripts check function only, the agent judges form, a form problem is a finding not a HALT, removing a form gate keeps the function it protected.

## Findings
- A: intake phase precedent deployment-intake; B C15-Q1 recommends checkpoint-bound inputs.
- Round 18 exchange (2026-10-06): A view slots/consent-inputs-A.md, B blind round slots/consent-inputs-B.md, merged slots/consent-inputs-merged.md (B rebuttal F1-F3 applied), rebuttal slots/consent-inputs-rebuttal-B.md. A,B recommend 1a privacy-context record at info-gathering, 2a Clarity choice there. Q3 held: A recommends 3b retire goals input, B recommends 3a keep it as recorded whole-array replacement.

## Taken
Operator 2026-10-06: Round 18 "1a - keep in mind, this is for all website workspace web development blueprints | 2a - keep in mind, this is for all website workspace web development blueprints | 3b".

Reason (operator): one saved answer serves analytics and legal pages on every website build blueprint, and goals have one source.

- Scope: all website workspace build blueprints: local-business-website.md (:15-18,124-128,932), national-brand-website.md (:14-16,934-944), ecommerce-website.md (:14-16,122-126). technical-seo-fix.md has no analytics or info-gathering and is untouched. advertising-landing-page.md (landing-pages workspace, :18-21,94-98) also dispatches arch-create-analytics-config, so it is wired the same way: the skill no longer prompts, so a caller without the record would stop on missing input.
- Privacy record (1a): info-gathering collects one confirmed privacy-context record at `<business_data_path>/legal/privacy-context.yaml`, referencing existing business/audience files: operating and targeted territories, any legal-page jurisdiction, confirmed consent scope for the site, source and confirmation. Governing law for terms is a separate field. Explicit global/unknown keeps deny-first `regions: []` (contracts.md:387-392). Analytics reads it as a declared phase input. Writer prep injects it into legal unit specs (legal-page.md:87-96,131-137, extract-unit-specs.md:593).
- Clarity (2a): the same record holds the client's explicit Clarity on/off choice. No default from credentials. Resolved before consent is computed (analyze-requirements.md:235-243 vs SKILL.md:294-305). GTM incompatibility check and consent-lifecycle checks kept.
- The skill never prompts: analyze-requirements.md Step 0c (:128-160) and clarity-decision.md Step 2 (:46-68) removed. A missing answer is a named missing input returned to the orchestrator. The `[us]` inference (:213-225) is removed. The record is the only authority for regions and Clarity. A conflicting handoff value is reported before generation, and an intentional change amends the record.
- Goals (3b): on the plan path, goals always derive from conversion.md. `inputs.goals` is retired (contracts.md:30, SKILL.md:111-113, load-handoff.md:113), a deliberate contract change. A supplied goals input stops with a named error pointing to conversion.md. Supplied requirements fields overlay recognized fields only, with explicit false and empty arrays kept (`OR true` at :299-300 fixed). One typed requirements shape at the boundary (SKILL.md:108-110, contracts.md:26, load-handoff.md:99-103,162-166). inputs-derived.json always written. Targeted edits and approved-plan consumption do not regenerate goals.

Foreclosed: in-skill asking; per-project privacy artifact (1b); pre-analytics checkpoint (2b); goal override input (3a).
