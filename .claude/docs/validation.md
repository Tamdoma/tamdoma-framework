# Validation System

The framework uses layered validation instead of one monolithic gate.

## Main Layers

1. Skill-level checklists
2. YAML and frontmatter validation
3. Handoff and input-manifest validation
4. Completion judgment
5. State-machine and checkpoint enforcement
6. Priority-based enforcement rules
7. Gate management
8. Deterministic deliverable verification
9. Skill-specific verification-gate scripts

## Handoff Validation

Hooks validate handoffs against the live skill contract.

Checks include:
- required handoff fields
- mode and phase shape
- required inputs, checked against the receiving procedure's own manifest only (see [handoff-schema.md](../workflow/orchestrator/handoff-schema.md#warnings))
- path safety
- `operator_invariant_refs` propagation for active workspace `INV-N.md` declarations
- one-of and conditional requirements

Parallel-execution handoffs are also checked before spawn. A `parallelizable: true` skill with `unit_execution.batching` must enter `batch/*`, `units/*`, or an explicitly listed `unit_execution.allowed_prep` target. A `parallelizable: true` skill with `parallel_mode: internal` must enter its internal parallel lane rather than `phases/whole-skill-default`. A collapsed target such as `phases/whole-skill-default` is blocked with `PARALLEL_EXECUTION_MANDATE_VIOLATION` unless the handoff carries `options.parallel_override` with `reason`, `authorized_by`, and `applies_to_round`. Valid override uses are recorded as `parallel-mandate-override` notices, and their audit fields survive in structured form through `DiagnosticEntry.meta` on `RuleResult.notices[]`.

## Gate Types

| Gate | Behavior | Purpose |
|------|----------|---------|
| `checkpoint_gate` | Manual | Post-phase user approval |
| `parallel_override` | Consumed | Sequential execution override |

## Static Contract Gates

| Gate | Scope | Status |
|------|-------|--------|
| `nav-closure` | Built indexable routes must be resident in `_navigation-spec.json` or declared in `.navigation-closure-intent.json`. | Build-gate enforced by `dev-build-astro/verification-gates.json`, bound to the build-producing routes (`default`, `build-verify`, `page-assembly-finalize`); fixture-enforced through `test:nav-closure`. |
| `href-gate` | Every internal href in the built dist must point at a built route, a real file in dist, or a `_redirects` chain whose final target exists. | Build-gate enforced by `dev-build-astro/verification-gates.json`, bound to the build-producing routes (`default`, `build-verify`, `page-assembly-finalize`); fixture-enforced through `test:href-gate`. |
| Producer-consumer binding validator | Declared `produces[].consumers[]` entries use one producer-owned variant: deliverable bindings name a typed consumer manifest input that appears in routed blueprint phase `inputs:`, while shared-state bindings name one stored field and one external record field. Non-object and malformed frontmatter entries become stable `SHARED_STATE_BINDING_INVALID` findings rather than scanner exceptions. | Fixture-enforced through `hooks:selftest`, plus a blocking live-repository scan (`scanLiveProducerConsumerBindings`) in that selftest. |
| Write-lane reachability validator | Every declared `produces[].output_path_pattern` must materialize to a permitted path, and every valid registered skill must have a category-matched direct log lane. Consumer-less `produces` entries declare mandatory self-writes rather than downstream bindings. | Fixture-enforced through `hooks:selftest`, plus `scanLiveWriteLaneReachability()` over the live registry; failures block `framework:verify`. |
| Route contract validator | The blueprint phase `route:` key resolves against the skill's `routes:` frontmatter map; unknown routes block as `phase-route-unknown`, and `outputs.deliverable_dir` must cover the resolved route's declared `outputs_written` candidates. Handoffs carrying removed fields (`subroutines`, `libraries`, `outputs.deliverable_path`) block with stable removal codes. | Fixture-enforced through `handoff-schema-subroutine-contracts.test.ts`, including a blocking live scan. |
| Shared handoff-fixture validator | Every `.claude/skills/*/fixtures/handoffs/*.json` file is evaluated by `validateHandoffSchema`; ordinary fixtures must pass and `invalid-*` fixtures must fail. | Lens connector and activate-partner findings block; findings for other skills are structured warnings with stable codes through `hooks:selftest`. |
| Fixture sandbox wiring | The root `bunfig.toml` `[test] preload` installs the spec sandbox for every `bun test` run from the repo root; `hooks:selftest` runs `bun test --isolate --parallel` (worker files, fresh sandbox root per file) and `hooks:parity` runs `bun test --isolate`. | Blocking construction and assertion regressions in `spec-sandbox-paths.test.ts` and `hooks-selftest-hermeticity.test.ts`. |
| Fixture hermeticity scan | Hook tests and their harness must route `.spec/` state through the canonical sandbox seam and must propagate the redirected root to spawned child processes. | Blocking construction, assertion, and source-scan regressions in `spec-sandbox-paths.test.ts` and `hooks-selftest-hermeticity.test.ts`. |
| `schema-conformance` | Every route the bound schema-recommendations plan binds — noindex included — must carry the plan's entities, `@id` patterns, and relationships with same-page `@id` resolution and no residual declared tokens; JSON-LD packaging counts are `SCHEMA_REVIEW` findings that do not block. | Build-gate enforced by `dev-build-astro/verification-gates.json`, bound to the build-producing routes (`default`, `build-verify`, `page-assembly-finalize`); fixture-enforced through `test:schema-conformance`. |

Handoff-schema tests may inject a resolved effective-phase fixture at the validator boundary. The production default still resolves the active consumer state and continues to block `handoff-blueprint-mismatch`; `fixture-consumer-state-isolation.test.ts` proves both paths independently.

The composition-coverage build gate (`dev-build-astro/scripts/verify-composition-coverage.js`) additionally enforces section required fields (`SECTION_FIELD_EMPTY` for roles with `required_fields[]` in the section-shape contract), consumed canonical datasets (a `dataSource` section's generated dataset must exist and parse to a non-empty top-level JSON array; a parse failure counts as a violation), a mandatory explicit per-page variant for the `related-page-routes` projection, and dataSource-owned defining props (composition `props` cannot supply `links` on a `related-links` section). The dataset and props checks reuse the existing `dataSource projection ...` and section-violation message families and introduce no new HALT codes.

The gate also owns section content purity and hero H1 label-duplication on JSON data entries (custom and template paths): registered narrative field paths (`NARRATIVE_FIELD_PATHS_BY_ROLE` in `lib/composition/section-contract.js`) must not carry disclaimer/legal copy — a fully-parenthesized whole entry or a `DISCLAIMER_PHRASES` match HALTs with `SECTION_DISCLAIMER_IN_NARRATIVE`; the sanctioned home is the `disclaimer` field on `client-gallery`/`child-listing` — and a hero H1 starting with a same-entry label value plus a separator and a non-empty remainder HALTs with `HERO_H1_EYEBROW_DUPLICATION` (exact equality passes; a prop named `eyebrow` never fails by name). The H1 carrier resolves through the approved component render: with a binding, the shown props interpolated inside `<h1>`; without a binding, the extractor's heading slots; without component evidence, the check skips and the Gate 12 component gap owns the finding. These two checks cover JSON data entries only; the TS-heuristic extraction lane cannot present entry strings deterministically and is not covered. Fixture-enforced through `test:section-content-purity`.

The nav-closure build gate emits `NAV_CLOSURE_ORPHAN_PAGE:<route>` for indexable built routes absent from navigation and the intent manifest, `NAV_CLOSURE_INTENT_MALFORMED:<detail>`, `NAV_CLOSURE_INTENT_SCHEMA_MISMATCH:<version>`, `NAV_CLOSURE_INTENT_STALE:<route>:<not-built|nav-resident|noindex>`, and `NAV_CLOSURE_SPEC_INVALID:<detail>`. The rendered logo anchor counts as a closure href source through `nav.logo?.href ?? '/'`; if a project points the logo elsewhere, `/` must be linked elsewhere or declared in `.navigation-closure-intent.json`.

The href-gate build gate emits `HREF_TARGET_MISSING:<page>:<href>:<detail>` for an internal href whose target is not a built route, not a real file in dist, and not a `_redirects` chain ending at an existing target, where detail is `no-built-file`, `redirect-terminal-missing`, `redirect-loop`, `invalid-url`, or `invalid-pathname`; and `HREF_TARGET_UNPROVEN:<pattern>:<count>:<examples>` once per route pattern it cannot prove, which never fails on its own. It reads hrefs from every built page, including noindex pages. Malformed `_redirects` entries block with `HREF_REDIRECT_INVALID:<line>:<rule>` while scanning the remaining links.

## Write-Lane Enforcement

Write/Edit keeps the orchestrator-output guard ahead of the `.spec/` path decision. Exact catalog lanes remain structurally checked, and framework-owned namespaces accept only their cataloged shapes. A canonical log path is authorized for every valid registered skill when its path names the exact skill and its category equals the registry category. This is contract authority, not caller identity; aliases, malformed registry entries, the legacy workspace category-first layout, and the non-canonical `admin` category remain blocked.

After a validated Skill dispatch, a declared-output window may override only a `blocked: true` skill-output classification for that handoff's exact `log_path` and descendants of `deliverable_dir`. The user-phase shared-business denial and existing structural carve-outs evaluate first. Windows are keyed by normalized handoff path and close at dispatch completion. Registry-inline handoff skills complete through their Return recheck; a pinned fork-context skill the host ran inline closes at reconcile. Windows expire after an absolute 60 minutes; they authorize paths, not a caller identity. Admitted `outputs.business_paths` grant exact business-file authority to forked callers (non-empty agent id), after the from-client and symlink denials. Neither `log_path` nor `deliverable_dir` ever grants business authority. Strict window mutations own the window map, and legacy best-effort state writers preserve its current lock-covered value so a stale legacy snapshot cannot erase an open or resurrect a close.

The protected core blocks path traversal, every workspace-runtime path when no workspace is active, writes into a workspace other than the active one, the reserved workspace-runtime namespace root and workspace-name file boundaries, malformed paths in framework-owned namespaces, and high-confidence structured near-misses such as known bucket layouts and typo-map hits. The predecessor-owned root-scoped `/.spec/patches/[a-z0-9][a-z0-9._-]*\.patch` lane archives lowercase-named framework patches; there is no workspace-scoped equivalent. Every other `.spec/` path is allowed. An unmatched Write/Edit receives a structured PreToolUse advisory derived from the same live pattern catalog, including the applicable `user/` lane for freeform material. This is steering, not containment: consumer-space drift is accepted so legitimate new paths do not require allowlist ceremony.

The reachability scan covers declared Write/log contracts. A business `produces` entry counts as reachable only when it is an exact file declared by that skill, outside `from-client/`. The scan does not claim caller identity or observe filesystem writes performed inside a connector process.

Enforcement-bearing Write/Edit and Skill adapters use the required stdin reader and block malformed protocol JSON or their own resolution/classification failures with the original error. Observational PostToolUse remains intentionally fail-open: `posttool-skill.ts` logs processing errors without retroactively failing completed work. Step commits are synchronous and fail-open: a commit failure prints the git command, exit code, and stderr without failing the completed work. Only files new or changed since the dispatch-start baseline commit; pre-existing changes, drifted proven files, and paths under unproven or overlapping roots hold uncommitted with their reason printed.

## Post-Skill Verification

After a skill completes, hooks perform deterministic verification before progression:
- execution log exists and is non-empty
- handoff output paths exist on disk
- resolved route and unit obligations, plus structured log-facts outputs and inventory, exist on disk
- shared outputs promote successfully before phase advancement

Placeholder wording in deliverables is not a hook check; unfinished authored content is judged by `test-audit-deliverable`.

Those checks are infrastructure, not a separate policy tier.

## Explicit Verification Phases

Blueprint authors model deeper verification explicitly with `test-verify` phases.

Use those phases after work that:
- reshapes content into structured data
- expands outlines into final copy
- maps content into component references
- renders HTML or another fidelity-sensitive build

`verify/nav-render-coverage` is the render-time verifier for `navigation-spec-v1`; it complements `MISSING_NAV_SPEC`, `NAV_COVERAGE_FAILED`, and `NAV_PARITY_DRIFT` by checking built HTML for typed dropdown and mega-menu panel markers plus sampled nested labels and hrefs.

Every `test-verify` verdict must carry `coverage_basis` (`scope` of `census` or `sample`, `surface`, `renditions`). A verdict without it is invalid, and report validation rejects verdicts lacking it.

## Checkpoint Behavior

Checkpoint gates are stored in `.hook-state.json` as `checkpoint_gate` entries. They enforce mandatory user approval at phase boundaries marked `checkpoint: true` in the blueprint.

## Hook Areas

Key hook surfaces:
- `/.claude/hooks/pretool/`
- `/.claude/hooks/posttool/`
- `/.claude/hooks/validation/`
- `/.claude/hooks/infrastructure/`
