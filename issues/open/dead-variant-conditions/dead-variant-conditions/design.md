# Design: dead-variant-conditions

## Binding decisions, verbatim

From issues/chart/single-source-contracts/forks/dead-variant-conditions.md, `## Taken` (A's pick under full autopilot), final-shape P8 with check correction K7:

Delete the 14 `when: {subroutines: ...}` variants (`write-content` 6, `dev-build-astro` 7, `design-create-design-system` 1) and the 9 `when: {target: ...}` variants in `dev-lens-connector`, and repoint `dev-lens-connector` Startup step 4 at each selected subroutine's own front matter (C, E; D dissents). Both groups are proven unable to match by a mechanism: `subroutines` is rejected by `validate-handoff-schema.ts`; `target` is neither a declared input nor set anywhere, and every `dev-lens-connector` route starts with a subroutine whose own `inputs:` is the receiving manifest (C,E). D checked all 9 `target` variants' required keys against each subroutine's own front matter: none lost. Do not add a deleted variant's keys to a receiving subroutine (B: `unit_id` is a work-item field). When a deletion empties `variants:` or a whole `inputs:` block, remove the empty key (C). The before/after binding record calls `scanLiveProducerConsumerBindings()` and keeps its returned classes and findings for the four skills; the module has no CLI (B, D). No manifest rule on `when` keys (E dissents): the validator has no closed list of handoff fields, so the rule would need a new hand-kept list (2a, 3a).

Reason: signpost 2a (delete dead text that looks like enforcement; subroutine manifests and the work-item contract still enforce) and 6a (each group reproduced dead at head). Foreclosed: deleting only the 14 (D dissent stands); a `when` key rule (E dissent stands); deleting the 2 `when: {mode: codebase}` variants in `test-audit-technical-seo` (C dissent stands; `inputs.mode` is not rejected, so they are not proven dead; recorded only).

Lesson: `learnings/history/2026-09-14-variant-when-dead-after-field-removal.md` stays in `LESSONS.md`; a future field removal can still leave a dead variant.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: deletion with a recorded binding comparison as the guard; no new check.

## Leaf architecture

- Owned: the `inputs.variants` blocks of `.claude/skills/write-content/SKILL.md`, `.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/design-create-design-system/SKILL.md`, `.claude/skills/dev-lens-connector/SKILL.md`, and `dev-lens-connector` Startup step 4.
- Variant matchers that read these blocks: `handoff-resolver.ts` `activeRequiredEntries`, `validate-handoff-schema.ts` `variantConditionMatches`, `validate-producer-consumer-bindings.ts` (each variant is an "undetermined" branch for static proofs). Receiving manifest: `subroutine-registry.ts` `resolveReceivingManifest` (first route entry's inputs, else the skill manifest).
- `dev-build-astro/SKILL.md` is at 498 of 500 lines; this leaf removes lines there. Open leaf `redirect-rebuild-route` edits the same file; file overlap only.
- `dev-lens-connector` `inputs:` holds only an empty `optional:` and `variants:` at head, so the whole block goes (D).
- Committed recordings keep the old front matter and are not re-captured; no recording pins a hash of the four SKILL.md files (D: only `fidelity-gate.md` and `pre-page-gate.md` are pinned, and the `design-create-components` tree pin is already skipped by operator decision).
