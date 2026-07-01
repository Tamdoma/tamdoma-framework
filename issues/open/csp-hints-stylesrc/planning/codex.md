# Position

Codex agrees with the planning brief's minimal-delta framing: add `style_src` as a first-class analytics CSP-hint directive, populate it with `https://www.googletagmanager.com` for GTM containers, and plumb that one key through the existing generator, template, schema, and contract surfaces. The current generator initializes and emits only `script_src`, `connect_src`, and `img_src`, so the blocked GTM debug badge stylesheet has no sanctioned output channel today. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`

This should stay separate from the sibling `analytics-csp-allowlist` work. That sibling owns the existing directive-placement corrections and the new `frame_src` key, while this issue owns only the stylesheet hint class and GTM stylesheet origin. The overlap is real because both issues touch the same `security.csp_hints` blocks in the generator, template, schema, contracts, derived CSP guide, GTM component comment, and technical-SEO audit surface. `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

The safest planning decision is therefore not to broaden this issue; it is to make sequencing explicit. Implement `analytics-csp-allowlist` first when possible, then layer `style_src` onto the same contract shape after the sibling's `frame_src` plumbing exists. If both issues must move concurrently, treat the shared `csp_hints` blocks and Domain Reference as coordinated merge surfaces, not independent edits.

# Recommended Direction

Use the existing `security.csp_hints` contract as the single source of truth. Add `style_src` beside the existing directive arrays instead of creating a second analytics-origin map or a debug-only override. The template already serializes the CSP hint object under `security.csp_hints`, and the schema already declares the allowed directive arrays there, so `style_src` belongs in that same object. `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`

In the generator, initialize `style_src` with `self`, push `https://www.googletagmanager.com` only when `container.type == "gtm"`, include the new count and YAML emission in Step 7, add the output table row, and document the GTM badge stylesheet purpose in the Domain Reference. This mirrors the generator's existing directive-array pattern without changing sibling-owned `script_src`, `connect_src`, `img_src`, or `frame_src` behavior. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`

In the derived build guidance, add the GTM origin to the relaxed `style-src` example and to the GTM component CSP comment, while preserving the current font and inline-style allowances. The build guide already carries a relaxed `style-src` example with `'unsafe-inline'` and `https://fonts.googleapis.com`, and the GTM component comment already enumerates CSP requirements for script, connect, img, and frame directives. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`

Keep the GA4 and Clarity stylesheet work as an investigation requirement, not a speculative allowlist expansion. The live GA4 direct component records script, connect, and image CSP requirements but no external stylesheet requirement, and the Clarity contract currently documents only `script_src` and `connect_src`. `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

For verification, extend the sibling's CSP completeness audit only if that gate has landed. The current technical-SEO security audit checks for security headers and CSP presence but does not yet contain a provider-origin completeness gate, so this issue should not create a parallel audit mechanism. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`

# Risks

The main risk is merge churn, not conceptual complexity. The sibling issue is already at `I-draft` and plans to add `frame_src` through the same `security.csp_hints` surfaces; this issue adds `style_src` in those same blocks. `issues/open/analytics-csp-allowlist/state.yaml`; `issues/open/analytics-csp-allowlist/planning/plan.md`

The second risk is accidentally broadening the issue into a general CSP cleanup. The plan should keep `style_src` strictly scoped to GTM's stylesheet origin and leave provider measurement origins, Clarity image/connect corrections, and `frame_src` ownership with the sibling. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`

The third risk is documenting a base `style-src` fix without acknowledging `style-src-elem`. The framework's current CSP examples use base directives, and the relaxed example has no `style-src-elem`, so adding the GTM origin to base `style-src` fits the present contract. If a later project emits `style-src-elem`, that separate directive would need its own policy decision. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`

# Simpler Alternative

The simplest acceptable alternative is a documentation-only note telling builders to add `https://www.googletagmanager.com` to `style-src` when using GTM Preview. I do not recommend it because the generator's output contract would still be unable to express the stylesheet origin, which preserves the exact drift class the issue is trying to remove. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`

A debug-only or manual QA-only allowance is also weaker than the brief's selected path. The operator already locked production `style_src` as the outcome, and the origin is a single bounded Google Tag Manager host, so a first-class hint is clearer than hiding the rule in one-off testing instructions.

# Checklist

- [ ] Keep scope locked to `style_src` plus `https://www.googletagmanager.com` for GTM containers.
- [ ] Add `style_src` to the generator initialization, GTM step, Step 7 output, output table, Domain Reference, and validation checklist. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`
- [ ] Add `style_src` to the analytics config template under `security.csp_hints`. `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`
- [ ] Add `style_src` to the analytics config schema and example block. `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`
- [ ] Add `style_src` to the analytics config CSP Hints contract. `.claude/skills/arch-create-analytics-config/kit/contracts.md`
- [ ] Reconcile only the relaxed third-party `style-src` example and the GTM component CSP comment. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`
- [ ] Record the GA4/Clarity external-stylesheet investigation result and add no origin unless evidence proves one is needed. `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`
- [ ] Extend the sibling completeness gate to include `style_src` only if the sibling gate exists when this issue is implemented. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`
- [ ] Sequence after, or explicitly merge-coordinate with, `analytics-csp-allowlist` because both issues edit the same CSP hint blocks. `issues/open/analytics-csp-allowlist/planning/plan.md`
- [ ] Verify GTM builds emit the GTM origin under `style_src`, non-GTM builds keep `style_src` at `self`, and existing non-style directives remain unchanged.

## Rebuttal Addendum

Codex mostly agrees with Claude's independent position. Claude correctly identifies the root cause as a missing directive class rather than a missing origin in an existing class, and that matches the live generator: `security-hints.md` initializes and emits `script_src`, `connect_src`, and `img_src` only. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`

The main point to preserve for synthesis is that "do not build an audit gate" should mean "do not build a parallel gate in this issue," not "drop audit coverage if the sibling gate exists." The current technical-SEO security audit only checks security headers and CSP presence, so there is no provider-origin completeness gate to extend today. If `analytics-csp-allowlist` lands such a gate before this issue is implemented, `style_src` should be added to that same gate as the brief says; if not, this issue should record the dependency and avoid creating a second mechanism. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`

Claude's sequencing recommendation is also right, but it should stay a coordination rule rather than a license to implement sibling-owned work. If the sibling lands first, this issue should layer `style_src` onto the sibling's final `csp_hints` shape. If both move at the same time, the merge coordination should cover the shared generator/template/schema/contracts blocks while still leaving `script_src`, `connect_src`, `img_src`, and `frame_src` decisions outside this issue. `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

I would not adopt Claude's simpler alternative as the synthesized plan. Treating GA4/Clarity as a one-line "no stylesheet found" note is only acceptable after an evidence-backed check, because the operator locked the investigation as required. The repo evidence makes "nothing to add" likely, since the GA4 direct component lists script/connect/img requirements and the Clarity contract lists only script/connect hints, but the plan should still require a documented finding rather than pre-deciding the result. `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

Finally, Claude's `style-src` versus `style-src-elem` caveat is worth keeping as implementation awareness only. The framework guidance currently models base `style-src` examples, including the relaxed third-party example with fonts and inline style allowances, so adding the GTM stylesheet origin to base `style_src` fits the existing contract. This issue should not add a new `style_src_elem` key. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`

### Deeper Response To Claude's Rebuttal

Claude's rebuttal mostly narrows rather than reopens the disagreement, and I agree with the adjustment on sequencing. The correct synthesis wording is "prefer sibling-first when available, coordinate the shared `csp_hints` blocks either way, and do not hard-gate this issue on the sibling." The live sibling state has advanced to `I-ready`, so sibling-first is now more practical than it was when the planning brief recorded `I-draft`; synthesis should refresh that fact without converting it into a blocker. `issues/open/analytics-csp-allowlist/state.yaml`; `issues/open/analytics-csp-allowlist/planning/plan.md`

Claude is also right to carry the Clarity contract anchor into the GA4/Clarity investigation. The contract currently tells Clarity-enabled builds to add only `script_src` and `connect_src`, with no stylesheet directive, so it is useful baseline evidence for a likely "nothing to add" finding. That evidence should not replace the required investigation, though; it should be the starting point for documenting why no Clarity stylesheet origin is added unless implementation finds a positive stylesheet load. `.claude/skills/arch-create-analytics-config/kit/contracts.md`

On the simpler-alternative comparison, I accept Claude's correction that a doc-only note is not the meaningful floor for synthesis because the operator has already locked a production generator fix. My doc-only alternative was useful only as a rejected contrast: it shows why leaving the generator unable to express `style_src` would preserve the drift class. The actual synthesis floor should compare the recommended plan against Claude's reduced-scope variant, then reject that reduced variant because the operator locked both the documented GA4/Clarity investigation and conditional gate extension. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`; `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`

The current audit surface still has no provider-origin completeness gate; it checks security headers and CSP presence only. That means this issue should not create a fresh gate in isolation, but if the sibling implementation lands the planned gate before this issue executes, `style_src` belongs in that same gate. This remains the smallest DRY-compatible reading of both consultant positions. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`

Net: Claude's rebuttal removes the only real sequencing friction, strengthens the Clarity evidence trail, and leaves no new planning fork for the user. Synthesis should proceed with a merged position: minimal `style_src` + GTM origin, required evidence-backed GA4/Clarity finding, conditional reuse of the sibling audit gate, and coordination over shared contract blocks.

## Addendum Log

- 2026-07-01 - Placeholder file created during seed import.
- 2026-07-01 - Codex independent planning position written from `planning/plan.md` and live grounding surfaces; peer consultant file intentionally not read.
- 2026-07-01 - Codex rebuttal addendum written against Claude's independent planning position only.
- 2026-07-01 - Codex deeper rebuttal response written against Claude's planning rebuttal addendum at the operator's explicit request.
