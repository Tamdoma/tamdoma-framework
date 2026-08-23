# Position

Interview scan: material fuzz: none

### C1 — Centralize prefix and suffix vocabulary

Recommendation: Add `.claude/skills/_shared/schemas/semantic-carrier-contract.ts` following the existing typed `as const` vocabulary convention. Export the two reserved prefixes and the closed surface/text suffix tuples. Do not export enumerated full carrier tokens. This lets anonymization remain prefix-based while the audit owns exact suffix validation from shared data.
Evidence: `.claude/skills/_shared/schemas/section-shape-contract.ts:SECTION_SHAPE_VOCABULARY`; `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:hashCssClasses`; `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:surfaceRoles/textRoles`; `.claude/docs/reference-index.md:dev-anonymize-dom and test-audit-satellite-network entries`
Smallest safe change: Add one shared TypeScript module. Do not modify docs or templates.
Verify: Both skills import the module, and no carrier prefix or closed suffix list remains independently declared in either consumer.

### C2 — Exclude carriers once when constructing the mapping

Recommendation: Keep token discovery separate from the filtered `mappableOrdered` list. Build `mapping` and the emitted `classTokenSnapshot` only from `mappableOrdered`, while `class_tokens_mapped` reports its length. Existing mapping fallback then preserves carriers across CSS, HTML, SVG, inline styles, and JavaScript without rewrite-site branches.
Evidence: `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:hashCssClasses`; `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:rewriteClassValue`; `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts:runPipelineFromParts`
Smallest safe change: Split discovery order from mapping order inside `hashCssClasses`; leave every rewrite function unchanged.
Verify: Carrier tokens are absent from `mapping` and `class_token_snapshot`, remain unchanged in output, and every non-carrier token has a distinct deterministic hash.

### C3 — Align verifier exemption with the reservation boundary

Recommendation: Before applying `primitiveClassPattern`, exempt only tokens starting with either shared reserved prefix. Do not exempt general `bg-*` or `text-*` tokens. A token such as `bg-surface-unknown` remains reserved and reaches the audit, which rejects its invalid suffix; a token that does not start with the exact reserved prefix remains hashable.
Evidence: `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:primitiveClassPattern`; `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:htmlResiduals`; `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:validateStaticSemanticCarrier`
Smallest safe change: Add the shared-prefix exclusion at residual classification, without changing the primitive regex.
Verify: Valid and invalid prefix-matching carriers do not fail primitive residual validation, ordinary primitive classes still fail if left unhashed, and invalid carrier suffixes fail the audit.

### C4 — Make contrast validation consume the complete contract

Recommendation: Replace local prefix literals and role arrays with shared imports. Derive `SurfaceRole` and `TextRole` from the suffix tuples and retain anchored exact validation against those tuples. Keep carrier discovery, finding behavior, color parsing, contrast math, and thresholds unchanged.
Evidence: `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:SurfaceRole`; `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:surfaceRoles/textRoles`; `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:validateStaticSemanticCarrier`; `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:evaluateTextStyleEvidence`
Smallest safe change: Substitute shared vocabulary in `contrast-core.ts`; do not move audit policy into the shared module.
Verify: Existing valid, unknown-carrier, and raw-color fixture outcomes remain unchanged.

### C5 — Exercise the real pipeline boundary

Recommendation: Extend the existing anonymizer fixture with valid carriers in HTML and CSS plus at least two non-carrier classes. Assert carrier preservation, mapping exclusion, snapshot retention, non-carrier differentiation, and successful post-validation. Add a pipeline-to-audit case that audits the anonymized output and reaches a measured contrast result. Cover `bg-surface-unknown` as an audit rejection rather than a verifier rejection.
Evidence: `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:buildDistFixture`; `.claude/skills/dev-anonymize-dom/test/css-class-rewrite-correctness.test.ts:html css svg and js class references are rewritten together`; `.claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts:standalone post-anonymization validation emits report and fails residual references`; `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:evaluatorCarrierPasses`
Smallest safe change: Reuse the current fixture builder and test suites; add no parallel fixture framework.
Verify: The fixture produces no `CONTRAST_BACKGROUND_UNRESOLVED`, records a measured contrast verdict, and still rejects unknown carrier suffixes and surviving non-carrier primitives.

# Recommended Direction

Use one typed shared vocabulary module. Reserve by prefix at mapping construction, exempt the same prefixes from primitive residual detection, and retain the audit's closed suffix validation.

# Simpler Alternative

Keep prefixes and role lists duplicated in `contrast-core.ts` and add local anonymizer/verifier helpers. Reject it because the cross-skill contract would remain implicit and drift-prone.

# Checklist

- [ ] Read `.claude/skills/_shared/schemas/section-shape-contract.ts` and add the analogous semantic carrier vocabulary module. Basis: C1.
- [ ] Update `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` to separate full token discovery from the prefix-filtered mapping list. Basis: C2.
- [ ] Update `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` to use the shared prefix predicate only at residual classification. Basis: C3.
- [ ] Update `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` to consume shared prefixes and suffix tuples without changing validator behavior. Basis: C4.
- [ ] Extend the existing anonymizer and audit fixtures for valid carriers, invalid carrier-like tokens, mapping evidence, and measured post-anonymization contrast. Basis: C5.

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Shared contract contents | Export reserved prefixes and closed suffix tuples | Both consumers need one vocabulary, but anonymization must remain prefix-based | Exporting only prefixes leaves audit suffixes duplicated | C1, C4 |
| F2 | Reservation location | Filter only mapping construction | One exclusion covers every rewrite path | Per-site exemptions can drift and leak hashing differences | C2 |
| F3 | Invalid prefix-matching carrier | Preserve through anonymization and reject in audit | Keeps reservation prefix-based and closed vocabulary fail-closed | Verifier-only rejection would duplicate audit suffix policy | C3, C4 |
| F4 | Regression strategy | Extend existing fixtures and run audit against anonymized output | Proves the cross-skill behavior rather than isolated constants | Hand-authored post-anonymization fixtures could miss pipeline regressions | C2, C3, C5 |

## Outside Frame

Parser selection, SVG root preservation, stylesheet resolvability, template emission, audit color math, WCAG thresholds, and network identity wiring remain outside this leaf.

## Rebuttal Addendum

### Rebuttal Round 1

- `a-F2` / `b-C2`: Amend B-F2. Preserve `ordered` as the full discovery order, derive `mappableOrdered` by removing shared-prefix carriers once, and derive `mapping`, `classTokenSnapshot`, and `class_tokens_mapped` from `mappableOrdered`. This resolves the snapshot and count concern without adding per-rewrite branches.

## Addendum Log

- 2026-08-23 — Placeholder file created during series materialization (anonymizer-pipeline-integrity).
- 2026-08-23 — Wrote slot B's independent unified planning position from the docs-first grounding pass.
