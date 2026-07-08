# Implementation Brief

## Inherited Intent Snapshot

Requested change: Add a build-time navigation-closure invariant as a new standalone blocking gate: every routable, indexable, non-excluded page must be resident in the canonical navigation inventory (`_navigation-spec.json`, `navigation-spec-v1`), and every internal navigation href must resolve to a route that actually builds.
Execution outcome sought: `NAV_CLOSURE_ORPHAN_PAGE:<route>` and `NAV_CLOSURE_DANGLING_TARGET:<href>` HALT the build; deliberately non-navigable indexable routes ship only through auditable `.navigation-closure-intent.json` rows; navigation-spec walking gains exactly one production-code owner.
Why this implementation matters now: A consumer site shipped an orphaned routable page and a missing expected page while every existing blocking gate passed; manual scrubbing was the only detector.
Constraints and exclusions: No external-site parity oracle; no content-depth heuristics; no consumer file paths as contract; `related-page-routes` projection semantics survive promotion byte-for-byte; the closure walk is a separate, closure-only export.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths — one single-file helper, one gate on the archetype-intent skeleton, no new schema library, no route-graph abstraction.
Execution trigger: Planning synthesis approved (Decisions 1–5); both implementation consultant rounds complete; this brief synthesized and awaiting execution approval.

## Implementation Scope

- New shared helper `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js` (single file, CommonJS), the sole executable owner of navigation-spec walking and href normalization.
- New standalone gate `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js` on the `verify-archetype-intent.js` structural skeleton, with `--self-test` fixtures under `scripts/fixtures/nav-closure/`.
- Registration entry `nav-closure` in `.claude/skills/dev-build-astro/verification-gates.json`.
- Fixture-runner import: `verify-canonical-data-source-fixtures.js` consumes the promoted projection export and drops its inline copy.
- `.navigation-closure-intent.json` manifest contract (`schemaVersion: 1`, `routes: [{route, reason}]`).
- `package.json`: `test:nav-closure` script added and chained into `framework:verify`.
- Doc updates: `validation.md`, `canonical-data-sources.md`, `subroutines/phases/verification-gates.md`, blueprint `## Phase Contracts` row, `reference-index.md` rows at merge time.

## Synthesized Decisions

All planning decisions carry forward unchanged. The consultant round settled three implementation-level questions and amended one planning detail:

1. **Gate registration takes three inputs (amendment to planning Decision 5's arg list).** `_navigation-spec.json` lives in the composition maps directory, not under the project path (`dev-build-astro/SKILL.md` input contract: "Also contains _navigation-spec.json for navigation hierarchy"), matching `composition-coverage` and `architecture-compliance` which both receive `--composition-maps-path ${composition_maps_path}`. Registration args: `["${project_path}", "--composition-maps-path", "${composition_maps_path}", "--navigation-closure-intent-path", ".navigation-closure-intent.json"]`. Both consultants converged here (Claude surfaced it; Codex conceded in rebuttal).
2. **Root route `/` is resident via the logo/default closure href, not via a hard-coded exemption.** The canonical header renders a brand anchor `href={nav.logo?.href ?? '/'}` unconditionally (`kit/typed-header-template.astro` line 86), so the closure walk counts `spec.logo?.href ?? '/'` as an href source with `source: "logo"` metadata. This keeps `/` inside the same route-evidence model as every other page, gives the most prominent link on every page dangling-target validation (an exemption would leave a broken logo href unchecked), and honestly flags `/` as orphaned if a project points its logo elsewhere and nothing else links `/`. The dispatch-table objection (logo is not a nav entry kind) is answered by metadata + docs: the walk documents logo as a rendered-anchor source, not a spec entry kind. Root-route fixture asserts residency-via-default and that an explicit href to `/` is still dangling-checked.
3. **Absent inputs have distinct, precedented postures.** Absent `_navigation-spec.json` → vacuous pass with a pinned printed notice (`nav-closure: no _navigation-spec.json at <path>; closure not asserted`) — this mirrors the live nav-render verifier, which records a vacuous PASS when the spec is "absent, empty, or `allow_flat_navigation_fallback: true`" (`test-verify/subroutines/verify/nav-render-coverage.md` step 1). Codex's request to condition the vacuous pass on the flat-fallback flag is not implementable at gate level: the flag lives in agent handoff options (`subroutines/phases/content-extraction.md`), not in any file the script receives; the loud pinned notice plus the fact that a miswired `composition_maps_path` also breaks the sibling composition gates covers the misconfiguration concern. Absent `.navigation-closure-intent.json` → empty exclusion set (operator-authored intent, unlike the pipeline-generated `.indexability-intent.json` whose absence HALTs in `verify-archetype-intent.js`); present-but-malformed always HALTs.
4. **The promoted normalizer keeps its name and bytes.** `normalizeRouteHref` moves unmodified under its existing name (the fixture runner also calls it directly in assertions); internal-vs-skip href classification lives in a separate helper function, not folded into the normalizer. Codex's `normalizeNavigationHref` rename-and-classify shape is rejected as exactly the widening the two-named-walks guardrail prevents. Case alignment: `normalizeRouteHref` lowercases, `normalizePathname` does not — the gate lowercases the normalized route pathname on its side of set membership.
5. **Dangling target set = expected ∪ noindex.** A nav link to a noindex utility route is a valid built target; only the orphan predicate auto-exempts noindex routes (Codex conceded, matching `verify-sitemap.js`'s use of `noindex` for sitemap membership only).

## Non-Goals

- No widening of `related-page-routes` projection semantics; `projectCountyGroupedCities` stays inline in the fixture runner (fixture-local, not navigation-spec walking).
- No generalized route-graph abstraction, schema library, or module-system change (repo stays CommonJS).
- No extension of `verify-composition-coverage.js`; the closure gate is standalone.
- No dist-HTML anchor scanning; closure is spec-level against the meta-slice route set.
- No browser-grade URL handling: path-style hrefs only; absolute-external, protocol-relative, fragment-only, `tel:`, `mailto:` are skipped with classification, never guessed at.

## Deliverables

- `scripts/lib/navigation/index.js` exporting `normalizeRouteHref`, `projectRelatedPageRoutes` (with internal `pageRouteSlug`), `collectNavigationClosureHrefs`, `loadNavigationSpec`.
- `scripts/verify-nav-closure.js` with `--self-test` and ten fixtures under `scripts/fixtures/nav-closure/`.
- `verification-gates.json` `nav-closure` entry: `blocking: true`, `phases: ["development"]`, three-input args, `timeout_ms: 15000`.
- Updated `verify-canonical-data-source-fixtures.js` (helper import; inline trio deleted; seven fixtures pass unchanged).
- `package.json` `test:nav-closure` script chained into `framework:verify`.
- Doc updates per Workstream 6 below.

## Risks

- **Case mismatch is the likeliest silent bug**: without gate-side lowercasing of `normalizePathname` output, mixed-case routes false-positive as orphans. Pinned by a case variant inside the trailing-slash normalization fixture.
- **Vacuous pass on absent spec could mask a miswired `composition_maps_path`**: mitigated by the pinned notice output (fixture-asserted, not a bare pass) and by sibling composition gates failing on the same miswiring.
- **Deleting the inline fixture-runner trio can miss the runner's direct `normalizeRouteHref` assertion calls**: Step 2 runs the full canonical-data-source fixture suite before any new behavior lands.
- **Dangling predicate against `expected` alone would HALT legitimate builds** (nav links to noindex utility routes): the noindex-auto-exempt fixture includes a nav href to a noindex route to pin the ∪ posture.
- **Logo-source residency surprises a project whose logo points away from `/`**: `/` is then honestly reported orphaned; remedy is a manifest row or a nav link. Documented in `validation.md` alongside the HALT codes.

## Ordered Execution Structure

Regression-first: the seven existing fixtures must be green through the promoted helper before any closure behavior exists.

### Step 1 — Shared helper `scripts/lib/navigation/index.js`
- [x] `normalizeRouteHref(href)` moved byte-for-byte from `verify-canonical-data-source-fixtures.js` under its existing name.
- [x] `projectRelatedPageRoutes(navigationSpec, pageHref)` moved byte-for-byte with internal `pageRouteSlug`; three-container order (dropdown `groups[]` → mega-menu `categories[]` → `footer.columns[]`), normalized self-exclusion, family-of-one empty array, non-resident `null` all preserved.
- [x] `collectNavigationClosureHrefs(navigationSpec)` returning `{href, label, container, source}` entries for: `logo.href ?? "/"` (`source: "logo"`), top-level `link` and `cta` hrefs, dropdown trigger hrefs (`item.href` present), dropdown group `headerHref` where `headerClickable`, dropdown group items, mega-menu trigger hrefs, mega-menu category items, `footer.columns[].links`.
- [x] Separate internal-vs-skip classification function (internal = path-style starting `/`, not `//`; skip absolute URLs, fragments, `tel:`, `mailto:`) — not inside `normalizeRouteHref`.
- [x] `loadNavigationSpec(specPath)`: parse + `$schema === "navigation-spec-v1"` + `desktop.items` array structural check; typed error result the gate maps to `NAV_CLOSURE_SPEC_INVALID`.

### Step 2 — Fixture-runner import (regression gate)
- [x] `verify-canonical-data-source-fixtures.js` requires the helper; inline `normalizeRouteHref`/`pageRouteSlug`/`projectRelatedPageRoutes` deleted (including the runner's direct normalizer assertion calls now hitting the import).
- [x] `bun run test:canonical-data-sources` — all seven existing fixtures pass unchanged before proceeding.

### Step 3 — Gate `scripts/verify-nav-closure.js`
- [x] Archetype-intent skeleton: `parseArgs`, manifest reader, `verifyProject`, `reportFindings` (findings to stderr, count summary, exit 1), `--self-test`.
- [x] Inputs: `<project-path>`, `--composition-maps-path`, `--navigation-closure-intent-path`.
- [x] Manifest load: absent → empty exclusion set; malformed JSON → `NAV_CLOSURE_INTENT_MALFORMED:<detail>`; wrong `schemaVersion` → `NAV_CLOSURE_INTENT_SCHEMA_MISMATCH:<version>`; missing route/reason strings → malformed.
- [x] Spec load from composition maps path: absent → vacuous pass printing `nav-closure: no _navigation-spec.json at <path>; closure not asserted`; invalid → `NAV_CLOSURE_SPEC_INVALID:<detail>`.
- [x] Routes: `extractMetaSlice(path.join(projectPath, "dist"))` → `expectedRoutes(records)` → `{expected, noindex}`; route equality via `normalizePathname` output lowercased gate-side.
- [x] Resident set: `collectNavigationClosureHrefs` filtered to internal hrefs, normalized via `normalizeRouteHref`.
- [x] Orphan pass: each route in `expected` not in resident set and not in manifest routes → `NAV_CLOSURE_ORPHAN_PAGE:<route>` (no `/` special case — residency arrives via the logo/default href).
- [x] Dangling pass: each internal closure href not in expected ∪ noindex → `NAV_CLOSURE_DANGLING_TARGET:<href>` (original href reported).
- [x] Stale-manifest pass: declared route not built, nav-resident, or noindex → `NAV_CLOSURE_INTENT_STALE:<route>:<not-built|nav-resident|noindex>`.
- [x] Success output names every applied exclusion with route + reason.

### Step 4 — Registration and package wiring
- [x] `verification-gates.json`: `nav-closure`, `blocking: true`, `phases: ["development"]`, `script: "scripts/verify-nav-closure.js"`, `args: ["${project_path}", "--composition-maps-path", "${composition_maps_path}", "--navigation-closure-intent-path", ".navigation-closure-intent.json"]`, `timeout_ms: 15000`, description.
- [x] `package.json`: `test:nav-closure` running the gate self-test; chained into `framework:verify` beside the other dev-build-astro gate fixtures.

### Step 5 — Fixtures (`scripts/fixtures/nav-closure/`, ten cases)
- [x] `orphan-page` HALT; `dangling-target` HALT; `declared-exclusion` pass (exclusion named in output); `closed-graph` pass (including a non-clickable dropdown parent with `href: null`); `noindex-auto-exempt` pass (includes a nav href to a noindex route pinning the ∪ target set); `trailing-slash` normalization pass (includes a mixed-case route variant pinning gate-side lowercasing); `stale-exclusion` HALT; `malformed-manifest` HALT; `root-route` pass (resident via logo/default href); `spec-absent` vacuous pass (pins the notice line).

### Step 6 — Docs
- [x] `.claude/docs/validation.md`: `NAV_CLOSURE_ORPHAN_PAGE`, `NAV_CLOSURE_DANGLING_TARGET`, `NAV_CLOSURE_INTENT_MALFORMED`, `NAV_CLOSURE_INTENT_SCHEMA_MISMATCH`, `NAV_CLOSURE_INTENT_STALE`, `NAV_CLOSURE_SPEC_INVALID`, plus the logo-source residency note.
- [x] `.claude/docs/canonical-data-sources.md`: global closure documented as a blocking build contract; the "fixtures exercise an inline reference implementation" sentence rewritten to reflect the shared-helper import.
- [x] `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`: `nav-closure` row.
- [x] Blueprint `## Phase Contracts`: blocking row with `enforced_by: skill-gate-script`.
- [x] `.claude/docs/reference-index.md` rows for the new script, helper, fixtures, and changed docs at merge time.

## Review Addendum

### Review - Codex

- Last review date: 2026-07-08
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: I-ready
- Merge readiness: not yet merge-ready
- Summary: Implementation matched the plan after QA fixes for valid non-clickable panel parent `href: null` specs and default-logo root residency fixture coverage.

#### Fix Checklist
- [x] `loadNavigationSpec` must accept the documented `navigation-spec-v1` non-clickable parent shape where dropdown and mega-menu `href` is `null` or omitted, while still collecting only string trigger hrefs.
  - [x] Add or update a nav-closure fixture with a dropdown or mega-menu parent `href: null` and a built child route that should pass.
  - [x] Verify `bun run test:nav-closure` after the fixture and loader fix.
- [x] Strengthen the `root-route` fixture so default logo residency is uniquely exercised instead of being satisfied by an explicit top-level Home link.

## Regression Checklist

- [x] Seven existing canonical-data-source fixtures pass unchanged through the imported helper (`bun run test:canonical-data-sources`).
- [x] `bun run test:sitemap-shape` green (shared `sitemap-slice.js` untouched).
- [ ] `composition-coverage` and `archetype-intent` self-tests green (no coupling introduced).
- [x] `bun run test:nav-closure` green across all ten fixtures.
- [x] `bun run hooks:typecheck` green.
- [ ] `framework:verify` chain green end-to-end with the new script included.

## Rollout Notes

The gate is `blocking: true` from day one per the operator-locked planning decision. Existing consumer projects with orphaned indexable routes will HALT on their next development-phase build; the remediation path (add a nav entry, or declare a `.navigation-closure-intent.json` row with a reason) is printed in the finding output. Flat-fallback consumers are unaffected (vacuous pass with notice). The absent-manifest-equals-empty posture means no consumer needs to ship a ceremony file.

## Done Means

A framework build with an unreachable shipped page or a dead navigation entry HALTs with a named finding, deliberately non-navigable routes ship only through declared auditable exclusions, and navigation-spec walking has exactly one production-code owner imported by both the closure gate and the fixture runner.

## Grounding Anchors

- `.claude/skills/dev-build-astro/SKILL.md` - input contract placing `_navigation-spec.json` in `composition_maps_path`; grounds the three-input registration amendment.
- `.claude/skills/dev-build-astro/verification-gates.json` - registry shape; `${composition_maps_path}` precedent (`composition-coverage`, `architecture-compliance`).
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` - promotion source (`normalizeRouteHref`, `pageRouteSlug`, `projectRelatedPageRoutes`) and direct-normalizer assertion calls.
- `.claude/skills/dev-build-astro/scripts/sitemap-slice.js` - `expectedRoutes`/`normalizePathname` exports; no-lowercase pathname posture grounding the gate-side case alignment.
- `.claude/skills/_shared/libraries/meta-slice/index.js` - `extractMetaSlice` route/robots records.
- `.claude/skills/dev-build-astro/scripts/verify-archetype-intent.js` - gate structural skeleton; pipeline-generated-manifest HALT posture the closure manifest deliberately diverges from.
- `.claude/skills/dev-build-astro/kit/typed-header-template.astro` - unconditional brand anchor `nav.logo?.href ?? '/'` (line 86) and dropdown/mega-menu trigger `href={item.href}` branches; grounds the logo-source residency decision and the trigger-href walk coverage.
- `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` - nav entry kinds, mobile `inherit` contract, flat-fallback vacuous-pass smoke item.
- `.claude/skills/test-verify/subroutines/verify/nav-render-coverage.md` - live vacuous-PASS precedent for absent/empty spec; grounds the absent-spec posture.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` - `allow_flat_navigation_fallback` lives in handoff options, not a gate-readable file; grounds rejecting flag-conditioned vacuous pass.
- `.claude/skills/dev-build-astro/scripts/lib/composition/canonical-data-source.js` - `navigation-spec-v1` literal; `scripts/lib/` domain-folder placement precedent.
- `package.json` - `"type": "commonjs"`; `test:*` → `framework:verify` chain pattern.
- `.claude/docs/validation.md` - HALT vocabulary home.
- `.claude/docs/concepts.md` - Phase Contracts `enforced_by: skill-gate-script` classification.
- `.claude/docs/canonical-data-sources.md` - inline-reference-implementation sentence updated by this change.

## Doc/Code Tensions

- Planning Decision 5 lists gate args as `${project_path}` + `--navigation-closure-intent-path` only, but the live `SKILL.md` input contract places `_navigation-spec.json` in `composition_maps_path`; the registration is amended to three inputs. (diverged from planning arg list; resolved by Synthesized Decision 1)
- `typed-nav-rendering.md` defines the nav dispatch table without the logo, while `typed-header-template.astro` renders the logo as an unconditional anchor; resolved by counting the logo href as a rendered-anchor closure source with `source: "logo"` metadata, documented as distinct from spec entry kinds. (tension recorded; resolved by Synthesized Decision 2)
- `verify-archetype-intent.js` HALTs on an absent manifest while the closure gate treats absence as an empty exclusion set; deliberate divergence justified by pipeline-generated vs operator-authored manifest provenance, recorded in `validation.md` wording. (deliberate divergence; Synthesized Decision 3)
- `canonical-data-sources.md` still describes the fixtures as exercising an inline reference implementation; becomes false at Step 2 and is rewritten in Step 6 of the same change. (pre-registered; carried from planning)

## Addendum Log

- 2026-07-08: Scaffold created at issue import; awaited planning approval.
- 2026-07-08: Implementation synthesis — both independent positions and both rebuttals merged. Crossed root-route concessions resolved for the logo/default-href evidence model; absent-spec vacuous pass grounded in the nav-render-coverage precedent (flag-conditioning rejected as not gate-readable); three-input registration, untouched-normalizer promotion, expected ∪ noindex dangling target set, and `test:nav-closure` wiring adopted; fixture corpus fixed at ten cases.
- 2026-07-08: Review - Codex (GPT-5 Codex) — implementation QA found the loader rejects valid dropdown/mega-menu parent `href: null` specs and the root-route fixture does not uniquely prove default-logo residency. Verified `test:canonical-data-sources`, `test:sitemap-shape`, `test:nav-closure`, `hooks:typecheck`, `contracts:verify`, and `docs:audit-drift`; `framework:verify` remains blocked later by the unrelated `test:mockup-refine` baseline mismatch reported by the implementer.
- 2026-07-08: Codex fixed QA findings by accepting null panel-parent hrefs in the nav spec loader, updating the closed-graph fixture to cover `href: null`, and strengthening the root-route fixture to rely on default logo residency; reran `test:nav-closure` and `test:canonical-data-sources`.
