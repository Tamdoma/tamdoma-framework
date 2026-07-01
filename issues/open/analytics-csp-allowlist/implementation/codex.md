# Position

Codex's implementation position is to keep this as a narrow contract repair across the existing analytics, Astro-build, and technical-SEO audit surfaces. Do not add a new shared map file yet: the framework already has an authoritative artifact lane, because `arch-create-analytics-config` produces `analytics-config.yaml` and its `output/security-hints` subroutine emits `security.csp_hints` before that file is written (`.claude/skills/arch-create-analytics-config/SKILL.md`, `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`). The implementation should make that existing lane complete, then make every other surface explicitly derived from it.

The audit gate should not duplicate the provider-to-origin matrix. It should compare the final located CSP against the directive-level `security.csp_hints` already present in `analytics-config.yaml`, because the local-business blueprint already treats those hints as the CSP-header source for Astro builds (`.claude/workspaces/website/blueprints/local-business-website.md`). That keeps the gate blocking without creating a second authoritative table outside the generator.

The current `implementation/plan.md` is still a scaffold, so the next synthesis needs to rewrite it before execution. It should translate the approved planning decision into a sequence that first records the provider-origin evidence, then updates the map/plumbing/docs, then updates the audit, then verifies the surfaces agree.

# Recommended Direction

1. Start with an evidence note in the implementation plan: exact Google Tag / GA4 / Clarity origins must be backed by provider docs or a reproducible network trace before they are encoded. The structural decision is settled, but the final origin list should not rely on memory.

2. Update `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md` as the single source of truth. Add `frame_src`, complete GTM/GA4/Clarity directive placement, update the output block, update the domain reference, and preserve the existing Lens / Pages / Workers first-party entries exactly (`.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`).

3. Plumb `frame_src` through the existing contract surfaces, not through a new abstraction: `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`, `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`, `.claude/skills/arch-create-analytics-config/kit/contracts.md`, and the config example inside `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`. These files already describe or serialize `security.csp_hints`, so this is schema/template alignment rather than new architecture.

4. Reconcile the two derived CSP copies. The `dev-build-astro` CSP guide should keep only an illustrative example labelled as derived from `security.csp_hints`; the GTM component comment should name the generated hints as authoritative and avoid becoming a full provider-origin table (`.claude/skills/dev-build-astro/libraries/csp-security-guide.md`, `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`).

5. Implement the C1 gate in `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md` as a codebase-mode check that uses the provided analytics config path, parses `security.csp_hints`, locates the emitted CSP through the existing codebase-mode CSP surfaces, and emits a required High-severity finding when any hinted origin is missing from its directive. Existing security-audit codebase mode already checks server config, middleware/headers code, and meta CSP locations, so this extends the current audit lane instead of inventing a build-time owner (`.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`).

# Risks

- **High - accidental second source of truth.** If `security-audit.md` hardcodes a provider-origin table, the fix recreates the drift class it is meant to remove. The audit should consume `security.csp_hints`, not redefine the same map.
- **High - unverified Clarity wildcard.** Planning correctly treats `*.clarity.ms` as a candidate. Implementation should include it only after provider evidence or trace evidence supports the final spelling.
- **Medium - partial `frame_src` plumbing.** Adding `frame_src` in the generator but missing the schema, template, contracts, or apply-config example would make the new directive easy to drop downstream.
- **Medium - doc example overreach.** The derived guide/comment should help operators, but should not become an authoritative provider matrix in prose.
- **Low - audit false positives from CSP syntax parsing.** The audit check needs directive-aware parsing so it does not confuse `default-src`, `script-src`, `img-src`, `connect-src`, and `frame-src` inheritance.

# Simpler Alternative

The smallest patch is to update only `security-hints.md`, the schema/template/contract files, and the two doc copies, leaving the audit as a manual review checklist. That is not enough for the approved acceptance criteria because the user explicitly wants a required gate that catches future omissions before deploy/review approval.

# Checklist

- [ ] Record the evidence source for the final Google Tag, GA4, and Clarity origin matrix before encoding it.
- [ ] Update `security-hints.md` initialization, provider steps, output block, output field table, domain reference, and validation checklist.
- [ ] Add `frame_src` to the analytics-config template, schema, contract documentation, and apply-config config example.
- [ ] Preserve Lens, `*.pages.dev`, and `*.workers.dev` entries exactly while changing analytics provider entries.
- [ ] Mark the CSP guide's relaxed example as derived from generated `security.csp_hints`.
- [ ] Reword the GTM component comment so it points to generated hints as authoritative and keeps only component-local iframe/inline-script context.
- [ ] Extend `security-audit.md` codebase mode to compare final CSP directives against `analytics-config.yaml security.csp_hints`.
- [ ] Make missing hinted origins a required High-severity finding.
- [ ] Verify no authoritative provider-origin table remains outside `security-hints.md` / emitted `security.csp_hints`.
- [ ] Run text checks for `frame_src`, `googletagmanager`, `google-analytics`, `clarity`, and "derived" across the touched surfaces.
- [ ] Run the repo's listed verification for touched markdown/schema surfaces; at minimum use targeted `rg` checks and any available framework verification command named by the implementation synthesis.

## Rebuttal Addendum

Claude's implementation position is directionally right and strengthens the execution plan in three places I would carry into synthesis.

First, I agree with Claude's central audit constraint: the technical-SEO gate must use `security.csp_hints` as the oracle and compare the emitted CSP against it, not re-derive provider origins from `analytics.ga4.enabled` or `analytics.clarity.enabled` inside the audit. That is the only way C1 stays a verification gate instead of becoming another provider-origin table (`.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`, `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`).

Second, Claude's template-placeholder point is a real implementation hazard. The analytics template currently serializes `script_src`, `connect_src`, and `img_src` with separate placeholders, so `frame_src` has to land as a key plus a corresponding `{frame_src_yaml}` emission path in the same unit of work; adding the schema key alone would leave the deliverable shape half-wired (`.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`, `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`).

Third, Claude is right to scope doc reconciliation tightly. The CSP guide has generic strict and platform examples as well as the analytics-derived "Relaxed for Third-Party Services" block; implementation should fix and label only the analytics-derived block, while preserving unrelated fonts, Lens, Workers, Pages, and `data:` allowances (`.claude/skills/dev-build-astro/libraries/csp-security-guide.md`).

My main adjustment is to narrow Claude's "no `analytics-config.yaml` found" audit finding. The local-business blueprint already passes an `analytics_config_path` into development and SEO validation, and its validation criteria require `analytics-config.yaml` to exist when analytics is in scope (`.claude/workspaces/website/blueprints/local-business-website.md`). The gate should therefore treat a missing config as a blocking finding only when the audit is given or expects an analytics config for an analytics-enabled build. It should not create a new High finding for unrelated no-analytics audits with no oracle, because that would exceed the approved issue and make C1 noisy outside the provider-CSP contract.

I also agree with Claude's Clarity caution, with one sharper synthesis instruction: choose exactly one Clarity host form after provider documentation or reproducible network evidence, then use that same form everywhere. The current schema example already hints at `https://c.clarity.ms`, while planning discussed `*.clarity.ms`; shipping both forms as independent prose would recreate the divergence this issue is removing (`.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`).

So my synthesis preference is: adopt Claude's dependency order and template/doc-scoping refinements, keep the audit oracle strictly `security.csp_hints`, and constrain missing-config handling to analytics-scoped audits where `analytics_config_path` is part of the handoff contract.

## Addendum Log

- 2026-07-01 - Codex independent implementation position written from the approved planning brief and live codebase grounding.
- 2026-07-01 - Codex implementation rebuttal written against Claude's independent implementation position.
