# Variant `when:` conditions go permanently dead when their handoff field is removed

Date: 2026-09-14
Leaf: strip-removed-field

## Case

`write-content/SKILL.md` and `dev-build-astro/SKILL.md` carry `inputs.variants[].when: {subroutines: [...]}` conditions. The leaf removed the `inputs.subroutines` declaration and made the handoff validator reject the key, so those conditions can never activate again.

## Evidence

- `variantConditionMatches` / `isManifestVariantActive` (`validate-handoff-schema.ts:684`, `:703`) resolve `inputs[key]` then `handoff[key]`; `subroutines` is neither a valid input nor a top-level handoff field after the leaf.
- The conditions were already dead before removal: `expected.includes(resolved)` compares an array against a scalar and never matched. Removal made the deadness permanent and the manifest self-inconsistent (a `when:` key naming an undeclared input).
- Re-keying `when:` to `route` does not restore semantics: `route` is a scalar route name, not a subroutine target list, so `when: {route: ["units/service-page"]}` cannot express per-subroutine matching.

## Learning

When a leaf removes a handoff field, grep `variants[].when` for the key, not just `inputs` declarations and prose. Dead `when:` blocks either need deletion or a chart follow-up naming the lost conditional-requirement semantics — the replacement field may not be expressible in the variant matcher at all.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/973
