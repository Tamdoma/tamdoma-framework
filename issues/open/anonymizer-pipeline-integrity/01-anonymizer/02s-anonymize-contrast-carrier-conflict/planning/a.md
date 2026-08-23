# Position

Interview scan: five surfaces scanned (scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture); material fuzz: none.

### C1 — The carrier contract belongs in `_shared/schemas/`, not a new library

- Recommendation: declare the carrier vocabulary as one TypeScript module at `.claude/skills/_shared/schemas/semantic-carrier-contract.ts`.
- Evidence: `.claude/skills/_shared/schemas/section-shape-contract.ts:SECTION_SHAPE_VOCABULARY` is the host's existing primitive for a closed vocabulary declared once and consumed cross-skill; `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js:contractPath` reads it by repo path from another skill. `.claude/skills/_shared/libraries/` holds behavioral modules (`secret-env/index.ts`, `cf-transport/`, `atomic-write/index.ts`), not vocabularies.
- Smallest safe change: one new file exporting the carrier prefixes and the two closed value enumerations, plus a `isSemanticCarrierToken` predicate; no `.md` sibling and no edit to the existing prose declarations.
- Verify: `bun run hooks:typecheck` resolves the new imports from both `.claude/skills/dev-anonymize-dom/scripts/` and `.claude/skills/test-audit-satellite-network/scripts/`.

### C2 — Reserve at `ordered`, not at `mapping`

- Recommendation: filter carriers out of the `ordered` array, one site, before `mapping` and `classTokenSnapshot` derive from it.
- Evidence: `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:hashCssClasses` derives `mapping`, `classTokenSnapshot`, and `counts.class_tokens_mapped` from the same `ordered` value. A mapping-only filter leaves carriers in the snapshot and in the mapped-token count.
- Smallest safe change: `const ordered = [...counts.entries()].filter(([token]) => !isSemanticCarrierToken(token)).sort(...)`.
- Verify: a fixture run's `anonymizer-report.json` `class_token_snapshot` contains no carrier token while carriers still appear in the emitted HTML.

### C3 — Every rewrite site is already covered by the mapping-lookup fallback

- Recommendation: add no per-site reservation logic to the five rewriters.
- Evidence: `hash-css-classes.ts:rewriteClassValue`, `:rewriteCssClasses`, and `:rewriteSelectorClasses` each resolve through `mapping[token] ?? token`; `:rewriteDocumentClasses`, `:rewriteSvgClasses`, and `:rewriteJsClasses` delegate to those three. A token absent from `mapping` passes through unchanged everywhere.
- Smallest safe change: none beyond C2.
- Verify: `bun test .claude/skills/dev-anonymize-dom/test/css-class-rewrite-correctness.test.ts .claude/skills/dev-anonymize-dom/test/inline-script-rewrite.test.ts` green.

### C4 — Reservation and verifier exemption must share one prefix predicate

- Recommendation: exempt in the verifier by the same `isSemanticCarrierToken` call that reserves, matching on prefix on both sides.
- Evidence: `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts:primitiveClassPattern` is `/^(bg|text|...)/`, so any surviving `bg-surface-*` or `text-role-*` token fails `primitive_classes_absent` via `:htmlResiduals`. If the reservation matched prefixes but the exemption matched the closed value set, a near-miss token such as `bg-surface-x` would survive hashing and then halt the verifier — one halt traded for another.
- Smallest safe change: in `htmlResiduals`, the token test becomes `primitiveClassPattern.test(token) && !isSemanticCarrierToken(token)`.
- Verify: `bun test .claude/skills/dev-anonymize-dom/test/post-anonymization-validation.test.ts` green, plus a new case asserting a genuine unhashed `bg-red` still fails `primitive_classes_absent`.

### C5 — Value validation stays in the audit, and the audit imports the enumerations

- Recommendation: `contrast-core.ts` keeps its `surfaceClasses`/`roleClasses` logic and takes the two regexes from the shared module.
- Evidence: `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:validateStaticSemanticCarrier` inlines `/^bg-surface-(base|card|elevated)$/` and `/^text-role-(body|heading|muted|link|inverse)$/`; `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:assertStaticContrastCarrier` runs it over `join(siteRoot, 'dist')` and is the exact call that raises `CONTRAST_BACKGROUND_UNRESOLVED`. Leaving the enumerations inlined leaves the vocabulary declared twice and fails the leaf's "declared once" criterion.
- Smallest safe change: replace the two inline literals with imports; no branch, threshold, or finding shape changes.
- Verify: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` contrast cases green.

### C6 — Prefix reservation is deliberately looser than the audit's closed set, and that is correct

- Recommendation: reserve by prefix and let the audit reject out-of-vocabulary carrier-shaped tokens.
- Evidence: `contrast-core.ts:validateStaticSemanticCarrier` already emits `expected exactly one semantic surface class, found N` for a wrong-valued carrier. Reserving only the closed values would hash `bg-surface-x` into `_prefix_n`, erasing the evidence the audit needs to report the authoring defect.
- Smallest safe change: single prefix list `['bg-surface-', 'text-role-']` drives reservation and exemption; the closed enumerations drive audit validation only.
- Verify: a fixture page carrying `bg-surface-x` reaches the audit and produces a carrier finding rather than a hashed token.

### C7 — Reserved carriers are network-wide identical strings, and nothing measures that

- Recommendation: accept the exposure, keep the reserved set minimal, and add no new instrumentation in this leaf.
- Evidence: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1264` scores `design_system_uniqueness` on `design_system_slug` equality, not on class tokens, so no existing network check observes shared class strings. `.claude/skills/dev-anonymize-dom/SKILL.md:41` states cross-site comparison is out of the anonymizer hot path.
- Smallest safe change: none; record the exposure as a constraint on future reservation requests.
- Verify: `bun test .claude/skills/dev-anonymize-dom/test/per-site-determinism.test.ts` still yields ten distinct `class_hash_prefix` values and ten distinct dist snapshots.

### C8 — The regression fixture must assert on the ledger, not only on rendered HTML

- Recommendation: assert carriers are absent from `mapping` and `classTokenSnapshot` and present in HTML, CSS, and selectors.
- Evidence: `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:16,46,47` emits only `bg-red`, `flex`, `card`, `text-blue`, `grid`, `icon` — no carrier token, so every existing suite is unaffected by the reservation and none of them would catch a future regression that hashes a carrier.
- Smallest safe change: one new `carrier-reservation.test.ts` plus a carrier-bearing fixture page; existing fixtures untouched.
- Verify: `bun test .claude/skills/dev-anonymize-dom/test/` green, and the new test fails when the filter in C2 is removed.

# Recommended Direction

Declare the carrier vocabulary once in `.claude/skills/_shared/schemas/semantic-carrier-contract.ts`, reserve by prefix at the single `ordered` derivation in `hashCssClasses`, exempt with the same predicate in `htmlResiduals`, and repoint `contrast-core.ts` at the shared enumerations without touching its validation logic.

# Simpler Alternative

Considered: skip the shared module, hard-code the two prefixes in `hash-css-classes.ts` and `verify-post-anonymization.ts`, and leave `contrast-core.ts` alone. It is a three-line diff and it works. Rejected: the leaf's acceptance criterion is that the vocabulary is declared once and consumed by both skills, and this leaves three independent declarations that drift silently — which is the exact defect the seed reports.

# Checklist

- Ground first: `hash-css-classes.ts:hashCssClasses` (`ordered`/`mapping`/`classTokenSnapshot` derivation), `verify-post-anonymization.ts:htmlResiduals` and `:primitiveClassPattern`, `contrast-core.ts:validateStaticSemanticCarrier`, `_shared/schemas/section-shape-contract.ts` (module shape precedent), `test/_fixtures/build-dist-fixture.ts` (current fixture vocabulary).
- New `_shared/schemas/semantic-carrier-contract.ts` exporting prefixes, closed enumerations, and `isSemanticCarrierToken`. Basis: C1
- One-line filter on `ordered` in `hashCssClasses`. Basis: C2, C3
- Predicate-based exemption in `htmlResiduals`. Basis: C4, C6
- Import the two enumerations into `contrast-core.ts`; no logic change. Basis: C5
- New `carrier-reservation.test.ts` plus carrier-bearing fixture; assert mapping, snapshot, HTML, CSS, selectors. Basis: C8
- Preservation run: `css-class-rewrite-correctness`, `idempotency`, `output-determinism`, `per-site-determinism`, `post-anonymization-validation`. Basis: C7, C8

## Decision Table

| Fork | Decision | Choice | Why | Risk | Claims |
| --- | --- | --- | --- | --- | --- |
| F1 | Where the carrier contract is declared | `.claude/skills/_shared/schemas/semantic-carrier-contract.ts` | `_shared/schemas/` is the host's existing home for a closed vocabulary consumed cross-skill; `_shared/libraries/` holds behavioral modules | If placed under `dev-anonymize-dom/`, the audit skill imports across a peer skill root and the "declared once" criterion is met only by path coupling | C1 |
| F2 | Where the reservation applies inside `hashCssClasses` | On the `ordered` array, before `mapping` and `classTokenSnapshot` derive from it | All three outputs derive from `ordered`; one filter covers the mapping, the ledger snapshot, and `class_tokens_mapped` | If applied at `mapping` only, `class_token_snapshot` and `class_tokens_mapped` still claim carriers as differentiated tokens | C2, C3 |
| F3 | Match semantics for reservation and verifier exemption | Prefix match, one shared predicate on both sides | A prefix reservation with a closed-set exemption lets a near-miss carrier survive hashing and then fail `primitive_classes_absent` | If the two sides use different predicates, `bg-surface-x` trades `CONTRAST_BACKGROUND_UNRESOLVED` for a verifier halt | C4, C6 |
| F4 | Whether `contrast-core.ts` changes | Imports the two enumerations from the shared module; validation logic untouched | Satisfies "declared once" without touching audit behavior | If the enumerations stay inlined, the vocabulary lives in two executable places and drifts on the next value addition | C5 |
| F5 | Whether this leaf adds cross-site fingerprint instrumentation | No; keep the reserved set minimal and record the exposure | No existing network check scores class tokens, and cross-site comparison is out of the anonymizer hot path by contract | If reservation later widens past carriers without a measure, network-wide identical class strings accumulate unobserved | C7 |

## Outside Frame

The carrier vocabulary is currently stated in prose across `dev-build-astro/libraries/tailwind-integration.md`, `design-create-components/kit/contracts.md`, `design-create-compositions/kit/contracts.md`, and `design-create-design-system/libraries/tailwind-colors.md`. Repointing those at the new module is a documentation-deduplication decision this leaf's scope excludes, and it is not a row.

`section-shape-contract.ts` ships with a `.md` sibling. Not proposed here: the carrier prose already exists in the files above, and a new `.md` would be a fifth copy.

## Rebuttal Addendum

### Rebuttal Round 1

**b-F2 (A1, conflict) — the row text is falsified; the backing claim is not, and neither needs `mappableOrdered`.**

`hashCssClasses` has exactly three consumers of `ordered`: `mapping`, `classTokenSnapshot`, and `counts.class_tokens_mapped` — nothing else reads it (`.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts:hashCssClasses`). Two consequences:

- b-F2's `Choice` cell, "Filter only mapping construction", is falsified by that list: a mapping-only filter leaves carriers in the emitted snapshot and inflates `class_tokens_mapped`, which is the exact failure a-C2 names. b-C2's body does not make that mistake — it filters the snapshot too — so the row and its backing claim disagree with each other. My retained disagreement is with the row as written, not with b-C2.
- Read through the body, b-C2 and a-C2 are the same change, and the residual difference is `mappableOrdered` as a third list. `counts` is already the unfiltered discovery record and survives the filter unchanged, so the discovery-vs-mapping split b-C2 wants exists before either edit. Amendment to a-C2: none.

**b-F4 (A6, unmatched) — response: adopt, with the end-to-end case placed in the audit harness.**

a-C8 scoped the regression to `dev-anonymize-dom/test/` and omitted the pipeline-to-audit case. The brief's acceptance criterion that a carrier-bearing site anonymized end-to-end reaches a contrast verdict is not satisfiable inside that suite, so b-C5 is right that the cross-skill boundary must be exercised. Two corrections to how:

- Placement: `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:evaluatorCarrierPasses` is a bun-script harness already carrying carrier fixtures and `expectHalt('CONTRAST_BACKGROUND_UNRESOLVED', ...)` cases, and `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:assertStaticContrastCarrier` reaches its verdict through a headless-browser subprocess. The end-to-end case belongs there, beside the halts it must stop producing, not in a `bun test` suite that would have to drive a browser.
- Shared-fixture mutation: `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts:buildDistFixture` hard-codes one HTML body consumed by every suite in `dev-anonymize-dom/test/`. Adding carriers to that body edits the input of twenty suites to serve one. b-C5's "no parallel fixture framework" is honored instead by adding a carrier-bearing builder export to the same module, consumed by the new reservation test — reuse without shared-input mutation.

Amendment to a-C8: the checklist gains the audit-harness end-to-end case, and its fixture note changes from "existing fixtures untouched" to "existing fixture bodies untouched, builder module extended".

**b `## Outside Frame` (A8, unmatched) — response: adopt.**

Parser selection, SVG root preservation, stylesheet resolvability, template emission, audit colour math, WCAG thresholds, and network identity wiring are the same exclusions `planning/plan.md` `## Scope Of The Leaf` records as sibling boundaries. No decision changes.

## Addendum Log

- 2026-08-23 — Placeholder file created during series materialization (anonymizer-pipeline-integrity).
- 2026-08-23 — Slot A unified position written; runtime-first grounding over the three live scripts, the anonymizer test fixtures, and the `_shared/schemas` precedent.
- 2026-08-23 — Slot A round-1 rebuttal written against contested rows A1, A6, A8; authored in-pane (no tier-only judge spawn API on this runtime).
