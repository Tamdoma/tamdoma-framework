# Position

Codex supports the planning brief's core direction: fix the analytics CSP contract at the existing `security.csp_hints` producer, make `frame_src` a first-class directive when GTM is enabled, and reconcile the downstream prose so it points back to the generated hints instead of re-encoding an independent provider map. The host framework already treats `output/security-hints` as the analytics phase's CSP producer and the website blueprint already says the build should use `analytics-config.yaml security.csp_hints` for CSP headers, so the lowest-complexity source of truth is the existing generator rather than a new shared map artifact. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`; `.claude/workspaces/website/blueprints/local-business-website.md`

The planning brief is also right that `frame_src` should not stay as a manual side note. The live GTM component includes a noscript iframe and already documents `frame-src` as a requirement, while the analytics config schema and template currently expose only `script_src`, `connect_src`, and `img_src`; leaving the iframe outside the emitted contract would preserve the same class of manual CSP drift this issue is trying to remove. `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`

For verification, Codex recommends a blocking/high-severity technical SEO audit check as the primary enforcement lane, not an `analytics/apply-config` build halt. The build analytics subroutine currently reports the domains to whitelist but does not own the final CSP transport, while the technical SEO security audit already has codebase and live-site modes that locate security headers and CSP-bearing surfaces. That makes the audit the first place with both pieces of evidence: enabled analytics providers and the actual emitted CSP. `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`; `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`

One planning caveat should stay explicit: the exact third-party origin matrix must be evidence-backed during implementation, either from provider documentation already fetched by the analytics skill's docs lane or from reproducible browser/network captures. The repo grounding proves the current framework surfaces disagree and under-model the contract; it does not, by itself, prove that every proposed external origin remains current forever. `.claude/skills/arch-create-analytics-config/SKILL.md`; `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`

# Recommended Direction

Choose Fork A1, Fork B1, and a C1-first verification path.

Fork A1 fits the framework best because `security-hints.md` is already the producer of `security.csp_hints`, the schema/template already serialize that object into `analytics-config.yaml`, and the blueprint already names that object as the input for CSP headers. Adding a separate shared map now would create a second indirection before the current generator contract is even correct. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`; `.claude/workspaces/website/blueprints/local-business-website.md`

Fork B1 is necessary for the "complete and single-sourced" outcome. Add `frame_src` to the generator output, schema, template, and config examples so the GTM noscript iframe requirement is emitted with the same status as script, image, and connect origins. `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`

Fork C should be resolved as C1 with blocking semantics in the audit phase: extend `security-audit.md` so codebase/live-site auditing can compare enabled providers from `analytics-config.yaml` against the located CSP and raise a High finding when required origins or directives are missing. Only add a build-time halt if implementation finds a concrete CSP artifact path available during `analytics/apply-config`; otherwise the hard halt would be checking a file that the build subroutine does not actually own. `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`; `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`

The derived docs should become examples with an explicit pointer to the authoritative `security.csp_hints` contract. `csp-security-guide.md` can show a representative "relaxed third-party services" CSP, and the GTM component comment can explain the categories it needs, but neither should remain a silent standalone provider-origin table. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`

# Risks

- The provider-origin set is externally owned and can change. Implementation should record the evidence used for each Google Tag, GA4, and Clarity origin so future reviewers can distinguish a framework bug from a provider change.
- Adding `frame_src` widens the analytics-config contract. The implementation must update the generator, schema, template, examples, and any config-reference prose together or it will create a partially supported key.
- A wildcard such as `*.clarity.ms` may be correct but broader than a named-host allowlist. The plan should require explicit evidence for that scope before it lands.
- A hard build halt is risky if the final CSP is authored after analytics application or in a transport-specific file. A fake build gate that cannot see the final header would look safer while still letting broken deploys through.
- The existing CSP guide includes non-analytics entries such as fonts and Tamdoma first-party integrations. Reconciliation must not accidentally narrow those unrelated allowances while fixing analytics.

# Simpler Alternative

The smaller patch would update only `security-hints.md`, `csp-security-guide.md`, and the GTM comment with the missing origins while leaving `frame_src` as a manual note and skipping the audit check. Codex does not recommend that route because it fixes today's visible omissions but leaves the noscript frame and future drift outside the machine-emitted contract.

# Checklist

- [ ] Keep `security-hints.md` as the authoritative source of the analytics provider-to-directive map.
- [ ] Add provider origins by directive in the generator, including script, connect, image/beacon, and GTM noscript frame needs.
- [ ] Add `frame_src` to `security.csp_hints` in the schema, template, examples, and generator output.
- [ ] Reconcile `csp-security-guide.md` and `gtm.md` as derived examples that point back to `security.csp_hints`.
- [ ] Extend `security-audit.md` to compare enabled analytics providers against the actual CSP and emit a High finding for missing required origins or directives.
- [ ] Treat build-time enforcement as optional until implementation proves the build path can reliably locate the final CSP artifact.
- [ ] Preserve existing non-analytics CSP allowances for Lens, Cloudflare Pages/Workers, fonts, and other documented first-party or site dependencies.
- [ ] Verify the final origin matrix against provider evidence or reproducible network traces before implementation marks the map complete.

## Rebuttal Addendum

Claude's independent position agrees with the core shape Codex recommended: keep the existing analytics `security-hints.md` generator as the source of truth, add `frame_src` as a real `security.csp_hints` key, demote the CSP guide and GTM comment to derived examples, and put the completeness check in the existing technical SEO audit surface before inventing a new build-time owner. That convergence is well grounded in the repo: the analytics skill registers `output/security-hints` as the CSP hint producer, the template and schema currently serialize only `script_src`, `connect_src`, and `img_src`, the GTM component actually renders a noscript iframe, and the audit surface is the existing place that looks for CSP headers in codebase mode. `.claude/skills/arch-create-analytics-config/SKILL.md`; `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`

The main point I would sharpen against Claude is Fork C. Claude leaves a possible operator call open if the operator insists on a literal build/deploy failure, but the planning brief already records the grounded compromise as "fails the build/deploy (or raises a High-severity audit finding, per Fork C)." Because `apply-config.md` prints CSP hints but does not own the final CSP artifact, asking the operator to choose C2 before implementation proves a concrete artifact path would reopen a decision the codebase evidence mostly settles. The synthesized plan should choose C1 as the required gate and word any deploy failure as "make this audit required in the deployment/review lane," not as an `apply-config` halt unless a real CSP file is available at that point. `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`; `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`

The second caution is evidence. Claude states that `*.clarity.ms` is provider-appropriate; Codex agrees it may be the right final shape, but the implementation plan should not bless the wildcard solely from repo inference. The repo proves current Clarity handling is under-mapped because `contracts.md` and `security-hints.md` include only `https://www.clarity.ms` for script/connect and no image or wildcard coverage; the final wildcard/named-host decision should be backed by provider docs or reproducible network traces during implementation. `.claude/skills/arch-create-analytics-config/kit/contracts.md`; `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`

One wording detail in Claude's checklist also needs care: "no divergent hardcoded copy remains" is correct as an intent, but the CSP guide and GTM comment may still contain illustrative directive examples after reconciliation. The safer synthesis is that no *authoritative* hardcoded provider-origin table remains outside `security.csp_hints`; any retained prose example must explicitly say it is derived and point back to the generated hints. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`

With those adjustments, Codex would treat the planning disagreement as mostly resolved: A1, B1, and C1 should be the synthesized path, with implementation required to verify the external provider-origin matrix before locking exact Google/Clarity hosts.

## Addendum Log

- 2026-07-01 - Codex independent planning position written from `planning/plan.md` and grounded codebase surfaces; peer consultant file not read.
- 2026-07-01 - Codex rebuttal addendum written against Claude's independent planning position; Claude rebuttal addendum not read.
