# Position

The issue should enforce one narrow, explicit contract: before the Lens upload command performs any network request, every allowed HTML file must be parsed and every in-scope URL-bearing attribute must be rejected when one of its URL tokens is a single-slash root-absolute path. The publish connector should map that exact command rejection to a new dedicated typed halt, while the existing post-upload identity check remains unchanged.

This preserves the operator-locked shape: enforcement stays in `validateMockupFiles`, the change is reject-only, CSS and JavaScript contents remain excluded, and Step 5 still proves only that the known gallery document came back from the expected mockup host. The upload command already completes all local validation before its first mockup API request, so extending this boundary preserves the all-or-nothing and zero-network-on-rejection behavior. (`integrations/lens/commands/upload.ts`; `integrations/tests/lens.test.ts`)

The three remaining planning forks resolve as follows.

1. **Typed-halt ownership: add `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`.** Do not reuse `MOCKUP_CONTENT_NOT_SERVED`: that code describes a post-transport response mismatch and carries URL/status/content-marker context, whereas this failure occurs before transport and needs file/attribute/reference context. The connector skill already owns the typed halt inventory and the publish subroutine owns command-to-halt mapping, so the new code belongs in `connector-halt-codes.ts`, `SKILL.md`, and publish Step 3. (`.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`; `.claude/skills/dev-lens-connector/SKILL.md`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`)
2. **Reference classification: use a closed, token-aware rule.** After HTML entity decoding and ASCII-whitespace trimming, reject a URL token when it starts with exactly one `/`; allow `//host/path`, scheme-bearing values such as `https:`, `mailto:`, `tel:`, and `data:`, relative paths, `./`, `../`, fragments, query-only references, and empty values. A value beginning with `/<client_slug>/` is still rejected: the slug is server-derived, the upload command does not receive it, and accepting it would couple otherwise portable artifacts to one project. (`integrations/lens/README.md` under `Publishing Mockups`; `integrations/lens/commands/upload.ts`)
3. **HTML parsing: reuse `node-html-parser`.** It is already a project dependency and is already used for typed HTML attribute inspection elsewhere in the repository. A regex parser would recreate malformed-markup, quoting, case-folding, and entity-decoding behavior; adding another dependency is unnecessary. (`package.json`; `bun.lock`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts`; `node_modules/node-html-parser/dist/nodes/html.d.ts`)

The scan should use a named, closed attribute inventory rather than treating arbitrary attribute values as URLs:

- scalar URL attributes: `action`, `cite`, `data`, `formaction`, `href`, `poster`, and `src`;
- image candidate lists: `srcset` and `imagesrcset`, inspected candidate-by-candidate;
- URL lists: `ping`, inspected token-by-token.

This deliberately excludes inline `style`, `data-*` lazy-load conventions, `<script>` contents, and standalone CSS/JS files because those are outside the operator-locked scan breadth. The attribute inventory should be exported as readonly data so tests and implementation share one source of truth, not parallel lists.

One contract sentence in the planning brief must be narrowed during synthesis: rejecting root-absolute HTML references proves **prefix compatibility**, not that every relative or external target exists. A relative `src="./missing.png"` can still 404, and an external URL can still fail. Therefore the publish contract should say that success guarantees the artifact contains no in-scope root-absolute HTML reference that escapes `/<client_slug>/`; it should not claim universal reference resolution from this scan alone. The one-URL identity round-trip continues to prove host/upload identity, not full link closure. (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` Step 5; `.claude/skills/dev-lens-connector/SKILL.md` under `Invariants`)

# Recommended Direction

## 1. Make pre-validation content-aware without weakening existing gates

Change `validateMockupFiles` to return `Promise<LensMockupViolation[]>` and await it in `upload.ts`. Preserve the current extension, empty-file, size, and path checks exactly. Only read a file when it is an allowed, non-empty, within-limit `.html` input; scan files in their already sorted order and collect all violations before throwing. This avoids reading invalid/oversize files, keeps diagnostics deterministic, and avoids loading every maximum-size HTML file concurrently. (`integrations/lens/shared.ts` at `enumerateLocalMockupFiles` and `validateMockupFiles`; `integrations/lens/commands/upload.ts`)

Reshape `LensMockupViolation` into a discriminated union so a reference violation cannot exist without its `attribute` and `reference` fields. The existing file-shape branch retains `{ kind: 'file', path, reason }`; the new branch carries `{ kind: 'subpath-reference', path, tag, attribute, reference, reason }`. Formatting remains at the upload command boundary, so the validator stays a pure result collector apart from the explicitly required file reads.

For scalar attributes, classify the one decoded value. For `ping`, split on ASCII whitespace. For `srcset` and `imagesrcset`, use a small dedicated candidate tokenizer that preserves commas inside `data:` URLs and evaluates every candidate URL, including non-first candidates. Do not use `value.split(',')`; that produces false candidates for valid data URLs. The tokenizer is part of this validator, not a general URL-rewriting abstraction, because rewriting and CSS/JS scanning are explicitly out of scope.

## 2. Preserve a stable typed error across the CLI text boundary

Add a specific `LensMockupSubpathSafetyError` for a violation set containing at least one `subpath-reference`. Give it a readonly code of `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`, retain the collected violations, and prefix its message with the same code followed by the deterministic, sorted list of offending file/attribute/reference triples. The integration runner currently serializes any thrown error to `error.message`, so putting the stable code in the specific error's message is necessary for the connector process boundary; no runner-wide error protocol change is justified by this issue. (`integrations/_runner.ts`; `integrations/_internal/errors.ts`)

If content and existing file-shape violations occur together, the error should retain and print the complete validation set so the current “name every violator before network” property is not weakened. If the set contains no subpath-reference violation, retain the existing generic upload pre-validation error behavior.

In publish Step 3, map only a runner failure beginning with `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` to `HALT: MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`; propagate every other upload failure as the existing `LENS_RUNNER_COMMAND_FAILED`. The halt report must include the upload command, sanitized `--dir`, violation count, each offending file/attribute/reference, and the next action: convert the references to prefix-safe relative URLs and rerun publish. This is an exact mapping, not a heuristic match on prose. (`.claude/skills/dev-lens-connector/SKILL.md` under `Halt Codes`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` Step 3)

## 3. Update contracts at the ownership surfaces

Update `integrations/lens/README.md` so local pre-validation states the closed attribute inventory, the single-slash rejection rule, the allowed reference categories, the no-network guarantee, and the CSS/JS exclusions. Its serving contract should describe this as prefix compatibility rather than target-existence proof. (`integrations/lens/README.md` under `Publishing Mockups` and `Serving contract`)

Update publish Step 3 to state the caller precondition and typed halt mapping. Update Step 5 and the skill invariant to state that surface prefix compatibility is established pre-transport, while the unchanged round-trip checks one gallery URL for identity. Update the halt inventory in both prose and code in the same change; the fixture runner already checks inventory parity. (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`; `.claude/skills/dev-lens-connector/SKILL.md`; `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`; `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`)

Update the two relevant reference-index rows: the connector row currently says “ten-code typed halt inventory,” and the upload row currently describes only file-shape pre-validation. The rows match live code today, so this is coordinated contract maintenance, not existing index drift. (`.claude/docs/reference-index.md` rows for `.claude/skills/dev-lens-connector/` and `integrations/lens/commands/upload.ts`)

## 4. Make the fixtures prove the boundary, not just individual strings

Extend `integrations/tests/lens.test.ts` with:

- rejection cases for every scalar attribute in the closed list;
- first and later root-absolute candidates in `srcset`/`imagesrcset`;
- a valid `data:` srcset candidate containing a comma;
- root-absolute tokens within `ping`;
- entity-decoded and ASCII-whitespace-padded root references;
- a root reference that already contains a plausible client slug, proving it is still rejected;
- passing relative, dot-relative, parent-relative, fragment, query-only, protocol-relative, scheme, external, non-HTML, and empty-value cases;
- one command-level assertion that the specific error carries its code and every offending triple;
- zero network calls for the new rejection, preserving the existing pre-validation boundary.

The existing upload tests already establish mirror ordering, prune suppression after failed upload, remote-set equality, and zero-network behavior for current pre-validation failures; those tests must remain unchanged except for awaiting the now-async validator. (`integrations/tests/lens.test.ts` under `lens upload pure helpers` and `lens upload`)

Extend `verify-connector-fixtures.ts` with a gate case proving the stable command diagnostic maps to the new connector halt and an unrelated upload failure does not. Preserve the existing relative-href assertions, then broaden the gallery case to assert that every generated `href` and `src` is prefix-safe. The imported brief's claim that no relative-href fixture exists was stale: the live fixture already checks `href="./<variant>"` in multi-variant and single-variant galleries. (`.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` under `Gallery generator`)

# Risks

1. **High — contract overclaim.** Calling this “all references resolve” would make the written guarantee stronger than the implemented check. The safe fix is to name the guarantee “no in-scope root-absolute HTML references” or “prefix-compatible HTML references” everywhere, while leaving missing-relative-target closure outside this issue.
2. **High — incomplete list parsing.** Checking only the first `srcset` candidate or splitting blindly on commas can silently pass a later root-absolute URL or reject a valid data URL. A dedicated, fixture-driven candidate tokenizer is required.
3. **Medium — typed halt lost at process boundaries.** A TypeScript error class alone does not survive the current CLI, which prints only its message. The exact code prefix plus exact Step 3 mapping is required unless the integration runner's protocol is broadened, which this issue should not do. (`integrations/_runner.ts`; `integrations/_internal/errors.ts`)
4. **Medium — accidental scope expansion.** Validating target existence, rewriting paths, scanning CSS/JS, or interpreting custom `data-*` conventions would turn this into a different feature. Keep the closed inventory and rejection-only behavior explicit.
5. **Low — parser coupling.** `node-html-parser` is already installed and used, but malformed HTML recovery can still surprise tests. Fixtures should include mixed quoting, uppercase attribute names, entities, and ordinary incomplete mockup markup. (`package.json`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts`)
6. **Low — stale inventory prose.** Adding the halt code without updating `SKILL.md`, the executable inventory, fixture parity, and the reference index together would create avoidable drift. (`.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`; `.claude/docs/reference-index.md`)

# Simpler Alternative

The superficially smaller patch is a regex over HTML text that throws the existing generic upload error and lets publish surface `LENS_RUNNER_COMMAND_FAILED`. It is not acceptable: it misses or misclassifies quoted/entity-decoded attributes and list-valued references, and it does not satisfy the typed-halt acceptance criterion.

The lowest-net-complexity acceptable path is the recommendation above: one existing parser dependency, one async extension to the existing validator, one specific error type with a stable boundary code, one new connector halt, and focused fixtures. It adds no rewrite lane, no post-upload crawler, no runner-wide error protocol, and no reusable abstraction beyond the closed classifier the upload boundary actually needs.

# Checklist

## Contract and vocabulary

- [ ] Define the guarantee as prefix compatibility for in-scope HTML references, not universal target existence.
- [ ] Freeze the closed attribute inventory and the scalar/list/candidate parsing modes in one readonly definition.
- [ ] State that single-slash root-absolute tokens reject even when they contain a client slug.
- [ ] State allowed relative, fragment, query-only, protocol-relative, and scheme-bearing forms.
- [ ] Keep CSS, JavaScript, custom `data-*`, rewriting, and post-upload subresource fetching explicitly excluded.

## Integration validation

- [ ] Make `validateMockupFiles` async and await it before the first network request.
- [ ] Preserve every existing extension, size, empty-file, and path-shape rule.
- [ ] Read only eligible `.html` files, in deterministic order, without concurrent whole-set buffering.
- [ ] Parse with the installed `node-html-parser` dependency.
- [ ] Collect scalar, URL-list, and image-candidate tokens using their respective rules.
- [ ] Return a discriminated violation union with file, tag, attribute, and reference data for subpath failures.
- [ ] Throw `LensMockupSubpathSafetyError` with the stable code prefix and complete sorted diagnostics when any subpath violation exists.
- [ ] Preserve the current generic validation error for sets with no subpath-reference violation.

## Connector halt ownership

- [ ] Add `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` to `connector-halt-codes.ts` and `SKILL.md` with matching semantics.
- [ ] Map only the exact upload diagnostic prefix in publish Step 3.
- [ ] Include sanitized command args, violation count, every offending triple, and a relative-path repair action.
- [ ] Keep `MOCKUP_CONTENT_NOT_SERVED` exclusively for the unchanged post-upload identity round-trip.

## Documentation and index integrity

- [ ] Update the Lens integration publishing and serving contract.
- [ ] Update publish Steps 3 and 5 and the skill's liveness invariant.
- [ ] Update the reference-index connector halt-count row and upload behavior row.
- [ ] Preserve mirror, prune, remote-equality, empty-folder, review-link, and identity semantics.

## Verification

- [ ] Cover every named scalar attribute and every list-valued parsing mode.
- [ ] Cover later `srcset` candidates and data-URL commas.
- [ ] Cover entity decoding, whitespace, client-slug-looking roots, and the complete allowed matrix.
- [ ] Prove content rejection performs zero network calls and reports all offenders deterministically.
- [ ] Prove connector mapping selects the new halt only for the stable code.
- [ ] Preserve and broaden the existing gallery relative-reference fixture.
- [ ] Run `bun test integrations/tests/lens.test.ts`.
- [ ] Run `bun run test:lens-connector`.
- [ ] Run `bun run integrations:verify`.
- [ ] Run `bun run framework:verify` for full regression coverage.

## Rebuttal Addendum

Claude's independent position reaches the right architecture on the largest decisions: the upload boundary owns rejection, the connector owns a new `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` halt, `MOCKUP_CONTENT_NOT_SERVED` remains post-transport only, no client-slug exception is allowed, and Step 5 stays unchanged. I would carry those agreements into synthesis. (`integrations/lens/commands/upload.ts`; `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`; `.claude/skills/dev-lens-connector/SKILL.md`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`)

I would not carry five details of Claude's implementation direction forward.

1. **Use the installed HTML parser, not the proposed regex.** Claude's absence claim is scoped only to the Lens integration, but the repository already has `node-html-parser` as a direct dependency and already uses it for typed element/attribute inspection. Its attribute API returns parsed, unescaped values, which is exactly the boundary needed before applying the single-slash predicate. A DOM walk also excludes comment text and script text from attribute matches; a whole-document regex does not. This is reuse of an existing repository primitive, not a new dependency or abstraction. Attribute names still need ASCII-lowercasing during traversal, and fixtures must cover uppercase source attributes. (`package.json`; `bun.lock`; `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts`; `node_modules/node-html-parser/dist/nodes/html.d.ts`)

2. **Do not comma-split `srcset`.** Claude's proposed split can break a valid candidate whose URL contains a comma and can then fail to inspect the actual later candidate correctly. The HTML Standard's `srcset` parsing algorithm collects the URL as a non-whitespace sequence before parsing descriptors, so this needs a small candidate tokenizer with fixtures for a `data:` URL containing a comma and for a later root-absolute candidate; it must not use `value.split(',')`. ([HTML Standard, parsing a `srcset` attribute](https://html.spec.whatwg.org/multipage/images.html#parsing-a-srcset-attribute))

3. **Classify the CLI failure by an exact code prefix, not a reason phrase.** Claude describes the reason-prefix match as non-brittle, but the current runner serializes every error to `describeError(error)`, and `describeError` returns only `error.message`; TypeScript fields and classes do not cross the process boundary. The integration should therefore throw a specific `LensMockupSubpathSafetyError` whose message starts exactly `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` and retains the complete deterministic violation set. Publish Step 3 can map only that prefix to the typed connector halt; matching prose such as `root-absolute reference` would make ordinary diagnostic wording part of the protocol. (`integrations/_runner.ts` at `runIntegrationCli`; `integrations/_internal/errors.ts` at `describeError`; `integrations/lens/commands/upload.ts`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` Step 3)

4. **Keep the public validation boundary singular and the attribute inventory complete.** A private scanner helper is reasonable, but `validateMockupFiles` itself should become async and return the aggregate discriminated violation union so every caller of the named pre-validation gate receives content validation automatically. Calling a second exported validator after the existing one creates a bypassable parallel contract and does not match the operator lock that places the scan in `validateMockupFiles`. The closed inventory should include scalar `action`, `cite`, `data`, `formaction`, `href`, `poster`, and `src`; candidate-list `srcset` and `imagesrcset`; and whitespace-list `ping`. Claude's six-attribute regex omits four equivalent reference carriers required by the brief's stated scan shape. Existing file-shape violations remain unchanged and must still be collected with content violations before any request. (`integrations/lens/shared.ts` at `validateMockupFiles`; `integrations/lens/commands/upload.ts`; `integrations/tests/lens.test.ts` under `lens upload pure helpers` and `lens upload`)

5. **Do not reject every `<base href>` merely because the element exists.** A root-absolute `<base href="/">` is already rejected by applying the ordinary `href` predicate to every element, while a relative `<base href="./assets/">` is not root-absolute and is not forbidden by the operator-locked rule. A blanket ban would add a new policy and reject a safe form without evidence that the issue requires it. The scanner should treat `base[href]` under the same closed classification rule and the contract should stay syntactic rather than claim full semantic link closure. ([HTML Standard, document base URLs](https://html.spec.whatwg.org/multipage/urls-and-fetching.html#document-base-urls))

One wording adjustment is also required before synthesis. Claude calls the property "portable under any prefix," while the brief says publish success entails that the surface resolves its own references. Both phrases are stronger than the locked static scan proves: the scan cannot prove that a relative target exists, that an external target responds, or that every allowed relative form remains within an arbitrary prefix. The implementable guarantee is narrower and testable: no in-scope HTML URL token is a single-slash root-absolute reference. The publish contract can call that prefix compatibility, but must define the term with this exact bound. (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` Step 5; `.claude/skills/dev-lens-connector/SKILL.md` under `Invariants`; `integrations/lens/README.md` under `Publishing Mockups` and `Serving contract`)

With those corrections, Claude's simpler two-layer ownership model and Codex's detailed validation/error shape converge cleanly: one async pre-validation gate, one installed parser, one deterministic diagnostic code across the text-only CLI boundary, one dedicated connector halt, and no crawler, rewrite lane, or runner-protocol expansion.

### Round 2: Response to Claude's Rebuttal

Claude is correct about the browser behavior: the first `<base href>` establishes the document base URL, so an external base changes where later relative references resolve. The HTML Standard confirms that behavior. ([HTML Standard, document base URLs](https://html.spec.whatwg.org/multipage/urls-and-fetching.html#document-base-urls); [HTML Standard, the `base` element](https://html.spec.whatwg.org/multipage/semantics.html#the-base-element))

The proposed blanket rejection still should not enter synthesis, for three reasons.

1. **It enforces a stronger contract than this issue settled.** The planning scope is a static rejection of single-slash root-absolute tokens in HTML reference attributes, with scheme-qualified, protocol-relative, and parent-relative forms allowed. An external `<base href>` changes resolution semantics, but it is not a root-absolute token. Rejecting it only because it can move later references off the mockup host would quietly replace the agreed syntactic rule with a same-origin or directory-containment rule. (`issues/open/publish-subpath-contract/planning/plan.md` under `Scope`, `Decision Framing`, and `Acceptance Criteria`)
2. **The stronger semantic rule would be inconsistent if applied only to `<base>`.** A direct `src="https://staging.example/x.css"` and `src="//staging.example/x.css"` are explicitly allowed by both positions, while `../x.css` can resolve above `/<client_slug>/` depending on the document path. If the desired invariant is really "every resolved reference remains beneath the served client prefix," synthesis would also need to revisit those allowed forms and resolve each URL against a synthetic document URL. The upload command does not receive the server-derived slug, and the current publish contract only proves one uploaded URL after transport. (`integrations/lens/commands/upload.ts`; `integrations/lens/README.md` under `Publishing Mockups` and `Serving contract`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` Steps 3 and 5)
3. **A blanket ban has a demonstrated safe counterexample.** `<base href="./assets/">` keeps relative resolution beneath the current client prefix; rejecting it is a false positive under the stated root-absolute policy. The gallery generator's choice not to emit `<base>` proves only the generator's own output shape, not that every caller-supplied mockup has no legitimate relative-base use. (`.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` at `generateGalleryHtml`; `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` Step 3)

Therefore my round-1 position holds: scan `base[href]` through the ordinary `href` rule, reject `<base href="/">`, allow `<base href="./assets/">`, and do not add an element-level prohibition. Add fixtures for both cases so the boundary is explicit. A scheme-bearing base remains allowed for the same reason a scheme-bearing `src` remains allowed: the agreed check proves the absence of in-scope single-slash root-absolute tokens, not same-origin closure or target availability.

If the operator wants the broader invariant Claude is reaching for, it should be a separate decision fork with a correspondingly broader classifier and acceptance criterion; it should not enter this issue as a `<base>` special case. No other round-1 point remains disputed, so this is ready for synthesis with that single scope decision stated plainly.

## Addendum Log

- 2026-07-13: Scaffold created at issue import.
- 2026-07-13: Wrote the detailed independent Codex planning position from the sharpened brief and live integration/connector surfaces; did not read Claude's position.
- 2026-07-13: Planning rebuttal round 1 responded to Claude's independent position; accepted the shared ownership model and narrowed the parser, `srcset`, error-boundary, attribute-inventory, `<base>`, and guarantee details.
- 2026-07-13: Planning rebuttal round 2 answered Claude's rebuttal; accepted the browser-base semantics but rejected a blanket `<base href>` ban as an inconsistent expansion beyond the root-absolute-token contract.
