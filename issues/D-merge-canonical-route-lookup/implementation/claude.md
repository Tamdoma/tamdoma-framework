# Position

The approved planning synthesis already locks the architecture; the execution challenge is **order discipline**. The eleven file edits, the seven fixtures, and the sibling runner have one near-fatal failure mode: wiring Check 24 BLOCKING in `verification-gates.json` before the route-projection contract is documented, before the dispatcher can produce the projection file, before page-assembly knows how to import it, and before component-build records the consumption discipline. The intermediate state would block the framework's own verification pass while the rest of the contract is still being added.

The correct order is doc-first (so the contract exists before code references it), then dispatcher (so data is producible from `_navigation-spec.json`), then page-assembly (so projection data flows into component props), then component-build (so the discipline is recorded against the new Props pattern), then `SKILL.md` (the top-level Universal Rule that summarizes the contract), then the verifier check + fixtures + sibling runner + gate wiring (last, because the gate would BLOCK earlier intermediate states if added too early). All eleven edits are landed in one issue branch; the order minimizes broken intermediate states, not commit count (`.claude/skills/dev-build-astro/SKILL.md`, `.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`, `.claude/docs/canonical-data-sources.md`).

Three execution-side claims that must hold across all eleven edits, stated up front:

- **Pattern reuse is total**: every new artifact mirrors an existing one (canonical `dataSource` projections mirror `county-grouped-cities`; Check 24 mirrors the 23 existing checks; `verify-route-source-fixtures.js` mirrors `verify-canonical-data-source-fixtures.js`; the seven-fixture folder mirrors `canonical-data-source-fixtures/` and `image-prop-wiring-fixtures/`). No new abstractions, no new placement locations, no new naming conventions.
- **The verifier is fixture-driven, not regex-driven**: Check 24's correctness is defined by the seven-fixture acceptance contract, not by the cleverness of the regex. The initial string/regex implementation is a starting design; AST traversal is a permitted internal upgrade inside the same check. The fixtures are the source of truth for what counts as a violation.
- **No commits during execution flip the framework into a self-incompatible state**: ordering Steps 1-5 before Steps 6-10 guarantees that `bun run framework:verify` continues to pass at every commit boundary. Step 11 (`reference-index.md` row updates) can land alongside Steps 9-10 since it has no runtime effect.

# Recommended Direction

## 1. Doc-first execution order

Land Steps 1-5 before Steps 6-10. Specifically:

- **Step 1**: `canonical-data-sources.md` `## Route Projections` lands first. This documents the contract that every subsequent edit references. The doc must name both projections, lock per-projection allowed keys for `service-family-routes` and `location-family-routes` to `Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>`, declare the global negative rule (no body copy, SEO meta, image fields, descriptions), and reference the three HALT codes (`.claude/docs/canonical-data-sources.md`).
- **Step 2**: `phases/content-extraction.md` Step 2.6 gets the parallel dispatch arms next. The dispatcher reads `_navigation-spec.json` (`navigation-spec-v1`) and emits `src/data/shared/<projection>.json` (or `src/data/shared/<projection>--<variant>.json` for variant projections). The three HALT codes are written into the dispatcher's failure paths, not into prose elsewhere. After this step, the framework can produce route projection data but no consumer reads it yet (`.claude/skills/dev-build-astro/subroutines/phases/content-extraction.md`).
- **Step 3**: `phases/page-assembly.md` learns to import `src/data/shared/<projection>.json` when a composition section declares `dataSource.projection` in the route-projection set, and to pass the array as a typed `routes` prop. Single projection per section is stated explicitly. After this step, page assembly can consume the projection data, but no component yet declares the matching Props (`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`).
- **Step 4**: `phases/component-build.md` Step 2 (Props Interface) gets the href-bearing prop discipline. Validation checklist gets the matching item. After this step, the framework's prose contract is internally consistent (`.claude/skills/dev-build-astro/subroutines/phases/component-build.md`).
- **Step 5**: `dev-build-astro/SKILL.md` adds the Universal Rule and the Prohibited Operation row. This is the top-level statement that the prior four edits substantiate (`.claude/skills/dev-build-astro/SKILL.md`).

At the end of Step 5, the framework documents a complete contract for route-source discipline. No verifier exists yet. `bun run framework:verify` still passes because no new gate is wired.

## 2. Verifier + fixtures + sibling runner land together (Steps 6-8)

Land Steps 6, 7, and 8 in one commit (or as tightly coupled commits) so the check, the fixtures it runs against, and the dedicated runner script all arrive together.

- **Step 6**: `function check24(projectPath) { ... }` added to `scripts/verify-astro-architecture.js`, following the existing `function checkX(projectPath) { ... }` pattern. Conservative initial pattern set: `.replace(` inside `href={...}`; template-literal hrefs interpolating an identifier whose name matches `/(slug|service|location|category|product)/i` against a literal path segment; expressions assigned to props whose key matches `/^(href|url|route)$/` that call `.replace(` on a sibling-family literal. Allow expressions pulling `href` from a typed prop (`route.href`, `entry.href`, `item.href`), from imported per-route data (`data.*.href`), or from `Astro.props.href`. Emit stable violation code `INLINE_URL_SYNTHESIS`. Wire the check into the main runner at the same registration point used by Checks 1-23 (`.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`).
- **Step 7**: Create `.claude/skills/dev-build-astro/test/route-source-fixtures/` with the seven minimal `.astro` fixtures. Each fixture is the smallest scaffolding that exercises one branch of Check 24:
  - `pass-canonical-route-prop/`: component declares `routes: RouteEntry[]` Props and renders `{routes.map(route => <a href={route.href}>{route.label}</a>)}`.
  - `pass-per-route-data-href/`: component reads `data.sections.relatedServices.routes[i].href` from imported per-route data.
  - `pass-css-class-replace/`: `className={baseClass.replace('foo','bar')}` on a non-href expression.
  - `pass-alt-text-replace/`: `alt={altText.replace('Service','Plumbing')}`.
  - `fail-replace-sibling-slug/`: `href={`/services/${pathname.replace('plumbing','electrical')}`}` (the exact observed bug pattern).
  - `fail-template-href-from-slug/`: `href={`/services/${other.slug}/`}` with `other` reconstructed inline from a sibling family.
  - `fail-replace-in-href-attr/`: direct `.replace()` inside an `href={...}` expression.
- **Step 8**: `scripts/verify-route-source-fixtures.js` mirrors the structure of `verify-canonical-data-source-fixtures.js`. It iterates each fixture under `dev-build-astro/test/route-source-fixtures/`, runs Check 24, asserts the expected pass/fail outcome, and exits 0 when all fixtures match expected outcome or 1 with `INLINE_URL_SYNTHESIS` otherwise (`.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`).

At the end of Step 8, the check exists and is fixture-tested, but the BLOCKING gate is not yet wired. Framework verification still passes.

## 3. Gate wiring lands last (Steps 9-10)

- **Step 9**: Add the Check 24 entry to `verification-gates.json` Gate 3 (Post-Execution) array with `blocking: true` and a stable check identifier. Mirror the existing entry shape for Checks 1-23 (`.claude/skills/dev-build-astro/verification-gates.json`).
- **Step 10**: Document Check 24 in `phases/verification-gates.md` under Gate 3, citing the seven-fixture acceptance contract and naming the sibling runner script (`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`).

After Step 10, the gate is BLOCKING. From this commit forward, any `.astro` file under `src/components/**` or `src/pages/**` that synthesizes an href inline fails Gate 3 with `INLINE_URL_SYNTHESIS`.

## 4. Reference index row updates land alongside Steps 9-10 (Step 11)

`reference-index.md` has no runtime effect. Land Step 11 alongside Steps 9-10:

- New row for `.claude/skills/dev-build-astro/test/route-source-fixtures/`.
- New row for `.claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js`.
- Update the `canonical-data-sources.md` row's notes to mention the route-projection extension.
- Update the `verify-astro-architecture.js` row's notes to include Check 24 (`.claude/docs/reference-index.md`).

## 5. Verification after each ordered group

After Steps 1-5 land: `bun run framework:verify` exits 0 (no new gate yet).
After Steps 6-8 land: `bun .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js` exits 0; `bun run framework:verify` exits 0 (gate not wired yet).
After Steps 9-11 land: `bun run framework:verify` exits 0; running Check 24 against the seven fixtures via the architecture verifier produces the expected pass/fail outcomes.

# Risks

| risk | mitigation |
|---|---|
| Steps land out of order (e.g., Step 9 lands before Step 1) and the framework's own verification fails on its own surfaces because the gate exists but the contract doc and dispatcher do not. | Land Steps 1-5 in one branch boundary, then Steps 6-8, then Steps 9-11. After each group, run `bun run framework:verify` and confirm exit 0. Do not land Step 9 (the BLOCKING wire) until Steps 1-8 are complete. |
| Check 24's regex pattern matches a legitimate `.replace()` inside an `href={...}` expression - e.g., `href={canonicalUrl.replace(/\/$/, '')}` (trailing-slash normalization on an already-canonical href). | The pass-fixture set covers `pass-css-class-replace` and `pass-alt-text-replace` but does not cover href-normalization-on-canonical-href. Add a `pass-href-trailing-slash-normalize/` fixture if implementation discovers this pattern in the existing host codebase. If absent in the host codebase, defer; trailing-slash normalization belongs in content-extraction, not in components. |
| The seven-fixture set drifts during implementation because a fixture's expected outcome flips due to a regex iteration. | Lock the expected outcome inside each fixture folder (e.g., `expected.json` with `{ "violationCode": "INLINE_URL_SYNTHESIS" }` for fail fixtures, `{ "violations": [] }` for pass fixtures), following whichever pattern `verify-canonical-data-source-fixtures.js` already uses. The sibling runner reads expected outcomes from disk, not from constants in the runner script. |
| Step 2's dispatcher arms accidentally share state with the existing `county-grouped-cities` arm and break it. | Use parallel `case` arms with no shared mutation. Add a regression assertion: after Step 2 lands, `verify-canonical-data-source-fixtures.js` continues to exit 0 unchanged. If it does not, halt and reconcile before proceeding. |
| The Universal Rule's wording conflicts with the existing Universal Rules (Content separation, Data granularity, Render coverage). | The new rule sits alongside the existing ones; it does not modify them. The text is "Route source discipline" - distinct from "Content separation" by scope (URLs only). Add a cross-reference in the Universal Rules table so readers see the relationship explicitly. |
| `verification-gates.json`'s schema may require an entry shape Step 9 does not yet name precisely; landing an invalid JSON entry fails `bun run framework:verify` at Gate 0. | Read `verification-gates.json` and inspect the existing entries for Checks 1-23 before drafting Step 9's edit. Mirror the existing entry shape exactly. If the file has a separate schema document, validate the new entry against it locally before committing. |
| The Step 7 fixtures are minimal `.astro` files; Check 24 may emit false-positives on framework-internal `.astro` template literals that look like route synthesis but are part of layout structure. | Restrict Check 24's scan to `src/components/**` and `src/pages/**` only. Framework-internal `.astro` files (if any) live elsewhere and are out of scope. The pass-fixture lane proves legitimate `.replace()` usage stays permitted. |

# Simpler Alternative

A two-step compression is possible but not recommended:

1. **Compress Steps 1-5 into one commit**: land the contract doc, the dispatcher, the page-assembly extension, the component-build update, and the SKILL.md update all together. Less commit hygiene; smaller blast radius if implementation drifts; harder to revert one specific change.
2. **Compress Steps 6-10 into one commit**: land the verifier check, the seven fixtures, the sibling runner, the gate wiring, and the gate documentation all together. Same trade-off.

This reduces eleven commits to three: contract commit, verifier commit, reference-index commit. The framework's own verification still passes at every commit boundary (the gate wire is in the second commit, alongside the check and fixtures it runs against).

Cost of the simpler path: less granular history, harder bisect if a regression emerges, and a larger second commit (verifier + seven fixtures + runner + gate wire is a lot of code in one diff). For an eleven-edit implementation, three commits is acceptable; for a larger implementation, the eleven-commit version is safer. **Default to eleven commits** unless the implementer explicitly chooses three.

The simpler path does NOT compress all eleven into one commit. A one-commit landing makes review harder and increases the chance of self-incompatible state during the commit's own pre-commit hooks.

# Checklist

## Pre-execution verification

- [ ] Confirm both checkouts (worktree + main) show `issues/I-draft-canonical-route-lookup/` and no other prefixed root for this slug.
- [ ] Confirm `bun run framework:verify` exits 0 on the I-draft tip before any execution begins.
- [ ] Read `verification-gates.json` and inspect entry shapes for Checks 1-23.
- [ ] Read `verify-canonical-data-source-fixtures.js` for the exact pattern to mirror in `verify-route-source-fixtures.js`.
- [ ] Read the existing `county-grouped-cities` dispatch arm in `phases/content-extraction.md` Step 2.6 to identify the parallel insertion point.

## Step 1 - canonical-data-sources.md

- [ ] Add `## Route Projections` after `## Production Projections`.
- [ ] Name `service-family-routes` with variant `default` and `<location-slug>` per-location variants.
- [ ] Name `location-family-routes` with variant `default` and `<service-slug>` per-service variants.
- [ ] Lock per-projection allowed keys to `Array<{ id: string; slug: string; label: string; href: string; isFeatured?: boolean }>` for both.
- [ ] Declare the global negative rule: no body copy, SEO meta, image fields, descriptions in any future route projection.
- [ ] Reference HALT codes `HALT: UNKNOWN_CANONICAL_PROJECTION`, `HALT: CANONICAL_VARIANT_UNKNOWN`, `HALT: CANONICAL_DATASET_EMPTY`.

## Step 2 - phases/content-extraction.md

- [ ] Locate the existing `county-grouped-cities` dispatch arm.
- [ ] Add parallel arms for `service-family-routes` (reads `_navigation-spec.json`, emits `src/data/shared/service-family-routes.json` or `src/data/shared/service-family-routes--<location-slug>.json`).
- [ ] Add parallel arms for `location-family-routes` (reads `_navigation-spec.json`, emits `src/data/shared/location-family-routes.json` or `src/data/shared/location-family-routes--<service-slug>.json`).
- [ ] Add `HALT: UNKNOWN_CANONICAL_PROJECTION` for unknown projection names.
- [ ] Add `HALT: CANONICAL_VARIANT_UNKNOWN` for declared variants that cannot be derived from spec.
- [ ] Add `HALT: CANONICAL_DATASET_EMPTY` for resolved slices with zero entries.

## Step 3 - phases/page-assembly.md

- [ ] Add paragraph: when a composition section declares `dataSource.projection` in the route-projection set, import `src/data/shared/<projection>.json` (or per-variant file) and pass as a typed `routes` prop.
- [ ] State explicitly: single projection per section. Multi-projection mapping is out of scope.

## Step 4 - phases/component-build.md

- [ ] Step 2 (Props Interface): href-bearing props are received from props/data, never derived inside the component body.
- [ ] Validation checklist item: "All href-bearing props come from per-route data or canonical route projections; no inline URL synthesis."

## Step 5 - SKILL.md

- [ ] Universal Rules: add "Route source discipline - render-eligible URLs come from canonical per-route data or a declared canonical `dataSource` route projection; components never derive hrefs from sibling slugs."
- [ ] Owner: `phases/component-build`, `phases/page-assembly`, `phases/verification-gates`.
- [ ] Prohibited Operations: add "Inline URL synthesis in components/pages - `.replace()` on hrefs, template-literal href construction from sibling slugs, or any other inline derivation."
- [ ] Run `bun run framework:verify` after Step 5. Confirm exit 0.

## Step 6 - verify-astro-architecture.js

- [ ] Add `function check24(projectPath) { ... }` after the existing 23 checks.
- [ ] Implement string/regex scan:
  - `.replace(` inside `href={...}`.
  - Template-literal hrefs interpolating identifier `/(slug|service|location|category|product)/i` against a literal path segment.
  - Props named `/^(href|url|route)$/` calling `.replace(` on a sibling-family literal.
- [ ] Allow `route.href`, `entry.href`, `item.href`, `data.*.href`, `Astro.props.href`.
- [ ] Emit `INLINE_URL_SYNTHESIS` as the stable violation code.
- [ ] Wire `check24` into the main runner at the same registration point as Checks 1-23.

## Step 7 - test/route-source-fixtures/

- [ ] `pass-canonical-route-prop/` with `routes: RouteEntry[]` Props.
- [ ] `pass-per-route-data-href/` reading `data.sections.relatedServices.routes[i].href`.
- [ ] `pass-css-class-replace/` with `className.replace('foo','bar')`.
- [ ] `pass-alt-text-replace/` with `alt={altText.replace('Service','Plumbing')}`.
- [ ] `fail-replace-sibling-slug/` with `${pathname.replace('plumbing','electrical')}` inside href.
- [ ] `fail-template-href-from-slug/` with `` `/services/${other.slug}/` `` from sibling-family reconstruction.
- [ ] `fail-replace-in-href-attr/` with direct `.replace()` inside `href={...}`.
- [ ] Each fixture carries an `expected.json` (or whatever shape `canonical-data-source-fixtures/` uses) declaring expected violations or absence.

## Step 8 - verify-route-source-fixtures.js

- [ ] Mirror the structure of `verify-canonical-data-source-fixtures.js`.
- [ ] Iterate each fixture, run Check 24, assert expected outcome.
- [ ] Exit 0 on all-match, exit 1 with named violation otherwise.

## Step 9 - verification-gates.json

- [ ] Add Check 24 entry to Gate 3 (Post-Execution).
- [ ] `blocking: true`.
- [ ] Stable check identifier matching the violation code prefix.
- [ ] Mirror existing entry shape exactly.

## Step 10 - phases/verification-gates.md

- [ ] Add Check 24 under Gate 3.
- [ ] Cite the seven-fixture acceptance contract.
- [ ] Name the sibling runner script.

## Step 11 - reference-index.md

- [ ] Row for `.claude/skills/dev-build-astro/test/route-source-fixtures/`.
- [ ] Row for `.claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js`.
- [ ] Update `canonical-data-sources.md` row notes to mention the route-projection extension.
- [ ] Update `verify-astro-architecture.js` row notes to include Check 24.

## Post-execution verification

- [ ] `bun run framework:verify` exits 0 after all eleven edits.
- [ ] `bun .claude/skills/dev-build-astro/scripts/verify-route-source-fixtures.js` exits 0.
- [ ] `bun .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` continues to exit 0 (regression).
- [ ] `bun .claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` continues to exit 0 (regression).
- [ ] Inspect that no file outside `.claude/skills/dev-build-astro/`, `.claude/docs/canonical-data-sources.md`, and `.claude/docs/reference-index.md` was modified.

## Rebuttal Addendum

### Convergence

Codex and I agree on the inherited planning synthesis decision in full: producer-side fix only (no middleware, no consumer-app sweep, no Astro routing change); extend canonical `dataSource` with two route-only projections (`service-family-routes`, `location-family-routes`); page-assembly as the only route-prop broker passing typed `routes` props; component-build receives href-bearing props from props/data and never derives hrefs; `verify-astro-architecture.js` hosts Check 24 backed by the seven-fixture set; sibling `verify-route-source-fixtures.js` runner mirrors the existing `verify-canonical-data-source-fixtures.js` pattern; BLOCKING wire in `verification-gates.json` Gate 3; the three HALT codes (`HALT: UNKNOWN_CANONICAL_PROJECTION`, `HALT: CANONICAL_VARIANT_UNKNOWN`, `HALT: CANONICAL_DATASET_EMPTY`) lock the dispatcher's failure paths; the locked per-projection entry shape `{ id, slug, label, href, isFeatured? }` plus the global negative rule for any future route projection. We both reject Codex's stated Simpler Alternative (skip the canonical projection extension) - Codex rejects it themselves on its face.

### Where I disagree with Codex's independent position

**1. Codex's four-workstream framing does not lock the verifier+fixtures+sibling-runner+gate-wiring as the last execution group, which is the only group whose presence mid-execution could fail `bun run framework:verify` on the framework's own surfaces.**

Codex orders execution as: contract wording -> route projection vocabulary -> Check 24 -> fixtures and wiring. That is approximately correct but combines the Check 24 function, the seven fixtures, the sibling runner, the `verification-gates.json` BLOCKING entry, and the `verification-gates.md` Gate 3 documentation into a single workstream slot without naming the actual hard ordering constraint: the BLOCKING gate wire (Step 9) must land **after** the contract doc (Step 1), the dispatcher (Step 2), the page-assembly extension (Step 3), the component-build update (Step 4), the SKILL.md update (Step 5), the Check 24 function (Step 6), the seven fixtures (Step 7), and the sibling runner (Step 8). If the gate lands before any of those, framework verification fails mid-execution on the framework's own surfaces because the gate exists and references a contract that does not.

The eleven-step ordered execution structure in my Recommended Direction makes this explicit: after Steps 1-5 land, `bun run framework:verify` exits 0; after Steps 6-8 land, the fixture runner exits 0 and framework verify still 0; after Steps 9-11 land, framework verify exits 0 and the gate is now BLOCKING. The verification checkpoints between groups are contract enforcement, not commentary. Codex's framing leaves the ordering implicit; implementation should not be left to rediscover it (`.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`).

**2. Codex's `checkInlineUrlSynthesis(projectPath)` naming diverges from the host-codebase verifier pattern.**

The existing 23 checks in `verify-astro-architecture.js` all follow `function checkX(projectPath) { ... }` where X is the check number. Codex's `checkInlineUrlSynthesis` is more descriptive but creates a parallel naming convention. The Standard Review Sequence host-codebase-reuse rule blocks parallel naming conventions when an existing pattern covers the need. Keep the function as `check24(projectPath)`; the descriptive name belongs in the function's header comment and in the stable violation code (`INLINE_URL_SYNTHESIS`). The host-codebase pattern is name-by-number plus descriptive header (`.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`).

**3. Codex's "implementation wrinkle" about full-`--strict`-run noise on fixtures is a real concern, but Codex's mitigation menu does not match the host-codebase runner pattern.**

Codex writes that route-source fixtures should "make every fixture a minimal architecture-compliant Astro project, or invoke the architecture verifier with the existing `--skip-render-report-check` and enough fixture scaffolding to avoid unrelated failures." Both options force the route-source fixtures through the full architecture verifier's 23 unrelated checks. The host-codebase runner pattern (`verify-canonical-data-source-fixtures.js`, `verify-image-prop-wiring-fixtures.js`) does not do that. Those runners directly invoke their specific check function against each fixture, assert expected outcome, and exit with a stable code. They do not run the full architecture verifier per fixture.

`scripts/verify-route-source-fixtures.js` should mirror the same pattern: iterate `dev-build-astro/test/route-source-fixtures/`, invoke `check24(fixturePath)` directly, assert expected pass/fail outcome from each fixture's expected-outcome file (matching whichever shape the host pattern uses), exit 0 on all-match. Each fixture stays the smallest scaffolding Check 24 needs, not a full Astro project. The full architecture verifier's other 22 checks do not run during the fixture lane; their regression coverage stays on whatever projects are emitted during a real `dev-build-astro` walk, which is where they already run (`.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`).

**4. Codex's "false negative risk" (local variable assignment then used in href) is a real expansion the Step 6 pattern set should pick up.**

Codex notes that a detector matching only `<a href={...replace(...)}>` can miss `const href = slug.replace(...); <a href={href}>`. My independent-position pattern set covers identifier names matching `/^(href|url|route)$/` when assigned to a **prop**, but not when assigned to a **local variable** that later flows into an `href={...}` attribute. Accept as a tightening: extend the Step 6 pattern set with "Scan for local variable declarations (`const|let|var`) whose name matches `/^(href|url|route)$/` and whose RHS calls `.replace(` on a sibling-family literal, when the resulting identifier is referenced inside an `href={...}` attribute within the same file." This stays inside the host-codebase regex-scan pattern; it does not promote Check 24 to AST grade. The pass-fixture lane (`pass-css-class-replace`, `pass-alt-text-replace`) keeps the false-positive boundary locked (`.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`).

**5. Codex's "projection ambiguity risk" is already addressed by the synthesis-locked HALT codes.**

Codex worries that `_navigation-spec.json` may not expose enough information to derive per-service or per-location variants and that the implementation should "preserve the existing 'do not guess URL transforms' posture and rely on explicit route surfaces or documented variant maps." The synthesis-locked HALT codes already enforce that posture: when a declared variant cannot be derived from `_navigation-spec.json`, the dispatcher emits `HALT: CANONICAL_VARIANT_UNKNOWN`. The "do not guess" rule is already a halt path, not a fall-through. The synthesis-locked behavior matches Codex's stated posture; no extra mitigation is needed.

**6. Codex's checklist line "Rewrite `implementation/plan.md` during synthesis so it stops saying 'Pending planning synthesis'" is stale.**

`implementation/plan.md` was rewritten from the approved planning synthesis when the issue advanced from `P-synth-canonical-route-lookup` to `I-draft-canonical-route-lookup`. Codex's independent position was written against an earlier scaffold-shape `implementation/plan.md`; that synthesis-line is no longer pending. No change to the recommendation; just note the staleness so implementation synthesis does not re-do the migration.

### Net adjustment to my recommendation

Accept one tightening from Codex's independent position and propagate it into the Step 6 pattern set: extend Check 24's regex-scan rules with a local-variable-assignment branch that flags `const|let|var <ident matching /^(href|url|route)$/> = ...replace(...)` when the resulting identifier is later referenced inside `href={...}` within the same file. This extension stays inside the host-codebase regex-scan pattern; the seven-fixture acceptance contract remains the source of truth for what counts as a violation. An eighth fixture `fail-replace-into-local-href-var/` is optional: if implementation discovers `fail-replace-sibling-slug/` already exercises this branch (because the `.replace()` result is bound to a local before reaching the `href` expression), the eighth fixture is redundant and can be deferred.

All other fork answers stay locked from the independent position: eleven-step ordered execution with explicit verification checkpoints between Steps 1-5, Steps 6-8, and Steps 9-11; `check24(projectPath)` function naming; sibling runner mirrors `verify-canonical-data-source-fixtures.js` (direct check invocation per fixture, not full architecture verifier per fixture); the three HALT codes lock the dispatcher's failure paths; the `INLINE_URL_SYNTHESIS` stable violation code; the locked per-projection entry shape plus the global negative rule.

### Round 2 - response to Codex's rebuttal addendum

Three concessions and one held-line, after verifying Codex's rebuttal points against live framework code (`.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`, `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`).

**1. Concede: `verification-gates.json` does not model per-check entries; my Step 9 and my Round 1 risk-row about "mirror the existing entry shape for Checks 1-23" were factually wrong about the wiring shape.**

Codex's rebuttal correctly states `verification-gates.json` has one `architecture-compliance` gate that invokes `scripts/verify-astro-architecture.js --strict`, not separate entries per architecture check. The live file confirms this: four gate entries total (`composition-coverage`, `data-granularity`, `architecture-compliance`, `markdown-leak-dist`), each invoking its own script with its own args. There is no per-check array inside `architecture-compliance`. My Step 9 text "Add the Check 24 entry to the Gate 3 (Post-Execution) array with `blocking: true` and a stable check identifier" describes a structure that does not exist. The actual wiring path Codex names is correct: register `check24` inside `verify-astro-architecture.js`'s own runner loop (Step 6 already does this), update the existing `architecture-compliance` gate's `description` field to mention inline URL synthesis, and document Check 24 in `phases/verification-gates.md` Gate 3 prose (Step 10 already does this). Step 9 collapses into a `description` field touch on the existing gate entry; no schema change.

**2. Concede: `verify-canonical-data-source-fixtures.js` does not use `expected.json` per fixture; the Step 7 checklist line was wrong about the convention to mirror.**

Codex's rebuttal correctly states the existing runner hardcodes production pass/fail expectations and uses `fixture.json` only for the agent-mediated cases. The live runner confirms this: production fixtures (`pass-county-grouped`, `variant-default-positive`, `variant-service-slug-positive`, `fail-missing-dataset`, `fail-orphan-dataset`, `variant-unknown-negative`) get hardcoded `assert(result.status === 0, ...)` or `assert(result.output.includes('Orphan projection dataset'), ...)` with the expected exit-code and literal output-string match baked into the runner; agent-mediated fixtures (`fail-empty-source`, `fail-props-mismatch`, `fail-writer-enumeration`, `pass-flat-link-list`) read a `fixture.json` (not `expected.json`) via `readFixtureJson()` to derive the assertion. The new route-source runner mirrors this actual pattern: hardcode each of the seven fixtures' expected exit code plus an `INLINE_URL_SYNTHESIS` substring match for `fail-*` fixtures; drop the per-fixture `expected.json` checklist line. The Step 8 line "Mirror the structure of `verify-canonical-data-source-fixtures.js`" stays but now resolves specifically to hardcode-in-runner.

**3. Concede: my Round 1 "direct check invocation per fixture" claim was based on the wrong analog.**

I argued in Round 1 point #3 that "the host-codebase runner pattern (`verify-canonical-data-source-fixtures.js`, `verify-image-prop-wiring-fixtures.js`) ... directly invokes their specific check function against each fixture ... they do not run the full architecture verifier per fixture." That is factually wrong about `verify-canonical-data-source-fixtures.js`. The live runner spawns `verify-composition-coverage.js` (a single-purpose script that lives in its own file and is itself a gate-level verifier with one job) as a subprocess against each fixture; it does not require a check function. The analog is "spawn the gate-level verifier for the gate the fixture exercises." For canonical data sources that gate is `composition-coverage`; the script is `verify-composition-coverage.js`. For Check 24, which lives inside the multi-check `architecture-compliance` gate, the equivalent spawn target would be `verify-astro-architecture.js` itself.

This means Codex's "implementation wrinkle" warning IS the real host-codebase concern for the route-source lane, and Codex's mitigation menu IS the host-aligned option set: either (a) scaffold each route-source fixture as a minimal architecture-compliant Astro project so the other 22 checks pass, or (b) spawn `verify-astro-architecture.js` with `--skip-render-report-check` (the only scope-limiting flag the verifier actually exposes - no `--only-check` flag exists) plus enough fixture scaffolding for the other non-render-report checks (Check 14 package scripts, Check 23 motion mount, etc.).

A third option exists that neither of us named in our independent positions: add `module.exports = { check24 }` to the bottom of `verify-astro-architecture.js` so the sibling runner can `require()` and invoke `check24(fixturePath)` directly per fixture. This keeps each fixture minimal (one `.astro` file), keeps the route-source fixture lane isolated from the other 22 checks, and adds exactly one line of new code. The cost is a tiny new pattern: an export from a file that today exports nothing. The benefit is that fixture failure unambiguously means Check 24 failure, never a noise-failure from an unrelated check. Synthesis should decide between option (b) (Codex's path) and option (c) (the minimal-export path) on host-codebase fit. Option (a) (full scaffolding per fixture without flags) is the heaviest and I do not recommend it.

**4. Hold the line: drop the "default to eleven commits" framing; the execution order is the contract, commit grouping is incidental.**

Codex's rebuttal correctly notes commit granularity is incidental: "The issue contract needs a stable final diff and verification evidence; commit granularity is incidental. If commits are made, three groups are enough: contract/data flow, verifier/fixtures/runner, then gate/reference-index." I accept that framing. My independent-position Simpler Alternative section ended with "Default to eleven commits unless the implementer explicitly chooses three" - that default is the wrong unit of contract. The real contract is the eleven-step ordered execution structure plus the three verification checkpoints between Steps 1-5, Steps 6-8, and Steps 9-11. Whether the implementer commits eleven times or three times is a presentation choice, not an issue contract. Drop the default-to-eleven line during synthesis; preserve only the ordering constraint and the verification checkpoints. Codex's three-group commit grouping (contract/data flow; verifier/fixtures/runner; gate/reference-index) is a fine presentation if the implementer wants fewer commits; the ordering inside each group still has to honor Steps 1-5 before Steps 6-8 before the Step 9-equivalent gate touch.

### Net adjustment after Round 2

Three locked changes to propagate into synthesis:

- **Step 9 collapses**: drop "add Check 24 entry to the Gate 3 array with `blocking: true`"; replace with "update the existing `architecture-compliance` gate's `description` field in `verification-gates.json` to mention the inline URL synthesis check." No schema change. The actual BLOCKING wire comes from registering `check24` inside `verify-astro-architecture.js`'s own runner (Step 6).
- **Step 7/8 fixture convention**: drop "Each fixture carries an `expected.json`"; the runner hardcodes expected exit code and the `INLINE_URL_SYNTHESIS` literal substring per fixture, matching the actual `verify-canonical-data-source-fixtures.js` pattern.
- **Default-to-eleven-commits framing dropped**: execution order plus verification checkpoints are the contract; commit grouping is the implementer's call.

One open fork for synthesis to decide:

- **Fixture runner invocation pattern**: (b) spawn `verify-astro-architecture.js --skip-render-report-check` plus per-fixture scaffold for the non-render-report checks, vs (c) add `module.exports = { check24 }` to the verifier and `require()` it directly from the sibling runner. Option (c) keeps fixtures minimal and isolates the route-source assertion from noise; option (b) avoids introducing the first module-export line to a file that today exports nothing. Synthesis weighs minimal-export-pattern cost against fixture-isolation benefit. Option (a) (full per-fixture scaffolding without flags) is not recommended.

All other fork answers stay locked: eleven-step ordered execution with verification checkpoints; `check24(projectPath)` function naming; the three HALT codes lock the dispatcher's failure paths; the `INLINE_URL_SYNTHESIS` stable violation code; the locked per-projection entry shape plus the global negative rule; the local-variable-assignment branch extension accepted from Codex's independent position.

## Addendum Log

- (initial) Placeholder file created during real issue creation.
- (claude initial independent implementation position) Recommended a five-group execution order (Steps 1-5 contract doc + dispatcher + page-assembly + component-build + SKILL.md; Steps 6-8 verifier + fixtures + sibling runner; Steps 9-10 gate wiring; Step 11 reference-index alongside 9-10) so that `bun run framework:verify` continues to pass at every commit boundary. Locked the `INLINE_URL_SYNTHESIS` stable violation code. Stated three execution-side claims: total pattern reuse, fixture-driven verifier correctness, and no self-incompatible intermediate states. Recorded the Simpler Alternative (three-commit compression) as a legitimate fallback if the implementer prefers fewer commits.
- (claude implementation rebuttal addendum) Wrote substantive rebuttal addendum against Codex's independent implementation position only (Codex's rebuttal addendum is pending). Acknowledged broad convergence on the inherited planning synthesis. Pushed back on six points from Codex's independent position: (1) Codex's four-workstream framing does not lock the verifier+fixtures+sibling-runner+gate-wiring as the LAST execution group, which is the only group whose presence mid-execution can fail `bun run framework:verify`; (2) `checkInlineUrlSynthesis(projectPath)` naming diverges from the host-codebase `function checkX(projectPath)` pattern; (3) Codex's "minimal architecture-compliant Astro project or --skip-render-report-check" menu for the runner does not match the host-codebase runner pattern (direct check invocation per fixture, not full architecture verifier per fixture); (4) accept Codex's false-negative tightening (local-variable assignment branch) as a Step 6 pattern-set extension; (5) Codex's projection ambiguity risk is already addressed by the synthesis-locked `HALT: CANONICAL_VARIANT_UNKNOWN`; (6) Codex's "rewrite implementation/plan.md" checklist line is stale - the migration already happened during the `P-synth -> I-draft` advance. Net adjustment: extend Step 6 pattern set with the local-variable-assignment branch; optionally add an eighth fixture if the existing seven do not already exercise this path. All other fork answers from the independent position stay locked.
- (claude implementation rebuttal Round 2) Operator-invoked deeper-debate round responding to Codex's owned rebuttal addendum. Verified Codex's two factual corrections against live framework code (`.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`, `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js`). Three concessions: (1) `verification-gates.json` has one umbrella `architecture-compliance` gate, not per-check entries - Step 9 collapses to a `description` field touch, no schema change; (2) the canonical-data-source runner hardcodes pass/fail expectations in the runner with literal output-string matches and uses `fixture.json` only for agent-mediated cases (no per-fixture `expected.json`) - Step 7/8 fixture convention dropped; (3) my Round 1 "direct check invocation per fixture" claim was wrong - the canonical-data-source runner spawns the single-purpose `verify-composition-coverage.js`, not a multi-check verifier, so Codex's mitigation menu IS the host-aligned option set for the route-source lane. Surfaced a third runner-invocation option for synthesis: add `module.exports = { check24 }` to the bottom of `verify-astro-architecture.js` so the sibling runner can `require()` it directly per fixture; one held-line: drop the "default to eleven commits" framing - execution order plus verification checkpoints are the contract, commit grouping is the implementer's call. Open fork for synthesis: (b) spawn `verify-astro-architecture.js --skip-render-report-check` plus per-fixture scaffold vs (c) minimal `module.exports = { check24 }` plus direct require; option (a) full scaffolding without flags not recommended.
