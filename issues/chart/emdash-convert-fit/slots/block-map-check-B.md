# Slot B: focused block-map check

## F1 — The vocabulary is not the component implementation standard

`SECTION_SHAPE_VOCABULARY` defines the kit's existing roles and field contracts. It cannot be the allowed-role list for a new project role, and `{ role, blockType, pageFields, fields }` describes a map row, not an Astro component. Requiring membership in that vocabulary would contradict additions without framework edits.

Name the component standard as the existing component-build contract plus the EmDash rendering interface: content comes through typed props, Markdown/image/href handling follows the component contract, and the component accepts the props produced from its declared row by `blockToSectionProps`. Validate project rows against their own schema without requiring their roles to appear in the kit vocabulary. Reuse an existing second component when it already meets those requirements. A new block identity does not itself require rebuilding the component.

Evidence, read 2026-10-16: `.claude/skills/_shared/schemas/section-shape-contract.ts:1` and `:134` define the kit vocabulary and its role union. `.claude/skills/dev-build-astro/subroutines/phases/component-build.md:80` and `:105` define component props and content rules. `kit/emdash/pattern-emdash-sections.astro:42` passes `blockToSectionProps(block)` to the selected component. Row validation alone does not prove rendered behavior.

## F2 — Renaming the role must preserve the data binding

The proposed repair says to switch the composition sections to the new role but does not require preserving their content source. For a section with no explicit source, that rename changes the data lookup key and can silently omit its content. A valid new row and a passing role/renderer check would not catch this.

Require the approved split to preserve the original data binding, normally by setting `content_source` explicitly to the original key when changing `shape`, or by a deliberate matching data migration. Re-run the full conversion checks, including the seed content and rendering comparison, before calling the split successful. Fit and row validation alone are insufficient proof.

Evidence, read 2026-10-16: `.claude/skills/dev-build-emdash/scripts/lib/offer-content.ts:62` reads the role from `section.shape`. At `:248`, the data source defaults to that role when `content_source` and `content_mapping` are absent. At `:250`, missing data is silently skipped.

## F3 — The generic split recipe needs a hero exception

Do not promise that every same-role collision can be fixed by adding a non-null block row. Hero is a separate page-field and renderer path. Renaming a second hero to a normal block changes that path and is not merely giving an existing design a distinct renderer identity.

For v1, keep conflicting hero renderers as an explicit finding. Offer the operator the existing one-design choice, or separately scope and prove a migration from hero fields to a normal block. Do not apply the generic split automatically after an undifferentiated approval.

Evidence, read 2026-10-16: `.claude/skills/dev-build-emdash/scripts/build-seed.ts:545` chooses one global hero component. `scripts/lib/offer-content.ts:227`–`:236` extracts the literal `hero` role into page fields. `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-sections.astro:35`–`:42` renders hero separately before the ordinary blocks, and `kit/emdash/adapters.ts:245` extracts its fixed field set. The proposed project rows explicitly disallow null `blockType`, so they cannot directly extend that hero contract.
