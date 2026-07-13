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
  - `bun test integrations/tests/lens.test.ts`
  - `bun run test:lens-connector`
  - `bun run integrations:verify`
  - `bun run framework:verify`

## Risks

- **srcset tokenizer subtlety** (medium): the standard's splitting loop is the one genuinely new parsing algorithm; it stays isolated in one private function locked by the comma-bearing `data:` candidate, trailing-comma, and later-candidate cases in D2.
- **Decoded-attribute assumption** (medium): the classifier relies on `attributes` being entity-decoded per the installed parser's typings and implementation. The entity fixture is the executable lock; on failure, halt and resolve — no silent fallback (non-goal).
- **Union reshape touches passing tests** (low): `kind: 'file'` changes asserted object shapes in the existing matrix test; reason strings stay verbatim, and the type change and test edit land in one commit.
- **Async ripple** (low): `validateMockupFiles` has exactly two importers — `upload.ts` and `lens.test.ts` — both updated in B and D.
- **Message-format drift** (low): the exact token is protocol; the exported constant is consumed by the formatter and asserted at both the integration layer (D3) and the connector-fixture layer (D4), pinning it from both sides of the runner boundary.
- **Doc/index skew** (low): the halt count appears in `connector-halt-codes.ts`, SKILL.md, and `reference-index.md`; C1/C2/C5 land in one change.

## Review Addendum

- [x] QA contract review found no blocking implementation, regression, scope, duplication, naming, placement, or verification-gap finding in the changed surfaces.
- [x] Focused verification reproduced: `bun test integrations/tests/lens.test.ts` passed 64/64 and `bun run test:lens-connector` passed 32/32; `git --no-pager diff --check` passed apart from line-ending warnings.
- [x] Quality evidence reproduced: `tokenizeSrcsetCandidates` is McCabe 16 (baseline 1 plus 15 decision points), and Babel AST locations measure fixture `run` at 276 physical lines versus 263 at `HEAD`.
- [x] The reported high complexity and medium function-size exceedances remain advisory and unpromoted; their smallest remedies would broaden the approved standards-shaped tokenizer and extend-in-place fixture scope.
- [ ] The complete four-command acceptance gate is not green: `framework:verify` is blocked by the independently reproduced, pre-existing hook adapter mismatch on the untouched control checkout. Keep D5 and the overall framework gate open for independent review.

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
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` - ten-code inventory, `ConnectorHalt` message prefixing, insertion point.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - skill-local import surface, existing `href="./..."` gallery assertions, halt corpus.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` - Step 3 composition point and the `START_URL_NOT_ALLOWED` propagation pattern.
- `.claude/skills/dev-lens-connector/SKILL.md` - halt table and invariants prose.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` - relative-reference implementation the fixture broadening asserts.
- `integrations/_internal/errors.ts`, `integrations/_runner.ts` - `describeError` text-only failure boundary.
- `node_modules/node-html-parser/dist/nodes/html.d.ts` - decoded `attributes` getter contract.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts` - existing in-repo `node-html-parser` usage pattern.
- `integrations/docs/integration-contract.md` - registry/module import contract (no skill-to-integration import rule either way; the layering decision here is a recorded choice, not an enforcement).
- `package.json` - `framework:verify` → `hooks:verify` → `hooks:typecheck` subsumption; verification-command definitions.
- `.claude/docs/reference-index.md` - the two rows updated in C5 (partial read: lens connector and integration rows only).

## Doc/Code Tensions

- Planning's fixture checklist says the gallery case asserts every generated `href`/`src` "passes the classifier", while its acceptance criteria state the "relative-reference property is asserted by fixture". This brief resolves the wording to the compositional proof in D4 (fixture asserts `./`-prefix; integration suite proves `./` and the gallery shape pass the real validator), keeping `verify-connector-fixtures.ts` on its live skill-local import surface. No cross-tree import ships.
- Planning's checklist left `LensMockupSubpathSafetyError` placement open ("`shared.ts` or `commands/upload.ts`"); resolved to `shared.ts` per the `LensHttpError` precedent and the union/token/formatter cohesion argument. Accepted tradeoff: the class is defined one module away from its only thrower.
- No live-surface divergence found during the implementation grounding passes; all planning-asserted contracts re-confirmed (`LensHttpError` at `shared.ts`, skill-local fixture imports, verification-script chain).

### Quality Self-Check

Assessed changed-file inventory: `integrations/lens/shared.ts`, `integrations/lens/commands/upload.ts`, `integrations/tests/lens.test.ts`, `integrations/lens/README.md`, `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`, `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`, `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`, `.claude/skills/dev-lens-connector/SKILL.md`, and `.claude/docs/reference-index.md`. Tier 2 is Agent Markdown for the three `.claude` prose surfaces and the reference index; the TypeScript and general integration README have no more specific Tier-2 band. No new files, dependencies, generated artifacts, or cross-tree imports were created. Measurement used `git diff --numstat`, Babel AST source locations for changed function sizes, manual McCabe decision-point counting, `rg` consumer searches for every new export, the focused test timings, and direct diff inspection.

- AQ-COMPLEXITY-01 — high — Complexity — `tokenizeSrcsetCandidates` measured cyclomatic complexity 16 by manual McCabe counting (baseline 1; three loops before descriptor scanning; four short-circuit conditions; two simple `if` branches; descriptor loop; three descriptor branches with two short circuits), above the 15 hard band (McCabe/NIST). The smallest optional remedy is extracting descriptor-boundary advancement, but the standards keep this advisory and the implementation plan requires the standards-shaped tokenizer as one isolated private function.
- AQ-FUNCTION-SIZE-01 — medium — Function size — fixture `run` measured 276 physical lines by Babel AST source locations versus the 50-line advisory threshold; `HEAD` was already 263 lines and this diff adds 13 in-place fixture-record lines. The smallest remedy is splitting fixture sections into named case collectors, but that refactor would broaden the approved extend-in-place fixture scope.
- AQ-COGNITIVE-01 — low — Readability — Sonar cognitive complexity was not measured because the repository has no configured Sonar-compatible analyzer; the smallest optional analyzer is `eslint-plugin-sonarjs`. Manual inspection found the new scanner flow localized to private helpers with maximum lexical control-flow nesting 4, at the threshold.
- AQ-DUPLICATION-01 — low — DRY — duplicate-line density was not measured because no clone analyzer is installed; the smallest optional analyzer is `jscpd`. Direct diff inspection found no qualifying 100-token/10-line clone family and no re-inlined integration constant; the connector fixture intentionally pins the cross-boundary protocol token without importing across the skill/integration boundary.
- AQ-MAINTAINABILITY-01 — low — Maintainability — rebased Maintainability Index was not measured because Halstead Volume inputs were not computed and no configured analyzer provides them; the smallest optional analyzer is an MI-capable TypeScript metrics tool.
- AQ-DEAD-CODE-01 — low — Dead code — `rg` consumer searches found consumers for `LENS_MOCKUP_URL_ATTRIBUTES`, `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`, `LensMockupSubpathSafetyError`, and the violation union; private scanner/formatter helpers each have a live call site, and no unused dependency, file, or representable state was added. Measured unused-export count: zero.
- AQ-AGENT-MARKDOWN-01 — low — Agent Markdown — the edited connector `SKILL.md` is 156 lines (below 500 and below the 200-line always-loaded context guide), `publish.md` is 98 lines, headings remain unskipped, and machine-parsed halt identifiers remain exact. The long pre-existing reference index was changed only in its two owning rows.
- AQ-EXECUTION-01 — low — Execution speed — no timing budget is declared. The focused Lens suite completed 64 cases in 257 ms on the measured run; the validator reads eligible HTML sequentially with one file body resident at a time and performs no nested I/O or repeated parse. The smallest optional follow-up is a declared large-fixture timing gate.
- AQ-HTML-01 — low — HTML/accessibility and Web Performance are not applicable to this diff because no rendered HTML/CSS/runtime UI artifact changed; HTML strings were added only as validator fixtures.

## Addendum Log

- 2026-07-13: Implementation pass — shipped the async subpath-safety gate, typed error boundary, connector halt/docs/index updates, and complete focused fixtures; recorded proportional advisory quality evidence before QA.
- 2026-07-13: Mandatory QA reviewer pass — no blocking findings; reproduced 64 Lens tests, 32 connector fixtures, diff hygiene, McCabe 16, and fixture `run` 276 lines versus 263 at `HEAD`; left D5 open because the full framework gate is blocked by a reproduced pre-existing hook adapter mismatch.

- 2026-07-13: Scaffold created at issue import; awaiting planning synthesis.
- 2026-07-13: Implementation synthesis — merged both independent positions and both rebuttal addendums. Shared skeleton adopted wholesale (async in-place validator, union, inventory, sequential eligible reads, decoded attributes, standards tokenizer, `<base>` clause, exact-token boundary, halt/docs/index coordination). Fork resolutions: error class + token constant in `shared.ts` with throw policy in `upload.ts` (Claude); scanner helpers private, matrix tested through the real validator via a temp-file table helper (Codex); gallery fixture stays skill-local with `./`-prefix assertions plus a representative-gallery validator case in the integration suite (Codex rebuttal / Claude original). Adopted refinements: strict content-read eligibility (Claude), JSON-escaped diagnostics with dual-count first line and unified no-dedup sort (Codex), ASCII-whitespace helpers (Codex), no decode fallback (Codex), four-command verification contract with `hooks:typecheck` as optional early feedback (Codex).
