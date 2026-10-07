# Design: privacy-context-record

## Binding decisions, verbatim

### Standing lens, from composition-contract chart fork shape-acceptance Taken (3a)

Operator 2026-10-06: Round 13 "... I want the content to be as dynamic as possible ... I'm good with having price lists, photo galleries, feature rows, etc. ... the later phases do not reject this, But rather build around that? | 1a? | 2a | 3a | ... maybe we can simplify the whole thing and still make it work somehow ... see if we can actually remove some some deterministic machinery that makes these things stop and not go on.", Round 13b "1a | 2a | 3a |".

Reason (operator): content should be as varied as it needs to be, and current models no longer need rigid guardrails built for weaker ones.

- Standing rule (3a, lens for every remaining fork in all charts, each fork still asked): scripts check function (inputs exist and parse, nothing written is dropped, data fits the component Props, nothing the approved design shows is blank, links/assets/paths resolve, safety and legal rules, collisions). The agent judges form (structure choice, block choice, mapping, position, surfaces). A form problem is a finding the owning agent fixes or asks about, never a HALT. Removing a form gate never removes the function it protected.

### From analytics-setup chart fork consent-inputs (Consent and operator inputs), Taken

Operator 2026-10-06: Round 18 "1a - keep in mind, this is for all website workspace web development blueprints | 2a - keep in mind, this is for all website workspace web development blueprints | 3b".

Reason (operator): one saved answer serves analytics and legal pages on every website build blueprint, and goals have one source.

- Scope: all website workspace build blueprints: local-business-website.md (:15-18,124-128,932), national-brand-website.md (:14-16,934-944), ecommerce-website.md (:14-16,122-126). technical-seo-fix.md has no analytics or info-gathering and is untouched. advertising-landing-page.md (landing-pages workspace, :18-21,94-98) also dispatches arch-create-analytics-config, so it is wired the same way: the skill no longer prompts, so a caller without the record would stop on missing input.
- Privacy record (1a): info-gathering collects one confirmed privacy-context record at `<business_data_path>/legal/privacy-context.yaml`, referencing existing business/audience files: operating and targeted territories, any legal-page jurisdiction, confirmed consent scope for the site, source and confirmation. Governing law for terms is a separate field. Explicit global/unknown keeps deny-first `regions: []` (contracts.md:387-392). Analytics reads it as a declared phase input. Writer prep injects it into legal unit specs (legal-page.md:87-96,131-137, extract-unit-specs.md:593).
- Clarity (2a): the same record holds the client's explicit Clarity on/off choice. No default from credentials. Resolved before consent is computed (analyze-requirements.md:235-243 vs SKILL.md:294-305). GTM incompatibility check and consent-lifecycle checks kept.
- The skill never prompts: analyze-requirements.md Step 0c (:128-160) and clarity-decision.md Step 2 (:46-68) removed. A missing answer is a named missing input returned to the orchestrator. The `[us]` inference (:213-225) is removed. The record is the only authority for regions and Clarity. A conflicting handoff value is reported before generation, and an intentional change amends the record.
- Goals (3b): on the plan path, goals always derive from conversion.md. `inputs.goals` is retired (contracts.md:30, SKILL.md:111-113, load-handoff.md:113), a deliberate contract change. A supplied goals input stops with a named error pointing to conversion.md. Supplied requirements fields overlay recognized fields only, with explicit false and empty arrays kept (`OR true` at :299-300 fixed). One typed requirements shape at the boundary (SKILL.md:108-110, contracts.md:26, load-handoff.md:99-103,162-166). inputs-derived.json always written. Targeted edits and approved-plan consumption do not regenerate goals.

Foreclosed: in-skill asking; per-project privacy artifact (1b); pre-analytics checkpoint (2b); goal override input (3a).

### From the operator's 2026-10-06 handoff answer

Operator 2026-10-06 verbatim: "O1a O2a O3a O4a, ok G1-G4 | a1 - no testing on GTM, we'll test it live later | A2 - they are | none of that for now, just do the lifecycle."

- O3a: Context7 runs anonymous. No CONTEXT7_API_KEY input.
- A1: the pre-handoff GTM proof was declined, so issue cta-click-tracking (#149: cta-click-coverage, gtm-managed-reconcile) is held until the live GTM test. This issue carries #148 and #150 only.

### Scope of these decisions in this leaf
- All of consent-inputs Taken is in this leaf.
- technical-seo-fix.md is untouched (no analytics or info-gathering).
- Excluded: click-targets Taken (held issue cta-click-tracking, #149) and docs-identity Taken (lookup-tools-webfetch, docs-source-identity).

## Standing design

Installed path: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- No auth, secrets or outside calls. No GTM or GA4 API is called.
- Criteria are proven at the skill's input boundary (load-handoff and analyze-requirements) on fixture handoffs and records, and at the blueprint contract boundary for the four blueprints.
- Explicit false and empty-array overlays fix a bug (`OR true` at SKILL.md:299-300). It shows a failing case before and a passing case after.
- The retired goals input and removed prompts are deliberate contract changes. Fixtures expecting them are deleted with their reason.
- Info-gathering is a manual user phase. Filling the record for a real client is an operator step during that phase, not a human prerequisite of this leaf.

## Leaf architecture
Owned surfaces:
- Blueprints: local-business-website.md (:15-18,124-128,932), national-brand-website.md (:14-16,934-944), ecommerce-website.md (:14-16,122-126), advertising-landing-page.md (:18-21,94-98). Info-gathering output and the analytics phase's declared input.
- `arch-create-analytics-config`: SKILL.md (:108-113,294-305,299-300), subroutines/prep/analyze-requirements.md (Step 0c :128-160, :213-225, :235-243), subroutines/decisions/clarity-decision.md (Step 2 :46-68), load-handoff.md (:99-103,113,162-166), kit contracts.md (:26,30,387-392).
- `write-content`: legal-page.md (:87-96,131-137), extract-unit-specs.md:593.

Interfaces:
- `privacy-context.yaml`: `{ territories: { operating, targeted }, legal_jurisdiction?, consent_scope: { regions: string[] }, governing_law, clarity: on | off, source, confirmed_by, confirmed_at }`, with references to the existing business and audience files.
- Requirements input: one typed shape at the boundary, with only recognized fields.

Exclusions: click triggers, GTM reconcile, docs lookup, legal page wording beyond the injected record.

Dependencies: none.
