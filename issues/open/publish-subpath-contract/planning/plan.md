# Planning Brief

Imported seed: `issues/open/publish-subpath-contract.md`

## User Intent Snapshot

Requested change: Turn the mockup publish path's unstated subpath-safety assumption into a stated, enforced contract so a publish whose artifacts cannot render under the per-client serving prefix fails deterministically instead of reporting success.
Outcome sought: The framework can never hand an operator a client review link to a surface that cannot resolve its own stylesheets, images, or internal links.
Why this matters now: A real client review round served a structurally broken page — every subresource 404'd under the prefix — while both blocking publish gates passed and the operator was told the publish succeeded.
Constraints and exclusions: The consumer's choice of what to publish, its hosting/deploy configuration, the annotation-widget decision, and the site's own content defects are out of scope. Existing upload mirror semantics, empty-folder refusal, remote-set equality, and the two-tier reachability/identity liveness model must not be weakened.
Decision trigger: The four structural forks (enforcement location, integrity mechanics, rejection-vs-rewrite, scan breadth) are operator-locked; the three planning forks (typed-halt placement, classification predicate, parsing approach) plus the `<base>` rule are settled by the synthesis below. Planning awaits approval.

## Scope

Three framework surfaces:

1. **The publish contract's input precondition** — `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` never states what must be true of caller-supplied artifacts for them to be safely servable under `/<client_slug>/`. The contract gains the precondition, defined by the exact guarantee bound in `## Decision`.
2. **The upload command's pre-validation hook** — `validateMockupFiles` in `integrations/lens/shared.ts` rejects on filename/size/path shape only. Operator-locked: this hook is where the subpath-safety scan lives. It becomes async, reads eligible `.html` content, and rejects in-scope violations per the settled classifier, returning a discriminated violation union.
3. **The liveness contract's tiers** — reachability (doctor) and identity (publish Step 5, one-URL round-trip) stay unchanged. Operator-locked: the integrity tier closes via the static pre-transport scan only; the publish contract records that surface integrity is proven pre-transport by the enforced precondition.

## Non-Goals

- The app-local decision about what artifact the consumer should publish.
- The consumer's hosting and deploy choices.
- Whether the delivery surface should carry the annotation widget.
- The reviewed site's own content defects.
- Weakening the upload command's empty-folder refusal, mirror semantics, remote-set equality check, or the two-tier reachability/identity liveness model.
- The opt-in rewrite lane (root-absolute → prefix at upload time). Operator-locked out: rejection is the only behavior shipped; the contract may document rewriting as a possible future opt-in lane, never a default.
- Scanning CSS `url()` contents, JS path literals, inline `style`, or `data-*` lazy-load conventions; the scan covers the closed HTML attribute inventory only.
- Post-upload subresource fetching in the liveness step.
- A full same-origin or directory-containment invariant (resolving every reference against a synthetic document URL). Explicitly not this issue: `../` chains that climb above the prefix and external targets that fail remain outside the guarantee and are recorded as documented bounds.
- Any change to the integration runner's error protocol; the text-only `error.message` boundary stays as is.

## Deliverables

- Publish contract prose stating the subpath-safety precondition with its exact guarantee bound, citing the gallery generator as the reference implementation.
- An async content-aware `validateMockupFiles` that deterministically rejects in-scope violations with a complete, sorted violation set, before any network request.
- A dedicated `LensMockupSubpathSafetyError` whose message begins with the exact `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` token, surviving the text-only CLI boundary.
- A new `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` connector halt code in inventory code, SKILL.md prose, and publish Step 3 mapping.
- Updated `integrations/lens/README.md` publishing/serving contract and the two affected reference-index rows.
- Fixture coverage: the full rejection/allow matrix in `integrations/tests/lens.test.ts`, the halt mapping gate case, and a broadened gallery reference fixture in `verify-connector-fixtures.ts`.

## Inputs Reviewed

- Seed report: `issues/open/publish-subpath-contract.md` (imported; `seed_path` in `state.yaml`).
- Both planning consultant files (`planning/claude.md`, `planning/codex.md`): independent positions plus two rebuttal rounds each (round 2 operator-requested).
- Live surfaces listed under `## Grounding Anchors`, each opened during this issue's passes.

## Findings

- The async pre-validation gate (`validateMockupFiles`, `integrations/lens/shared.ts`) preserves extension, byte-size, and path-shape checks, then sequentially reads eligible `.html` files and classifies the closed URL-attribute inventory plus the `<base href>` clause. Confirmed live.
- The upload command still receives only `--dir` and the project id; the server-derived `client_slug` never reaches it, so the implemented scan enforces the prefix-independent single-slash rule rather than a slug-specific exception. Confirmed live (`integrations/lens/commands/upload.ts`).
- The identity round-trip (publish Step 5) fetches exactly one URL — the gallery index — and matches title plus variant-link markers. Confirmed live.
- The gallery generator emits `./`-prefixed variant anchors, iframe sources, and optional-logo sources; `verify-connector-fixtures.ts` parses and asserts every generated `href` and `src` for multi-variant, hostile-filename, single-variant, and logo-bearing galleries. Confirmed live.
- `node-html-parser@^6.1.13` remains a direct project dependency already used for typed HTML attribute inspection in shared skill libraries; this issue added the first parser import under `integrations/` without adding a dependency. Confirmed live (`package.json`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts`; `integrations/lens/shared.ts`).
- The integration runner serializes every thrown error to `error.message` via `describeError` (`integrations/_internal/errors.ts`); classes and typed fields do not cross the process boundary, so the machine-readable failure class must live at the start of the message text. Confirmed live.
- Upload pre-validation now throws `LensMockupSubpathSafetyError` when any subpath-reference violation exists; its exact message prefix crosses the text-only runner boundary and maps to the eleventh connector halt code, while shape-only failures retain the generic `Error`. Confirmed live.

## Judge Synthesis

Both consultants converged on the architecture in their independent positions: enforcement in upload pre-validation, a new dedicated connector halt, no reuse of `MOCKUP_CONTENT_NOT_SERVED`, no client-slug exception, Step 5 untouched. The rebuttal rounds resolved five implementation details toward Codex's shape, each on verified evidence Claude accepted:

1. **Parser**: `node-html-parser` over a regex tokenizer — existing repository primitive, correct attribute decoding, excludes comment/script text from attribute matches.
2. **`srcset`/`imagesrcset`**: a dedicated candidate tokenizer, never `value.split(',')`, which breaks valid `data:` URLs containing commas.
3. **Boundary classification**: exact `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` message prefix, because only `error.message` crosses the runner boundary; matching diagnostic prose would make wording part of the protocol.
4. **Singular gate**: `validateMockupFiles` itself becomes async and returns the aggregate discriminated union, so every caller of the named gate gets content validation; a second exported validator would be a bypassable parallel contract.
5. **Guarantee wording**: "portable under any prefix" and "resolves its own references" both overclaim. The provable bound is: no in-scope HTML URL token is a single-slash root-absolute reference. Claude's own allowed list contains the counterexample (`../` chains can climb out of any prefix). The contract defines "prefix compatibility" with this exact bound.

One fork survived both rounds — the `<base href>` rule — and is resolved by this synthesis in `## Decision` point 3: Claude's narrowed element rule is adopted over Codex's uniform attribute rule. Reasoning: `<base>` is not a reference but a resolution directive that re-binds every relative reference in the document; a scheme-qualified `<base href="https://old-staging.example/">` passes the uniform rule yet serves a review page whose every relative subresource resolves to a foreign host — precisely the green-publish-broken-page symptom this issue exists to kill. The check stays syntactic (the same value-form classification already being run; only the allow/deny mapping differs for this one element), so Codex's semantic-rule objection does not apply, and Codex's consistency objection (external `src` is allowed) is answered by the reference-vs-directive category difference: an external `src` is one intentional outbound reference; an external base silently redirects the whole document. Codex's demonstrated safe counterexample is honored: a purely relative base is allowed. The classification-rules fork was explicitly delegated to planning, so this stays within the operator locks. The tradeoff accepted: one element-specific clause in an otherwise uniform classifier, stated as its own named rule in the contract.

## Decision

1. **Validator** — `validateMockupFiles` (`integrations/lens/shared.ts`) becomes `async` and returns a discriminated `LensMockupViolation` union: the existing shape branch `{ kind: 'file', path, reason }` and a new `{ kind: 'subpath-reference', path, tag, attribute, reference, reason }`. All existing extension/empty/size/path-shape rules are preserved exactly. Content is read only for allowed, non-empty, within-limit `.html` files, in the already-sorted order, without concurrent whole-set buffering; all violations are collected before throwing.
2. **Classifier** — parse with `node-html-parser`, ASCII-lowercasing attribute names during traversal. Closed inventory, exported as readonly data shared by tests and implementation: scalar `action`, `cite`, `data`, `formaction`, `href`, `poster`, `src`; candidate-list `srcset`, `imagesrcset` (dedicated tokenizer per the HTML Standard's srcset algorithm); whitespace-list `ping`. After entity decoding and ASCII-whitespace trimming, a URL token is a violation when it starts with exactly one `/`. Allowed: relative, `./`, `../`, `#fragment`, `?query`, empty, protocol-relative `//`, and scheme-qualified values.
3. **`<base>` rule** — a `<base>` element's `href` is a violation unless it is purely document-relative: root-absolute, protocol-relative, and scheme-qualified base values are all rejected, with a reason naming the re-rooting hazard. Relative bases (e.g. `./assets/`) pass. This is a named element-level clause in the contract, distinct from the reference-attribute rule.
4. **Error boundary** — a `LensMockupSubpathSafetyError` (integration-local) is thrown when the violation set contains at least one `subpath-reference`; its message starts exactly `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` followed by the deterministic sorted file/tag/attribute/reference list, retaining any co-occurring file-shape violations. Sets with no subpath violation keep the existing generic rejection.
5. **Connector halt** — add `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` to `connector-halt-codes.ts` and the SKILL.md halt table in the same change. Publish Step 3 maps only a runner failure whose output begins with the exact code prefix to the new halt (context: sanitized command, violation count, offending triples, repair action: convert to prefix-safe relative URLs and rerun). Every other upload failure stays `LENS_RUNNER_COMMAND_FAILED`. `MOCKUP_CONTENT_NOT_SERVED` remains exclusively post-transport.
6. **Contract wording** — the publish contract and `integrations/lens/README.md` define "prefix compatibility" with the exact bound: success guarantees no in-scope HTML URL token is a single-slash root-absolute reference and no `<base>` re-binds relative resolution away from the document location. Documented bounds stated alongside: relative targets are not proven to exist, external targets are not fetched, `../` chains may still escape a prefix, CSS/JS contents are unscanned. Step 5 stays a one-URL identity round-trip verbatim. Rewriting is named as future opt-in only.
7. **Index maintenance** — update the reference-index rows for the connector halt count and the upload command's pre-validation description in the same change (coordinated maintenance; the rows match live code today).

## Detailed Checklist

### Integration validation (`integrations/lens/`)

- [ ] `shared.ts`: make `validateMockupFiles` async; preserve every existing extension, size, empty-file, and path-shape rule and their reason strings.
- [ ] `shared.ts`: reshape `LensMockupViolation` into the discriminated union (`kind: 'file'` | `kind: 'subpath-reference'` with `path`, `tag`, `attribute`, `reference`, `reason`).
- [ ] `shared.ts`: export the closed readonly attribute inventory (scalar/candidate-list/whitespace-list modes) as one definition shared by implementation and tests.
- [ ] `shared.ts`: parse eligible `.html` files with `node-html-parser`; lowercase attribute names; classify scalar values, `ping` whitespace tokens, and `srcset`/`imagesrcset` candidates via the dedicated tokenizer (no `value.split(',')`).
- [ ] `shared.ts`: implement the `<base>` element clause — reject root-absolute, protocol-relative, and scheme-qualified base hrefs; allow purely relative.
- [ ] `shared.ts` or `commands/upload.ts`: add `LensMockupSubpathSafetyError` with the exact `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` message prefix and deterministic sorted diagnostics retaining the complete violation set.
- [ ] `commands/upload.ts`: await the validator before the first network request; throw the specific error when any subpath violation exists, the existing generic rejection otherwise; empty-folder refusal, batching, prune, and remote-set equality untouched.

### Connector contract (`.claude/skills/dev-lens-connector/`)

- [ ] `scripts/libraries/connector-halt-codes.ts`: add `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` (inventory grows to eleven codes).
- [ ] `SKILL.md`: matching halt-table row; invariants line stating the pre-transport prefix-compatibility precondition with its exact bound.
- [ ] `subroutines/connectors/publish.md`: Step 3 states the caller precondition, cites the gallery generator as reference implementation, and maps only the exact code prefix to the new halt (sanitized args, violation count, offending triples, relative-path repair action); Step 5 untouched.
- [ ] `integrations/lens/README.md`: publishing/serving contract states the closed inventory, the single-slash rule, the `<base>` clause, the allowed forms, the no-network-on-rejection guarantee, the CSS/JS exclusions, and the documented bounds; names rewriting as future opt-in only.
- [ ] `.claude/docs/reference-index.md`: update the connector halt-count row and the upload pre-validation row.

### Fixtures and verification

- [ ] `integrations/tests/lens.test.ts`: rejection cases for every scalar attribute; first and later root-absolute `srcset`/`imagesrcset` candidates; a valid `data:` candidate containing a comma; root-absolute `ping` tokens; entity-decoded and whitespace-padded roots; a root value containing a plausible client slug (still rejected); uppercase attribute names; `<base href="/">`, `<base href="https://...">`, and `<base href="//host/">` rejected; `<base href="./assets/">` allowed.
- [ ] `integrations/tests/lens.test.ts`: passing cases for relative, `./`, `../`, fragment, query-only, protocol-relative, scheme-qualified, external, empty-value, and non-HTML files, including a representative generated-variant/refined-canon shape.
- [ ] `integrations/tests/lens.test.ts`: command-level assertion that the specific error carries its code prefix and every offending triple, and that the new rejection performs zero network calls; existing mirror/prune/equality tests unchanged except awaiting the async validator.
- [ ] `verify-connector-fixtures.ts`: gate case proving the exact code prefix maps to the new halt and an unrelated upload failure still maps to `LENS_RUNNER_COMMAND_FAILED`; preserve existing relative-href assertions and broaden the gallery case to assert every generated `href` and `src` passes the classifier.
- [ ] Run `bun test integrations/tests/lens.test.ts`, `bun run test:lens-connector`, `bun run integrations:verify`, `bun run framework:verify`.

### Preservation constraints

- [ ] Empty-folder refusal, mirror ordering, prune suppression after failed upload, remote-set equality authority, review-link identity, and the two-tier liveness model are unchanged and stay covered by their existing tests.
- [ ] No runner error-protocol change; no rewrite lane; no post-upload crawler; no CSS/JS scanning.

## Acceptance Criteria

- [ ] The publish contract states the subpath-safety precondition with the exact prefix-compatibility bound and its documented limits.
- [ ] A publish whose artifacts carry in-scope single-slash root-absolute references, or a non-relative `<base href>`, fails deterministically before any network request, with the typed `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` halt naming every offending file/tag/attribute/reference.
- [ ] "Publish succeeded" entails the defined prefix-compatibility bound, proven pre-transport; the one-URL identity round-trip is unchanged.
- [ ] The gallery generator's relative-reference property is asserted by fixture across every generated `href` and `src`.
- [ ] Fixture coverage spans the full rejection and allow matrix, the halt mapping (positive and negative), and zero-network rejection behavior.
- [ ] No rewriting behavior ships; the contract names rewriting as future opt-in only.

## Done Means

A publish round can no longer report success while serving a page whose in-scope HTML references break under the client prefix: the precondition is written in the publish contract with its exact bound, enforced by the async content-aware pre-validation gate before transport, surfaced as a dedicated typed halt, and covered by fixtures on the rejection matrix, the halt mapping, and the gallery's generated-reference guarantee.

## Grounding Anchors

- `.claude/docs/reference-index.md` - lookup map for the lens connector skill, its scripts, and the integration surfaces (partial read: Skills and Integrations rows for lens; other sections irrelevant to this issue).
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` - Step 3 caller precondition, exact-prefix halt mapping, gallery reference implementation, upload composition point, and unchanged Step 5 identity round-trip.
- `.claude/skills/dev-lens-connector/SKILL.md` - eleven-code halt inventory, pre-transport HTML prefix-compatibility invariant, zero-network rejection guarantee, and two-tier liveness invariant.
- `integrations/lens/commands/upload.ts` - `prepareUpload` as the single validation seam shared by direct and runner dispatch, followed by the preserved batched mirror, prune, and exact remote-set verification pipeline; no `client_slug` input.
- `integrations/lens/shared.ts` - async content-aware `validateMockupFiles`, discriminated violation union, closed URL-attribute inventory, parser/tokenizer helpers, and exact-prefix `LensMockupSubpathSafetyError`.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` - `./`-prefixed variant, iframe, and optional-logo reference implementation.
- `.claude/docs/llm-context.md` - framework vocabulary for integrations, skills, subroutines, and typed blocking contracts.
- `.claude/docs/framework-overview.md` - integration ownership and client-review workflow context.
- `integrations/docs/integration-contract.md` - runner-command ownership plus the optional command-keyed `preSessionCommandPreparers` contract.
- `integrations/_internal/types.ts`, `integrations/_internal/registry.ts`, `integrations/lens/index.ts`, and `integrations/_runner.ts` - typed and registry-validated Lens upload preparer registration, local preparation before session exchange, and post-exchange execution of the prepared handler.
- `integrations/_internal/errors.ts` - text-only command failure boundary; thrown error messages are emitted via `describeError` with no structured fields.
- `integrations/lens/README.md` - authoritative closed HTML prefix-compatibility inventory, allowed forms, `<base>` clause, zero-network guarantee, and documented bounds.
- `integrations/tests/lens.test.ts` - full allow/reject matrix, deterministic diagnostics, direct-command and full-runner zero-network rejection, preserved mirror behavior, and optional generated-reference acceptance.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` - exact-token/generic-failure halt mapping pair plus decoded `href`/`src` coverage for multi-variant, hostile-filename, single-variant, and optional-logo galleries.
- `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts` - executable eleven-code connector halt inventory and `ConnectorHalt` type.
- `package.json`, `bun.lock`, and `node_modules/node-html-parser/dist/nodes/html.d.ts` - installed HTML parser dependency and attribute traversal API.
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts` - existing repository use of `node-html-parser` for HTML attribute inspection.
- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` and `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts` - existing parse5 traversal is skill-local, confirming it should not become an integration dependency solely for this issue.

## Doc/Code Tensions

Seed-inherited tensions, each re-resolved against live surfaces during this issue's passes:

1. **Resolved by implementation** — before this issue, subpath-safety was only a gallery-generator property and was absent as a caller precondition. `publish.md` Step 3 and the connector `SKILL.md` now require the authoritative Lens README prefix-compatibility contract before transport and map the exact typed rejection token.
2. **Confirmed** — `publish.md` Step 5 language ("confirm content round-trip") reads as a published-surface check; the implementation scope is one URL with two content markers. The equivalence holds only for single-document artifacts and the contract does not mark where it ends.
3. **Resolved by implementation** — before this issue, `validateMockupFiles` rejected only extension, size, and path shape without opening content. It is now async and reads each eligible `.html` file sequentially to classify the closed URL-attribute inventory, while the existing `..`-segment rule still applies only to uploaded file paths and `../` reference containment remains out of scope.
4. **Terminology carried forward** — mockup host, review link, start URL, publish connector subroutine, upload runner command, variants vs refined canon; "mockup" refers only to the client-review artifact. Synthesis adds one defined term: "prefix compatibility" carries exactly the bound in `## Decision` point 6, no wider meaning.
5. **Resolved by implementation** — the seed called the rejection surface a "typed error" while the runner exposes only `error.message`. The shipped boundary is an integration-local `LensMockupSubpathSafetyError` with the exact `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` prefix, mapped by connector prose to the typed halt without changing the text-only runner protocol.
6. **Resolved by implementation** — the imported brief understated existing gallery coverage. The fixture retained multi-variant, hostile-filename, and single-variant assertions, then broadened decoded `href`/`src` coverage to every generated reference, including optional and already-prefixed logos.
7. **Resolved during review repair** — direct upload validation preceded upload transport, but the canonical runner previously exchanged a session first. The typed `preSessionCommandPreparers` seam now runs the same `prepareUpload` validation before exchange, with credential resolution and the write guard still earlier; the full-runner regression proves zero fetch calls on rejection.
8. **Resolved during review repair** — `generate-gallery.ts` emitted a relative optional logo verbatim rather than enforcing its documented `./` invariant. `renderBrandRow` now prefixes the logo once and preserves an existing `./` prefix.
9. **Confirmed after implementation** — the indexed Lens skill row reports eleven halt codes and the indexed upload row reports file-shape plus HTML subpath-safety pre-validation before transport; both match the live surfaces.

## Addendum Log

- 2026-07-13: Imported from portable seed `issues/open/publish-subpath-contract.md`; all seed-asserted contracts re-confirmed against live surfaces.
- 2026-07-13: Planning grill round 1 — operator locked enforcement at upload pre-validation, static-scan-only integrity, reject-only (rewrite deferred), and HTML-attribute-only scan breadth.
- 2026-07-13: Planning synthesis — merged both independent positions and two rebuttal rounds each; adopted Codex's implementation skeleton (async singular validator, `node-html-parser`, discriminated union, exact code-prefix boundary, closed inventory, candidate tokenizer) and Claude's narrowed `<base>` element clause; guarantee wording fixed to the exact prefix-compatibility bound.
- 2026-07-13: Implementation review repair — refreshed planning grounding against the shipped validator, runner preparer seam, Lens contract prose, generator, fixtures, eleven-code halt inventory, and reference-index rows; historical pre-implementation findings are now marked resolved rather than current.
