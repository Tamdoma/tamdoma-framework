# Position

The approved planning decision is implementable as a focused extension of the existing Lens upload gate. The lowest-complexity patch keeps file enumeration, file-shape validation, HTML reference scanning, and upload sequencing in the two existing integration files; it adds no dependency and does not create a second callable validation path. `validateMockupFiles` already owns all-or-nothing local validation and `upload` already calls it before the first request, so making that function async preserves the current ownership boundary instead of introducing a parallel scanner. (`integrations/lens/shared.ts`, `integrations/lens/commands/upload.ts`)

The implementation should treat the approved classifier as a closed syntactic contract, not as a general URL resolver. It must inspect only the named HTML attributes, reject exactly the planned single-slash root form plus the special non-relative `<base href>` forms, and preserve the documented allowance for `../`, external references, query-only values, fragments, and protocol-relative non-base references. This keeps the patch aligned with the planning guarantee instead of quietly expanding it into same-origin or target-existence validation. (`issues/open/publish-subpath-contract/planning/plan.md`)

No implementation-plan fork remains. The substantive work is in ordering and protocol precision: collect existing file violations first, scan each eligible HTML file sequentially, sort the combined result deterministically, choose the typed error only when a subpath-reference violation exists, and leave every transport step untouched. The current upload pipeline is pre-validation, remote-before list, batched writes, prune, remote-after equality, and artifact write; the change belongs entirely before that sequence. (`integrations/lens/commands/upload.ts`)

# Recommended Direction

### 1. Extend the existing validation model in `shared.ts`

Replace the current interface with the approved discriminated union:

```ts
export type LensMockupViolation =
  | { kind: 'file'; path: string; reason: string }
  | {
      kind: 'subpath-reference';
      path: string;
      tag: string;
      attribute: string;
      reference: string;
      reason: string;
    };
```

Every current filename, size, and path violation becomes `kind: 'file'` without changing its reason text. Keep the current file-shape logic as one small pure helper so the async outer validator can append those violations before deciding whether content is eligible. The current validator has seven independent shape checks and returns every reason rather than failing fast; that aggregation behavior must remain. (`integrations/lens/shared.ts`)

Export one readonly inventory grouped by parsing mode, for example scalar (`action`, `cite`, `data`, `formaction`, `href`, `poster`, `src`), candidate-list (`srcset`, `imagesrcset`), and whitespace-list (`ping`). The scanner and tests should consume this one definition. Do not create tag-specific copies of the same attribute lists.

Make `validateMockupFiles(files)` return `Promise<LensMockupViolation[]>`. Iterate the already path-sorted files in order. For each file:

1. append all existing file violations;
2. skip content reading unless the extension is `.html`, the byte count is non-zero, and the byte count is within the existing limit;
3. read that one file as UTF-8;
4. parse and scan it before advancing to the next file.

This preserves complete reporting while bounding memory to one eligible HTML file at a time. `enumerateLocalMockupFiles` already returns a deterministic path sort and exposes the absolute path required for the read. (`integrations/lens/shared.ts`)

Use `node-html-parser` directly in `shared.ts`. It is already a direct root dependency, and the repository already uses it for typed HTML attribute inspection. Its parsed `attributes` accessor returns decoded values, while its parser lowercases attribute keys; still normalize the reported tag and attribute names explicitly so diagnostics do not depend on parser casing details. (`package.json`, `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts`, `node_modules/node-html-parser/dist/nodes/html.js`)

Use an explicit ASCII-whitespace helper (`\t`, `\n`, `\f`, `\r`, and space) rather than JavaScript `trim()`, because the planning contract says ASCII whitespace. Scalar values produce zero or one token after ASCII trimming. `ping` produces one token per non-empty ASCII-whitespace-separated value.

For `srcset` and `imagesrcset`, implement a small positional URL extractor that follows the HTML Standard's splitting and descriptor-tokenizer states far enough to identify each candidate URL. In particular, collect the URL through all non-ASCII-whitespace characters, so commas inside a `data:` URL remain part of that URL; treat a comma outside the URL/parenthesized descriptor state as the candidate boundary. Do not validate width or density descriptors because descriptor conformance is outside this issue. The normative algorithm explicitly collects a candidate URL up to whitespace before tokenizing descriptors, which is why `split(',')` is incorrect. ([WHATWG HTML Standard, parsing a `srcset` attribute](https://html.spec.whatwg.org/multipage/images.html#parse-a-srcset-attribute))

Classify a normalized token as an ordinary violation only when `reference.startsWith('/') && !reference.startsWith('//')`. For `tag === 'base' && attribute === 'href'`, apply the approved element clause instead: reject the ordinary root form, `//...`, and `/^[A-Za-z][A-Za-z0-9+.-]*:/`; allow all other values. This special case is justified by browser resolution semantics: the first base with `href` supplies the document base URL and therefore changes later relative resolution. ([WHATWG HTML Standard, document base URLs](https://html.spec.whatwg.org/multipage/urls-and-fetching.html#document-base-urls))

Return a deterministic aggregate sorted by path, then kind, then tag/attribute/reference/reason where those fields exist. Do not deduplicate repeated occurrences: the contract asks the gate to report the complete violation set, and identical repeated references are still separate offending occurrences.

### 2. Keep error selection at the upload boundary

Define `LensMockupSubpathSafetyError` in `integrations/lens/commands/upload.ts`, next to the policy that decides which validation result blocks the command. Give it a readonly typed violation list and construct a message whose first bytes are exactly `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:`. Format every dynamic path, tag, attribute, and reference with JSON string escaping so control characters cannot forge diagnostic lines.

Await `validateMockupFiles(files)`. If the result contains any `subpath-reference`, throw `LensMockupSubpathSafetyError` with the entire combined violation list so co-occurring file violations remain visible. If it contains only `file` violations, retain the existing generic `Upload pre-validation failed...` error path. Do not catch or re-wrap the typed error.

This placement is sufficient because the integration runner reduces thrown values to `Error.message` and prints that message on failure; class identity and extra fields do not cross the command-process boundary. The exact leading token is therefore the stable protocol, while the class remains useful to integration tests. (`integrations/_internal/errors.ts`, `integrations/_runner.ts`)

The remote-before GET must remain after the awaited validator. Existing tests already provide a zero-network pre-validation harness, and the upload command currently performs all network work only after validation. (`integrations/tests/lens.test.ts`, `integrations/lens/commands/upload.ts`)

### 3. Update the connector contract and executable fixture together

Add `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` to `CONNECTOR_HALT_CODES`, then add the matching SKILL.md halt row and invariant in the same patch. The fixture runner already checks that every executable halt code appears in SKILL.md, so changing code and prose together preserves the existing parity gate. (`.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`, `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`, `.claude/skills/dev-lens-connector/SKILL.md`)

In `publish.md` Step 3, state the artifact precondition before dispatch and map only runner output beginning with the exact token to the new connector halt. Add a pure fixture gate that accepts upload failure output and returns the new halt only for that prefix; all other upload failures return `LENS_RUNNER_COMMAND_FAILED`. Step 5 must not change: it still fetches one gallery URL and reports `MOCKUP_CONTENT_NOT_SERVED` only for the post-transport identity miss. (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`, `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`)

Exercise the gallery through the real async validator rather than copying the classifier into the fixture script. Write the generated gallery to the fixture runner's existing temporary directory, construct its `LensMockupFile`, await `validateMockupFiles`, and require no subpath-reference violations. The generator currently emits relative variant anchors and iframe sources and may emit a relative logo source, so this proves the reference implementation against the same gate that upload uses. (`.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`, `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`)

### 4. Expand tests around boundaries, not implementation trivia

Convert validator tests that include eligible `.html` files to async, temp-backed files; their current synthetic `/abs/...` paths were sufficient only while the validator never opened content. Preserve the existing file-shape matrix and add table-driven HTML fixtures covering every inventory attribute and allowed/rejected value class. (`integrations/tests/lens.test.ts`)

Use focused cases for parser-sensitive behavior:

- entity-decoded and ASCII-whitespace-padded root references;
- uppercase tag/attribute spelling;
- first and later root-absolute `srcset` candidates;
- `data:` candidates containing commas;
- multiple `ping` tokens;
- `<base href>` relative pass plus root, protocol-relative, and scheme rejections;
- references in comments and script text that must not be treated as attributes;
- multiple files and repeated violations to lock the aggregate sort.

At command level, assert the exact message prefix, the complete escaped diagnostics, the specific error class, and zero fetch calls. Keep the existing mirror/prune/equality tests unchanged except for async validator expectations; those tests already lock the transport order and prune suppression after a failed upload. (`integrations/tests/lens.test.ts`)

### 5. Finish with contract and index maintenance

Update the Lens README's local pre-validation paragraph and serving contract with the closed inventory, `<base>` clause, allowed forms, exclusions, and exact guarantee bound. Update only the two index rows named by planning: the connector inventory count and upload pre-validation description. Both index rows currently match the ten-code/content-blind implementation, so these are coordinated post-change updates rather than pre-existing index drift. (`integrations/lens/README.md`, `.claude/docs/reference-index.md`, `.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`, `integrations/lens/shared.ts`)

# Risks

1. **An approximate `srcset` split would create false positives or misses.** The implementation should mirror the standard's URL/descriptor state boundary and lock it with a `data:` comma case plus later-candidate cases. A regex or comma split is not acceptable.
2. **Using raw parser attributes would miss entity-decoded roots.** Scan `element.attributes`, not `rawAttributes`; the installed parser decodes the former. (`node_modules/node-html-parser/dist/nodes/html.js`)
3. **Async validation invalidates synthetic absolute paths in current pure tests.** Move eligible HTML cases to real temporary files; do not add a content-reader injection seam solely for tests. (`integrations/tests/lens.test.ts`)
4. **Diagnostic text is now a protocol boundary.** Keep the code token as a single exported integration constant used by the error formatter, assert `startsWith` at both integration and connector-fixture layers, and avoid matching explanatory prose. The runner exposes only the message text. (`integrations/_internal/errors.ts`, `integrations/_runner.ts`)
5. **Parser permissiveness is not HTML conformance validation.** Malformed HTML may still yield a partial tree. That is acceptable for this syntactic scan; do not add a separate malformed-HTML rejection because planning did not authorize one.
6. **Scope creep would overpromise safety.** Do not resolve URLs, fetch targets, inspect CSS/JS, reject `../`, or change Step 5. The README and publish contract must state those bounds beside the new guarantee. (`issues/open/publish-subpath-contract/planning/plan.md`)

# Simpler Alternative

The simplest compliant patch is the recommended one: keep the scanner helpers and inventory in `integrations/lens/shared.ts`, keep the typed command error in `integrations/lens/commands/upload.ts`, and extend the two existing test runners. Do not create a new scanner module, a new dependency, or a second exported validator. A regex-only HTML scan or a scalar-only `srcset` treatment would be smaller in lines but would fail the approved parsing and `data:` acceptance contract.

# Checklist

### Integration implementation

- [ ] Change `LensMockupViolation` to the exact `file | subpath-reference` union while preserving existing file reason strings.
- [ ] Add one readonly scalar/candidate-list/whitespace-list attribute inventory.
- [ ] Add ASCII trim/split helpers and a positional `srcset` URL extractor.
- [ ] Parse eligible HTML sequentially with `node-html-parser` decoded attributes.
- [ ] Apply ordinary single-slash classification and the special `<base href>` rule.
- [ ] Sort the combined violation array deterministically without deduplication.
- [ ] Make `validateMockupFiles` async and update every current caller/test to await it.
- [ ] Add `LensMockupSubpathSafetyError` in `upload.ts` with the exact leading token and escaped complete diagnostics.
- [ ] Throw the typed error when any subpath violation exists; preserve the generic file-only error.
- [ ] Confirm validation completes before the remote-before GET and all other upload steps remain byte-for-byte behaviorally unchanged.

### Connector and documentation

- [ ] Add the eleventh halt code in executable inventory and SKILL.md prose.
- [ ] Add the prefix-compatibility invariant and exact bounds to SKILL.md.
- [ ] Update publish Step 3 precondition, exact-prefix mapping, context, and repair action.
- [ ] Leave publish Step 5 and `MOCKUP_CONTENT_NOT_SERVED` unchanged.
- [ ] Update the README publishing/serving contract without altering transport semantics.
- [ ] Update only the relevant reference-index rows after live code/prose changes.

### Verification

- [ ] Preserve and await the existing file-shape helper tests using real files where content becomes eligible.
- [ ] Add the complete scalar, `srcset`/`imagesrcset`, `ping`, decoding, casing, allow-list, and `<base>` matrix.
- [ ] Add deterministic aggregate-order and repeated-occurrence coverage.
- [ ] Assert typed class, exact prefix, full diagnostics, and zero network at command level.
- [ ] Add positive and negative connector halt-mapping fixture cases.
- [ ] Run the generated gallery through the real validator in the connector fixture runner.
- [ ] Run `bun test integrations/tests/lens.test.ts`.
- [ ] Run `bun run test:lens-connector`.
- [ ] Run `bun run integrations:verify`.
- [ ] Run `bun run framework:verify`.
- [ ] Review the final diff for accidental changes to upload batching, prune, equality, identity round-trip, CSS/JS scope, or rewriting behavior.

## Rebuttal Addendum

Claude's workstream order is sound, and most of its implementation shape matches mine: one async validator, the approved discriminated union and closed inventory, sequential reads, a standards-shaped `srcset` tokenizer, exact-prefix halt mapping, unchanged transport and Step 5 behavior, and the same four primary verification commands. I would merge that common structure with the following resolutions.

1. **Adopt Claude's stricter content-read eligibility.** My initial position skipped only non-HTML, empty, and oversize content. Claude's "no `kind: 'file'` violation for that path" condition is the clearer implementation of planning's word "allowed": an artifact already rejected for a `..` segment, encoded separator, backslash, or trailing slash does not need a second content scan. This also keeps invalid metadata-only fixtures from causing incidental filesystem reads while preserving every existing file reason. The current validator already treats all seven checks as blocking violations, so eligibility should be `extension === '.html' && fileViolations.length === 0`. (`integrations/lens/shared.ts`)

2. **Adopt Claude's connector-fixture boundary, not my proposed cross-tree validator import.** `verify-connector-fixtures.ts` is the executable owner of connector gates and currently composes skill-local libraries plus `generate-gallery.ts`; importing `integrations/lens/shared.ts` solely for this fixture would couple that skill runner to an integration implementation module. The generator's stronger invariant is directly testable without duplicating the full classifier: extract every generated `href` and `src` attribute and require each decoded value to start with `./`, covering anchors, iframe sources, and the optional logo. The integration suite separately proves that `./` is accepted by the real validator. (`.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`, `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts`, `integrations/tests/lens.test.ts`)

3. **Do not export the classifier or tokenizer just to unit-test them.** The approved public seam is `validateMockupFiles`; planning explicitly requires only the readonly inventory to be shared by implementation and tests. The live consumers found on the bounded relevant surfaces are the upload command and Lens integration tests, while the connector fixture should remain on the generator contract described above. Temp-backed table tests can enumerate the exported inventory, write one HTML fixture, and exercise the real async validator, so extra `classifyMockupHtmlReferences` and `tokenizeSrcsetCandidates` exports add API without a production consumer. Keep both helpers private in `shared.ts`. (`integrations/lens/shared.ts`, `integrations/lens/commands/upload.ts`, `integrations/tests/lens.test.ts`, `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`)

4. **Keep the typed error at the upload policy boundary.** `validateMockupFiles` should report facts; `upload.ts` owns the policy that a mixed set containing any `subpath-reference` gets the dedicated protocol error while a file-only set keeps the existing generic error. Export the class as a named symbol from `upload.ts` for the command-level `instanceof` assertion rather than moving command policy into the shared validation module. This matches the live split: `shared.ts` returns violations, `upload.ts` chooses and throws, and the runner serializes only `error.message`. (`integrations/lens/shared.ts`, `integrations/lens/commands/upload.ts`, `integrations/_internal/errors.ts`, `integrations/_runner.ts`)

5. **Tighten Claude's diagnostic proposal before synthesis.** Sort the complete combined violation array once and retain that exact array on the error; do not format sorted subpath violations and then append file violations as a second ordering regime. The first line should distinguish the subpath count from the total count when co-occurring file violations exist. Every dynamic field must be JSON-escaped, because paths and decoded attribute values can contain control characters; plain interpolation can forge lines even though the leading code token remains intact. Repeated occurrences stay repeated. (`integrations/lens/commands/upload.ts`, `integrations/_internal/errors.ts`)

6. **Do not add Claude's conditional raw-attribute decode fallback.** The installed parser's implementation already decodes `element.attributes`; the entity fixture should lock that verified behavior. If that executable contract fails, implementation should stop and resolve the parser/API mismatch rather than silently introduce a second decoding path. (`node_modules/node-html-parser/dist/nodes/html.js`, `node_modules/node-html-parser/dist/nodes/html.d.ts`)

Claude's extra standalone `bun run hooks:typecheck` is harmless as an early feedback command, but it is not a fifth required acceptance gate: `bun run framework:verify` already invokes `hooks:verify`, which invokes `hooks:typecheck`. Keep the approved four-command verification contract authoritative and run the narrower command only when useful during implementation. (`package.json`)

With those adjustments, no unresolved implementation fork remains. The synthesis should adopt Claude's eligibility and fixture-layering refinements, retain private scanner helpers and upload-owned error policy, and make deterministic escaped diagnostics explicit.

## Addendum Log

- 2026-07-13: Scaffold created at issue import.
- 2026-07-13: Added Codex's independent implementation position from the approved planning synthesis and current Lens integration, connector, parser, and fixture surfaces.
- 2026-07-13: Added implementation rebuttal round 1, adopting Claude's stricter read eligibility and fixture layering while resolving helper visibility, error ownership, diagnostics, and parser behavior.
