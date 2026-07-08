# Validation System

The framework uses layered validation instead of one monolithic gate.

## Main Layers

1. Skill-level checklists
2. YAML and frontmatter validation
3. Handoff and input-manifest validation
4. Placeholder detection
5. State-machine and checkpoint enforcement
6. Priority-based enforcement rules
7. Gate management
8. Checksums
9. Deterministic deliverable verification
10. Skill-specific verification-gate scripts

## Handoff Validation

Hooks validate handoffs against the live skill contract.

Checks include:
- required handoff fields
- mode and phase shape
- required inputs
- path safety
- `verified_inputs`
- `operator_invariant_refs` propagation for active workspace `INV-N.md` declarations
- one-of and conditional requirements

Parallel-execution handoffs are also checked before spawn. A `parallelizable: true` skill with `unit_execution.batching` must enter `batch/*`, `units/*`, or an explicitly listed `unit_execution.allowed_prep` target. A `parallelizable: true` skill with `parallel_mode: internal` must enter its internal parallel lane rather than `phases/whole-skill-default`. A collapsed target such as `phases/whole-skill-default` is blocked with `PARALLEL_EXECUTION_MANDATE_VIOLATION` unless the handoff carries `options.parallel_override` with `reason`, `authorized_by`, and `applies_to_round`. Valid override uses are recorded as `parallel-mandate-override` notices, and their audit fields survive in structured form through `DiagnosticEntry.meta` on `RuleResult.notices[]`.

## Gate Types

| Gate | Behavior | Purpose |
|------|----------|---------|
| `spawn_gate` | Consumed | Input validation hold |
| `checkpoint_gate` | Manual | Post-phase user approval |
| `pending_halt` | Manual | Missing input resolution |
| `parallel_override` | Consumed | Sequential execution override |
| `pending_log_read` | Consumed | Log consumption enforcement |

## Static Contract Gates

| Gate | Scope | Status |
|------|-------|--------|
| `nav-closure` | Built indexable routes must be resident in `_navigation-spec.json` or declared in `.navigation-closure-intent.json`, and every internal navigation href must resolve to a built route. | Development gate enforced by `dev-build-astro/verification-gates.json`; fixture-enforced through `test:nav-closure`. |
| Producer-consumer binding validator | Declared `produces[].consumers[]` deliverables must name a typed consumer manifest input and appear in routed blueprint phase `inputs:`. | Fixture-enforced through `hooks:selftest`, plus a blocking live-repository scan (`scanLiveProducerConsumerBindings`) in that selftest that fails `framework:verify` on any unbound live `produces[].consumers[]` deliverable. |
| `schema-conformance` | Bound schema-recommendations builds must emit exactly one JSON-LD script containing one Schema.org `@graph` per indexable route, preserve same-page `@id` resolution, and leave no producer tokens behind. | Development gate enforced by `dev-build-astro/verification-gates.json`; scope-specific entity coverage is fixture-enforced through `test:schema-conformance` while live mode remains structural until route-to-page-type derivation is owned by the bound artifact contract. |

The composition-coverage build gate (`dev-build-astro/scripts/verify-composition-coverage.js`) additionally enforces section required fields (`SECTION_FIELD_EMPTY` for roles with `required_fields[]` in the section-shape contract), consumed canonical datasets (a `dataSource` section's generated dataset must exist and parse to a non-empty top-level JSON array; a parse failure counts as a violation), a mandatory explicit per-page variant for the `related-page-routes` projection, and dataSource-owned defining props (composition `props` cannot supply `links` on a `related-links` section). The dataset and props checks reuse the existing `dataSource projection ...` and section-violation message families and introduce no new HALT codes.

The gate also owns section content purity and hero H1 label-duplication on JSON data entries (custom and template paths): registered narrative field paths (`NARRATIVE_FIELD_PATHS_BY_ROLE` in `lib/composition/section-contract.js`) must not carry disclaimer/legal copy — a fully-parenthesized whole entry or a `DISCLAIMER_PHRASES` match HALTs with `SECTION_DISCLAIMER_IN_NARRATIVE`; the sanctioned home is the `disclaimer` field on `client-gallery`/`child-listing` — and a hero H1 (`heading`, `headingLine1`(+`headingLine2`)) starting with a same-entry `eyebrow`/`category`/`serviceCategory` label plus a separator and a non-empty remainder HALTs with `HERO_H1_EYEBROW_DUPLICATION` (exact equality passes). These two checks cover JSON data entries only; the TS-heuristic extraction lane cannot present entry strings deterministically and is not covered. Fixture-enforced through `test:section-content-purity`.

The nav-closure build gate emits `NAV_CLOSURE_ORPHAN_PAGE:<route>` for indexable built routes absent from navigation and the intent manifest, `NAV_CLOSURE_DANGLING_TARGET:<href>` for internal navigation hrefs that do not build, `NAV_CLOSURE_INTENT_MALFORMED:<detail>`, `NAV_CLOSURE_INTENT_SCHEMA_MISMATCH:<version>`, `NAV_CLOSURE_INTENT_STALE:<route>:<not-built|nav-resident|noindex>`, and `NAV_CLOSURE_SPEC_INVALID:<detail>`. The rendered logo anchor counts as a closure href source through `nav.logo?.href ?? '/'`; if a project points the logo elsewhere, `/` must be linked elsewhere or declared in `.navigation-closure-intent.json`.

## Post-Skill Verification

After a skill completes, hooks perform deterministic verification before progression:
- execution log exists and is non-empty
- declared outputs exist on disk
- deliverables listed in the log resolve on disk
- placeholder text is not present in canonical deliverables
- shared outputs promote successfully before phase advancement

Those checks are infrastructure, not a separate policy tier.

## Explicit Verification Phases

Blueprint authors model deeper verification explicitly with `test-verify` phases.

Use those phases after work that:
- reshapes content into structured data
- expands outlines into final copy
- maps content into component references
- renders HTML or another fidelity-sensitive build

`verify/nav-render-coverage` is the render-time verifier for `navigation-spec-v1`; it complements `MISSING_NAV_SPEC`, `NAV_COVERAGE_FAILED`, and `NAV_PARITY_DRIFT` by checking built HTML for typed dropdown and mega-menu panel markers plus sampled nested labels and hrefs.

## Content Quality Proper Nouns

`test-content-quality` validates authored writer markdown for source-backed person names, credentials, affiliations, and unit-spec meta-description length. `unit_specs_path` is required; every markdown output must match a unit spec whose `inputs.seo.description` is a string. Descriptions over 160 code points emit a blocking `meta-description-length` violation. Top-level unit-spec `content_origin: authored` includes a matched file in proper-noun scope and `content_origin: preserved` skips it; absent legacy `content_origin` remains `unknown` and uses directory fallback.

The runner builds the unit-spec index before resolving proper-noun evidence and requires `proper_noun_evidence_path` only when authored-scope content contains a qualifying candidate. Honorific candidates require either an honorific plus at least two capitalized name tokens or an honorific plus one capitalized token with a credential suffix, so bare product or brand forms such as `Dr. <Word>` do not require evidence. A malformed `content_origin`, missing matched spec, or missing `inputs.seo.description` halts with `INVALID_UNIT_SPECS`.

## Checkpoint Behavior

Checkpoint gates are stored in `.hook-state.json` as `checkpoint_gate` entries. They enforce mandatory user approval at phase boundaries marked `checkpoint: true` in the blueprint.

## Hook Areas

Key hook surfaces:
- `/.claude/hooks/pretool/`
- `/.claude/hooks/posttool/`
- `/.claude/hooks/validation/`
- `/.claude/hooks/infrastructure/`
