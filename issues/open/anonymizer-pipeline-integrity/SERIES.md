# Anonymizer Pipeline Integrity - Series Index

## Series Context

The durable record of the series decision, and the only place the leaves' shared context lives. Every leaf brief references this section rather than restating it.

- Parent intent: Make `dev-anonymize-dom` a trustworthy structure-preserving stage of the satellite build path: it must rename tokens without corrupting non-HTML markup, without destroying the semantic vocabulary the downstream contrast audit reads, and without rejecting legitimately inline-styled pages at post-verification, so a full network build+anonymize+audit run completes without infrastructure halts.
- Observed gap: Three shipped defects share the anonymizer's parse/verify surfaces. The full-document `parse5.parse` in `dom-utils.ts` promotes standalone SVG assets to HTML documents in both rewrite passes; `hash-css-classes.ts` hashes the `bg-surface-*`/`text-role-*` carrier classes the contrast audit requires (and `verify-post-anonymization.ts`'s `primitiveClassPattern` independently rejects them); and the `stylesheets_resolvable` check inverts its invariant, halting fully CSS-inlined pages that reference nothing unresolvable.
- Series-wide acceptance: A built, anonymized network (a) serves SVG-rooted `favicon.svg`/`logo.svg` that browsers render, (b) reaches a measured contrast verdict at audit instead of `CONTRAST_BACKGROUND_UNRESOLVED`, and (c) passes post-anonymization verification for inline-only CSS delivery while still halting on genuinely dangling stylesheet references. Each behavior is locked by a regression fixture in `dev-anonymize-dom/test/`.
- Constraints and exclusions: No change to token-rename semantics for genuine HTML documents; no weakening of class hashing for non-carrier classes; no removal of the resolvability check for genuinely referenced stylesheets; no favicon special-casing (fix at the parser-selection layer); the deterministic SVG synthesis, the audit's colour math, and the `brand-identity-wiring` identity defects stay out of scope.
- Split rationale: Leaf 01 changes the shared parse/serialize layer (`dom-utils.ts` plus both rewrite passes and the verifier's per-file reads), which the other two leaves' surfaces sit on; once it lands, leaf 02 (carrier reservation in `hash-css-classes.ts` plus the contract read by `contrast-core.ts`) and leaf 03 (`verify-post-anonymization.ts` stylesheet check plus `SKILL.md` docs) touch disjoint files with independent fixtures and halt-code acceptance, so they serialize behind 01 and are otherwise independent.

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential behind at least one declared `serial` dependency.
- A barriered `p` leaf may plan in parallel but implements only after its declared barrier dependencies merge.
- Wave and dependency values are copied from normalized marker-deriver output, never authored in this file.

## Phases

### 01-anonymizer

- Parallelization claim:
  - files_disjoint: leaves 02 and 03 touch disjoint files once leaf 01 lands the parser and verifier changes
  - runtime_independent: each leaf verifies through its own fixture run of the anonymizer pipeline
  - acceptance_independent: each leaf has its own regression fixture and halt-code acceptance
- Normalized dependency barriers:
  - Leaf 02 `anonymize-contrast-carrier-conflict` executes only after leaf 01 `anonymizer-document-assumption` complete.
  - Leaf 03 `anonymize-stylesheet-invariant` executes only after leaf 01 `anonymizer-document-assumption` complete.
- Waves and dependencies, copied from normalized marker-deriver output: `anonymizer-document-assumption` wave 1, depends on none; `anonymize-contrast-carrier-conflict` wave 2, depends on 01 serial; `anonymize-stylesheet-invariant` wave 2, depends on 01 serial.

| Order | Mode | Leaf | File |
|-------|------|------|------|
| 01 | p | anonymizer-document-assumption | `01-anonymizer/01p-anonymizer-document-assumption/` |
| 02 | s | anonymize-contrast-carrier-conflict | `01-anonymizer/02s-anonymize-contrast-carrier-conflict/` |
| 03 | s | anonymize-stylesheet-invariant | `01-anonymizer/03s-anonymize-stylesheet-invariant/` |
