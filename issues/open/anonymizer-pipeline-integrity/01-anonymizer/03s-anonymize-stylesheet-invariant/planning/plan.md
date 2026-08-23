# Planning Brief

Series: `issues/open/anonymizer-pipeline-integrity/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-anonymizer`
Issue root: `issues/open/anonymizer-pipeline-integrity/01-anonymizer/03s-anonymize-stylesheet-invariant/`

## User Intent Snapshot

- Requested change: Post-verification hard-requires an external stylesheet link, halting fully CSS-inlined pages
- Outcome sought: A page whose CSS is legitimately delivered fully inline passes post-anonymization verification, while any `<link rel="stylesheet">` pointing at a missing local path still halts the run with a detail naming the reference.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: Planning must settle the check's exact invariant (universal resolvability of referenced local stylesheets vs today's at-least-one-resolves existence test), the styleless-page reporting shape, and what the skill doc states about supported delivery modes.

## Observed Symptom

inline-CSS delivery mode halts the whole network run with no active stylesheet link

## Expected Behavior

check fails only when a referenced local stylesheet is unresolvable

## Scope Of The Leaf

`verify-post-anonymization.ts` `stylesheets_resolvable` check plus `dev-anonymize-dom` `SKILL.md` documentation:

- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — `stylesheetsResolvable` (per-page link collection, `localStylesheetPath` local/remote classification, the failure predicate and its two details), `verifyPostAnonymization`'s `checks.stylesheets_resolvable` wiring and halt context.
- `.claude/skills/dev-anonymize-dom/SKILL.md` — document the post-anonymization checks' contracts, including which CSS delivery modes verification supports.
- `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts` — existing coverage of the current check that the new invariant must update.
- Sibling boundaries: no parser-selection or root-preservation work (leaf 01), no carrier-reservation work (leaf 02), no change to build-phase inlining behavior, no change to the other post-anonymization checks.

## Deliverables

- Redefined `stylesheets_resolvable` in `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`: fail exactly when some local `<link rel="stylesheet">` href does not resolve beneath dist, with a failure detail naming the unresolvable href; zero external references passes.
- Styleless-page handling per the decided contract: a page with no resolvable external stylesheet and no applied inline `<style>` is reported distinctly from the fully-inlined case.
- Inline-only fixture and broken-link fixture in `.claude/skills/dev-anonymize-dom/test/` locking both directions of the invariant.
- `SKILL.md` documentation of the post-anonymization checks and supported CSS delivery modes.

## Recommended Direction

treat applied inline style as a first-class satisfier and pass the zero-external-links case

## Detailed Checklist

- Ground first:
  - [ ] `scripts/verify-post-anonymization.ts:stylesheetsResolvable` — current predicate passes a page when ANY local candidate resolves, so a dangling link beside a resolving one passes today; the redefined check must fail that page. Confirm the two current failure details and their consumers.
  - [ ] `scripts/verify-post-anonymization.ts:localStylesheetPath` — remote-vs-local classification (protocol/`//` skip, query/hash strip, dist containment); the new invariant keeps remote links out of scope.
  - [ ] `test/post-anonymization-validation.test.ts` — every assertion touching `stylesheets_resolvable`.
  - [ ] Build-layer inlining surfaces (framework build config inline modes) — enumerate the delivery modes the doc must state as supported; document-only, no build change.
- Invariant redefinition:
  - [ ] Fail iff at least one local stylesheet href fails `isFile` beneath dist; report each page's first (or all) unresolvable hrefs in the failure detail.
  - [ ] Pass the zero-external-references page; detect applied inline `<style>` for the distinct styleless-page report.
  - [ ] Keep `stylesheets_resolvable` as the check key so report schemas and consumers stay stable.
- Verification:
  - [ ] Inline-only fixture (all CSS in `<style>`, zero links) passes verification. Verify: `bun test .claude/skills/dev-anonymize-dom/test/` green.
  - [ ] Broken-link fixture (sole `<link rel="stylesheet">` at a missing local path) still halts, detail names the href.
  - [ ] Mixed fixture (one resolving link plus one dangling link) halts under the new invariant.
  - [ ] Resolvable-single-link page still passes; genuinely styleless page reported distinctly.
  - [ ] Preservation: remaining checks (`generator_fingerprints_absent`, `astro_references_absent`, `primitive_classes_absent`, `html_structure_intact`, artifact schema checks) unchanged and green in existing suites.

## Acceptance Criteria

- inline-only fixture passes verification while a broken-link fixture still halts
- A page whose only `<link rel="stylesheet">` resolves beneath dist still passes.
- A dangling local stylesheet reference fails with a detail naming the unresolvable reference, including when other links resolve.
- A genuinely styleless page (no resolvable external stylesheet, no applied inline `<style>`) is reported distinctly from the fully-inlined case.
- The check no longer emits `no active stylesheet link` for a page carrying applied inline CSS.

## Constraints And Exclusions

- no removal of the resolvability check for genuinely referenced stylesheets
- Do not change build-phase inlining behavior or any other anonymizer transform.
- Do not couple this to the audit render-transport issue beyond noting the shared originating run.

## Grounding Anchors

- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` - `stylesheetsResolvable`, `localStylesheetPath`, `verifyPostAnonymization` check wiring and halt contexts.
- `.claude/skills/dev-anonymize-dom/SKILL.md` - names the `validation/post-anonymization` capability but enumerates no check contracts.
- `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts` - existing check coverage.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The live predicate is weaker than the seed's framing in one direction and stronger in the other: it hard-fails the zero-link page (the seed's reported defect) but also passes a page with a dangling link as long as any other local link resolves — the redefined universal-resolvability invariant both relaxes the false failure and tightens a currently undetected true failure. Planning must treat the tightening as an intended behavior change, not a regression.
- `SKILL.md` lists the post-anonymization validation capability but states no check contracts; the constraint that an external stylesheet link must exist lives only in code, so no doc reconciles the build layer's supported inlining modes with the verifier's current requirement.

## Addendum Log

- 2026-08-23 materialized from series `anonymizer-pipeline-integrity` (batch 1 of the 2026-08-23 consolidation proposal); seed `issues/open/anonymize-stylesheet-invariant.md` is this leaf's mandatory planning input. Zero-question grill: brief resolves scope, triggers, acceptance, non-goals, and risk posture; fail-closed defaults recorded — inspector_2 judge, merge_hold no, smallest-safe-change on, decline-new-stores on, park-on-doubt on.
