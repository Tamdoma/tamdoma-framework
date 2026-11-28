# Worker R4 — image validation must survive thin suppression in check mode (round 2)

## Task
Repair review finding F8: extract-template-family.ts reuses `thinValid` — which is unconditionally true in check mode — as evidence that a thin form is actually rendered, and so strips `variant: "image"` from the image fold for ANY thin-eligible section in check mode, silently dropping IMAGE_ALT_MISSING. Image validation must stay independent of the no-map collection exemption.

## Files you own (edit only these)
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`

## Do not touch
Everything else. Test fixtures already exist and must not be edited.

## Read first
1. `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` lines ~655-740 — both call sites (single-composition path ~line 668-715; the template-family path mirrors it).
2. `.claude/skills/dev-build-astro/scripts/lib/page-data/images.ts` — `foldSectionImages`: a bare `variant: "image"` section synthesizes an implicit `{slot: 'image'}`; in check mode alt presence still validates (IMAGE_ALT_MISSING fires when no alt can be found).
3. The regression fixture `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/fail-check-image-bare-variant/` — check mode, bare variant image hero, expects IMAGE_ALT_MISSING. Currently RED because suppression hides it.

## The defect
```ts
thinValid = ctx.check === true || thinForm === 'comp-section-note' || thinForm === section.component
```
`thinValid` correctly gates the collection-blank exemption (design: check mode judges no collection props). But the round-1 repair also used it here:
```ts
const foldInput = thinValid && count <= 1 ? { ...section, variant: undefined } : section;
```
In check mode `thinValid` is true for EVERY section, so every thin-eligible section's bare image variant is suppressed — even when the component declares no thin_form and no thin form is ever rendered. The recorded real-world shape: a service hero with `variant: "image"` and zero collection items passes check mode with no alt validation at all.

## The repair
Introduce a separate `thinDeclared` boolean: true exactly when the thin-resolution key declares `thin_form` (`thinForm === 'comp-section-note' || thinForm === section.component`), NOT including the check-mode blanket. The implicit-image suppression keys on `thinDeclared` instead of `thinValid`. `thinValid` keeps its role in the collection-blank exemption unchanged. Apply in both call sites (single-composition and template-family). The semantic: suppression exists because a member rendering thin shows no image slot; that is only true when the component actually declares and renders a thin form.

## Expected outcomes (verify all)
1. `bun run .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts --filter fail-check-image-bare-variant` → exit 0 (IMAGE_ALT_MISSING now fires in check mode).
2. `--filter pass-template-thin-variant-declared` → exit 0 (declared thin member with one item: suppression still applies, still clean).
3. `--filter fail-template-thin-variant-undeclared` → still exit 0 as a fixture run (it must still fail extraction with its expected SECTION_FIELD_EMPTY). NOTE: after the fix the undeclared member's bare variant is no longer suppressed, so IMAGE_ALT_MISSING noise may accompany it — that is acceptable and expected; verify the expected finding is still present.
4. `--filter pass-check-clean` and `--filter fail-check-mode` → unchanged, still pass as fixture runs.
5. Full suite `bun run .claude/skills/dev-build-astro/scripts/test-all-extract-template-family.ts` → green.
6. `bun run hooks:typecheck` → clean.

## Judgment calls
Document any you make. One anticipated: if pass-template-thin-variant-declared regresses because the bare variant alt requirement fires in WRITE mode, examine whether write mode can even validate alt for implicit slots (read foldOne carefully) before changing anything — do not edit fixtures; report the conflict instead.

## Report
Write `$LEAF/implementation/report-r4.md` (the REAL leaf path): the repair, evidence for each verification, judgment calls, deviations.
