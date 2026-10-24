# Design: satellite-verify-body-h1

## Binding decisions, verbatim

Shared opening map, settled (A,B), `issues/chart/satellite-frozen-content-repair/INTAKE.md` section "Agent findings":
- "#368: `write-satellite-content/scripts/verify-network.ts` (`:421`, repair-kind map `:99`) should call the shared `findBodyH1s` (`.claude/shared/satellite-markdown/body-h1.ts:23`) and map `body_h1` to the existing paragraph repair. The renderer halt text is at `site-dist.ts:848-858` and the assembly check at `assemble-page.ts:334-335`. (A,B)"

Fork `issues/chart/satellite-frozen-content-repair/forks/split.md` Taken (A's pick under autopilot): three standalone issues, one leaf each, no `blocked-by`, debate no. This leaf owns #368 only. Reason: no leaf consumes another's output. Foreclosed: merging the three fixes, an epic with ordered children, and a combined release check.

Door decision at handoff (A): the `BODY_H1_PRESENT` halt text in `dev-render-satellite/scripts/site-dist.ts` is not changed. It ships inside the frozen renderer bundle (frozen versions are never edited), and once content-verify flags body h1s the route it names ("Repair those bodies through write-satellite-content") is true. Foreclosed: editing the halt text, which would only reach a future frozen version.

Excluded binding decisions: the pre-deploy dilutor opener belongs to `satellite-predeploy-dilutor-swap` (#362); the photo-gate `keep` guard belongs to `satellite-photo-keep-guard` (#369). The repaired bodies change, so on networks with inline photos `keep` will refuse those pages once #369 lands; that is #369's behavior, not this leaf's.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no live, outside or model call is under test. Each criterion is proven by `write-satellite-content`'s own `bun:test` tests over hand-built finalized-network fixtures in temporary roots, run through the real `verify-network.ts` entry. Criterion 1 is a bug fix: its test is red on the base and green after. Criterion 2 is the consequential negative case, set here at charting. No machinery is built or extended, and no test keeps a hand-copied list of item codes.

## Leaf architecture

Owned surfaces: `.claude/skills/write-satellite-content/scripts/verify-network.ts` (`checkPage` and `ITEM_KIND`), and the verify phase doc `subroutines/phases/verify.md` only if it lists the checked findings. Tests in `.claude/skills/write-satellite-content/test/verify-network.test.ts`.

- Detector: import `findBodyH1s` from the shared module, which `assemble-page.ts` already imports; call it on the page body without frontmatter, the same input assembly checks. No second detector.
- State change: verify now emits a `paragraphs` repair for pages it used to pass. Consumers: gate-repairs `emit` (route `content-verify`), which fails closed on an unmapped code, so the `ITEM_KIND` entry is required; and the paragraph repair worker, which already resolves `body_h1` per `repair-paragraphs.md`. Open for the plan: confirm the repair brief built for a `paragraphs` unit carries the item so the worker sees it.

Exclusions: `site-dist.ts` and every frozen renderer bundle; `assemble-page.ts` (already refuses a body h1); the `write-review-copy` satellite lane.
