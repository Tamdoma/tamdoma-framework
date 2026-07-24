# Implementation Plan

Status: Approved for execution (2026-07-24). Synthesized from both implementation positions and both rebuttal addendums.

## Inherited Intent Snapshot

Requested change: Replace per-component base-path corrections with a single framework-kit mechanism that makes JavaScript-emitted asset URLs resolve under the served `/<client_slug>/` prefix, and add a gate that fails a build shipping an unrebased root-absolute URL in script text.
Execution outcome sought: A mockup-only `data-asset-base` carrier on `<html>`, projected per document at transform time; a generated-project `src/scripts/asset-base.js` exporting `assetUrl(path)`; a Babel-parsed `MOCKUP_SCRIPT_*` detection lane inside the existing `verify-mockup-prefix.js`; doctrine that binds future generated components. No new command, no new gate id, no Lens change.
Why this implementation matters now: Leaf 01 is merged, so the transform/verify pipeline this work extends is stable. Every JS-driven component generated from today onward reproduces the host-root 404 until the mechanism and the gate exist together.
Constraints and exclusions: Inherited verbatim from `planning/plan.md` `## Constraints And Exclusions` — runs after the phase 01 router decision; the one-off gallery correction is context not scope; missing-content assets excluded; production root serving unaffected; no client slug hardcoded; operator-locked framework-generator-kit ownership; boundary-side (Lens) option declined, not deferred.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: This brief approved; then `implement-issue` runs it against the merged leaf-01 surfaces.

## Implementation Scope

One shared CommonJS library extension, one new sibling module, one kit template addition, one kit template edit, one verifier fixture expansion, and doctrine updates.

- `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js` — violation-contract widening, carrier constants and projection, carrier invariant, script-finding classification, `renderViolation` branches, exports.
- `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/script-references.js` — **new**; Babel parse, executable-inline classification, ordinal attribution, span-keyed literal candidate collection. Carries no mockup-prefix URL classification.
- `.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js` — layout-template assertions, `transform-contract` split, new expected-failure fixtures, helper-runtime proof, coverage statement.
- `.claude/skills/dev-build-astro/scripts/fixtures/mockup-prefix/` — carrier migration across every existing fixture dist plus the new fixture battery.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — mockup-only carrier on the `<html>` open tag.
- `.claude/skills/dev-build-astro/kit/pattern-asset-base.js` — **new** kit template → generated-project `src/scripts/asset-base.js`.
- `.claude/skills/dev-build-astro/kit/README.md`, `quickref.md` — template registration.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`, `whole-skill-default.md` — generation doctrine.
- `.claude/skills/dev-build-astro/subroutines/phases/build-mockup.md` — Failure Recovery rows; restated contract.
- `.claude/skills/dev-build-astro/libraries/view-transitions-guide.md` — Mockup Build Mode restatement.
- `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt` — snapshot churn from the doc edits.
- `.claude/docs/reference-index.md` — row updates.
- `.claude/skills/dev-build-astro/verification-gates.json` — **description wording only**; id, args, blocking, timeout unchanged.

## Non-Goals

Carried from `planning/plan.md` `## Non-Goals`:

- In-page navigation/router behavior — settled by leaf 01 (`router-prefix-navigation`).
- HTML caching/freshness — `mockup-html-cache` in the tamdoma-lens repo.
- The existing per-component gallery correction — lives in a client project, not this repo.
- Missing content assets — separate content defect.
- URLs the framework does not author, beyond what the gate can honestly scan.
- Any Lens-side scanning or rewriting — declined, not deferred.
- Rewriting script text at transform time — the gate detects; it never mutates script text.

Added at implementation synthesis:

- No new npm dependency. `astro` and any DOM library (`jsdom`, `linkedom`) are absent from `package.json` and stay absent; the execution plan is shaped to that constraint, not around it.
- No second dist walk and no second public entrypoint. `index.js` remains the sole `module.exports` surface for the mockup-prefix library.
- No `@babel/parser` plugin set. Dist artifacts are plain JavaScript.

## Deliverables

1. A widened violation contract in the shared library that lets one file report several findings.
2. Mockup-only `data-asset-base` carrier: sentinel emitted by the layout, projected per document at transform time, blocked by an exact-value verifier invariant.
3. `kit/pattern-asset-base.js` → `src/scripts/asset-base.js` exporting `assetUrl(path)` with a slash-free input contract and an absolute-URL return.
4. `MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF` and fail-closed `MOCKUP_SCRIPT_PARSE_ERROR` over executable inline scripts and shipped `.js`/`.mjs`.
5. Fixture battery covering carrier, script detection, skip classes, the documented lone-`"/"` exemption, and a helper-runtime resolution proof.
6. Generation doctrine plus the restated prefix-safe contract naming `dev-build-astro` as end-to-end owner; boundary option recorded as declined.

## Risks

1. **The gate flags framework-emitted bundles.** Vite/Astro output contains `split('/')` and `join('/')`; `isRootAbsoluteReference('/')` returns true (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js#isRootAbsoluteReference`). Mitigated by the exact-`"/"` exemption in step 5 plus the calibration run in step 6. Any further skip class found by calibration is recorded in the coverage statement, never silently widened.
2. **Carrier invariant reddens every existing fixture at once.** Mitigated by making the invariant and the fixture carriers one atomic step (step 2), never two.
3. **`transform-contract` cannot stay green once script detection is live.** The self-test asserts `const scriptOwned = "/script-owned.js"` survives the transform and then asserts zero violations on that same dist (`.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js#runSelfTest`). Mitigated by the fixture split in step 6.
4. **Sentinel wired to the wrong projection source.** `transformHtml` computes a `projectionSource` that honors an authored `<base href>` and diverges from `sourceRelativePath` (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js#transformHtml`). If the sentinel uses it, missing/duplicate/residual checks all still pass while every asset URL on that page silently re-roots under the `<base>` directory. Mitigated by the exact-value invariant plus the `services/base/index.html` regression assertion in step 6.
5. **Helper returns a relative string.** Assigning a relative URL to `img.src` resolves against `document.baseURI`, which an authored `<base>` re-roots. Mitigated by the absolute-URL return shape in step 7.
6. **Helper ships its own violation.** A `?? '/'` fallback literal inside the helper would trip the gate this change introduces. Mitigated by the `document.location.origin` carrier-absent base and by scanning the helper template itself in step 6.
7. **Snapshot and doctrine churn.** The layout edit and doc edits move `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt`; leaf 01 established the update path.

## Ordered Execution Structure

Each step leaves the suite green.

### Step 1 — Widen the violation contract (prerequisite, no behavior change)

- [x] Change `inspectDistFile` to return `{ references, violations }` (array) instead of `{ references, violation }` (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js#inspectDistFile`).
- [x] Change `inspectDist`'s per-file loop from `if (inspection.violation) violations.push(...)` to `violations.push(...inspection.violations)` (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js#inspectDist`).
- [x] Keep `routerViolation` returning `null`-or-object; the array is built at the call site. No caller outside the library sees a change; `runPrefixedServeCheck`'s `inspection.violations.length > 0` precondition is unchanged (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js#runPrefixedServeCheck`).
- [ ] Verify: `bun run test:mockup-prefix` green with no fixture edits.

Rationale: one HTML document can now carry a router violation, a carrier violation, and N script findings simultaneously. Both consultant orderings assume this; neither recorded it.

### Step 2 — Carrier constants, projection, invariant, and fixture carriers (atomic)

- [x] Add `ASSET_BASE_ATTRIBUTE = 'data-asset-base'` and `ASSET_BASE_SENTINEL = '__MOCKUP_ASSET_BASE__'` as module constants in `index.js`; export both.
- [x] Add `projectAssetBase(sourceRelativePath)` = `projectReference('/', sourceRelativePath)`. No new path arithmetic. It yields `./` for a root document and `../../` for `services/plumbing/index.html` via the existing `pathname === '/'` special case (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js#projectReference`).
- [x] In `transformHtmlAttribute`, add a branch **before** the `HTML_URL_ATTRIBUTES` check: an attribute named `ASSET_BASE_ATTRIBUTE` whose value is exactly `ASSET_BASE_SENTINEL` becomes `projectAssetBase(sourceRelativePath)`. Use `sourceRelativePath`, not `projectionSource` — this mirrors the live `base`/`href` carve-out in the same function (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js#transformHtmlAttribute`). Any other value is left untouched, so residual sentinels and wrong values survive to be caught by the invariant.
- [x] Add `carrierViolation(file, inspection)` beside `routerViolation`: every HTML document must carry exactly one `data-asset-base` on the document element whose value equals `projectAssetBase(file.relativePath)`. Emit `MOCKUP_ASSET_BASE_CARRIER` with a `reason` distinguishing missing / duplicate / residual-sentinel / wrong-value. Extend `inspectHtml` to collect carrier state during its existing single walk — no second parse.
- [x] In the same change, add carriers to every existing fixture dist under `scripts/fixtures/mockup-prefix/`: **projected** values on already-transformed dists, **sentinel** values on transform-input dists.
- [x] Verify: `bun run test:mockup-prefix` green; the invariant and its fixture carriers land together or not at all.

### Step 3 — Layout carrier and template pinning

- [x] Edit `<html lang="en">` in `kit/pattern-layout-template.astro` to `<html lang="en" data-asset-base={mockupBuild ? '__MOCKUP_ASSET_BASE__' : undefined}>`. `mockupBuild` is already derived in frontmatter and already gates both existing mockup branches the same way (`.claude/skills/dev-build-astro/kit/pattern-layout-template.astro#Base Layout Template`). Astro omits `undefined` attributes, so the production tag is unchanged.
- [x] The template carries the sentinel **as literal text**, not as an import: the kit contract copies templates into generated projects, which cannot require the framework's CommonJS library. Pin the literal to the exported constant with a `runSelfTest` assertion built from `ASSET_BASE_SENTINEL`, alongside the existing literal template assertions (`.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js#runSelfTest`).
- [x] Update `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt`.

### Step 4 — `script-references.js` (parse and collect only)

- [x] New `scripts/lib/mockup-prefix/script-references.js`, required by `index.js`. Dependency direction is one-way; the module holds **no** URL classification, so `isRootAbsoluteReference` / `isSkippedReference` stay in `index.js` and no circular require exists.
- [x] Parse with `babelParser.parse(source, { sourceType: 'unambiguous', ranges: true })`. **Do not carry the precedent's `plugins: ['jsx', 'typescript']`** (`.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts#rewriteJsClasses`) — that precedent scans authored sources; dist artifacts are plain JavaScript, and the plugins would widen what parses successfully and weaken the fail-closed guarantee.
- [x] Executable inline classification preserves the precedent behavior and classifies MIME types by essence: `src` present ⇒ not inline (the file lane already covers it); type absent, exact `module`, or a JavaScript MIME essence (including parameters) ⇒ executable; JSON-LD, importmap, speculationrules, data blocks ⇒ inert (`.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts#isExecutableInlineScript`).
- [x] Ordinal attribution reuses the precedent shape: increment over **every** `<script>` node **before** the executable test so ordinals stay stable when inert blocks are skipped; attribute as `${relativePath}#inline-script-${ordinal}` (`.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts#rewriteInlineScripts`).
- [x] Collect candidate literals with `${line}:${column}` locations following `literalLocation` (`.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts#literalLocation`): string literals, no-expression template literals, and — at the `TemplateLiteral` level only — the template head quasi. Inspecting the head at the parent level (never at `TemplateElement`) is what prevents double reporting; dedupe by source span as the second guard.
- [x] Convert **only** Babel `SyntaxError` into a parse-error result; every other error propagates. This matches how an invalid-CSS failure already aborts the whole transform rather than degrading (`.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js#runSelfTest`).

### Step 5 — Wire script findings into inspection and rendering

- [x] In `inspectDistFile`, run inline-script collection for `.html` and add a `.js`/`.mjs` branch beside the existing `.html`/`.css` branches.
- [x] In `index.js`, classify each collected candidate: skip via `isSkippedReference` (external, protocol-relative, `data:`/`blob:`, fragment, query, already-relative), then flag via `isRootAbsoluteReference`, then apply the documented **exact-`"/"` exemption** (see Decision note below). Classification lives in one place, next to the existing static-reference classification.
- [x] Emit `MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF` with `file`, `location`, `ref`; emit `MOCKUP_SCRIPT_PARSE_ERROR` with `file`, `location`.
- [x] Extend `renderViolation` with the four-part `<code>:<file>:<location>:<ref>` and three-part `<code>:<file>:<location>` shapes; the existing two shapes are unchanged (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js#renderViolation`). The CLI's existing `violation.reason` second line already carries carrier detail with no render change (`.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js#main`).

### Step 6 — Fixtures, the `transform-contract` split, and calibration

- [x] **Split `transform-contract`.** Keep an exact before/after assertion that the transformer does not mutate script text — that pin is the whole point of the fixture — but relocate the violating literal so the dist can still assert `violations` deep-equals `[]`. Move `"/script-owned.js"` into a new expected-failure fixture whose code is `MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF`, registered through the existing `verifyExpectedFailure` helper.
- [x] **Wrong-projection regression.** Assert the exact carrier value on `transform-contract`'s `services/base/index.html` — the live document that carries `<base href="../../assets/">` and is asserted green. Expected carrier is `../../` (projected from the file path), **not** a value derived from the `<base>` directory. (Note: the `external-base` fixture is already an expected-failure fixture for `MOCKUP_UNRESOLVED_REF`, so it cannot serve as this regression target.)
- [x] **Script-detection battery.** Flagged: root-absolute string literal in an inline script and in a shipped `.js`; concatenation leading literal (`"/images/" + name`); template-head leading literal; a lightbox-style JS-embedded image array. Passing: helper-compliant slash-free literals; every skip class; inert script blocks (JSON-LD, importmap) skipped; a `<script src>` element not double-counted by the inline lane. Fail-closed: malformed JS ⇒ `MOCKUP_SCRIPT_PARSE_ERROR`. Ordinal stability: a document whose inert block sits between two executable blocks, asserting the recorded ordinals.
- [x] **Carrier battery.** Nested-depth projection parity; residual sentinel fails; missing carrier fails; duplicate carrier fails; wrong-value carrier fails; modeled production HTML carries no carrier.
- [x] **Scan the helper template itself** and assert zero findings — the shipped helper must pass the gate it introduces.
- [x] **Calibration.** Run the extended verifier against a representative kit-built mockup dist before the fixture set is frozen. Record every surviving false-positive class in the verifier coverage statement. If calibration is not available in the execution environment, say so in the coverage statement rather than implying it ran.
- [x] Update the coverage statement: truly dynamic construction with no visible root-absolute literal is out of scope; the exact-`"/"` exemption and its named false-negative are stated.
- [x] Align the `mockup-prefix` gate `description` wording in `verification-gates.json` to the expanded coverage. Id, `args`, `blocking`, `phases`, `timeout_ms` unchanged.

### Step 7 — Helper template and runtime proof

- [x] Add `kit/pattern-asset-base.js` (naming matches the live `kit/pattern-motion-observer.js` precedent) → generated-project `src/scripts/asset-base.js`. One export:
  - input is a site-root-relative path **without** a leading slash; the helper does not validate or rewrite it;
  - carrier present ⇒ `new URL(carrier + path, document.location.href).href`;
  - carrier absent ⇒ `new URL(path, document.location.origin).href` — the documented production meaning, and the shape that keeps a `"/"` literal out of the helper source entirely;
  - returns an absolute URL, never a bare relative string, so an authored `<base href>` cannot re-root it.
- [x] Register the template in kit `README.md` and `quickref.md` alongside the motion-observer precedent.
- [x] **Runtime proof, dependency-free.** `package.json` carries no DOM library, so the proof must not add one. In `runSelfTest`, read the kit template text, import it as a `data:text/javascript` module URL, stub `globalThis.document` with `{ documentElement: { dataset: { assetBase: <projected value> } }, location: { href: <synthetic prefixed document URL>, origin: <origin> } }` for the duration, and restore it in `finally`. Assert the returned URL's pathname, with the synthetic prefix stripped, is present in that fixture's `inspection.fileSet`. Also assert the authored-`<base href>` case resolves identically.
- [x] Do not describe a green `--serve-check` as evidence of JS execution anywhere in code comments, docs, or the coverage statement.

### Step 8 — Doctrine, contract restatement, and closure

- [x] `component-build.md` and `whole-skill-default.md`: any JS-emitted local asset URL routes through `assetUrl()` with slash-free input; per-component prefix derivation is prohibited.
- [x] `view-transitions-guide.md` Mockup Build Mode and `build-mockup.md`: restate "prefix-safe references" to cover executable JavaScript with `dev-build-astro` as end-to-end owner; record the boundary-side option as **declined**; `integrations/lens/README.md` untouched.
- [x] Add Failure Recovery rows for `MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF` ("route the literal through the asset-base helper") and `MOCKUP_ASSET_BASE_CARRIER` ("re-run the transform; the layout must emit the sentinel under `mockupBuild`").
- [x] Update `.claude/docs/reference-index.md` rows for the new kit template and the new module.
- [ ] Doctrine is written **last**, against the names that actually shipped.

### Quality Self-Check

Assessed inventory: 44 changed files from `git diff --name-only` plus `git ls-files --others --exclude-standard`. Runtime/template/verifier files are `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js`, `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/script-references.js`, `.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js`, `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`, and `.claude/skills/dev-build-astro/kit/pattern-asset-base.js`. Documentation, index, registry, and snapshot files are `.claude/docs/reference-index.md`, `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt`, `.claude/skills/dev-build-astro/kit/README.md`, `.claude/skills/dev-build-astro/kit/quickref.md`, `.claude/skills/dev-build-astro/libraries/view-transitions-guide.md`, `.claude/skills/dev-build-astro/subroutines/phases/build-mockup.md`, `.claude/skills/dev-build-astro/subroutines/phases/component-build.md`, `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`, and `.claude/skills/dev-build-astro/verification-gates.json`. The 30 fixture files are the existing `index.html` files under `escaped-root-absolute`, `escaped-skipped`, `external-base`, `invalid-css`, `mockup-shim`, `production-router`, `root-absolute`, `router-emitted`, and `unresolved`; the four `ping-non-ascii-whitespace/dist/{index.html,about/index.html,ping-one/index.html,ping-two/index.html}` files; the seven `transform-contract/dist/{index.html,about/index.html,contact/index.html,ping-one/index.html,ping-two/index.html,services/base/index.html,services/plumbing/index.html}` files; the four new `carrier-{duplicate,missing,residual,wrong}/dist/index.html` files; `script-parse-error/dist/index.html`; `script-root-absolute/dist/{index.html,assets/app.js}`; and `script-safe/dist/{index.html,assets/app.js,assets/module.mjs}`. Tier 2 selection is Agent Markdown for the eight prose/index/snapshot files, HTML/accessibility for the layout and HTML fixtures, and Tier 1 only for JavaScript, JSON, and non-user-facing fixture scripts.

- AQ-FUNCTION-SIZE-01 — low — Function size — a Babel-AST inventory plus physical `loc` spans measured changed `inspectHtml` at 51 lines and changed `runSelfTest` at 98 lines versus the 50-line advisory threshold; the next-smallest remedy is to extract carrier collection and the transformed-fixture assertion group if either function grows again.
- AQ-SIGNATURE-01 — low — Signature width — the same AST inventory measured four parameters on private `pushCandidate` and `collectInlineScriptReferences` versus the three-parameter advisory threshold; the four values are independent collection state or stable script attribution inputs, so replacing them with an opaque options bag would not reduce current complexity.
- AQ-DRY-01 — low — DRY — the sentinel is deliberately represented once in CommonJS tooling and once as literal text in the generated-project Astro template, exceeding the zero re-inlined-constant ideal; the verifier constructs its pin from exported `ASSET_BASE_SENTINEL`, and the generated project cannot import framework CommonJS, so no smaller boundary-preserving remedy exists.
- AQ-MARKDOWN-01 — low — Agent Markdown — `kit/README.md` (275 lines), `libraries/view-transitions-guide.md` (501), `component-build.md` (149), and `whole-skill-default.md` (1512) remain over the approximately 100-line reference threshold without a short contents list; this pass added bounded contract text to established sections and did not introduce heading skips, while adding contents sections would be unrelated structural churn.
- AQ-EXECUTION-01 — low — Execution speed — `TIMEFORMAT='elapsed=%R seconds'; time bun run test:mockup-prefix` completed the full fixture workload in 0.294 seconds, but the repository declares no budget; the changed walks are linear over dist files, HTML nodes, or Babel AST nodes and introduce no unbounded nested recomputation.
- AQ-COGNITIVE-01 — not measured — Readability — no Sonar-compatible analyzer is installed; `eslint-plugin-sonarjs` is the smallest optional analyzer.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — Halstead Volume is unavailable, so the Visual Studio rebased Maintainability Index cannot be computed honestly; a Halstead-capable JavaScript metrics analyzer is the smallest optional tool.
- AQ-DUPLICATION-01 — not measured — Duplicate-line density — `git diff --numstat` plus untracked line counts measured 443 changed/new lines after QA repair, but no `jscpd`-class analyzer is installed to produce normalized duplicate density; manual diff inspection found no 100-token/10-line clone family beyond intentionally similar one-line fixture carriers.
- Complexity, nesting, and parameter evidence came from a local `@babel/parser`/`@babel/traverse` AST walk over all changed JavaScript functions: maximum cyclomatic complexity is 9 in `transformHtmlAttribute` versus 10, maximum lexical control-flow nesting is 2 versus 4, and every other signature is at or below three parameters. The cyclomatic count started at one and counted `if`, loops, `catch`, ternaries, and `&&`/`||` according to the advisory method.
- Dead code, churn, and elegance evidence came from `grep -R` reference checks plus the diff inventory: both new collector exports are consumed by `index.js`; both carrier constants are consumed and exported for verifier pinning; `pattern-asset-base.js` is indexed, documented, and runtime-tested; no dependency, representable state, information-free comment, or parallel public entrypoint was added. HTML/accessibility checks are proportional fixture checks: every new HTML document has a title and root language; no changed fixture introduces images, inputs, color, or user-facing landmark semantics to assess.

## Review Addendum

### Review - Codex

- Last review date: 2026-07-24
- Checked by agent: Codex
- Checker LLM: API session (model label not exposed)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified the required MIME-essence repair and its regression fixture. Parameterized JavaScript MIME types are now scanned without changing absent-type, exact-module, `src`, or inert-data-block behavior; no required findings remain.

#### Fix Checklist

- [x] Medium — Classify a parameterized JavaScript MIME type by its MIME essence before deciding whether an inline script is executable (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/script-references.js#isExecutableInlineScript`).
  - [x] Preserve the existing `src`, absent-type, `module`, JavaScript-essence, and inert-data-block behavior while accepting parameters such as `type="text/javascript; charset=utf-8"`.
  - [x] Add a verifier fixture proving a root-absolute literal in that executable script emits `MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF`; retain an inert non-JavaScript type as a negative control.
  - [x] Re-run `bun run test:mockup-prefix` and the focused parameterized-MIME reproduction.

#### Verification Gaps

- `bun run framework:verify` still reaches the unchanged `test-subagentstart-libraries.ts` suite and fails its pre-existing parallel-worker prompt-instruction parity assertion with 2 passed / 1 failed; none of that suite's surfaces are in this issue's 44-file diff.
- Representative kit-built Astro calibration and production byte identity remain unavailable because `astro` is absent, as allowed by the rollout notes. The modeled production carrier check and helper runtime proof pass but do not replace the out-of-repo production build check.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-FUNCTION-SIZE-01 — low — Function size — Babel physical `loc` spans measure changed `inspectHtml` at 51 lines, changed `runPrefixedServeCheck` at 52 lines, and changed `runSelfTest` at 98 lines versus the 50-line advisory threshold; extract carrier collection or one self-test assertion group only if these functions grow again.
- AQ-SIGNATURE-01 — low — Signature width — Babel AST inspection measures four parameters on private `pushCandidate` and `collectInlineScriptReferences` versus the three-parameter advisory threshold; the independent collection and attribution inputs make an options object unnecessary for this patch.
- AQ-DRY-01 — low — DRY — `__MOCKUP_ASSET_BASE__` is repeated across the CommonJS framework/generated-project boundary, while `runSelfTest` pins the Astro literal to exported `ASSET_BASE_SENTINEL`; no smaller boundary-preserving remedy was found.
- AQ-MARKDOWN-01 — low — Agent Markdown — `kit/README.md` (275 lines), `view-transitions-guide.md` (501), `component-build.md` (149), and `whole-skill-default.md` (1512) remain established long files without a contents section; adding unrelated structural churn is outside this leaf.
- AQ-EXECUTION-01 — low — Execution speed — the re-check's fresh `spawnSync` timing measured the mockup-prefix self-test at 320 ms with no declared budget; the changed dist and AST walks remain linear and no unbounded nested recomputation was found.
- AQ-COGNITIVE-01 — not measured — Readability — no Sonar-compatible analyzer is installed; `eslint-plugin-sonarjs` is the smallest optional analyzer.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — no Halstead Volume was produced, so rebased Maintainability Index was not computed; a Halstead-capable JavaScript metrics analyzer is the smallest optional tool.
- AQ-DUPLICATION-01 — not measured — Duplicate-line density — the commit contains 443 changed/new lines, but no `jscpd`-class analyzer is installed; manual inspection found no qualifying 100-token/10-line clone family beyond intentional one-line fixture-carrier similarity.
- Below-threshold samples — manual/Babel inspection measures changed-code lexical control-flow nesting at no more than 2 versus 4 and no measured changed function above cyclomatic complexity 10. HTML/accessibility review is proportional: each new document has a title and root language, and no changed fixture adds images, inputs, color, or user-facing landmark semantics.

### Review - Claude

- Last review date: 2026-07-24
- Checked by agent: Claude
- Checker LLM: claude-opus-5[1m] (Claude Code session model)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Formal C-ready contract review against the eight-step brief and the regression checklist found no blocking defect; all eight steps, six deliverables, and the 44-file scope are implemented as approved with no overscope. The one `framework:verify` failure is a worktree CRLF checkout artifact in a file this change does not touch, proven by running every suite it aborted.

#### Fix Checklist

- [x] No required fixes. Contract coverage verified step by step against the live worktree surface.
  - [x] Step 1 plural violation contract: `inspectDistFile` returns `{ references, violations }`, `inspectDist` spreads it, `runPrefixedServeCheck`'s precondition unchanged; serve check re-run green on a transformed `transform-contract` copy.
  - [x] Steps 2-3 carrier: sentinel branch precedes `HTML_URL_ATTRIBUTES` and projects from `sourceRelativePath`; `carrierViolation` distinguishes missing/duplicate/residual/wrong; layout emits the `mockupBuild`-conditional attribute; legacy snapshot updated.
  - [x] Steps 4-5 script lane: `script-references.js` parses and collects only, plugins dropped, ordinal incremented before the executable test, only `SyntaxError` converted; classification stays in `index.js`; both new `renderViolation` shapes asserted.
  - [x] Step 6 fixtures: `transform-contract` split to an exact before/after script-text comparison, wrong-projection regression on `services/base/index.html` expecting `../../`, full script and carrier batteries, helper template self-scanned, calibration honestly reported unavailable.
  - [x] Step 7 helper: absolute-URL return both ways; the runtime proof stubs a divergent `document.baseURI` so a `baseURI`-based implementation would fail the assertion.
  - [x] Step 8 doctrine written against shipped names; Failure Recovery rows, reference-index rows, and gate description wording only.

#### Verification Gap

- `bun run framework:verify` is not green in the worktree. Single cause: `.claude/hooks/tests/test-subagentstart-libraries.ts` compares an LF-joined literal against `.claude/workflow/orchestrator/parallel.md`, which this worktree checked out with CRLF terminators. That file is byte-identical to `main` in git and is untouched by this change; the same test passes in the primary checkout. Because the failure aborts the chain, the 61 remaining `hooks:selftest` suites plus `hooks:parity`, `hooks:verify-libraries`, `hooks:verify-mojibake`, `test:image-prop-wiring`, `test:handoff-fixtures`, `skills:typecheck`, `contracts:verify`, `docs:audit-drift`, `docs:classify-merge`, `docs:check-merge-recipe-coverage`, `sections:scan`, the four `validators:*` suites, `test:mockup-prefix`, `test:mockup-refine`, `test:lens-connector`, and `integrations:verify` were run individually and are all green. `hooks:typecheck` and `skills:scan --json` are clean.
- Calibration against a representative kit-built Astro dist and the production byte-identity comparison remain unavailable because `astro` is not a dependency, as the rollout notes allow. The residual exposure is real and unmeasured: the `.js`/`.mjs` lane flags every root-absolute string literal in shipped bundles, including module specifiers the kit never authored, and the `MOCKUP_SCRIPT_ROOT_ABSOLUTE_REF` Failure Recovery row's remedy does not apply to that class. This blocks a mockup build, never a hook run, because the registry gate is `--self-test` only.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-ELEGANCE-01 — low — Elegance — `duplicateAttributeName` reconstructs an attribute name by scanning backwards from a parse5 `duplicate-attribute` error offset, coupling the carrier invariant to where parse5 places that offset; `htmlStartTagLocation` already bounds the start tag, so counting `data-asset-base` occurrences inside that source slice is a smaller, parser-version-independent remedy.
- AQ-FUNCTION-SIZE-01 — low — Function size — measured by Babel body `loc` spans: `runSelfTest` 98 lines and `inspectHtml` 51 lines versus the 50-line advisory threshold (ESLint `max-lines-per-function`); extract the transformed-fixture assertion group and the carrier-collection callback only if they grow again.
- AQ-COMPLEXITY-01 — low — Complexity — `inspectHtml` measures cyclomatic 11 versus 10 (McCabe/NIST) when its three nested callbacks are counted into the enclosing span; measured per function body the top-level statement list carries no decision point and the highest changed function is `transformHtmlAttribute` at 9, so the exceedance is an artifact of callback aggregation rather than branching depth.
- AQ-SIGNATURE-01 — low — Signature width — `pushCandidate` and `collectInlineScriptReferences` declare 4 parameters versus the 3-parameter threshold (ESLint `max-params`); the inputs are independent and module-private, so an options bag would add indirection without removing a real decision.
- AQ-EXECUTION-01 — low — Execution speed — no declared timing budget for this gate; measured `node verify-mockup-prefix.js --self-test` at 284 ms wall time, and the qualitative scan found the added carrier collection and script parse both ride the existing single walk with no nested recomputation of pure functions.
- AQ-COGNITIVE-01 — not measured — Readability — SonarSource Cognitive Complexity was not computed because no Sonar-compatible analyzer is installed; `eslint-plugin-sonarjs` is the smallest optional analyzer.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — Halstead Volume was not produced, so the rebased Maintainability Index was not computed; a Halstead-capable JavaScript metrics analyzer is the smallest optional tool.
- AQ-DUPLICATION-01 — not measured — Duplicate-line density — no `jscpd`-class analyzer is installed; manual inspection of the 443 changed/new lines found no clone family meeting both 100 tokens and 10 lines beyond the deliberate per-fixture carrier repetition.
- Clean dimensions — Dead code: both new exports (`ASSET_BASE_ATTRIBUTE`, `ASSET_BASE_SENTINEL`) and both new module exports are consumed, and `script-references.js` is required only by `index.js`, so no unused export or second public entry was created. Nesting peaks at 2 versus 4. HTML/accessibility: every new fixture document carries a title and root language and none introduces images, inputs, color, or landmark semantics. Web performance and Python bands are not applicable to this diff.

## Regression Checklist

- [x] `inspectDistFile`/`inspectDist` widening changes no existing fixture outcome.
- [x] Transformer stays all-or-nothing: candidates computed before any write; the invalid-CSS rollback assertion still holds (`.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js#runSelfTest`).
- [x] Transformer still never mutates script text — asserted by an exact before/after comparison.
- [x] Every pre-existing `MOCKUP_ROOT_ABSOLUTE_REF`, `MOCKUP_UNRESOLVED_REF`, `MOCKUP_ROUTER_EMISSION` fixture keeps its expected outcome.
- [x] `--serve-check` lane unchanged in behavior; its precondition still short-circuits on any violation.
- [x] No new gate id, no new registry entry, no new CLI flag, no new npm dependency.
- [x] `index.js` `module.exports` gains only what callers need; `script-references.js` is not a second public entry.
- [ ] Production root serving unaffected; no client slug in build output, kit templates, or helper.
- [ ] `bun run test:mockup-prefix`, gate lifecycle suite, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify` all green.

## Rollout Notes

- Steps 1–2 are the only ordering that is load-bearing: the violation contract must widen before anything emits multiple findings per file, and the carrier invariant must land in the same change as its fixture carriers. Steps 3–8 can be reordered if execution surfaces a reason.
- The gate is fixture-only in the registry (`--self-test`); real artifacts are checked from `phases/build-mockup`. Nothing in this leaf changes that split, so a false positive discovered post-merge blocks a mockup build, not a hook run.
- If calibration surfaces a false-positive class that the exact-`"/"` exemption does not cover, the honest options are a documented skip recorded in the coverage statement or a planning addendum — never a silent heuristic.
- The production byte-identity check cannot run here (see Doc/Code Tensions). Route it to a representative consumer build as an out-of-repo verification step and record the result in the addendum log; do not gate on it.

## Done Means

A kit component that computes an asset URL in JavaScript resolves it correctly under the served prefix with zero component-local knowledge; a dist containing an unrebased root-absolute script literal, an unparseable executable script, or a wrong/missing/residual carrier fails `verify-mockup-prefix.js`; and the prefix-safe contract names `dev-build-astro` as end-to-end owner over executable JavaScript.

## Grounding Anchors

- `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js` — the extension point: `HTML_URL_ATTRIBUTES` inventory, `isRootAbsoluteReference`, `isSkippedReference`, `projectReference`, `transformHtmlAttribute`, `transformHtml`, `routerViolation`, `inspectDistFile`, `inspectDist`, `runPrefixedServeCheck`, `renderViolation`, `module.exports`.
- `.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js` — `runSelfTest` layout assertions, `transform-contract` fixture assertions, `verifyExpectedFailure` registrations, invalid-CSS rollback, and the `main` CLI lanes.
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` — the live precedent for `literalLocation`, `isExecutableInlineScript`, `rewriteInlineScripts` ordinal semantics, and the Babel parse options this plan deliberately narrows.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` — `mockupBuild` derivation, both conditional mockup branches, the `<html lang="en">` open tag, and the `src/scripts/` runtime-module import precedent.
- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` — the `kit/pattern-*.js` → `src/scripts/*.js` template naming precedent.
- `.claude/skills/dev-build-astro/verification-gates.json` — the fixture-only `mockup-prefix` registry entry whose id and args stay fixed.
- `.claude/skills/dev-build-astro/scripts/fixtures/mockup-prefix/` — the eleven existing fixture dists that gain carriers, and the home of the new battery.
- `.claude/skills/dev-build-astro/scripts/lib/` — the `architecture/` (10 files) and `composition/` (9 files) multi-file precedent that makes a `mockup-prefix/` sibling module conventional.
- `package.json` — `@babel/parser` and `@babel/traverse` present; `astro` and every DOM library absent.
- `issues/open/mockup-prefix-serving/02-script-urls/02s-script-url-rebase/planning/plan.md` — the approved decision this brief executes (artifact context, not a grounding surface).

## Doc/Code Tensions

- **Acceptance criterion "static and JS-emitted assets both resolve" is not satisfiable by `--serve-check`.** `runPrefixedServeCheck` builds its URL set from HTML files plus statically collected HTML/CSS references and fetches them; it never executes JavaScript (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js#runPrefixedServeCheck`). Restated for execution: `--serve-check` proves the static half; the JS-emitted half is proved by the step-7 helper-runtime assertion against `inspection.fileSet`. Carried forward from `planning/plan.md` `## Doc/Code Tensions`.
- **Acceptance criterion "production HTML is byte-identical" is not provable in this repository.** `astro` is not a dependency (`package.json`). Restated for execution: the hermetic lane proves the layout's carrier expression is exactly `mockupBuild`-conditional in source and that modeled production HTML carries no carrier; the byte comparison routes to a representative consumer build and is recorded, not gated. Carried forward from `planning/plan.md` `## Doc/Code Tensions`.
- **`inspectDistFile` returns a singular violation.** It returns one `{ references, violation }` per file and `inspectDist` pushes at most one violation per file (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js#inspectDistFile`, `#inspectDist`). The approved decision requires router, carrier, and N script findings to coexist on one HTML document. Resolved by step 1; recorded because neither consultant position carried it.
- **`isRootAbsoluteReference('/')` returns true.** Confirmed live (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js#isRootAbsoluteReference`). A literal reading of the approved gate rule therefore flags `split('/')` and `join('/')` in emitted bundles, and would have flagged a `?? '/'` fallback inside the helper itself. Resolved two ways: the helper uses `document.location.origin` so no such literal ships, and the gate carries a documented exact-`"/"` exemption. **Named false-negative:** a script-emitted bare host-root navigation (`location.href = "/"`) is not flagged. That is in-page navigation, which `planning/plan.md` `## Non-Goals` assigns to leaf 01 (`router-prefix-navigation`).
- **The bounded kit scan does not settle the exemption question.** Codex's rebuttal found slash-only literals only in static HTML `href` attributes across `kit/*.js` and `kit/*.astro`. That corpus is authored kit source; the gate reads dist bundles, which are Vite output the kit never authored. The exemption is justified against the scanned corpus, not against the kit scan; step 6's calibration run is the empirical check.
- **`external-base` is an expected-failure fixture.** `runSelfTest` registers it as `verifyExpectedFailure('external-base', 'MOCKUP_UNRESOLVED_REF')` (`.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js#runSelfTest`), so it cannot host the wrong-projection regression assertion proposed during the rebuttal round. The live green authored-`<base href>` document is `transform-contract`'s `services/base/index.html`; step 6 targets that instead.
- **`data-asset-base` is outside every transformer attribute inventory.** It is absent from `HTML_URL_ATTRIBUTES`, `SRCSET_ATTRIBUTES`, and the `ping`/`style` branches, so `transformHtmlAttribute` returns it unchanged today (`.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js#transformHtmlAttribute`). The sentinel therefore needs an explicit branch; it cannot be projected accidentally, and a non-sentinel value is deliberately left alone so the invariant can see it.
- **The generated project cannot import the framework's sentinel constant.** `scripts/lib/mockup-prefix/index.js` is CommonJS build tooling; the kit contract copies templates into projects. The template holds the sentinel as literal text, pinned to the exported constant by a `runSelfTest` assertion — one authoritative definition without a generated-project import.
- **The cited inline-script precedent compares the full normalized `type` string, not the MIME essence.** `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts#isExecutableInlineScript` therefore does not recognize JavaScript MIME parameters even though the implementation contract requires MIME-essence classification. The repair keeps the shared behavior shape but splits parameters before the JavaScript-essence lookup in `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/script-references.js#isExecutableInlineScript`.

## Addendum Log

- 2026-07-24: Scaffold created at series materialization; awaits planning approval.
- 2026-07-24: Implementation synthesis merged both independent positions and both rebuttal addendums. Settled by cross-concession: sibling `script-references.js` module (Codex conceded), exact-value carrier invariant (Codex conceded), `document.location.origin` carrier-absent helper base and inline-script attribution reuse (Claude conceded), atomic invariant-plus-fixture sequencing and the `transform-contract` split (Claude conceded). One real fork judged: the exact-`"/"` exemption is adopted with Codex's calibration fixtures and an explicit coverage-statement record of its false-negative. Judge additions neither position carried: the plural violation contract as step 1, the narrowed Babel parse options, ordinal/`src` pinning, the one-way `index.js → script-references.js` dependency direction that keeps classification in one place, the corrected wrong-projection fixture target, and the dependency-free helper-runtime proof. Both acceptance-criteria divergences restated for execution.
- 2026-07-24: Operator approved the implementation synthesis; leaf advanced to `I-ready`. No brief content changed at approval.
- 2026-07-24: Implementation Quality Self-Check assessed the exact 44-file worktree diff, recorded measured advisory evidence, and left advisory items unpromoted.
- 2026-07-24: Codex mandatory QA pass (API session, model label not exposed) found 2 required fixes, reproduced 5 advisory items with 3 measurement gaps, confirmed the `framework:verify` failure is an unrelated Windows library-injection workflow defect, and left the lifecycle at `I-ready`.
- 2026-07-24: Quality Self-Check refreshed after QA repair; the exact-slash code and fixture added three changed/new lines without changing the advisory conclusions.
- 2026-07-24: Codex follow-up QA (API session, model label not exposed) reproduced both required fixes, found no remaining blocking defect or unrelated tracked test mutation, and left the lifecycle at `I-ready` ready for C-ready review.
- 2026-07-24: Claude formal contract review (claude-opus-5[1m]) found 0 required fixes and 8 advisory items with 3 measurement gaps; diagnosed the sole `framework:verify` failure as a worktree CRLF checkout artifact in an untouched file and ran every suite it aborted, all green; composed `C-fix -> C-ready`.
- 2026-07-24: Codex contract review (API session, model label not exposed) found one required parameterized-JavaScript-MIME classification fix, recorded 5 advisory items with 3 measurement gaps, and moved the leaf to `C-fix` pending repair and re-check.
- 2026-07-24: Codex QA (API session, model label not exposed) verified the MIME-essence repair and focused regressions; required and matching checklist items checked, lifecycle state unchanged.
- 2026-07-24: Codex contract re-check (API session, model label not exposed) verified the required repair, found no open required fixes, retained 5 advisory items with 3 measurement gaps, and recorded merge readiness while holding the leaf at `C-ready` for operator approval.
- 2026-07-25: Claude reconciled a two-copy divergence found at merge time: the worktree copy carried Codex's later `C-fix -> C-ready` cycle while the control-root copy carried the step checkmarks and the Claude review. Grafted Codex's superseding subsection, its MIME-essence `## Doc/Code Tensions` entry, its log entries, and the corrected step-4 classification wording into the control-root copy; no reviewer subsection content was authored or altered by the other reviewer. The Claude subsection predates the MIME-essence repair and its verdict was not restated.
