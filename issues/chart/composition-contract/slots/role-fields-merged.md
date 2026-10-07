# role-fields: merged A + B

Sources: slots/role-fields-A.md, slots/role-fields-B.md. HEAD 09f8b8047, 2026-10-06. A and B both recommend 1a 2a 3a.

## Q1 · Where "required" comes from (A,B)
- 1a recommended: required = what the approved page's selected component actually shows. The composer reads the approved mockup or component evidence plus the component implementation and Props, and records expected inputs and their sources in the candidate binding (shape-acceptance Taken). Learned from the approved source before output exists, so a dropped value cannot erase its own requirement (B). An optional Prop shown in the approved design is required on that page. A link needs label and target. A form CTA needs its submit label and action binding, never a fake href (B, WHATWG button). Props types alone are not enough, because optional props hide when empty (B, emdash fixture comp-hero.astro:5-21).
- Removed together: role-wide eyebrow/subheadline in section-shape-contract.ts:123-131, cta ctaText/ctaHref as role-wide, §G page-type table (kit/contracts.md:336-346), finalize coverage.md Step 4.1 (:66-80), the role-field reader (section-contract.js:134-142), emdash block-map required rows (generate-emdash-block-map.ts:137-148, block-map.json:363-375). Hero found by role and consumer ID, not key spelling.
- L06's purpose (no silently dropped shown content) is kept by the page-specific check (A,B).
- 1b: keep §G with exceptions per variant. Two sets of facts to keep aligned.

## Q2 · Who produces each value (A,B)
- 2a recommended: writer supplies heading (H1), supporting copy and any CTA it authors. Composer carries approved visual literals (eyebrow when the design has one, CTA label and target) into props by the component's real prop names. Custom pages: Step 6b enrichment (page-composition.md:116-141) gains eyebrow and CTA. Templates: workers receive the approved component/design evidence (today mockup_path is always null, template-composition.md:56). Shared family literals (button label, target) may be family props. Varying copy (subtitles) stays bound to each writer unit, because composition props override parsed content on every page (content-extraction.md:202-211) (B).
- Extraction writes the entry from resolved bindings and reports missing or conflicting values instead of inventing them. First markdown link is never automatically the CTA (extract-template-family.ts:359-365).
- Subheadline: A said a tagline never fills it. B: a prop named tagline is fine if it really renders the approved supporting copy (pattern-page-data.template.json:8). Merged: judge source and rendered purpose, not the name. Unrelated tagline text never fills a missing supporting-copy slot (A,B).
- 2b: extraction reads the approved design directly and derives literals. Reruns can reinterpret, and gaps surface late.
- A's site-level primary action option dropped as a separate option: covered by shared family literals under 2a.

## Q3 · #155 targeted route (A,B)
- 3a recommended: new scoped fork in workflow-point-repairs. Split the targeted route's two jobs (SKILL.md:88-90, apply-change.md:7-11, missing-slots.md:5-26). Keep the union validator (validate-handoff-schema.ts:1197-1215). No return of handoff-level subroutine selection (:1256-1263).
- 3b: a separate leaf in this chart. Couples unrelated work.

## Done-criteria (pending, A,B)
Approved hero without eyebrow passes with none. Approved hero whose eyebrow is dropped fails. Hero under a nonstandard consumer ID is found. Real form CTA without a link passes with submit label and action. Link CTA with lost label or target fails. Template family heroes get approved CTA props without a hand-made targeted run. Sample-page subtitle never copied to all family pages.

## Rebuttal applied (slots/role-fields-rebuttal-B.md)
- F1: readers change, not vanish. The blanket hero/CTA policy and key-based hero lookup are replaced by the page-specific contract. Unrelated checks stay: other roles' payloads (stats), unreadable data, approved hero presence (coverage.md:75-78). CTA rows in kit/emdash/block-map.json:221-229 change too.
- F2: a literal already built into the approved component (static submit label) stays there as the binding source and is checked in the render. No new prop is demanded just to show it in data (page-composition.md:141).
- F3: A's site-level action option dropped because it adds a new business input and a default-fill policy, not because family literals cover it.
- F4: 3b cost is only chart scope. It creates no execution dependency. 3a still recommended.
