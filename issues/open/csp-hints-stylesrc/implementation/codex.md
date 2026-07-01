# Position

The implementation phase is correctly in `I-draft`, but the current implementation brief is still a scaffold: most execution sections say "Pending planning synthesis and approval" even though the planning brief now contains the approved decision. The next implementation-planning synthesis must rewrite `implementation/plan.md` into an execution-grade contract before this issue reaches `I-ready`; no implementer should execute directly from the current scaffold. `issues/open/csp-hints-stylesrc/implementation/plan.md`; `issues/open/csp-hints-stylesrc/planning/plan.md`

The actual code/docs delta remains small and well-bounded. The live primary checkout still has the pre-style contract shape: `security.csp_hints` models only `script_src`, `connect_src`, and `img_src` in the generator, template, schema, and contract doc, while the sibling `analytics-csp-allowlist` is ahead in lifecycle but not reflected in these primary-checkout surfaces. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`; `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`; `issues/open/analytics-csp-allowlist/state.yaml`

Codex's position: synthesize an implementation plan that first refreshes the implementation brief from the planning decision, then executes the `style_src` delta against whichever `csp_hints` shape is live in the implementation root at execution time. If the sibling's `frame_src` work has landed, add `style_src` beside it; if it has not, add only `style_src` and avoid changing sibling-owned directive semantics. `issues/open/csp-hints-stylesrc/planning/plan.md`; `issues/open/analytics-csp-allowlist/implementation/plan.md`

# Recommended Direction

Rewrite the implementation brief around five execution units.

1. Brief refresh and coordination check. Replace the scaffolded implementation brief with the approved planning decision, then re-check the sibling's actual merged state in the implementation root before editing shared `csp_hints` blocks. The sibling issue is lifecycle `C-ready`, but the primary checkout files read this turn still do not include its `frame_src`/gate changes, so implementation must not assume those edits are present until it inspects the execution root. `issues/open/csp-hints-stylesrc/implementation/plan.md`; `issues/open/analytics-csp-allowlist/state.yaml`; `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`

2. Generator and contract plumbing. Add `style_src` to the analytics CSP hint shape end to end: initialize it with `self`, push `https://www.googletagmanager.com` only for GTM containers, emit it in the output block, add the Domain Reference row, and add the matching template placeholder, schema definition/example entry, and contract entry. Do not adjust `script_src`, `connect_src`, `img_src`, or `frame_src` semantics in this issue. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`; `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

3. Derived copies only where analytics style guidance lives. Update the relaxed third-party-services CSP example so `style-src` includes `https://www.googletagmanager.com`, and update the GTM component CSP comment with the same stylesheet-origin note. Preserve existing inline-style/font allowances and avoid touching generic CSP examples. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/dev-build-astro/subroutines/phases/font-setup.md`

4. GA4/Clarity stylesheet investigation. Use a docs/source-grounded investigation as the implementation evidence bar, because this issue is a framework contract change rather than a concrete app-debug session. The current GA4 direct subroutine names only script/connect/img CSP needs, and the Clarity contract names only `script_src` and `connect_src`; absent positive evidence of an external stylesheet, record "nothing to add" and add no GA4/Clarity style origins. `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

5. Conditional audit-gate reuse. The current primary-checkout security-audit surface checks security headers and CSP presence only; it has no provider-origin completeness gate to extend. If the sibling's gate is present in the execution root, add `style_src` to that existing gate; if it is absent, record the dependency in the implementation brief and do not create a parallel gate here. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`; `issues/open/analytics-csp-allowlist/implementation/plan.md`

# Risks

- High: executing from the current implementation scaffold would lose the planning synthesis details. The fix is to make implementation synthesis rewrite `implementation/plan.md` before `I-ready`. `issues/open/csp-hints-stylesrc/implementation/plan.md`
- High: editing shared `csp_hints` blocks without re-checking the sibling's actual merged files can either drop `frame_src` or duplicate conflict resolution work. The fix is to inspect the execution root and treat `style_src` as an additive sibling beside whatever final `csp_hints` keys exist there. `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`
- Medium: expanding this issue into sibling-owned directive corrections would violate the operator's minimal-delta constraint. The implementation should leave non-style directive semantics unchanged. `issues/open/csp-hints-stylesrc/planning/plan.md`
- Medium: a new standalone audit gate would create a second verification owner. Gate work should be reuse-only and conditional on the sibling's completeness gate. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`
- Low: adding `style_src` without updating derived guidance would keep the exact drift class this issue is meant to close. The derived-copy update should stay narrow but mandatory. `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`

# Simpler Alternative

A smaller implementation would add `style_src` to the generator/template/schema/contracts and stop there. That is not sufficient for this issue because the planning decision explicitly includes the derived-copy reconciliation, the documented GA4/Clarity stylesheet finding, and conditional reuse of the sibling audit gate if present. The correct minimum is still compact, but it is not generator-only. `issues/open/csp-hints-stylesrc/planning/plan.md`

# Checklist

- [ ] Rewrite `implementation/plan.md` from the approved planning decision before execution readiness; remove scaffold-only "Pending planning synthesis and approval" language from execution sections.
- [ ] Re-check the implementation root for the sibling's actual `frame_src` and audit-gate state before editing shared `csp_hints` blocks.
- [ ] Add `style_src: [self]` to the generator init block.
- [ ] Add `https://www.googletagmanager.com` to `style_src` only when `container.type == "gtm"`.
- [ ] Emit `style_src` in the generator output block and include its output count.
- [ ] Add the GTM `style_src` Domain Reference row and validation item.
- [ ] Add `style_src` to `analytics-config.yaml.j2` under `security.csp_hints`.
- [ ] Add `style_src` to the schema definition and example block.
- [ ] Add `style_src` to the contract doc's CSP Hints section.
- [ ] Update only the relaxed third-party-services CSP example in `csp-security-guide.md`.
- [ ] Update only the GTM component CSP comment in `gtm.md`.
- [ ] Record the GA4/Clarity stylesheet investigation finding using the GA4 subroutine and Clarity contract as baseline evidence; add no origins unless positive stylesheet evidence appears.
- [ ] If the sibling completeness gate is present, extend it to compare `style_src`; otherwise record the dependency and do not create a parallel gate.
- [ ] Verify no unfilled `{style_src_yaml}` placeholder remains.
- [ ] Verify existing non-style directive semantics and existing font/inline style allowances are unchanged.
- [ ] Run the listed hook checks for whatever file classes are touched during implementation.

## Rebuttal Addendum

Claude's independent implementation position is strongest where it corrects the surface inventory. The extra echo surfaces are real: `apply-config.md` contains a sample `security.csp_hints` block, `quickref.md` carries a CSP-hints quick reference, and `SKILL.md` advertises the security-hints output shape while currently under-listing even the existing `img_src` key. The implementation synthesis should include those as sibling-coordinated consistency echoes so `style_src` is not shipped as a half-advertised key. `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`; `.claude/skills/arch-create-analytics-config/kit/quickref.md`; `.claude/skills/arch-create-analytics-config/SKILL.md`

I also accept Claude's correction on `contracts.md`, with one constraint. The current primary checkout has only a Clarity-scoped `### CSP Hints` section; it does not have a base GTM CSP-hints table where a GTM `style_src` row naturally belongs. The implementation plan should not invent a new base contract section just to satisfy a planning checklist bullet. Instead, it should inspect the execution root: if the sibling's now-`D-merge` work has reshaped `contracts.md` into a complete `csp_hints` contract, add `style_src` beside the live keys; if the section is still Clarity-only, leave the base GTM `style_src` out of `contracts.md` and document that this surface has no base GTM slot. `.claude/skills/arch-create-analytics-config/kit/contracts.md`; `issues/open/analytics-csp-allowlist/state.yaml`

Where I push back is Claude's "load-bearing" label for the build-side guidance copies. The runtime contract fix depends on the generator, template, and schema being able to produce and validate `security.csp_hints.style_src`; the CSP guide and GTM component comment are required consistency and consumer-guidance updates, but they are not runtime consumers that make the generator work. The synthesis should still require them, because the approved planning decision explicitly wants the derived copies reconciled, but it should not let that label expand the issue into broader build-skill behavior. `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`; `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/dev-build-astro/libraries/csp-security-guide.md`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`

The sibling state has moved since the first implementation position: `analytics-csp-allowlist` is now `D-merge`, while the primary checkout files I inspected in this pass still show the pre-sibling three-key `csp_hints` shape. That makes Claude's sibling-first execution check more important, not less. The implementation plan should direct implementers to re-derive the sibling state and inspect the actual execution root immediately before editing; then add `style_src` beside whatever key set is live (`script_src`/`connect_src`/`img_src` only, or those plus `frame_src`). It should not hard-block this issue on the sibling merge, and it should not recreate sibling-owned provider-origin corrections here. `issues/open/analytics-csp-allowlist/state.yaml`; `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md`

On the audit gate, Claude and I converge: the current `security-audit.md` in this checkout checks security headers/CSP presence only and has no provider-origin completeness gate to extend. The synthesized implementation plan should therefore keep the conditional branch: if the sibling completeness gate is present in the execution root, extend that existing oracle-driven check to include `style_src`; if it is absent, record the dependency and do not create a parallel gate in this issue. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md`

The merged implementation direction should preserve Claude's useful additions without losing the operator-locked minimum: add only the `style_src` class and the GTM stylesheet origin, update key-set echoes to match the live `csp_hints` shape, avoid a new `contracts.md` section unless the sibling has created the contract home for it, keep GA4/Clarity as an evidence-backed finding with no origins added absent proof, and make verification conditional on the file classes actually touched. `issues/open/csp-hints-stylesrc/planning/plan.md`

## Addendum Log

- 2026-07-01 - Placeholder file created during seed import.
- 2026-07-01 - Codex independent implementation position written from the implementation scaffold, approved planning synthesis, and live grounding surfaces.
- 2026-07-01 - Codex implementation rebuttal written against Claude's independent implementation position; accepted the extra echo-surface correction, narrowed the `contracts.md` treatment, and refreshed sibling state to `D-merge`.
