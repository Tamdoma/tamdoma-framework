# Planning Brief

Parent seed: `issues/open/fix-upgrade-schema.md`
Series: `issues/open/schema-handoff-and-scope/`
Phase: `02-schema-subphase`
Issue root: `issues/open/schema-handoff-and-scope/02-schema-subphase/03s-graph-id-renderer/`

## User Intent Snapshot

Split the build skill's Schema definition step into a dedicated subphase that ingests the recommendations and emits self-contained `@graph`/`@id` JSON-LD, scope-agnostic and data-driven from the spec.

- **Requested change:** Rework `dev-build-astro` phase `5.1a` "Schema definition" into a focused subphase that reads `schema_recommendations_path` and renders the producer's `@graph` faithfully, resolving template tokens to real values, instead of regenerating generic schema from the internal library.
- **Outcome sought:** Built pages emit the exact connected `@graph`/`@id` JSON-LD the recommendation specifies — one block per page with resolving cross-references — with no placeholder tokens.
- **Why this matters now:** Phase 5.1a (`dev-build-astro/SKILL.md:173`) currently generates schema inline from `libraries/seo-structured-data.md`, producing flat, unconnected entities with no `@graph`/`@id`. The producer already emits a correct `@graph` spec; the builder just has to render it.
- **Constraints and exclusions:** Scope-agnostic renderer only — per-scope entity coverage is verified in leaf `04s-multi-scope-conformance`. No producer changes. Framework-only.
- **Decision trigger:** Depends on the consumer input from leaf `01p-consumer-input-binding`; this leaf is the dependency barrier for scope conformance.

## Observed Symptom

Schema is generated inline from a generic library, producing flat, unconnected entities with no `@graph`/`@id`.

Concrete evidence:
- `libraries/seo-structured-data.md` shows the current generator: standalone `Organization`, `Article`, `Plumber`/`LocalBusiness`, and `FAQPage` objects, each `JSON.stringify`-ed into its own `<script type="application/ld+json">` — flat, no `@graph` array, no `@id` cross-references, and no e-commerce/national types.
- The producer's `schema-recommendation.md` emits the opposite shape: a single `@graph` array per page with resolving `@id` references (Self-Contained Page Architecture) and tokenized URLs such as `[Home_URL]`, `[Service_URL]`, `[site-url]`.

## Expected Behavior

A focused subphase reads the spec and emits one `@graph` block per page with resolving `@id` cross-references, conformant to the recommendation.

Full observable end state:
- Phase 5.1a is a dedicated subphase whose declared input is `schema_recommendations_path`.
- For each page, the subphase emits a single `<script type="application/ld+json">` containing one `@graph` array taken from the recommendation, with every `@id` cross-reference resolving on-page.
- **Token resolution (operator-locked):** the subphase resolves producer tokens (`[Home_URL]`, `[Service_URL]`, `[site-url]`, etc.) from data the builder already holds (site URL, per-route URLs, business data). "No placeholder tokens" means every token is replaced by a real value at render time.
- **Absence behavior (operator-locked, Choice B):** when the blueprint *declares* the schema binding but `schema_recommendations_path` is absent/unreadable, the subphase HALTs for operator decision with an exact message; it does not silently fall back to the generic library. A flow with no declared schema binding uses the `seo-structured-data.md` fallback.

Strawman HALT message (to be finalized in implementation):
```
HALT: SCHEMA_SPEC_UNCONSUMED
Phase 5.1a (Schema definition) expected schema_recommendations_path but it was absent.
The active blueprint declares a schema-recommendations -> dev-build-astro binding
(planning Phase 2c produces schema-recommendations.md), so falling back to the generic
seo-structured-data.md library would silently ship non-spec, scope-blind JSON-LD
(flat, no @graph/@id). Build halted for operator decision:
  - supply/repair the schema_recommendations_path handoff, or
  - explicitly authorize generic-library fallback for this run.
```

## Scope Of The Leaf

`dev-build-astro` phase 5.1a "Schema definition" → dedicated subphase that reads `schema_recommendations` and renders the `@graph` faithfully.

Named-surface inventory:
- `.claude/skills/dev-build-astro/SKILL.md` — phase 5.1a definition (line 173) reshaped into the dedicated subphase contract.
- A subroutine under `.claude/skills/dev-build-astro/subroutines/` for the Schema-definition subphase, following the existing partitioned-subroutine pattern (e.g., the `phases/` and `subroutines/` layout already used by `content-extraction`, `image-prop-wiring`, etc.).
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md` — referenced as the fallback path only.
- Token-resolution rules: documented in the subphase using the build-time data sources the builder already resolves (site URL, route URLs, business data).

## Non-Goals

- No per-scope entity verification (leaf `04s`).
- No new input key or blueprint edge (leaf `01p`).
- No producer changes; the `@graph` structure is rendered verbatim from the spec (only tokens are resolved).
- No gate work (leaf `02p`).
- Framework-only.

## Deliverables

- A dedicated Schema-definition subphase in `dev-build-astro` that reads `schema_recommendations_path`.
- Render logic that emits one resolved `@graph` per page with on-page-resolving `@id` references.
- Token-resolution rules mapping producer tokens to existing build data.
- The declared-but-missing HALT behavior with an exact operator-facing message.

## Inputs Reviewed

- Sibling `planning/plan.md` of leaf `01p-consumer-input-binding` (inherited binding contract).
- Parent seed `issues/open/fix-upgrade-schema.md`.
- Operator-locked decisions: token resolution from existing build data; declared-but-missing → HALT (Choice B); framework-only.
- Producer `schema-recommendation.md` (the `@graph` shape and token vocabulary to render).

## Findings

- The producer's templates are tokenized (`[Home_URL]`, `[Service_URL]`, `[site-url]`), and the producer notes the homepage-URL invariant for the organization `@id`. The renderer must honor this when resolving tokens, so the organization `@id` always derives from the homepage URL.
- The producer emits compact organization entities inline on subpages so all `@id` references resolve on the same page (Google processes structured data page-by-page). The renderer must preserve this on-page resolution, not hoist references across pages.
- `dev-build-astro` already resolves site/route/business data during the build (data extraction, route projection), so the token-resolution data already exists — no new data source is needed.

## Decision Framing

- **Settled (operator-locked):** Render the `@graph` data-driven from the spec; resolve tokens from existing build data; declared-but-missing → HALT with an exact message.
- **Open:** Exact subroutine file name/placement under `dev-build-astro/subroutines/` — follow the existing naming/layout convention.
- **Open:** The final HALT code/string and how the no-binding fallback is signaled to the subphase (a blueprint-declared flag vs the presence/absence of the input). Resolve in implementation in coordination with leaf `01p`'s fallback contract.

## Detailed Checklist

### A. Subphase contract
- [ ] Reshape phase 5.1a (`SKILL.md:173`) into a dedicated Schema-definition subphase with `schema_recommendations_path` as its declared input.
- [ ] Author the subphase subroutine under `dev-build-astro/subroutines/` following the existing partitioned pattern.

### B. Renderer
- [ ] Read the recommendation and emit one `@graph` array per page into a single JSON-LD script block.
- [ ] Preserve on-page `@id` resolution (compact org entity inline on subpages) exactly as the spec specifies.
- [ ] Resolve all producer tokens from existing build data; enforce the homepage-URL invariant for the organization `@id`.
- [ ] Guarantee no placeholder tokens remain in emitted output.

### C. Absence/fallback behavior
- [ ] Implement the declared-but-missing HALT with the exact operator-facing message (final code TBD with leaf `01p`).
- [ ] Use `seo-structured-data.md` only when no schema binding is declared.

### D. Verification and regression
- [ ] Render against a sample recommendation and confirm a single resolved `@graph` per page with resolving `@id` references and zero tokens.
- [ ] Confirm the generic library is not used when a spec is supplied.
- [ ] `bun run hooks:verify` and the `dev-build-astro` architecture/skill-shape scans pass.

## Acceptance Criteria

Rendered pages emit a single `@graph` with `@id` cross-references that match the supplied recommendation; no placeholder tokens.

Individually checkable:
- [ ] Phase 5.1a is a dedicated subphase reading `schema_recommendations_path`.
- [ ] A sample render emits one `@graph` per page with on-page-resolving `@id` references matching the recommendation.
- [ ] All producer tokens are resolved to real values; no placeholders remain.
- [ ] Declared-but-missing input HALTs with the exact operator-facing message; no-binding flows use the library fallback.

## Constraints And Exclusions

Scope-agnostic renderer only; per-scope entity coverage is verified in `04s-multi-scope-conformance`. No producer changes. Inherited operator-locked decisions: token resolution from existing build data; declared-but-missing → HALT (Choice B); framework-only.

## Done Means

`dev-build-astro` builds pages by rendering the producer's `@graph` spec faithfully with resolved tokens, and only falls back to the generic library when no schema spec is bound.

## Grounding Anchors

- .claude/skills/dev-build-astro/SKILL.md
- .claude/skills/dev-build-astro/libraries/seo-structured-data.md
- .claude/skills/test-audit-technical-seo/subroutines/planning/schema-recommendation.md
- .claude/skills/dev-build-astro/subroutines/phases/content-extraction.md
- .claude/docs/reference-index.md
- issue-series-structure.md - the structural reference this series materialization honors.

## Doc/Code Tensions

- `seo-structured-data.md` presents a from-scratch flat generator as the build's schema source, contradicting the producer's `@graph`/`@id` spec — confirmed; this leaf inverts the source of truth to the spec.
- The producer emits tokenized URLs while the acceptance demands "no placeholder tokens" — resolved by the operator-locked decision to resolve tokens from existing build data at render time.

## Addendum Log

- Materialized from parent seed `issues/open/fix-upgrade-schema.md` during the schema-handoff-and-scope series import; planning grill pass ran at the series level (token resolution from existing build data; declared-but-missing → HALT with exact message; framework-only).
