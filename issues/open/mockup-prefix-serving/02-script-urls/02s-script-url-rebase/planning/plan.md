# Planning Brief

Parent seed: `issues/open/mockup-prefix-serving.md`
Series: `issues/open/mockup-prefix-serving/`
Phase: `02-script-urls`
Issue root: `issues/open/mockup-prefix-serving/02-script-urls/02s-script-url-rebase/`

## User Intent Snapshot

Give JS-emitted asset URLs one shared prefix-safe base-resolution mechanism plus a detection gate so the class of defect cannot ship silently.

Requested change: Replace per-component base-path corrections with a single framework-kit mechanism that makes JavaScript-emitted asset URLs resolve under the served `/<client_slug>/` prefix, and add a gate that fails a build shipping an unrebased root-absolute URL in script text.
Outcome sought: A component author never needs to know the mockup is served under a prefix, and a build that would 404 JS-driven assets is caught before a reviewer sees it.
Why this matters now: The "prefix-safe references" contract is honored only over static markup; every JS-driven component (carousels, lightboxes, maps, filtered panels) reproduces the identical host-root 404 with no gate to catch it — the one exposed component was patched locally, a pattern that invites silent recurrence.
Constraints and exclusions: Runs after the phase 01 router decision; the one-off gallery correction is context not scope; missing-content assets excluded; production root serving unaffected; no client slug hardcoded.
Decision trigger: Phase 01's router decision is merged (dependency barrier); operator locked framework-generator-kit ownership at the planning grill (2026-07-24); planning synthesis below resolves all four forks — the phase now awaits approval.

## Observed Symptom

Asset URLs produced by component JavaScript keep their build-time leading slash and 404 at the host root under prefix serving; no build or upload gate catches them.

Concrete instance from the source seed: a before/after gallery's featured image (static `<img src>`) rendered fine while every lightbox image from its JS-embedded image list 404'd — the page looked partly working, the failure confined to the JS-driven surface. Framework-side evidence: the upload pre-validation scans only a closed HTML-attribute inventory and "does not... scan CSS or JavaScript text" and "never rewrites artifacts" (`integrations/lens/README.md`, Publishing Mockups).

## Expected Behavior

All JS-emitted asset URLs resolve under the served prefix slug-independently from one documented mechanism, and a build shipping an unrebased root-absolute script URL fails a gate.

A component author should not need to know about the prefix; a violation should fail loudly at build or upload time, never surface as a visual-review discovery.

## Scope Of The Leaf

Framework kit shared base-resolution mechanism for JS-emitted URLs plus a build-side detection gate over shipped script text.

Named-surface inventory (settled by synthesis):

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — mockup-only asset-base carrier emission.
- New kit runtime helper template `kit/pattern-asset-base.js` → generated-project `src/scripts/asset-base.js` — the `assetUrl()` consumption surface.
- `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js` — sentinel projection during transform; script inspection primitives.
- `.claude/skills/dev-build-astro/scripts/transform-mockup-prefix.js` — carrier sentinel replacement in the existing all-or-nothing pass.
- `.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js` — new `MOCKUP_SCRIPT_*` failure codes and fixtures; same command, same registered gate id.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` and `whole-skill-default.md` — generation doctrine binding future JS-URL-emitting components to the helper.
- `.claude/skills/dev-build-astro/subroutines/phases/build-mockup.md` and `.claude/skills/dev-build-astro/libraries/view-transitions-guide.md` — restated prefix-safe contract covering executable JavaScript.
- Contract restatement: "prefix-safe references" extended to JS-emitted URLs with `dev-build-astro` as the explicit owner; Lens unchanged.

## Non-Goals

- In-page navigation/router behavior — settled by leaf 01 (`router-prefix-navigation`).
- HTML caching/freshness — `mockup-html-cache` in the tamdoma-lens repo.
- The existing per-component gallery correction — incidental context; it lives in a client project, not this repo; re-editing one component is not the systemic remedy.
- Missing content assets (`images/shared/why-choose-us.jpg`) — separate content defect.
- URLs the framework does not author (arbitrary partner-uploaded scripts) beyond what the detection gate can honestly scan.
- Any Lens-side scanning or rewriting — the boundary-side option is declined, not deferred (see Decision).
- Rewriting script text at transform time — the gate detects; it never mutates script text.

## Deliverables

- One shared, documented, slug-independent base-resolution mechanism: mockup-only layout carrier (sentinel projected per-document at transform time) plus a generated-project `src/scripts/asset-base.js` helper exporting `assetUrl(path)` with a no-leading-slash input contract.
- Generation doctrine requiring the helper for any JavaScript-emitted local asset URL in future generated components (the kit has no existing JS-URL-emitting component to migrate — grounded absence recorded in Doc/Code Tensions).
- A Babel-parser-backed detection extension of `verify-mockup-prefix.js`: `MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF:<file>:<location>:<ref>` and fail-closed `MOCKUP_SCRIPT_PARSE_ERROR:<file>:<location>`, over executable inline scripts and shipped `.js`/`.mjs`.
- The restated "prefix-safe references" contract naming `dev-build-astro` as end-to-end owner for authored artifacts; Lens remains a non-scanning, non-rewriting validator.
- Hermetic fixture coverage plus prefixed-serve verification covering static and JS-emitted assets across a representative multi-page build.

## Inputs Reviewed

- Parent seed `issues/open/mockup-prefix-serving.md` and the consumed source seed `mockup-subpath-base.md` (full content carried here; original file removed at series materialization).
- Operator-locked decisions (grill 2026-07-24): framework-generator-kit ownership; sequential shape — this leaf plans against leaf 01's merged runtime.
- Both consultant independent positions and both rebuttal addendums (`planning/claude.md`, `planning/codex.md`), each grounded against the merged leaf-01 surfaces.
- `integrations/lens/README.md` — upload pre-validation scope (closed HTML-attribute inventory; CSS/JS text explicitly unscanned; rewriting documented as future opt-in, never upload behavior).
- Live leaf-01 surfaces: `phases/build-mockup.md`, `scripts/lib/mockup-prefix/index.js`, `transform-mockup-prefix.js`, `verify-mockup-prefix.js`, `verification-gates.json`, `kit/pattern-layout-template.astro`, `view-transitions-guide.md` (Mockup Build Mode).
- `package.json` (`@babel/parser`/`@babel/traverse` direct dependencies) and `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` (executable-inline-script classification precedent).

## Findings

- The upload gate's self-declared scope limit is confirmed live: it proves prefix compatibility "for the closed HTML-attribute inventory only", does not scan script text, and never rewrites artifacts (`integrations/lens/README.md`).
- Leaf 01 settled ownership: `dev-build-astro` owns projection; "Lens receives a complete prefix-safe artifact set and never rewrites it" (`view-transitions-guide.md`, Mockup Build Mode). A serve-time or upload-time rewriter would reverse a contract this series just finished settling.
- Leaf 01's router outcome fixes the runtime: mockup loads are always full document loads, so a per-document base value is stable for the document's whole life — no router-swap re-read semantics exist.
- The verifier was explicitly structured for this leaf: its failure-code namespace anticipated `MOCKUP_SCRIPT_*` additions to the same command; the registered gate stays the hermetic fixture `--self-test`, and real artifacts are checked only from `phases/build-mockup` (`verify-mockup-prefix.js`, `verification-gates.json`, `build-mockup.md`).
- Both consultants independently confirmed the kit contains no component that emits an asset URL from JavaScript (only a commented-out example fetch at `kit/pattern-page-template.astro:54`) and no `define:vars` usage anywhere in the kit. The migration workstream in earlier drafts of this brief was an empty set.
- `@babel/parser` and `@babel/traverse` are direct root dependencies (`package.json:92-93`), already used for executable-inline-script classification and safe JS traversal (`dev-anonymize-dom/scripts/hash-css-classes.ts`); no new parser dependency and no hand-rolled tokenizer is justified.
- The transformer already owns the authoritative per-document projection input (`sourceRelativePath`), handles nested `index.html` output and authored `<base href>` special-casing, and computes all candidates before any write (`scripts/lib/mockup-prefix/index.js`) — making transform-time sentinel replacement the single-source projection design.

## Judge Synthesis

Both consultants converged on the load-bearing shape: extend the leaf-01 primitives under sole `dev-build-astro` ownership; one layout-owned base carrier plus one generated helper with a no-leading-slash input contract; a parser-backed detection gate in the existing verifier; Lens untouched; boundary option declined; deliverable is contract + helper + gate + fixtures (no in-repo migration exists). Cross-concessions resolved two disputes outright: Claude adopted Codex's transform-time sentinel projection (dropping layout frontmatter depth math and its drift risk) and Codex's Babel-backed gate (dropping the hand-rolled tokenizer, whose grounded-absence justification was factually wrong). Codex accepted the no-leading-slash authoring contract and the runtime-module consumption pattern.

Three forks required judging; resolutions and reasoning are recorded in Decision below. The helper-home fork was unusual: each side's rebuttal conceded toward the other's original placement. The judge resolves it on what the function actually is: `assetUrl()` reads `document.documentElement.dataset` — DOM-dependent browser runtime code that cannot execute in frontmatter, unlike the build-time `src/utils/` helpers (`markdown.ts`, `inner-content-styles.ts`) that whole-skill-default doctrine mandates. The live runtime-module precedent is `src/scripts/motion-observer.js`, imported by the layout. Purity of the arithmetic does not change where the code can run.

## Decision

1. **Owner and sequence (settled by convergence).** Extend `phases/build-mockup`'s existing build → transform → verify → prefixed-serve sequence. Same shared library, same transformer CLI, same verifier CLI, same registered fixture-only gate id. No new command, no new registry entry, no Lens change.
2. **Carrier emission — mockup-only (Claude's weighting adopted).** The layout emits the asset-base carrier only when `mockupBuild` is true, carrying a unique sentinel value; production HTML stays byte-identical, matching both existing mockup branches in the layout (`pattern-layout-template.astro:108,227`). The helper's contract documents carrier-absent as the defined production meaning (site root `/`), not a defensive fallback. Tradeoff accepted: the helper has an absent-carrier branch; in exchange the leaf-01 production-byte-identical invariant is preserved, and the carrier-presence verifier invariant still binds fully because the verifier only runs on mockup dists.
3. **Projection — transform-time sentinel replacement (Codex's design adopted).** The existing all-or-nothing transform replaces the sentinel per HTML document with the relative root projected from the real dist file path via the shared library's already-fixture-pinned projection rule. The carrier is defined independently of `document.baseURI`, so an authored `<base href>` cannot re-root asset resolution. The verifier blocks residual sentinel and missing carrier in mockup dists.
4. **Helper — `kit/pattern-asset-base.js` → `src/scripts/asset-base.js` (judge resolution).** One function `assetUrl(path)` taking a site-root-relative path without a leading slash and returning the carrier-resolved URL; no client slug, no per-component prefix computation. The no-leading-slash input contract is load-bearing: it keeps root-absolute literals out of compliant script text, which is what keeps the gate false-positive-free for doctrine-compliant components. Component-generation doctrine requires the helper for any JS-emitted local asset URL.
5. **Gate — Babel-parsed detection, fail on the provable, fail-closed on the unparseable, document the unknowable (merged).** Extend `verify-mockup-prefix.js` over executable inline scripts (reusing the executable-MIME classification precedent; inert JSON-LD/import-map/data blocks skipped) and shipped `.js`/`.mjs`. Flag exactly-one-leading-slash values in string literals, no-expression template literals, and leading literals of concatenations/template heads (catching `"/images/" + name`), reusing the shared library's URL skip-classes (external, protocol-relative, `data:`/`blob:`, fragment, query, already-relative). Emit `MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF:<file>:<location>:<ref>`; unparseable executable script fails as `MOCKUP_SCRIPT_PARSE_ERROR:<file>:<location>`. Truly dynamic construction with no visible root-absolute literal is named as out of scope in the coverage statement — the leaf-01 honesty rule — rather than failed on suspicion. Inspection only; the transformer's "never transforms script text" pin is untouched.
6. **Boundary-side durable option — declined, recorded (settled by convergence).** `dev-build-astro` owns prefix safety for authored artifacts end-to-end: static surfaces by post-build transform, script surfaces by authoring mechanism plus gate. Lens validates its closed HTML-attribute inventory and never scans or rewrites script text. No lens-side follow-up seed; if non-kit artifacts ever enter the publish path, that is a new seed with its own evidence.

## Dependencies

- Leaf 01 (`router-prefix-navigation`) merged — satisfied; this brief is grounded against its merged surfaces.
- No cross-repo dependency: the declined boundary option removes the tamdoma-lens coupling this seed originally carried.

## Detailed Checklist

### Workstream 1 — Carrier and projection

- [ ] Layout template: emit the asset-base carrier only under `mockupBuild`, valued with the unique sentinel; production output byte-identical when `MOCKUP_BUILD` is unset.
- [ ] Shared library: project the sentinel to the per-document relative root from the dist file path using the existing projection rule; define carrier semantics independent of `document.baseURI`.
- [ ] Transformer: replace the sentinel inside the existing all-or-nothing pass; no second write pass.
- [ ] Verifier: block residual sentinel and missing carrier in mockup dists (blocking invariant before any helper use is accepted).

### Workstream 2 — Helper and doctrine

- [ ] Add `kit/pattern-asset-base.js` exporting `assetUrl(path)`: slash-free site-root-relative input, carrier-resolved output, carrier-absent ⇒ documented production root semantics; register the template in kit README/quickref alongside the motion-observer precedent.
- [ ] Generation doctrine (`component-build.md` / `whole-skill-default.md`): any JS-emitted local asset URL must route through `assetUrl()` with slash-free input; per-component prefix derivation is prohibited.
- [ ] Document the mechanism where component authors will find it (view-transitions guide Mockup Build Mode section).

### Workstream 3 — Detection gate

- [ ] Implement Babel-parsed inspection in the shared library: executable-MIME classification (inert blocks skipped), string literals, no-expression template literals, leading literals of concatenations/template heads; reuse the existing URL skip-class logic.
- [ ] Emit `MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF:<file>:<location>:<ref>` with stable page/script-ordinal or bundle locations; fail unparseable executable script as `MOCKUP_SCRIPT_PARSE_ERROR:<file>:<location>`.
- [ ] Update the verifier coverage statement: dynamic construction with no visible root-absolute literal is out of scope, stated explicitly.
- [ ] Keep the registered gate fixture-only (`--self-test` lane); real artifacts checked only from `phases/build-mockup`; no new gate id or registry entry.
- [ ] Add a `MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF` row to the build-mockup Failure Recovery table: remedy "route the literal through the asset-base helper".

### Workstream 4 — Contract restatement

- [ ] Restate "prefix-safe references" (`view-transitions-guide.md` Mockup Build Mode, and the build-mockup subroutine) to cover executable JavaScript with `dev-build-astro` as owner.
- [ ] Record the boundary-side option as declined in the restated contract; Lens README stays untouched.
- [ ] Update reference-index rows and the legacy full snapshot fixture for the layout template edit (leaf-01 established the update path).

### Workstream 5 — Verification and regression

- [ ] Hermetic fixtures: flagged root-absolute literal (inline and external file); concatenation/template-head leading-literal catch; skipped external/protocol-relative/`data:`/fragment/query/already-relative literals; helper-compliant slash-free literal passes; inert script blocks skipped; malformed JS fails closed; nested-depth sentinel projection parity; sentinel residue fails; production HTML carries no carrier; original lightbox-style JS-embedded image list.
- [ ] Prefixed-serve verification: static and JS-emitted (helper-produced) assets both resolve beneath an arbitrary temporary prefix across a representative multi-page build.
- [ ] Production root serving unaffected; no client slug anywhere in build output, components, or helper.
- [ ] Existing dev-build-astro gates pass: `bun run test:mockup-prefix`, gate lifecycle suite, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify`.

## Acceptance Criteria

A prefixed-serve verification confirms static and JS-emitted assets both resolve across a representative multi-page build, and the gate fails a build containing an unrebased root-absolute URL in script text.

Individually checkable:

- A single, documented mechanism (mockup-only carrier + `assetUrl()` helper) resolves JS-emitted asset URLs under the served prefix; no component re-derives the base independently.
- The mockup verifier fails a dist containing a root-absolute URL literal in executable script text (`MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF`) or an unparseable executable script (`MOCKUP_SCRIPT_PARSE_ERROR`), with skip-classes and out-of-scope coverage stated.
- The mockup verifier fails a dist with a missing carrier or residual sentinel.
- The "prefix-safe references" contract names `dev-build-astro` as end-to-end owner covering executable JavaScript; the boundary option is recorded as declined; Lens is unchanged.
- Production serving at root (`/`) is unaffected and production HTML is byte-identical to pre-change output.

## Constraints And Exclusions

Runs after the phase 01 router decision; the one-off gallery correction is context not scope; missing-content assets excluded; production root serving unaffected; no client slug hardcoded.

Inherited operator-locked decisions: framework-generator-kit ownership; dependency barrier — this leaf's planning consumed leaf 01's merged router decision before its consultant positions were written.

## Done Means

Any kit component that computes an asset URL in JavaScript resolves it correctly under the served prefix with zero component-local knowledge, and a violating build cannot reach a reviewer.

## Grounding Anchors

- `integrations/lens/README.md` - upload pre-validation scope (closed HTML-attribute inventory; script text explicitly unscanned; rewriting a future opt-in, never upload behavior) and the `/<client_slug>/` serving contract.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - `mockupBuild` derivation, both conditional mockup branches, and the `src/scripts/motion-observer.js` runtime-module import precedent.
- `.claude/skills/dev-build-astro/subroutines/phases/build-mockup.md` - the merged leaf-01 mockup build sequence, its explicit script-text exclusion, and the Failure Recovery table.
- `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js` - the shared projection/classification/transform primitive this leaf extends (`projectReference`, `isRootAbsoluteReference`, skip-classes, `sourceRelativePath` input).
- `.claude/skills/dev-build-astro/scripts/transform-mockup-prefix.js` - the existing all-or-nothing mockup-dist transform entrypoint.
- `.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js` - the existing fixture and real-artifact verifier entrypoint carrying the `MOCKUP_*` code namespace.
- `.claude/skills/dev-build-astro/verification-gates.json` - the fixture-only `mockup-prefix` registry entry; real mockup artifacts are checked by `phases/build-mockup`.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` - generated component ownership and validation surface; currently has no JS-emitted asset-URL contract.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` - `src/utils/` build-time helper doctrine (`markdown.ts`, `inner-content-styles.ts`), distinguishing it from the runtime `src/scripts/` surface.
- `.claude/skills/dev-build-astro/libraries/view-transitions-guide.md` - Mockup Build Mode ownership paragraph ("Lens receives a complete prefix-safe artifact set and never rewrites it").
- `package.json` - direct `@babel/parser` and `@babel/traverse` dependencies (lines 92-93).
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` - executable-inline-script classification and Babel traversal precedent.
- `.claude/docs/reference-index.md` - kit surface lookup (partial: Skills section consulted for dev-build-astro gate-registry rows).
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The source seed anchored `scripts/build-mockup.ts`, `SectionBeforeAfter.astro`, and `astro.config.mjs` — none exist in this repo; they are client-project paths from the observing machine. The live gap is an extension of `scripts/lib/mockup-prefix/index.js`, not a net-new mockup pipeline.
- The seed's boundary-side direction lives partly outside this repo (the Mockups Worker is in tamdoma-lens), but the operator's kit-ownership lock and the merged phase-01 contract settle it: Lens remains a non-rewriting validator; this synthesis records the boundary option as declined.
- Earlier drafts of this brief expected an inventory-and-migrate workstream over kit components that emit asset URLs from JavaScript. Both consultants' grounded scans independently confirmed the set is empty (only a commented-out example fetch at `kit/pattern-page-template.astro:54`; no `define:vars` anywhere in the kit). The migration workstream was fictitious and has been replaced by the doctrine-plus-gate deliverable; fixture shapes may model JS-embedded arrays without implying a `define:vars` kit idiom.
- Claude's independent position asserted a grounded absence of a JS AST parser in `package.json`; live verification during the rebuttal round refuted it (`@babel/parser`/`@babel/traverse` at lines 92-93). Recorded here as a resolved grounding defect; the synthesized gate design is parser-backed accordingly.
- Acceptance criterion "a prefixed-serve verification confirms static and JS-emitted assets both resolve" overstates what the live lane can prove: `runPrefixedServeCheck` builds its URL set from HTML files plus statically collected HTML/CSS references and fetches them over HTTP, never executing JavaScript (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js:631-646`). Discovered during the implementation rebuttal round. The JS-emitted half needs a direct helper-runtime proof against a synthetic prefixed document URL with the produced target asserted present in `inspection.fileSet`; implementation synthesis must split the criterion accordingly rather than read a green `--serve-check` as JS-execution evidence.
- Acceptance criterion "production HTML is byte-identical to pre-change output" is not provable in this repository: `astro` is not a root dependency (`package.json` — `@babel/parser`/`@babel/traverse` at 92-93 and `parse5` at 100 are present, no `astro` entry), so the hermetic fixture lane can prove conditional source emission in `kit/pattern-layout-template.astro` and modeled production HTML, but cannot compile the kit into a production artifact. Discovered during the implementation rebuttal round. Implementation synthesis must state what the hermetic lane proves and route the byte comparison to a representative consumer build.

## Addendum Log

- 2026-07-24: Materialized from parent seed `issues/open/mockup-prefix-serving.md` (source seed `mockup-subpath-base.md`, consumed). Planning grill round 1 (series-level) locked kit ownership and sequential shape; this leaf waits on the phase 01 dependency barrier.
- 2026-07-24: Codex grounding refresh recorded the merged phase-01 mockup transformer/verifier as this leaf's extension point and closed the stale gate-home/Lens-owner forks before the independent position.
- 2026-07-24: Planning synthesis merged both independent positions and rebuttals: transform-time sentinel projection and Babel-backed gate adopted from Codex, mockup-only carrier emission adopted from Claude, helper home judged to `src/scripts/asset-base.js` (DOM-dependent runtime code), boundary option declined; all forks resolved, awaiting approval.
- 2026-07-24: Implementation rebuttal round recorded two acceptance-criteria divergences against live surfaces in `## Doc/Code Tensions` (serve check does not execute JavaScript; production byte-identity is not hermetically provable without an `astro` dependency). Decision, scope, and checklist unchanged — the criteria need restating in `implementation/plan.md` at implementation synthesis, not re-deciding here.
