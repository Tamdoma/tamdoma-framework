# Brief: hero-role-fields

## What
Hero and label rules follow the approved design, and the framework stops forcing labels:
- A small keyword H1 plus a persuasive display line is available on detail pages (service, location, industry, solution) when the design picks it.
- The writer's hero hook becomes the display line.
- Section eyebrows are no longer forced.
- H1 purity checks the bound H1 value, not prop names.
- The composer carries approved visual literals by the component's real prop names.
- Approved designs stay unchanged unless the operator orders a revision.

It consumes from candidate-binding-check the candidate binding. Approved visual literals and shown hero props are recorded there, and the shared function check reads them.

## Why
#140, #155: role-wide hero rules force eyebrows everywhere, which reads as machine-made. They confuse a small keyword H1 with a subheadline, and they let props stand in for missing writer lines.

## Done-criteria
1. On a detail page whose design picks the small-H1 hero, the built page renders the canonical title as the H1 at small size. The display line is a paragraph styled large, optionally inside hgroup, never an H2.
2. That hero passes real heading semantics, 4.5:1 contrast for the small text, and stays usable at 200% zoom. A component that renders the bound title as anything other than H1 fails.
3. A prop named eyebrow is accepted. H1 purity fails only when the bound H1 value itself is impure.
4. The writer's hero hook becomes the display line, the value proposition the supporting text, and the CTA line the button label when the design shows a button. A missing writer line is a named missing value, never filled from props.
5. Writer prep no longer emits client-gallery or service-area-grid eyebrows. A service-area-grid without an eyebrow passes. The impeccable ban allows the small-H1 hero. An extra label is a design-review finding, never a HALT.
6. Composer output for custom sections carries the eyebrow-label and CTA literals, and template workers receive the approved component and design evidence. Extraction reports a missing or conflicting literal and never invents one. The first markdown link is not automatically the CTA.
7. An approved design without the small-H1 hero builds unchanged.
8. Writer and composer instruction changes are re-recorded as spine stage 2 from one real run through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5), and the hero check stage (8) runs in the composition spine (`bun run hooks:selftest`). (A,B)
