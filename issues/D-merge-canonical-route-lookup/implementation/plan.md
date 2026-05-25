# Implementation Plan - canonical-route-lookup

## Inherited Intent Snapshot

- Requested change: Implement the planning synthesis from `planning/plan.md` - extend canonical `dataSource` with two route-only projections (`service-family-routes`, `location-family-routes`), make page assembly the only route-prop broker, add an inline URL synthesis detector (referred to as Check 24 in user-facing output) to `verify-astro-architecture.js` backed by a seven-fixture lane and a sibling runner script, and ensure it BLOCKS via the existing `architecture-compliance` gate in `verification-gates.json`. Add the Universal Rule and Prohibited Operation row to `dev-build-astro/SKILL.md`.
- Execution outcome sought: After this implementation, an `.astro` file emitted under `src/components/` or `src/pages/` that builds an `href` via `.replace()` on a sibling slug family, or via template-literal route construction from sibling slugs, fails the post-build verification gate with the stable named violation code `INLINE_URL_SYNTHESIS`. Components that consume `route.href` from a canonical `dataSource` route projection or from per-route data pass.
- Why this implementation matters now: Planning synthesis is approved. The framework currently has no rule and no gate against inline URL synthesis. Until both land together, a future `dev-build-astro` blueprint walk can repeat the bug pattern that shipped on the offending consumer site.
- Constraints and exclusions: No middleware, no redirects, no consumer-app regex sweep, no Astro file-based routing change, no `arch-create-ia` changes, no rewrite of the existing offending consumer site, no multi-projection-per-section composition extension, no AST-grade verifier as a planning prerequisite.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Every new artifact in this issue slots into an existing pattern (canonical `dataSource` projections, the Step 2.6 single-writer pre-pass, the descriptive `checkX(projectPath)` helper shape used by the existing 23 checks, the fixture-folder + sibling-runner pattern). One new primitive added: a single `module.exports` line in `verify-astro-architecture.js` so the sibling runner can invoke the new check helper directly per fixture (justified under `## Doc/Code Tensions`).
- Execution trigger: Both implementation consultants have written substantive independent positions plus rebuttal addendums plus operator-invoked Round 2 responses; implementation synthesis is complete and awaiting operator approval before advancing to `I-ready`.

## Implementation Scope

Eleven file edits + one new fixture folder with seven fixtures + one new runner script. All changes live under `.claude/skills/dev-build-astro/`, `.claude/docs/canonical-data-sources.md`, and `.claude/docs/reference-index.md`. No changes outside `.claude/`.

In-scope files:

- `.claude/skills/dev-build-astro/SKILL.md` - Universal Rule + Prohibited Operation row.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` - Props Interface step + Validation checklist item.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` - route-projection import + typed `routes` prop pass.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` - Step 2.6 dispatcher extension + three HALT codes.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` - Gate 3 entry for the new check.
- `.claude/skills/dev-build-astro/verification-gates.json` - `description` field touch on the existing `architecture-compliance` gate (no new gate object).
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` - new `checkInlineUrlSynthesis(projectPath)` helper, wired into the main runner alongside the existing 23 check helpers, plus a single `module.exports = { checkInlineUrlSynthesis }` line so the sibling fixture runner can invoke it directly.
- `.claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js` - new runner script that `require()`s the exported helper and invokes it per fixture with hardcoded expected exit codes and literal `INLINE_URL_SYNTHESIS` substring matches.
- `.claude/skills/dev-build-astro/test/route-source-fixtures/` - new folder with seven fixtures.
- `.claude/docs/canonical-data-sources.md` - new `## Route Projections` block.
- `.claude/docs/reference-index.md` - rows for the new fixture folder, runner script, and extension annotations.

## Non-Goals

- Multi-projection-per-section composition shape extension.
- AST-grade verifier upgrade as a planning prerequisite (AST is permitted as an internal upgrade inside the helper but not required).
- Rewriting the existing offending consumer site.
- Any `arch-create-ia` change.
- Any change to Astro file-based routing semantics.
- Any middleware, redirect, or runtime URL rewriting.
- Any new abstraction, placement location, or naming convention parallel to existing primitives.
- Adding a per-check entry shape inside `verification-gates.json`. The file uses one gate entry per script; the existing `architecture-compliance` gate already invokes `verify-astro-architecture.js --strict` with `blocking: true`, which is how the new check participates.

## Deliverables

1. Universal Rule + Prohibited Operation row in `dev-build-astro/SKILL.md`.
2. Two new canonical `dataSource` route projections (`service-family-routes`, `location-family-routes`) dispatched from `content-extraction.md` Step 2.6 with three HALT codes locked.
3. Page-assembly contract that imports the projection file and passes typed `routes` props.
4. Component-build contract clarifying href-bearing props are consumed, not derived.
5. Canonical route projection key contract documented in `canonical-data-sources.md` `## Route Projections`: per-projection allowed keys for the two named projections; global negative rule for future projections.
6. New `checkInlineUrlSynthesis(projectPath)` helper in `verify-astro-architecture.js` plus its registration inside the same runner that orchestrates the 23 existing check helpers, plus a single `module.exports = { checkInlineUrlSynthesis }` line so the sibling fixture runner can invoke it directly. Seven fixtures under `test/route-source-fixtures/`. Sibling runner `verify-route-source-fixtures.js`. Check 24 documented under Gate 3 in `verification-gates.md`. `architecture-compliance` gate description in `verification-gates.json` updated to mention inline URL synthesis.
7. `reference-index.md` rows updated.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Exactly one new primitive is added: a CommonJS export at the bottom of `verify-astro-architecture.js`. The justification is recorded under `## Doc/Code Tensions`.

## Risks

| risk | mitigation |
|---|---|
| The new check's regex pattern produces false positives on legitimate `.replace()` calls outside hrefs (CSS class normalization, alt-text sanitization, slug-to-id helpers). | Scope the scan to expressions inside `href={...}` attributes and to props whose key matches `/^(href\|url\|route)$/`. Add explicit pass-fixtures `pass-css-class-replace/` and `pass-alt-text-replace/` so any future tightening cannot regress legitimate usage. |
| Drift of the route-projection key contract toward content-bundle shape (Prohibited Operation: "Centralized multi-page bundles"). | Lock per-projection allowed keys for the two named projections to `{ id, slug, label, href, isFeatured? }`. Apply the global negative rule (no body copy, SEO meta, image fields, descriptions) in the `## Route Projections` doc block. |
| Step 2.6 dispatch breakage of the existing `county-grouped-cities` projection. | The new projections use parallel dispatch arms in the same Step 2.6 pre-pass; no shared mutation of the `county-grouped-cities` arm. Regression check: existing `verify-canonical-data-source-fixtures.js` continues to exit 0. |
| Wiring the new check into the strict architecture run inadvertently fails legitimate framework builds during the intermediate execution window. | Order the eleven edits so the helper registration + sibling runner + gate-description touch all land LAST, after the contract doc, dispatcher, page-assembly, component-build, and SKILL.md are in place. Run `bun run framework:verify` after Steps 1-5 land (must exit 0 with the new check helper not yet registered); after Steps 6-8 land (helper exists and is registered, fixture runner passes); after Steps 9-11 land (gate description updated, reference-index updated). |
| Check-helper false-positives on a per-route data field that legitimately carries the current route's own href. | The Universal Rule explicitly permits per-route href fields when the current route's own canonical data carries the target href; the new helper only flags derivation patterns (`.replace()` inside `href={...}`, template-literal-href-from-sibling-slug, local-variable assignment of a URL-bearing identifier whose RHS calls `.replace(` on a sibling family), not href consumption. The `pass-per-route-data-href/` fixture proves this lane stays legal. |
| HALT codes lock the dispatcher behavior too tightly and break future projection additions. | The three HALT codes (`HALT: UNKNOWN_CANONICAL_PROJECTION`, `HALT: CANONICAL_VARIANT_UNKNOWN`, `HALT: CANONICAL_DATASET_EMPTY`) are reused vocabulary from the existing canonical-data-source HALT contract. Adding a future projection extends the dispatcher's arms; the HALT contract is shared. |
| Sibling fixture runner introduces a new module-export pattern in a file that today exports nothing. | The export is a one-line addition (`module.exports = { checkInlineUrlSynthesis }`); it does not change the CLI behavior of `verify-astro-architecture.js`. The benefit is that the sibling runner can invoke exactly the new check helper against each minimal fixture, so a fixture failure unambiguously means the new check failed (not noise from one of the other 22 architecture checks like Check 14 package scripts or Check 23 motion mount). The host-codebase alternative (scaffolding each fixture as a minimal architecture-compliant Astro project) is heavier and clashes with the planning brief's "smallest scaffolding" intent. |

## Ordered Execution Structure

The execution order minimizes intermediate broken states. Doc-first (so the contract exists before code references it), then dispatcher (so data is producible), then page-assembly (so data flows), then component-build (so consumption discipline is recorded), then SKILL.md (the top-level Universal Rule), then verifier helper + fixtures + sibling runner + gate description touch (last, because the registered helper must not run against framework surfaces that have not yet adopted the contract).

Commit grouping is the implementer's call. The contract is the ordered execution structure plus the three verification checkpoints between Steps 1-5, Steps 6-8, and Steps 9-11. Whether the implementer commits eleven times or groups into three (contract/data flow; verifier/fixtures/runner; gate-description/reference-index) is presentation, not contract.

### Step 1 - Extend `canonical-data-sources.md` with `## Route Projections`

- Add `## Route Projections` after the existing `## Production Projections` table.
- Name `service-family-routes` (variant `default`, optional `<location-slug>` per-location variants).
- Name `location-family-routes` (variant `default`, optional `<service-slug>` per-service variants).
- Lock the per-projection allowed keys for both projections to `Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>`.
- Declare the global negative rule: any future route projection's entries must not carry body copy, SEO meta, image fields, or descriptions.
- Reference the three locked HALT codes.

### Step 2 - Extend `phases/content-extraction.md` Step 2.6

- Locate the existing `county-grouped-cities` dispatch arm.
- Add parallel arms for `service-family-routes` and `location-family-routes`, each reading `_navigation-spec.json` (`navigation-spec-v1`) and writing `src/data/shared/<projection>.json` (or `src/data/shared/<projection>--<variant>.json` for variant projections).
- Add HALT codes: `HALT: UNKNOWN_CANONICAL_PROJECTION` (unknown projection name), `HALT: CANONICAL_VARIANT_UNKNOWN` (declared variant cannot be derived from spec), `HALT: CANONICAL_DATASET_EMPTY` (resolved slice has zero entries).

### Step 3 - Extend `phases/page-assembly.md`

- Add a paragraph: when a composition section declares `dataSource.projection` against the route-projection set, page assembly imports `src/data/shared/<projection>.json` (or per-variant file) and passes the array as a typed `routes` prop to the component.
- Explicit note: single projection per section. Multi-projection mapping is out of scope.

### Step 4 - Extend `phases/component-build.md` Step 2 (Props Interface)

- Add: href-bearing props (any prop typed as containing a URL string, e.g., `href`, `url`, `route`, or a `RouteEntry`-shaped prop) are received from props/data and never derived inside the component body.
- Validation checklist item: "All href-bearing props come from per-route data or canonical route projections; no inline URL synthesis."

### Step 5 - Extend `dev-build-astro/SKILL.md`

- Universal Rules section: "Route source discipline - render-eligible URLs come from canonical per-route data or a declared canonical `dataSource` route projection; components never derive hrefs from sibling slugs." Owner: `phases/component-build`, `phases/page-assembly`, `phases/verification-gates`.
- Prohibited Operations row: "Inline URL synthesis in components/pages - `.replace()` on hrefs, template-literal href construction from sibling slugs, or any other inline derivation."

### Verification checkpoint after Step 5

- `bun run framework:verify` exits 0. The framework documents a complete contract for route-source discipline; no helper is registered yet.

### Step 6 - Add `checkInlineUrlSynthesis` to `scripts/verify-astro-architecture.js`

- Add `function checkInlineUrlSynthesis(projectPath) { ... }` after the existing 23 helpers, following the same descriptive-name + signature pattern (`checkProhibitedFiles`, `checkInlineHtmlInPages`, `checkContentTruncation`, `checkCompositionParity`, `checkMotionMount`, etc.). The user-facing check number (Check 24) lives in the helper's console heading and the summary text, not in the function name.
- Initial string/regex scan rules:
  - For every `.astro` file under `src/components/**` or `src/pages/**`: scan for `.replace(` inside `href={...}`.
  - Scan for template-literal hrefs interpolating an identifier whose name matches `/(slug|service|location|category|product)/i` against a literal path segment.
  - Scan for expressions assigned to props whose key matches `/^(href|url|route)$/` that call `.replace(` on a sibling-family literal.
  - Scan for local variable declarations (`const|let|var`) whose name matches `/^(href|url|route)$/` and whose RHS calls `.replace(` on a sibling-family literal, when the resulting identifier is referenced inside an `href={...}` attribute within the same file. (Tightening accepted from Codex's independent position.)
  - Allow expressions pulling `href` from a typed prop (`route.href`, `entry.href`, `item.href`), from imported per-route data (`data.*.href`), or from `Astro.props.href`.
- Wire the new helper into the main runner alongside the existing 23 helpers (same registration point).
- Emit stable violation code `INLINE_URL_SYNTHESIS`.
- Add a single CommonJS export at the bottom of the file: `module.exports = { checkInlineUrlSynthesis };`. This is the one new primitive in this implementation; see `## Doc/Code Tensions` for the absence-of-primitive justification. The export does not change the file's CLI behavior; the existing `main()` and `--strict` / `--skip-render-report-check` flag handling remain untouched.

### Step 7 - Add seven fixtures under `test/route-source-fixtures/`

- `pass-canonical-route-prop/` - component spreads `route.href` from a `routes: RouteEntry[]` prop.
- `pass-per-route-data-href/` - component reads `data.sections.relatedServices.routes[i].href`.
- `pass-css-class-replace/` - component does `className.replace('foo','bar')` on a non-href expression; must NOT trip the new check.
- `pass-alt-text-replace/` - component does `alt={altText.replace('Service','Plumbing')}`; must NOT trip the new check.
- `fail-replace-sibling-slug/` - component does `${pathname.replace('plumbing','electrical')}` inside an href. (If implementation discovers this fixture also exercises the local-variable branch, an explicit eighth fixture `fail-replace-into-local-href-var/` is optional. The fixture set is dense enough by default; do not add the eighth unless implementation finds the local-variable branch not exercised by the existing seven.)
- `fail-template-href-from-slug/` - component does `` `/services/${other.slug}/` `` with `other` reconstructed inline from sibling family.
- `fail-replace-in-href-attr/` - direct `.replace()` inside `href={...}`.

Each fixture is a minimal `.astro` file plus the smallest scaffolding the sibling runner needs to call `checkInlineUrlSynthesis(fixturePath)` directly. No `expected.json` per fixture - the sibling runner hardcodes expected outcomes per fixture, mirroring how `verify-canonical-data-source-fixtures.js` hardcodes production-fixture expectations.

### Step 8 - Add `scripts/verify-route-source-fixtures.js`

- `require('./verify-astro-architecture.js')` at the top, destructure `checkInlineUrlSynthesis`.
- For each fixture under `dev-build-astro/test/route-source-fixtures/`:
  - For `pass-*` fixtures: assert that invoking `checkInlineUrlSynthesis(fixturePath)` returns a "no violations" result (exit-code-equivalent 0, no `INLINE_URL_SYNTHESIS` in output).
  - For `fail-*` fixtures: assert that invoking `checkInlineUrlSynthesis(fixturePath)` returns a "violations present" result (exit-code-equivalent 1, output includes the literal string `INLINE_URL_SYNTHESIS`).
- Exit 0 when every fixture's assertion holds; exit 1 with the first failed assertion's description otherwise.
- Match the hardcoded-expectations + literal-substring-match pattern that `verify-canonical-data-source-fixtures.js` uses for its production fixtures (`assert(result.output.includes('Orphan projection dataset'), ...)` style).

### Verification checkpoint after Step 8

- `bun .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js` exits 0.
- `bun run framework:verify` exits 0. The new helper is registered inside `verify-astro-architecture.js`'s main runner; the `architecture-compliance` gate is already BLOCKING (no new entry yet), so the new helper now participates in the strict run on every `dev-build-astro` blueprint walk. Framework's own surfaces have all adopted the contract during Steps 1-5, so the strict run still exits 0.

### Step 9 - Update the `architecture-compliance` gate description in `verification-gates.json`

- Open `verification-gates.json` and locate the `architecture-compliance` gate entry (it invokes `scripts/verify-astro-architecture.js` with `--strict` and `blocking: true`).
- Update the `description` field on that existing entry to mention the inline URL synthesis check alongside the other architecture concerns it covers.
- No new gate entry. No schema change. The actual BLOCKING wire happens via Step 6's registration of `checkInlineUrlSynthesis` inside the strict run.

### Step 10 - Document Check 24 in `phases/verification-gates.md`

- Under Gate 3, add a paragraph naming Check 24 (Inline URL Synthesis Detector) and citing the seven-fixture acceptance contract.
- Name the sibling runner script `verify-route-source-fixtures.js` as the fixture-coverage entry point.

### Step 11 - Update `.claude/docs/reference-index.md`

- Add a row for `.claude/skills/dev-build-astro/test/route-source-fixtures/`.
- Add a row for `.claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js`.
- Update the `canonical-data-sources.md` row's notes to mention the route-projection extension.
- Update the `verify-astro-architecture.js` row's notes to include Check 24 (and to mention the single helper-level export so the row reflects that the file is now both a CLI and a tiny module surface).

### Verification checkpoint after Step 11

- `bun run framework:verify` exits 0.
- `bun .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js` exits 0.
- `bun .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` continues to exit 0 (regression).
- Existing `bun .claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` continues to exit 0 (regression).

## Review Addendum

- Last review date: 2026-05-25
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5, session label)
- Addendum authored by: Codex
- Issue state: D-merge-canonical-route-lookup
- Summary: Clean Codex re-check against the D-merge live diff. No blocking findings; the implementation remains merge-ready.

### Fix Checklist

- [x] No implementation fixes required from this review.
- [x] Re-verified the eleven plan deliverables against the live changed surfaces, including the existing `architecture-compliance` gate registration path and the updated reference-index rows.
- [x] Fresh verification passed: `node --check` for both touched verifier scripts, `bun .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js`, `bun .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`, `bun .claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js`, `bun .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-markdown-fields`, and `bun run framework:verify`.
- [x] Residual verification gaps remain non-blocking: no generated `service-family-routes` or `location-family-routes` JSON artifact exists in this framework issue worktree, and no dedicated fixture directly exercises all 23 pre-existing architecture helpers on one known passing Astro project.

## Regression Checklist

- [x] `bun run framework:verify` continues to exit 0 after all eleven edits land.
- [x] Existing `county-grouped-cities` projection produces unchanged output. Confirmed by `verify-canonical-data-source-fixtures.js` continuing to exit 0.
- [ ] All 23 existing helpers in `verify-astro-architecture.js` continue to pass on every framework surface they already pass on.
- [x] `verify-canonical-data-source-fixtures.js` and `verify-image-prop-wiring-fixtures.js` continue to pass.
- [x] All `pass-*` fixtures pass the new check helper via the sibling runner.
- [x] All `fail-*` fixtures fail the new check helper with `INLINE_URL_SYNTHESIS` in the runner's reported output.
- [x] `pass-css-class-replace/` and `pass-alt-text-replace/` keep legitimate `.replace()` outside hrefs permitted.
- [ ] Route projection JSON for `service-family-routes` and `location-family-routes` contains only `{ id, slug, label, href, isFeatured? }` entries.
- [x] No middleware, no redirect logic, no consumer-app sweep, no Astro routing semantics change introduced.
- [x] `arch-create-ia` is untouched.
- [x] `verification-gates.json` carries no new gate object; only the existing `architecture-compliance` entry's `description` field changes.
- [x] The single `module.exports = { checkInlineUrlSynthesis };` line is the only export added to `verify-astro-architecture.js`; the CLI behavior of the file is otherwise unchanged.

## Rollout Notes

Framework-side change with no consumer-app impact at rollout. The next `dev-build-astro` blueprint walk subjects emitted output to the new check at the existing BLOCKING `architecture-compliance` gate. Existing emitted sites are not retroactively scanned (the new check runs as part of post-execution verification during a build); the offending shipped site stays as-is per the explicit non-goal.

If a blueprint legitimately needs sibling-family routes after this lands, it declares `dataSource.projection: "service-family-routes"` (or `"location-family-routes"`) on the relevant section. Page assembly picks up the projection file. The component receives the typed `routes` prop.

If a blueprint trips the new check at the architecture gate, the build fails with `INLINE_URL_SYNTHESIS` at the offending file/line; the fix is to declare the projection or move the href into per-route data, not to bypass the check.

## Done Means

- All eleven file edits land.
- Seven fixtures exist under `.claude/skills/dev-build-astro/test/route-source-fixtures/`.
- `bun .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js` exits 0 against the canonical fixture set; exits 1 with the literal string `INLINE_URL_SYNTHESIS` on any tampered `fail-*` fixture that no longer trips the check, and exits 1 with the inverse mismatch on any tampered `pass-*` fixture that now trips the check.
- The new `checkInlineUrlSynthesis(projectPath)` helper participates in the existing `architecture-compliance` gate's strict run on every emitted `dev-build-astro` blueprint.
- `bun run framework:verify` continues to exit 0.
- `.claude/docs/reference-index.md` carries the new rows.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md` - Universal Rule + Prohibited Operation update site.
- `.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md` - Step 2.6 dispatcher extension site.
- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md` - projection import + typed-prop pass site.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` - Props Interface + Validation checklist update site.
- `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md` - Gate 3 Check 24 documentation site.
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` - new check helper host.
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` - existing pattern reference for the new sibling runner's hardcoded-expectations + literal-substring-match shape.

### Documentation

- `.claude/docs/reference-index.md` - row update site.
- `.claude/docs/canonical-data-sources.md` - `## Route Projections` extension site.
- `.claude/docs/framework-overview.md` - framework-intent grounding (read-only).
- `.claude/docs/naming-convention.md` - read-only check that new projection names, runner script name, and fixture folder name follow framework conventions.
- `.claude/workflow/skill-shape-contract.md` - read-only check that SKILL.md and subroutines edits respect the skill-shape contract.

### Workflow

- `.claude/workflow/orchestrator.md` - activation marker.

### Principles

- `.claude/skills/_principles/principles-deterministic-verification.md` (if present) - read-only confirmation that fixture-backed verification matches the framework's deterministic-verification posture.

### Root Artifacts

- `issues/P-draft-render-ready-producer.md` - source seed report.
- `issues/I-synth-canonical-route-lookup/planning/plan.md` - approved planning synthesis.

## Doc/Code Tensions

One new primitive is introduced by this implementation: a CommonJS export at the bottom of `verify-astro-architecture.js`. Today the file exports nothing; its `main()` is invoked via the CLI. The Standard Review Sequence host-codebase-reuse rule permits new primitives only when no existing primitive covers the need. The need here is: run exactly the new check helper against minimal one-`.astro`-file fixtures, so a fixture failure unambiguously means the new check failed.

The two alternatives reviewed and rejected:

- Scaffold each fixture as a minimal architecture-compliant Astro project so that running `verify-astro-architecture.js --strict` against the fixture passes the other 22 helpers and the test result narrows to the new helper. Rejected: heavy fixture scaffolding (each fixture needs a `package.json`, layout files, an `astro.config.mjs`, motion mount, etc.) that clashes with the planning brief's "smallest scaffolding the runner needs" intent.
- Spawn `verify-astro-architecture.js --skip-render-report-check` plus per-fixture scaffold for the remaining non-render-report helpers (Check 14 package scripts, Check 23 motion mount, etc.). Rejected for the same scaffolding reason; the `--skip-render-report-check` flag only narrows one of the 22 unrelated helpers, not all of them.

The accepted path adds exactly one CommonJS export line. The CLI behavior of `verify-astro-architecture.js` is unchanged. Future check helpers can be exported the same way if a similar need arises, but this implementation only exports `checkInlineUrlSynthesis`.

All four planning-phase tensions remain resolved as recorded in `planning/plan.md`: route-source contract gap closed by the canonical-projection extension; IA-to-dev-build-astro consumption contract gap closed by the page-assembly typed-prop pass; canonical-data-sources / route-lookup vocabulary gap closed by the `## Route Projections` block; centralized-bundle prohibition respected via the locked per-projection key contract.

Implementation grounding also resolved one path tension: the implementation plan named `.claude/docs/skill-shape-contract.md`, but the reference index anchors the skill-shape contract at `.claude/workflow/skill-shape-contract.md`. The implementation used the workflow path and corrected the anchor above.

## Addendum Log

- (initial) Placeholder implementation plan created during real issue creation.
- (implementation plan migration) Populated from the approved planning synthesis. Implementation Scope, Non-Goals, Deliverables, Risks, Ordered Execution Structure, Regression Checklist, Rollout Notes, Done Means, Framework Anchors, and Doc/Code Tensions inherited or derived from the approved planning Decision. Issue root advanced from `P-synth-canonical-route-lookup` to `I-draft-canonical-route-lookup` in both worktree and main checkouts via `git mv`.
- (implementation synthesis) Synthesized both consultant independent positions plus both Round 1 rebuttal addendums plus both operator-invoked Round 2 responses. Three corrections accepted from Codex's verification of live framework code: (a) the check helper is named `checkInlineUrlSynthesis(projectPath)` (descriptive, matching the existing 23 helpers `checkProhibitedFiles`, `checkInlineHtmlInPages`, etc.), not `check24(projectPath)` - the user-facing check number lives in console heading and summary text; (b) Step 9 is no longer a new entry in `verification-gates.json` - the file uses one gate entry per script and the existing `architecture-compliance` gate already invokes `verify-astro-architecture.js --strict` with `blocking: true`, so Step 9 collapses to a `description` field touch; (c) the sibling runner hardcodes per-fixture expected exit codes plus literal `INLINE_URL_SYNTHESIS` substring matches, mirroring how `verify-canonical-data-source-fixtures.js` handles production fixtures - no per-fixture `expected.json` convention. One tightening accepted from Codex's Round 1 independent position: the new check helper's pattern set includes a local-variable assignment branch (`const|let|var <ident matching /^(href|url|route)$/> = ...replace(...)` when the identifier later flows into `href={...}` in the same file). One implementer-call framing: commit grouping is incidental - the contract is the eleven-step execution order plus the three verification checkpoints; whether the implementer commits eleven times or groups into three is presentation. One open-fork resolution: the sibling runner invokes `checkInlineUrlSynthesis` directly via a single `module.exports` line added to `verify-astro-architecture.js`, rather than spawning the verifier CLI with `--skip-render-report-check` plus per-fixture scaffold (one-line export beats per-fixture scaffolding burden). Issue stays at `I-synth-canonical-route-lookup` until operator approval; prefix advances to `I-ready-canonical-route-lookup` only after approval.
- (implementation grounding) Corrected the skill-shape contract anchor from the nonexistent docs path to `.claude/workflow/skill-shape-contract.md` after checking the reference index.
- (QA reviewer pass) Reviewed the active implementation and updated checklist evidence. Focused verification and `framework:verify` passed, but QA found one blocking detector gap for template-literal href construction hidden behind object/local href-bearing values, plus two unverified checklist items.
- (implementation QA repair) Repaired the QA-found Check 24 gap for object/local sibling-slug template-literal href synthesis and strengthened `fail-template-href-from-slug` to require two violations.
- (implementation complete) Implementation and QA repair verification passed. Issue root advanced from `I-ready-canonical-route-lookup` to `C-ready-canonical-route-lookup` in both active worktree and main checkout via `git mv`.
- (check-issue pass) Independent contract review against the live diff after the QA repair. Verified all eleven plan deliverables present in the 9 modified files + 2 untracked artifacts. All four focused fixture runners (`verify-route-source-fixtures.js`, `verify-canonical-data-source-fixtures.js`, `verify-image-prop-wiring-fixtures.js`, `verify-astro-architecture.js --self-test-markdown-fields`) and `bun run framework:verify` exit 0. The prior QA repair holds: `fail-template-href-from-slug/` contains both `TemplateHref.astro` and `LocalTemplateHref.astro` and the runner enforces `minViolations: 2`. No blocking findings. Issue root advanced from `C-ready-canonical-route-lookup` to `D-merge-canonical-route-lookup` in both active worktree and main checkout via `git mv`.
- (check-issue re-check, Codex, Codex (GPT-5, session label), 2026-05-25) Clean D-merge review. Codex refreshed the active Review Addendum fields, reran focused verifier checks plus `framework:verify`, found no blocking contract issues, and left the issue at `D-merge-canonical-route-lookup`.
