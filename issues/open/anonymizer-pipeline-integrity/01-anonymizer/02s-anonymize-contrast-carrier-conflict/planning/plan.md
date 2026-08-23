# Planning Brief

Series: `issues/open/anonymizer-pipeline-integrity/SERIES.md` - parent intent, observed gap, series-wide acceptance, series-wide constraints, split rationale, and every sibling leaf. Read there; this brief never restates it.
Phase: `01-anonymizer`
Issue root: `issues/open/anonymizer-pipeline-integrity/01-anonymizer/02s-anonymize-contrast-carrier-conflict/`

## User Intent Snapshot

- Requested change: Anonymizer hashes the bg-surface-/text-role- semantic carrier classes the downstream contrast audit requires
- Outcome sought: A site built with carrier classes, anonymized, and audited reaches a measured contrast verdict on the anonymized dist; the carrier vocabulary survives anonymization while every non-carrier class still hashes.
- Why this matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints And Exclusions` below
- Decision trigger: Planning must settle where the shared carrier contract lives, how the anonymizer's reservation consumes it, and how the verifier's residual-primitive check distinguishes reserved carriers from unhashed primitives.

## Observed Symptom

network runs always halt on CONTRAST_BACKGROUND_UNRESOLVED at the audit phase

## Expected Behavior

carrier vocabulary survives anonymization so the contrast audit can measure

## Scope Of The Leaf

`hash-css-classes.ts` carrier reservation plus the carrier contract read by `contrast-core.ts`:

- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` — `hashCssClasses` builds `mapping` over every counted token with no reservation filter (there is no reserved set anywhere in the current file); the reservation must exclude carrier tokens from the mapping so every rewrite site (`rewriteCssClasses`, `rewriteDocumentClasses`, `rewriteJsClasses`, `rewriteSelectorClasses`, `rewriteSvgClasses`) preserves them without per-site changes.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — `primitiveClassPattern` (`^(bg|text|...)`) makes `primitive_classes_absent` reject surviving `bg-surface-*`/`text-role-*` tokens; the residual check must exempt exactly the reserved carrier vocabulary.
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` — `validateStaticSemanticCarrier` and its closed `bg-surface-(base|card|elevated)` / `text-role-(body|heading|muted|link|inverse)` enumerations are the consuming contract; this leaf reads or relocates that vocabulary declaration but does not change the audit's validation logic.
- The shared contract surface both skills read (location decided in planning; candidates include a `dev-anonymize-dom/libraries/` or cross-skill shared module).
- Sibling boundaries: no parser-selection or root-preservation work (leaf 01), no change to the `stylesheets_resolvable` check (leaf 03), no change to the audit's colour math or WCAG thresholds, no change to `dev-build-astro` templates.

## Deliverables

- One declared carrier-vocabulary contract (closed prefix set `bg-surface-`, `text-role-`) in a single location consumed by both `dev-anonymize-dom` and `test-audit-satellite-network`.
- Reservation filter in `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` excluding contract-matching tokens from the rename mapping by prefix, not by enumerated literals.
- Carrier exemption in `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` so `primitive_classes_absent` accepts reserved carriers while still rejecting genuine unhashed primitives.
- Regression fixture in `.claude/skills/dev-anonymize-dom/test/` anonymizing a carrier-bearing page and asserting carriers survive in HTML, CSS, and the class ledger, and that a future change hashing a carrier fails the test.
- Ledger/differentiation evidence: the class-token snapshot and mapping exclude carriers without losing per-site differentiation for non-carrier tokens.

## Recommended Direction

reserve carrier prefixes from hashing via one contract both skills read

## Detailed Checklist

- Ground first:
  - [ ] `scripts/hash-css-classes.ts:hashCssClasses` — token counting (CSS rules, HTML/SVG class attrs, style children) and the `mapping` construction; confirm a mapping-level exclusion covers every rewrite site.
  - [ ] `scripts/verify-post-anonymization.ts:primitiveClassPattern` and `htmlResiduals` — how `primitive_classes_absent` would treat surviving carriers.
  - [ ] `test-audit-satellite-network/scripts/contrast-core.ts:validateStaticSemanticCarrier` — the exact closed enumerations and prefix-match semantics the contract must state.
  - [ ] `dev-build-astro` kit templates emitting carriers (`pattern-layout-template.astro`, `pattern-page-template.astro`, `pattern-button-template.astro`) — confirm emitted vocabulary matches the contract.
- Contract and reservation:
  - [ ] Decide the contract's home and shape (prefix list vs full closed enumeration) and how each skill imports or reads it without cross-skill path coupling.
  - [ ] Exclude contract-matching tokens from the rename mapping in `hashCssClasses`; carriers must still count for nothing (no ledger entries claiming differentiation).
  - [ ] Exempt reserved carriers in the verifier's residual-primitive check without widening the exemption past the contract.
- Verification:
  - [ ] Fixture: carrier-bearing page through anonymization; assert `bg-surface-*`/`text-role-*` survive in class attrs, stylesheets, and selectors. Verify: `bun test .claude/skills/dev-anonymize-dom/test/` green.
  - [ ] Negative fixture: a non-carrier class with a carrier-like spelling (e.g. `bg-surface-x` outside the closed set, if the contract encloses values) behaves per the decided contract semantics.
  - [ ] Preservation: `css-class-rewrite-correctness.test.ts`, `idempotency.test.ts`, `output-determinism.test.ts`, `per-site-determinism.test.ts`, `post-anonymization-validation.test.ts` green.
  - [ ] End-to-end: anonymized carrier-bearing dist passes `verify-post-anonymization` and reaches a measured verdict in the contrast audit instead of `CONTRAST_BACKGROUND_UNRESOLVED`.

## Acceptance Criteria

- regression fixture asserts carriers survive anonymization and the contrast audit runs
- A carrier-bearing site anonymized end-to-end reaches a contrast verdict (pass or fail on measured ratios), not `CONTRAST_BACKGROUND_UNRESOLVED`.
- The reserved vocabulary is declared once and consumed by both `dev-anonymize-dom` and `test-audit-satellite-network`.
- `verify-post-anonymization` passes reserved carriers while still failing genuine residual primitives.
- A future change that hashes a carrier class fails a test.

## Constraints And Exclusions

- no weakening of class hashing for non-carrier classes
- Do not clear the conflict by removing or weakening the carrier requirement in the audit.
- Do not resolve it by auditing the pre-anonymization dist.
- Do not reserve classes by adding one-off literals per incident; reserve by contract-declared prefix.

## Grounding Anchors

- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` - `hashCssClasses` maps every counted token; no reservation set exists in the current file.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` - `primitiveClassPattern` matches `bg`/`text` prefixes; `htmlResiduals` drives `primitive_classes_absent`.
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` - `validateStaticSemanticCarrier`, closed `bg-surface-(base|card|elevated)` and `text-role-(body|heading|muted|link|inverse)` enumerations.
- `.claude/skills/dev-anonymize-dom/test/` - existing suites named in the checklist.
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The seed quotes `const reservedClasses = new Set(["motion-visible"])` in `hash-css-classes.ts`; the live file contains no reservation set at all — every class token is hashed unconditionally. The seed's mechanism claim is stale, its defect claim (carriers are hashed) still holds, and planning must design the reservation as new structure, not as an extension of an existing set.
- The anonymizer and the audit were merged in the same upstream revision with no shared carrier declaration: `dev-build-astro` emits the vocabulary, `contrast-core.ts` requires it by literal prefix, and no contract either skill reads states that it must survive anonymization.
- `verify-post-anonymization.ts` would independently reject surviving carriers as residual primitives, so preserving them without touching the verifier trades one halt for another.

## Addendum Log

- 2026-08-23 materialized from series `anonymizer-pipeline-integrity` (batch 1 of the 2026-08-23 consolidation proposal); seed `issues/open/anonymize-contrast-carrier-conflict.md` is this leaf's mandatory planning input. Zero-question grill: brief resolves scope, triggers, acceptance, non-goals, and risk posture; fail-closed defaults recorded — inspector_2 judge, merge_hold no, smallest-safe-change on, decline-new-stores on, park-on-doubt on.
