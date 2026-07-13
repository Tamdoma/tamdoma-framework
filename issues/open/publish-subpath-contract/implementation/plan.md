# Implementation Brief

## Inherited Intent Snapshot

Requested change: Enforce the subpath-safety precondition on the mockup publish path per the approved planning decision in `planning/plan.md`: async content-aware pre-validation, discriminated violation union, exact `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` message-prefix boundary, new connector halt, contract prose, and full fixture coverage.
Execution outcome sought: A publish whose artifacts carry in-scope single-slash root-absolute references or a non-relative `<base href>` fails deterministically before any network request, with a typed halt naming every offending file/tag/attribute/reference; a successful publish proves the exact prefix-compatibility bound pre-transport.
Why this implementation matters now: A real client review round served a structurally broken page while both blocking publish gates passed; the fix is planned, approved, and blocked only on this execution plan.
Constraints and exclusions: Inherit all planning non-goals verbatim — no rewrite lane, no CSS/JS scanning, no post-upload crawling, no `../` containment analysis, no runner error-protocol change, no weakening of empty-folder refusal, mirror semantics, remote-set equality, or the two-tier liveness model.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Concretely: one async validator (no second exported validation path), private scanner helpers, existing test runners extended in place, no new dependency, no cross-tree import.
Execution trigger: Implementation synthesis approved (`I-ready`).

## Implementation Scope

Two integration files (`integrations/lens/shared.ts`, `integrations/lens/commands/upload.ts`), four connector-skill surfaces (`connector-halt-codes.ts`, `SKILL.md`, `publish.md`, `verify-connector-fixtures.ts`), the Lens README, the two affected reference-index rows, and the Lens integration test suite. Nothing else.

## Non-Goals

Inherit `planning/plan.md` `## Non-Goals` verbatim. Additionally at execution level:

- No `classifyMockupHtmlReferences` / `tokenizeSrcsetCandidates` exports: the scanner helpers stay private to `shared.ts`; the only callable validation seam is `validateMockupFiles` (planning judge synthesis point 4: a second exported surface is a bypassable parallel contract).
- No `.claude/skills` → `integrations/` import: `verify-connector-fixtures.ts` keeps its skill-local import surface.
- No content-reader injection seam added to the validator for tests.
- No conditional `rawAttributes` decode fallback: the entity fixture locks the parser's decoded-`attributes` behavior; if that executable check ever fails, stop and resolve the parser mismatch rather than adding a second decoding path.

## Deliverables

1. Async `validateMockupFiles` in `shared.ts` returning the sorted discriminated `LensMockupViolation` union, with private classifier and tokenizer helpers and the exported readonly attribute inventory.
2. `LensMockupSubpathSafetyError` and the exported `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` token constant in `shared.ts`; throw policy in `upload.ts`.
3. Eleventh connector halt code + SKILL.md row/invariant + publish Step 3 precondition and exact-prefix mapping.
4. `integrations/lens/README.md` contract section; two `reference-index.md` row updates.
5. Full rejection/allow matrix, command-level typed-error/zero-network tests, halt-mapping fixture gate pair, broadened gallery `./`-prefix assertion.

## Ordered Execution Structure

Hard order: A before B (B consumes A's exports), A/B before C (C documents shipped behavior), D closes verification. Within a workstream, land items in listed order.

### Workstream A — validator core (`integrations/lens/shared.ts`)

- [x] A1 Reshape `LensMockupViolation` into the discriminated union: `{ kind: 'file'; path; reason }` for every existing rule (reason strings verbatim — the existing matrix test asserts them) and `{ kind: 'subpath-reference'; path; tag; attribute; reference; reason }` for the new rule. Keep the current seven-shape-check logic as a small pure helper returning the file-kind violations so the async outer validator composes it.
- [x] A2 Export the closed inventory as one readonly definition shared by implementation and tests: `LENS_MOCKUP_URL_ATTRIBUTES = { scalar: ['action','cite','data','formaction','href','poster','src'], candidateList: ['srcset','imagesrcset'], whitespaceList: ['ping'] } as const`.
- [x] A3 Private ASCII-whitespace helpers (`\t \n \f \r` space — not `trim()`, which strips Unicode whitespace outside the contract's ASCII bound) for scalar trimming and `ping` token splitting.
- [x] A4 Private `tokenizeSrcsetCandidates(value)` implementing the HTML Standard splitting loop: skip leading whitespace/commas; collect the URL through non-whitespace (commas inside a `data:` URL stay in the URL); strip trailing commas from the collected URL; skip the descriptor (tracking parentheses) to the next top-level comma. Never `value.split(',')`. Descriptor conformance is not validated.
- [x] A5 Private classifier over `parse(html)` from `node-html-parser` (first parser import into `integrations/` — deliberate reuse of the existing root dependency, recorded in planning): walk every element; iterate the decoded `attributes` getter; ASCII-lowercase attribute and tag names before inventory lookup and in diagnostics. Scalar rule: after ASCII trimming, violation when the token starts with `/` and not `//`. `ping`: per-token scalar rule. `srcset`/`imagesrcset`: per-candidate scalar rule via A4. `<base>` element clause (runs regardless of the scalar `href` result): reject root-absolute, protocol-relative (`//`), and scheme-qualified (`^[a-zA-Z][a-zA-Z0-9+.-]*:`) base hrefs with a reason naming the re-rooting hazard; purely relative bases pass. Parser leniency on malformed HTML is a documented bound, not a new failure mode.
- [x] A6 Make `validateMockupFiles` async in place (`Promise<LensMockupViolation[]>`). Iterate the already path-sorted files; append file-kind violations first; read content only when the extension is `.html` AND that file produced zero file-kind violations (empty/oversize/bad-path files are never read); `fs.readFile(absPath, 'utf8')` sequentially — one file's content in memory at a time; append classifier violations. Return one deterministically sorted aggregate: path, then kind, then tag/attribute/reference/reason where present. No deduplication — repeated identical references are separate occurrences.
- [x] A7 Export `const MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE = 'MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE'` and `class LensMockupSubpathSafetyError extends Error` beside the union it serializes (matching `LensHttpError`, the integration's existing error-class resident of `shared.ts`). It carries `readonly violations: readonly LensMockupViolation[]` (the complete sorted set, retained verbatim) and builds its message deterministically: first line exactly `` `${MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE}: upload pre-validation found <S> subpath-safety violation(s) (<T> total violation(s))` `` — subpath count distinguished from total when file-shape violations co-occur; then one line per violation in the aggregate's sort order, every dynamic field (path, tag, attribute, reference, reason) JSON-escaped so control characters cannot forge diagnostic lines.

### Workstream B — command wiring (`integrations/lens/commands/upload.ts`)

- [x] B1 `const violations = await validateMockupFiles(files);` at the current call site — still after the empty-folder refusal, still before the first network request (remote-before GET stays after the awaited validator).
- [x] B2 Throw policy stays in the command: if any violation has `kind: 'subpath-reference'`, `throw new LensMockupSubpathSafetyError(violations)`; otherwise keep the existing generic `Upload pre-validation failed with <N> violation(s)` error verbatim. Do not catch or re-wrap. Batching, mirror, prune, remote-set equality, artifact write untouched.

### Workstream C — connector contract and docs

- [x] C1 `connector-halt-codes.ts`: insert `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` immediately after `MOCKUP_CONTENT_NOT_SERVED` (mockup-surface codes stay grouped; inventory grows to eleven). Land with the SKILL.md row in the same patch — the fixture runner enforces code/prose parity.
- [x] C2 `SKILL.md`: halt-table row; invariants line stating the pre-transport prefix-compatibility precondition with its exact bound.
- [x] C3 `publish.md` Step 3: state the caller precondition with the exact bound, cite `generate-gallery.ts` as the reference implementation, and add the mapping following the existing `START_URL_NOT_ALLOWED` propagation pattern: only a runner failure whose output begins with the exact `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` token maps to the new halt (context: sanitized command, violation count, offending file/tag/attribute/reference triples, repair action "convert to prefix-safe relative URLs and rerun"); every other upload failure remains `LENS_RUNNER_COMMAND_FAILED`. Step 5 untouched.
- [x] C4 `integrations/lens/README.md`: closed inventory, single-slash rule, `<base>` clause, allowed forms, zero-network-on-rejection guarantee, CSS/JS exclusions, documented bounds (`../` escape, unfetched externals, unscanned CSS/JS, lenient parsing), rewriting named as future opt-in only.
- [x] C5 `.claude/docs/reference-index.md`: connector halt-count row and upload pre-validation row in the same change (both rows match live code today; this is coordinated maintenance, not drift repair).

### Workstream D — fixtures and verification

- [x] D1 `integrations/tests/lens.test.ts`: await-ize the two existing direct `validateMockupFiles` tests; keep the file-shape matrix's metadata-only entries (the A6 eligibility rule means they are never read, so they need no real files).
- [x] D2 Table-driven HTML matrix through the real async validator via a small local test helper (write one temp `.html` per case, await `validateMockupFiles`, return violations). Cases enumerate the exported `LENS_MOCKUP_URL_ATTRIBUTES` so an inventory edit auto-extends coverage. Rejections: every scalar attribute; first and later root-absolute `srcset`/`imagesrcset` candidates; root-absolute `ping` tokens; entity-encoded (`&#47;`) and ASCII-whitespace-padded roots; a root value containing a plausible client slug; uppercase attribute and tag spellings; `<base href="/">`, `<base href="https://old.example/">`, `<base href="//host/">`. Passes: relative, `./`, `../`, `#fragment`, `?query`, empty, protocol-relative `//cdn`, scheme-qualified (`https:`, `data:` candidate containing commas), `<base href="./assets/">`, references inside comments and script text (not attributes), non-HTML files, and a representative generated-gallery shape (variant anchors, iframe src, logo). Aggregate-order and repeated-occurrence cases lock the sort and no-dedup rules.
- [x] D3 Command-level: temp dir with one offending `.html` → throws `LensMockupSubpathSafetyError` (`instanceof`), message starts with the exact exported token, first line carries subpath and total counts, diagnostics carry every offending JSON-escaped triple, and `mockNoNetwork()` records zero calls. A shape-only violation set still throws the existing generic message. Existing mirror/prune/equality tests unchanged except awaiting the validator.
- [x] D4 `verify-connector-fixtures.ts` (import surface stays skill-local): halt-mapping gate pair — simulated upload failure output beginning with the exact token maps to `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`; an unrelated upload failure still maps to `LENS_RUNNER_COMMAND_FAILED`. Broaden the gallery case: extract every `href` and `src` from the generated multi-variant, hostile-filename, and single-variant galleries and assert each decoded value starts with `./` (the generator's stronger invariant); preserve every existing assertion. The "gallery passes the classifier" criterion is proven compositionally: this fixture proves every generated reference is `./`-prefixed, and D2 proves the real validator accepts `./` and the representative gallery shape.
- [ ] D5 Verification commands (the approved four-command contract; `bun run hooks:typecheck` is useful early feedback but is subsumed by `framework:verify` → `hooks:verify` → `hooks:typecheck` and is not a fifth gate):
  - [x] `bun test integrations/tests/lens.test.ts`
  - [x] `bun run test:lens-connector`
  - [x] `bun run integrations:verify`
  - `bun run framework:verify`

### Workstream E — review repair and promoted quality items

- [x] E1 Run the one existing upload validation seam through a typed pre-session command preparer so the real CLI rejects unsafe local artifacts before session exchange; preserve credential enforcement, the write guard, mirror ordering, and the text-only error boundary.
- [x] E2 Add the full-runner zero-fetch regression and keep the Lens README's zero-network guarantee aligned with the live runner order.
- [x] E3 Normalize optional gallery-logo output to the `./` invariant without double-prefixing and cover the logo-bearing presentation gallery's decoded references.
- [x] E4 Resolve `AQ-COMPLEXITY-01` and `AQ-COMPLEXITY-02` by extracting the srcset descriptor traversal and attribute/base classification branches until every affected helper is at or below McCabe 10.
- [x] E5 Resolve `AQ-FUNCTION-SIZE-01` by decomposing the connector fixture runner into cohesive functions of at most 50 physical lines while preserving all assertions.
- [x] E6 Resolve `AQ-EXECUTION-SPEED-01` / `AQ-SPEED-01` by declaring and enforcing a connector-fixture timing budget that accommodates the bounded network probe.
- [x] E7 Resolve Claude's `AQ-DRY-01` by making the Lens README the authoritative URL-inventory detail and pointing the connector skill and publish subroutine to it.
- [x] E8 Refresh the eleven-code grounding anchor, record the repaired review divergences, and refresh the Quality Self-Check across the complete changed-file inventory.

## Risks

- **srcset tokenizer subtlety** (medium): the standard's splitting loop is the one genuinely new parsing algorithm; it stays isolated in one private function locked by the comma-bearing `data:` candidate, trailing-comma, and later-candidate cases in D2.
- **Decoded-attribute assumption** (medium): the classifier relies on `attributes` being entity-decoded per the installed parser's typings and implementation. The entity fixture is the executable lock; on failure, halt and resolve — no silent fallback (non-goal).
- **Union reshape touches passing tests** (low): `kind: 'file'` changes asserted object shapes in the existing matrix test; reason strings stay verbatim, and the type change and test edit land in one commit.
- **Async ripple** (low): `validateMockupFiles` has exactly two importers — `upload.ts` and `lens.test.ts` — both updated in B and D.
- **Message-format drift** (low): the exact token is protocol; the exported constant is consumed by the formatter and asserted at both the integration layer (D3) and the connector-fixture layer (D4), pinning it from both sides of the runner boundary.
- **Doc/index skew** (low): the halt count appears in `connector-halt-codes.ts`, SKILL.md, and `reference-index.md`; C1/C2/C5 land in one change.

## Implementation Evidence

### Quality Self-Check

The assessed inventory is the complete issue diff plus this repair: `.claude/docs/reference-index.md`; `.claude/skills/dev-lens-connector/{SKILL.md,scripts/generate-gallery.ts,scripts/libraries/connector-halt-codes.ts,scripts/verify-connector-fixtures.ts,subroutines/connectors/publish.md}`; `integrations/{_internal/registry.ts,_internal/types.ts,_runner.ts,docs/integration-contract.md,lens/README.md,lens/commands/upload.ts,lens/index.ts,lens/shared.ts,tests/lens.test.ts}`; and both `planning/plan.md` and this implementation plan. TypeScript has no Tier-2 language band in the advisory standard; the Markdown surfaces use the Agent Markdown band, and the modified generated `<img>` output uses the HTML/accessibility band. Direct dependency/clone relationships checked were the `preSessionCommandPreparers` type → registry → runner → Lens module → upload-preparer chain, the generator → connector-fixture logo contract, and the README → SKILL/publish authoritative-detail links. Measurements used `git diff --numstat`, symbol/reference searches with `rg`, TypeScript-AST physical spans and decision counts across 90 changed-function bodies, manual McCabe verification under the sidecar rules, `git diff --check`, and the issue verification commands.

- AQ-COMPLEXITY-01 — pass — Complexity — `tokenizeSrcsetCandidates` now measures McCabe 10 (baseline, outer/leading/URL/trailing-comma loops, two short-circuits in the leading loop, one in the URL loop, and two `if` branches) versus the at-most-10 threshold; extracted `skipSrcsetDescriptor` measures 7.
- AQ-COMPLEXITY-02 — pass — Complexity — `classifyMockupHtmlReferences` now measures McCabe 6 (baseline, three loops, root-reference branch, base-result branch) versus the at-most-10 threshold; extracted `referencesForMockupAttribute` measures 4 and `classifyMockupBaseHref` measures 5.
- AQ-COMPLEXITY-03 — pass — Complexity — AST-assisted decision-point recount found every newly extracted connector-fixture helper at McCabe 6 or below; the shared `failureIf` assertion helper measures 2, so the function-size repair did not move the prior monolithic runner's conditional complexity into a new threshold breach.
- AQ-COMPLEXITY-04 — high — Complexity — changed `validateModuleShape` measures McCabe 18 by TypeScript-AST decision count (baseline 1; nine `if`/`else if` nodes, six `||` nodes, and two `&&` nodes) versus the above-15 advisory band (McCabe/NIST); the smallest remedy is extracting the auth/optional-hook validation group into the existing registry validation-helper pattern. This item is not operator-promoted and remains advisory.
- AQ-FUNCTION-SIZE-01 — pass — Function size — TypeScript AST body-delimiter spans measure connector fixture `run` at 17 physical lines versus the 50-line threshold; the largest extracted case helper is `recordReviewStateCase` at 36 physical lines. Newly coupled runner/upload helpers also remain below 50 lines: `buildCommandContext` 37, `prepareCommand` 27, `runIntegrationCli` 34, `executePreparedUpload` 26, and `prepareUpload` 29.
- AQ-FUNCTION-SIZE-02 — low — Function size — the changed `describe('lens mint-key')`, `describe('lens upload pure helpers')`, and `describe('lens upload')` callbacks measure 162, 180, and 218 physical lines versus the 50-line threshold; the smallest remedy is splitting them into narrower behavior groups without changing assertions. This item is not operator-promoted and remains advisory.
- AQ-SIGNATURE-01 — justified — Signature width — `classifyMockupBaseHref` has four scalar parameters versus the at-most-three advisory threshold; retaining the file/tag/attribute/value inputs explicitly keeps its exact diagnostic contract visible and avoids a single-use parameter-object abstraction, while every other newly extracted repair helper has at most three parameters.
- AQ-EXECUTION-SPEED-01 — pass — Execution speed — the connector fixture enforces a 20,000 ms budget, selected above its bounded 15,000 ms DNS-probe timeout; the focused commands remain far below that budget and the validator scan still performs one parse and one sequential read per eligible file with no repeated pure recomputation inside an unbounded nested loop.
- AQ-DRY-01 — pass — DRY — the closed URL-attribute inventory and detailed bounds remain authoritative in `integrations/lens/README.md`; `SKILL.md` and `publish.md` now link to that section instead of carrying independent inventory copies. Direct diff inspection found no qualifying 100-token/10-line clone family or re-inlined single-source constant; no `jscpd` analyzer is installed, so duplicate-line density remains not measured and the smallest optional analyzer is `jscpd`.
- AQ-READABILITY-01 — not measured — Cognitive complexity — no compatible Sonar analyzer is installed; manual lexical inspection found the repaired parser helpers and new runner/upload helpers at maximum control-flow nesting 4, at the advisory limit. The smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability index — Halstead Volume was not computed and no installed analyzer provides the Visual Studio rebased index, so no MI value is claimed; the smallest remedy is a compatible Halstead/MI analyzer.
- AQ-DEAD-CODE-01 — pass — Dead code — `rg` reference searches found live consumers for the command-preparer type, registry field, runner field, Lens preparer export, token, violation union, URL inventory, and eleven halt values; no new file, dependency, export, or representable union state is unused.
- AQ-AGENT-MARKDOWN-01 — pass — Agent Markdown — the skill remains under 200 lines, the connector subroutine remains under 100 lines, heading levels are valid, machine-parsed tokens and halt semantics are preserved, the README owns the detailed inventory without cross-file contradiction, and the planning plan now distinguishes historical pre-implementation findings from confirmed live state.
- AQ-HTML-ACCESSIBILITY-01 — pass — HTML/accessibility — the modified generated logo remains an `<img>` with a non-empty escaped `alt`, while its `src` is now prefix-normalized; the generator still emits a title and root language. Web Performance is not applicable to this diff because only the reference string prefix changed and no resource weight, request count, layout, script, or style changed.

## Review Addendum

### Review - Codex

- Last review date: 2026-07-13
- Checked by agent: Codex
- Checker LLM: GPT-5 (Codex)
- Addendum authored by: Codex
- Issue state: C-fix
- Merge readiness: not yet merge-ready
- Summary: The runtime implementation matches the approved behavior and its focused gates pass, but the planning brief's durable grounding still presents pre-implementation facts as current. That stale grounding is a required check-issue repair.

#### Fix Checklist

- [x] Medium — Refresh stale planning grounding against the shipped implementation.
  - [x] Update `planning/plan.md` `## Grounding Anchors` so `validateMockupFiles`, upload, the runner preparer seam, connector prose, and fixture coverage describe the live content-aware pre-transport contract.
  - [x] Reframe `planning/plan.md` `## Doc/Code Tensions` items 1 and 3 as historical pre-implementation divergences resolved by the shipped README/SKILL/publish prose and async validator, rather than leaving their `Confirmed` assertions in the present tense.
  - [x] Recheck the refreshed planning capture against the live `integrations/lens/shared.ts`, `integrations/_runner.ts`, `integrations/lens/README.md`, connector publish surfaces, and the two relevant `reference-index.md` rows.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-03 — high — Complexity — changed `validateModuleShape` measures McCabe 18 by TypeScript-AST decision count (baseline 1; nine `if`/`else if` nodes, six `||` nodes, and two `&&` nodes) versus the above-15 advisory band (McCabe/NIST); extract the auth/optional-hook validation group into the existing registry validation-helper pattern.
- AQ-FUNCTION-SIZE-02 — low — Function size — the changed `describe('lens mint-key')`, `describe('lens upload pure helpers')`, and `describe('lens upload')` callbacks measure 162, 180, and 218 physical lines versus the 50-line threshold; split them into narrower behavior groups without changing assertions.
- AQ-SIGNATURE-01 — low — Signature width — `classifyMockupBaseHref` has four scalar parameters versus the at-most-three threshold; the explicit file/tag/attribute/value diagnostic justification is adequate, while the smallest strict-threshold alternative is one typed diagnostic-identity parameter object.
- AQ-COMPLEXITY-01 — pass — Complexity — `tokenizeSrcsetCandidates` measures McCabe 10 and `skipSrcsetDescriptor` 7, resolving the prior threshold breach.
- AQ-COMPLEXITY-02 — pass — Complexity — `classifyMockupHtmlReferences` measures McCabe 6, `referencesForMockupAttribute` 4, and `classifyMockupBaseHref` 5, resolving the prior threshold breach.
- AQ-FUNCTION-SIZE-01 — pass — Function size — connector fixture `run` measures 17 physical lines and the largest extracted case helper remains below 50.
- AQ-NESTING-01 — pass — Nesting — AST-assisted inspection of 90 changed-function bodies found maximum lexical control-flow nesting 4, at the advisory limit.
- AQ-EXECUTION-SPEED-01 — pass — Execution speed — `bun run test:lens-connector` completed in 0.382 s against its enforced 20,000 ms budget; the changed validator performs one sequential read and parse per eligible file with no unbounded nested-loop recomputation.
- AQ-READABILITY-01 — not measured — Cognitive complexity — no compatible Sonar analyzer is installed; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-DRY-01 — not measured — Duplication — direct diff inspection found no qualifying 100-token/10-line clone family or re-inlined single-source constant, but duplicate-line density was not measured because `jscpd` is not installed.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability index — Halstead Volume was not computed and no installed analyzer provides the Visual Studio rebased index.
- AQ-DEAD-CODE-01 — pass — Dead code — reference searches found live consumers for the preparer type/map, Lens preparer, validator exports, generated-logo path, and eleven halt values; no new dependency or representable state is unused.
- AQ-AGENT-MARKDOWN-01 — pass — Agent Markdown — the changed connector skill and publish subroutine remain within their line bands, keep valid heading levels, and link to the Lens README as the authoritative detailed inventory.
- AQ-HTML-ACCESSIBILITY-01 — pass — HTML/accessibility — the changed generated logo remains an `img` with a non-empty escaped `alt`; Web Performance is not applicable because the change only normalizes the reference prefix.

### Review - Claude

- Last review date: 2026-07-13
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check of repair commit 6f6b2767 against live surfaces. Codex finding 1 repaired: `prepareUpload` is the single validation seam (empty-folder refusal, `validateMockupFiles`, typed throw all inside the preparer), `_runner.ts` `prepareCommand` invokes the preparer before `exchangeAgentSession`, the direct `upload` command wraps the same preparer, the registry validates the preparer map, and the full-runner regression proves `instanceof LensMockupSubpathSafetyError` + exact token prefix + zero fetch calls through `runIntegrationCli`; write guard and credential resolution stay earlier and the README now states the zero-network guarantee accurately. Codex finding 2 repaired: `renderBrandRow` normalizes the logo to `./` without double-prefixing, and the fixture covers a logo-bearing gallery plus an already-`./`-prefixed logo. Codex finding 3 repaired: the anchor reads eleven codes and both review divergences are retained under Doc/Code Tensions. No new findings. Verification: lens suite 65 pass, connector fixtures 33/33, `integrations:verify` ok, `hooks:typecheck` clean; `framework:verify` remains the disclosed pre-existing baseline failure reproduced on untouched `main`.

#### Fix Checklist

No required items; the prior pass raised none, and this re-check confirms all of Codex's repaired findings against live surfaces.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-SIGNATURE-01 — low — Signature width — `classifyMockupBaseHref` carries four scalar parameters versus the at-most-three advisory threshold; the implementer's recorded justification (explicit file/tag/attribute/value diagnostic contract over a single-use parameter object) is accepted.
- No complexity threshold is exceeded after the repair: independent manual recounts (McCabe/NIST) measure `tokenizeSrcsetCandidates` 10, `skipSrcsetDescriptor` 7, `classifyMockupHtmlReferences` 6, `referencesForMockupAttribute` 4, and `classifyMockupBaseHref` 5, matching the Quality Self-Check and resolving my prior AQ-COMPLEXITY-01/-02.
- My prior AQ-DRY-01 is resolved (`integrations/lens/README.md` is the single authoritative inventory; SKILL.md and publish.md link to it) and my prior AQ-SPEED-01 is resolved by the enforced 20,000 ms connector-fixture budget; the lens suite ran in 239 ms.
- Cognitive complexity: not measured — the Sonar algorithm was not run and no compatible analyzer is installed; smallest analyzer: `eslint-plugin-sonarjs`.
- Maintainability Index: not measured — Halstead Volume was not computed; no installed analyzer provides the Visual Studio rebased index.
- Duplication density (code): no qualifying 10-line/100-token clone family found in the repair diff; no `jscpd` analyzer is installed, so density remains not measured.
- Dead code: pass — the preparer type, registry validation, runner field, `prepareUpload` export, and all prior new exports have live consumers.
- CSS and web-performance bands: not applicable to this diff; HTML/accessibility passes — the logo `<img>` keeps its non-empty escaped `alt` and only its `src` prefix changed.

## Regression Checklist

- [x] Empty-folder refusal, mirror ordering, prune suppression after failed upload, remote-set equality authority, review-link identity, and the two-tier liveness model unchanged; their existing tests stay green with no behavioral edits.
- [x] Every existing file-shape reason string byte-identical under `kind: 'file'`.
- [x] Publish Step 5 and `MOCKUP_CONTENT_NOT_SERVED` semantics untouched.
- [x] No runner error-protocol change; only `error.message` crosses the boundary.
- [x] Existing `verify-connector-fixtures.ts` assertions (gallery determinism, hostile filenames, halt corpus) all preserved.
- [x] Final diff review: no accidental changes to upload batching, prune, equality, identity round-trip, CSS/JS scope, or rewriting behavior.

## Rollout Notes

Single-commit-family change with no migration, no config, no data. The one behavioral risk to existing users is a previously "successful" publish of artifacts that were already structurally broken now halting — that is the issue's purpose; the halt names every offending triple with a repair action, so a real violation is a five-minute fix. If a generated variant or refined canon ever trips the gate, the D2 representative-gallery pass case localizes the regression to the generator, not the gate.

## Done Means

`validateMockupFiles` is the async content-aware gate; a subpath-unsafe publish fails before transport with the exact-token typed error mapped to the new connector halt; the contract prose states the precondition with its exact bound and documented limits; the full matrix, halt mapping, zero-network, and gallery fixtures pass; and all four verification commands are green.

## Grounding Anchors

- `integrations/lens/shared.ts` - `validateMockupFiles`, `LensHttpError` (error-class placement precedent), exported pure-helper convention, extension/size caps.
- `integrations/lens/commands/upload.ts` - pre-validation call site, plain-`Error` rejection, transport sequence to preserve.
- `integrations/tests/lens.test.ts` - existing direct validator matrix, `mockNoNetwork()`, zero-network rejection coverage.
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` - eleven-code inventory, `ConnectorHalt` message prefixing, insertion point.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - skill-local import surface, existing `href="./..."` gallery assertions, halt corpus.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` - Step 3 composition point and the `START_URL_NOT_ALLOWED` propagation pattern.
- `.claude/skills/dev-lens-connector/SKILL.md` - halt table and invariants prose.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` - relative-reference implementation the fixture broadening asserts.
- `integrations/_internal/errors.ts`, `integrations/_internal/types.ts`, `integrations/_internal/registry.ts`, `integrations/_runner.ts` - `describeError` text-only failure boundary and the typed, registry-validated pre-session command-preparer seam.
- `node_modules/node-html-parser/dist/nodes/html.d.ts` - decoded `attributes` getter contract.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts` - existing in-repo `node-html-parser` usage pattern.
- `integrations/docs/integration-contract.md` - registry/module import contract (no skill-to-integration import rule either way; the layering decision here is a recorded choice, not an enforcement).
- `package.json` - `framework:verify` → `hooks:verify` → `hooks:typecheck` subsumption; verification-command definitions.
- `.claude/docs/reference-index.md` - the two rows updated in C5 (partial read: lens connector and integration rows only).

## Doc/Code Tensions

- Planning's fixture checklist says the gallery case asserts every generated `href`/`src` "passes the classifier", while its acceptance criteria state the "relative-reference property is asserted by fixture". This brief resolves the wording to the compositional proof in D4 (fixture asserts `./`-prefix; integration suite proves `./` and the gallery shape pass the real validator), keeping `verify-connector-fixtures.ts` on its live skill-local import surface. No cross-tree import ships.
- Planning's checklist left `LensMockupSubpathSafetyError` placement open ("`shared.ts` or `commands/upload.ts`"); resolved to `shared.ts` per the `LensHttpError` precedent and the union/token/formatter cohesion argument. Accepted tradeoff: the class is defined one module away from its only thrower.
- No live-surface divergence found during the implementation grounding passes; all planning-asserted contracts re-confirmed (`LensHttpError` at `shared.ts`, skill-local fixture imports, verification-script chain).
- Review divergence — the prior `runIntegrationCli` path performed `exchangeAgentSession` before dispatching `upload`, so an unsafe artifact caused one network request before `validateMockupFiles` raised the typed error. Resolved by a typed, registry-validated pre-session command preparer: `prepareUpload` is the single validation seam used by both the runner and direct command wrapper, and the full-runner regression proves the exact prefix with zero fetch calls while credential and write-guard enforcement remain earlier.
- Review divergence — publish Step 3 said `generate-gallery.ts` emitted `./`-prefixed gallery references, but an optional `logo_path: "assets/logo.svg"` was emitted verbatim as `src="assets/logo.svg"`; the broadened fixture did not inspect a logo-bearing presentation gallery. Resolved by render-time prefix normalization with an existing-`./` preservation case and decoded-reference coverage for the logo gallery.
- Review anchor drift — the implementation grounding anchor described the connector halt inventory as ten codes after the live inventory and indexed contract moved to eleven. Resolved by refreshing the anchor to the confirmed eleven-code live inventory.
- Review-required scope expansion — the runner-boundary repair necessarily added the generic typed/validated preparer seam in `integrations/_internal/{types,registry}.ts`, reordered `integrations/_runner.ts`, documented that live command contract in `integrations/docs/integration-contract.md`, and registered Lens in `integrations/lens/index.ts`; the optional-logo repair necessarily changed `generate-gallery.ts`. These surfaces were outside the original narrow scope but are the live owners of the reviewed defects.
- Quality terminology resolution — `integrations/lens/README.md` is now the authoritative detailed HTML prefix-compatibility inventory; connector `SKILL.md` and `publish.md` retain the obligation and link to that single detail source instead of duplicating the inventory.
- Verification baseline divergence — `bun run framework:verify` reaches the unrelated browser-path-policy hook fixture and fails its two adapter-string expectations; the same direct test fails 9 pass / 2 fail on the untouched control root with expected `bun .claude/hooks/pretool/pretool-web-surface.ts` versus live `bun "$CLAUDE_PROJECT_DIR/.claude/hooks/pretool/pretool-web-surface.ts`. The issue-owned focused gates and hook typecheck pass, so this remains a disclosed baseline gap rather than an in-scope repair.
- Review grounding divergence — `planning/plan.md` previously presented the pre-implementation content-blind validator and missing publish precondition as current `Confirmed` facts after the live validator, runner order, README, connector skill, and publish subroutine changed. Resolved by refreshing its Findings, Grounding Anchors, and Doc/Code Tensions against the shipped surfaces; the mandatory QA reviewer owns final checklist verification.

## Addendum Log

- 2026-07-13: Scaffold created at issue import; awaiting planning synthesis.
- 2026-07-13: Implementation synthesis — merged both independent positions and both rebuttal addendums. Shared skeleton adopted wholesale (async in-place validator, union, inventory, sequential eligible reads, decoded attributes, standards tokenizer, `<base>` clause, exact-token boundary, halt/docs/index coordination). Fork resolutions: error class + token constant in `shared.ts` with throw policy in `upload.ts` (Claude); scanner helpers private, matrix tested through the real validator via a temp-file table helper (Codex); gallery fixture stays skill-local with `./`-prefix assertions plus a representative-gallery validator case in the integration suite (Codex rebuttal / Claude original). Adopted refinements: strict content-read eligibility (Claude), JSON-escaped diagnostics with dual-count first line and unified no-dedup sort (Codex), ASCII-whitespace helpers (Codex), no decode fallback (Codex), four-command verification contract with `hooks:typecheck` as optional early feedback (Codex).
- 2026-07-13: Review cycle — Checked by agent: Codex; Checker LLM: GPT-5 (Codex); Addendum authored by: Codex; 3 required findings, 4 advisory items, measurement gaps: cognitive complexity, duplication density, maintainability index; target state C-fix.
- 2026-07-13: Review cycle — Checked by agent: Claude; Checker LLM: Claude Fable 5 (claude-fable-5); Addendum authored by: Claude; 0 new required findings (all three Codex findings independently confirmed against live surfaces), 4 advisory items, measurement gaps: cognitive complexity, maintainability index; composed target state C-fix.
- 2026-07-13: Review repair pass — implemented all three converged review findings and all operator-promoted actionable AQ items; added the pre-session runner seam, logo normalization/coverage, parser and fixture decomposition, enforced timing budget, documentation deduplication, refreshed grounding, and Quality Self-Check evidence; awaiting mandatory QA-agent bookkeeping.
- 2026-07-13: Mandatory QA reviewer pass — verified all required review repairs and promoted AQ items; focused Lens, connector, integration, and hook typecheck gates pass, while the unrelated documented `framework:verify` baseline remains unchecked.
- 2026-07-13: Review cycle (re-check) — Checked by agent: Claude; Checker LLM: Claude Fable 5 (claude-fable-5); Addendum authored by: Claude; all three repaired findings independently re-verified against live surfaces, 0 new required findings, 1 advisory item (justified signature width), measurement gaps: cognitive complexity, duplication density, maintainability index; composed result merge-ready at C-ready, no transition (hold).
- 2026-07-13: Review cycle — Checked by agent: Codex; Checker LLM: GPT-5 (Codex); Addendum authored by: Codex; 1 required grounding finding, 3 advisory threshold items, measurement gaps: cognitive complexity, duplicate-line density, maintainability index; target state C-fix.
- 2026-07-13: Implementation repair pass — refreshed the planning plan's Findings, Grounding Anchors, and Doc/Code Tensions against the shipped validator, runner preparer seam, contract prose, generator, fixtures, eleven-code inventory, and indexed rows; refreshed Quality Self-Check inventory and retained unpromoted AQ exceedances as advisory evidence.
- 2026-07-13: Mandatory QA grounding pass — verified the repaired planning Findings, Grounding Anchors, and Doc/Code Tensions against the live validator, runner preparer seam, contract prose, generator and fixtures, eleven-code inventory, and both relevant reference-index rows; Codex required checklist closed, with unpromoted AQ items remaining advisory.
