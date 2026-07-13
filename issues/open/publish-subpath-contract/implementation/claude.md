# Position

The approved planning decision leaves no architectural forks; this position turns its seven decision points into a concrete execution order, file-level shapes, and the verification path, and takes stances on the execution-level choices planning left open: symbol placement, classifier export surface, content-read eligibility, deterministic message format, halt-code placement, and how the gallery fixture is broadened without a cross-tree import.

Live-surface facts this position builds on:

- `validateMockupFiles` is a sync pure function in `integrations/lens/shared.ts` returning `LensMockupViolation[]` (`{ path, reason }`), consumed by exactly two importers: the upload command and the integration test file (`integrations/lens/shared.ts`, `integrations/lens/commands/upload.ts`, `integrations/tests/lens.test.ts`).
- The upload command calls it after the empty-folder refusal and before the first `GET` of the remote set, and throws a plain `Error` listing `path: reason` lines (`integrations/lens/commands/upload.ts`).
- The halt inventory holds ten codes in a `CONNECTOR_HALT_CODES` const tuple with `ConnectorHalt` prefixing `code:` onto the message (`.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`).
- `node-html-parser` exposes a decoded `attributes: Record<string, string>` getter ("parsed and unescaped") distinct from `rawAttributes` ("escaped, as-is"), plus `querySelectorAll` and `getAttribute`, already used in-repo through exactly this API (`node_modules/node-html-parser/dist/nodes/html.d.ts`, `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/rendered-images.ts`).
- The integration test file already carries a `mockNoNetwork()` helper and per-rule zero-network upload rejection tests, plus a direct `validateMockupFiles` violation-matrix test (`integrations/tests/lens.test.ts`).
- `verify-connector-fixtures.ts` imports only skill-local modules (`./libraries/*`, `./generate-gallery`, `./probe-mockup-host`) and node builtins; it has no import from `integrations/` today (`.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`).
- Publish Step 3 already documents one failure-propagation mapping (`START_URL_NOT_ALLOWED` → `HALT: LENS_RUNNER_COMMAND_FAILED`), giving the new code-prefix mapping an existing prose pattern to extend (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`).

# Recommended Direction

Execute as four ordered workstreams. A before B before C is a hard order (B consumes A's exports; C documents B's behavior); D closes verification.

**Workstream A — classifier core in `shared.ts` (pure, unit-testable).**

1. Reshape the violation type into the discriminated union in place:
   - `{ kind: 'file'; path: string; reason: string }` for every existing rule (reason strings unchanged verbatim — the existing matrix test asserts them (`integrations/tests/lens.test.ts`)).
   - `{ kind: 'subpath-reference'; path: string; tag: string; attribute: string; reference: string; reason: string }` for the new rule.
2. Export the closed inventory as one readonly const object so implementation and tests share a single definition:
   `LENS_MOCKUP_URL_ATTRIBUTES = { scalar: ['action','cite','data','formaction','href','poster','src'], candidateList: ['srcset','imagesrcset'], whitespaceList: ['ping'] } as const`.
3. Export a pure classifier `classifyMockupHtmlReferences(filePath: string, html: string): LensMockupViolation[]`:
   - `parse(html)` with `node-html-parser`; walk every element; iterate the decoded `attributes` getter, ASCII-lowercasing each attribute name before inventory lookup (the decoded getter is what defeats entity-encoded roots like `&#47;index.css`) (`node_modules/node-html-parser/dist/nodes/html.d.ts`).
   - Scalar mode: trim ASCII whitespace; violation when the value starts with exactly one `/` (starts with `/`, does not start with `//`).
   - Whitespace-list mode (`ping`): split on ASCII whitespace runs; classify each token with the scalar rule.
   - Candidate-list mode: a dedicated `tokenizeSrcsetCandidates(value: string): string[]` implementing the HTML Standard splitting loop — skip leading whitespace/commas, collect the URL up to whitespace, strip trailing commas from the collected URL, then skip the descriptor (tracking parentheses) to the next top-level comma. Never `value.split(',')`. Classify each candidate URL with the scalar rule.
   - `<base>` element clause: for every `base` element with an `href`, reject unless the trimmed value is purely document-relative — reject values starting with `/` (root-absolute and protocol-relative both) and values matching the URL scheme production `^[a-zA-Z][a-zA-Z0-9+.-]*:`; the reason names the re-rooting hazard. Relative bases pass. This clause runs regardless of the scalar rule's `href` result so a `<base href="https://…">` (scalar-allowed form) is still caught.
   - The parser is lenient and does not throw on malformed input; no new failure mode is introduced for unparseable HTML — in-scope tokens the parser can surface are classified, and this leniency is part of the documented bounds, not a guard.
4. Make `validateMockupFiles` async in place, preserving every existing rule and reason string. After the shape pass, read content sequentially in the already-sorted order for eligible files only — eligible means: `.html` extension, no `kind: 'file'` violation recorded for that path (so empty and oversize files are never read) — via `fs.readFile(file.absPath, 'utf8')`, appending the classifier's violations. No concurrent whole-set buffering; one file's content is in memory at a time.
5. Add `LensMockupSubpathSafetyError extends Error` in `shared.ts`, next to the types it formats, carrying `readonly violations: readonly LensMockupViolation[]` and building its message deterministically: first line exactly `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE: upload pre-validation found <N> subpath-safety violation(s)`, then one line per violation sorted by (path, tag, attribute, reference) as `- <path> <tag>[<attribute>] <reference>: <reason>`, then any co-occurring `kind: 'file'` violations in the existing `- <path>: <reason>` form. Placement in `shared.ts` (not `upload.ts`) lets tests `instanceof`-assert and keeps the message format beside the union it serializes.

**Workstream B — command wiring in `upload.ts`.**

6. `const violations = await validateMockupFiles(files);` at the current call site — still after the empty-folder refusal, still before the first network request (`integrations/lens/commands/upload.ts`).
7. Branch on content: if any violation has `kind: 'subpath-reference'`, throw `new LensMockupSubpathSafetyError(violations)` (complete set retained); otherwise keep the existing generic `Upload pre-validation failed with <N> violation(s)` error verbatim. Nothing else in the command changes: batching, mirror, prune, remote-set equality, artifact write untouched.

**Workstream C — connector contract and docs.**

8. `connector-halt-codes.ts`: insert `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` immediately after `MOCKUP_CONTENT_NOT_SERVED` so the mockup-surface codes stay grouped; inventory grows to eleven (`.claude/skills/dev-lens-connector/scripts/libraries/connector-halt-codes.ts`).
9. `publish.md` Step 3: state the caller precondition with the exact prefix-compatibility bound, cite `generate-gallery.ts` as the reference implementation, and add the mapping rule following the existing `START_URL_NOT_ALLOWED` propagation pattern: an upload runner failure whose output begins with the exact `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` token maps to the new halt (context: sanitized command, violation count, offending file/tag/attribute/reference triples, repair action "convert to prefix-safe relative URLs and rerun"); every other upload failure remains `LENS_RUNNER_COMMAND_FAILED` (`.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`). Step 5 untouched.
10. `SKILL.md`: halt-table row plus the invariants line stating the pre-transport precondition. `integrations/lens/README.md`: the closed inventory, single-slash rule, `<base>` clause, allowed forms, zero-network-on-rejection guarantee, CSS/JS exclusions, documented bounds (`../` escape, unfetched externals, unscanned CSS/JS, lenient parsing), rewriting as future opt-in only. `reference-index.md`: halt-count row and upload pre-validation row in the same change.

**Workstream D — fixtures and verification.**

11. `integrations/tests/lens.test.ts`:
    - Await-ize the two existing direct `validateMockupFiles` tests and extend the matrix test's inputs with content (the current test passes metadata-only entries; the eligibility rule keeps non-`.html` and shape-violating entries content-free, so those cases need no real files).
    - Classifier unit tests directly against `classifyMockupHtmlReferences`: rejection for every scalar attribute in the exported inventory (the test enumerates `LENS_MOCKUP_URL_ATTRIBUTES` so a future inventory edit auto-extends coverage); first and later root-absolute `srcset`/`imagesrcset` candidates; a passing `data:image/png;base64,…` candidate containing commas; root-absolute `ping` tokens; entity-encoded and whitespace-padded roots; a root value containing a plausible client slug (still rejected); uppercase attribute names and tag names; `<base href="/">`, `<base href="https://old.example/">`, `<base href="//host/">` rejected; `<base href="./assets/">` allowed; allow-list pass cases (relative, `./`, `../`, `#fragment`, `?query`, empty, `//cdn`, `https:`) and a representative generated-gallery shape.
    - Command-level: a temp dir with one offending `.html` throws `LensMockupSubpathSafetyError`, message starts with the exact token, carries every offending triple, and `mockNoNetwork()` records zero calls (`integrations/tests/lens.test.ts`); a shape-only violation set still throws the existing generic message.
12. `verify-connector-fixtures.ts`: add the halt-mapping gate pair — a simulated upload failure output beginning with the exact token maps to `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE`, an unrelated failure still maps to `LENS_RUNNER_COMMAND_FAILED`. Broaden the gallery fixture by extracting every `href` and `src` from the generated HTML and asserting each starts with `./` — the generator's actual (stronger) property, already partially asserted today — rather than importing the integration classifier across trees; the script's import surface stays skill-local as it is now (`.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`).
13. Run `bun test integrations/tests/lens.test.ts`, `bun run test:lens-connector`, `bun run integrations:verify`, `bun run framework:verify`, and `bun run hooks:typecheck`.

# Risks

- **Async ripple** (low): `validateMockupFiles` has exactly two importers — `upload.ts` and `lens.test.ts` — both updated in workstreams B and D; no other call site exists to miss (`integrations/lens/commands/upload.ts`, `integrations/tests/lens.test.ts`).
- **Decoded-attribute assumption** (medium): the plan relies on `attributes` being entity-decoded per its type-level docs ("parsed and unescaped") (`node_modules/node-html-parser/dist/nodes/html.d.ts`). The entity-encoded-root fixture in workstream D is the executable check; if it fails, the classifier reads `rawAttributes` plus an explicit decode — decided by the failing test during execution, not by a speculative fallback now.
- **Union reshape touches passing tests** (low): adding `kind: 'file'` to existing violations changes object shapes asserted in the current matrix test; reason strings stay verbatim so the edit is mechanical, but it must land in the same commit as the type change or the suite breaks.
- **srcset tokenizer subtlety** (medium): the standard's splitting loop is the one piece of genuinely new parsing logic; it is isolated in one exported pure function with its own direct tests, including the comma-bearing `data:` URL and a trailing-comma URL.
- **Message-format drift** (low): the exact first-line token is protocol. Both the command-level test (message startsWith) and the fixture gate case (mapping) pin it from both sides of the runner boundary.
- **Doc/index skew** (low): halt count appears in `connector-halt-codes.ts`, SKILL.md, and `reference-index.md`; workstream C lands all three in one change per the plan's coordinated-maintenance decision.

# Simpler Alternative

Keep the classifier private: export only the async `validateMockupFiles` and the error class, and drive all rejection-matrix tests through temp-dir command-level fixtures. This shrinks the public surface of `shared.ts` by two exports (`classifyMockupHtmlReferences`, `tokenizeSrcsetCandidates`) but makes the ~25-case rejection/allow matrix pay filesystem setup per case and blocks the inventory-driven test enumeration; the planning brief's shared-inventory decision already commits to exporting the inventory, so the marginal surface cost of the pure classifier is one export. Not recommended, recorded as the fallback if synthesis prefers the minimal export surface.

# Checklist

- [ ] A1 `shared.ts`: discriminated `LensMockupViolation` union; existing reasons verbatim under `kind: 'file'`.
- [ ] A2 `shared.ts`: `LENS_MOCKUP_URL_ATTRIBUTES` readonly export (scalar/candidateList/whitespaceList).
- [ ] A3 `shared.ts`: `tokenizeSrcsetCandidates` per the HTML Standard splitting loop; no `split(',')`.
- [ ] A4 `shared.ts`: `classifyMockupHtmlReferences` — decoded attributes, lowercased names, scalar/ping/candidate modes, single-slash rule, `<base>` element clause.
- [ ] A5 `shared.ts`: async `validateMockupFiles`; sequential eligible-file reads (`.html`, no file-shape violation); complete violation collection.
- [ ] A6 `shared.ts`: `LensMockupSubpathSafetyError` with exact `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE:` first-line token and (path, tag, attribute, reference)-sorted diagnostics retaining file-shape violations.
- [ ] B1 `upload.ts`: await the validator; specific error when any subpath violation, existing generic error otherwise; zero behavioral change elsewhere.
- [ ] C1 `connector-halt-codes.ts`: eleventh code after `MOCKUP_CONTENT_NOT_SERVED`.
- [ ] C2 `publish.md` Step 3: precondition, gallery-generator citation, exact-prefix halt mapping, negative mapping stays `LENS_RUNNER_COMMAND_FAILED`; Step 5 untouched.
- [ ] C3 `SKILL.md` halt row + invariants line; `README.md` contract section; `reference-index.md` two rows.
- [ ] D1 `lens.test.ts`: classifier matrix (inventory-enumerated), tokenizer cases, `<base>` cases, allow cases, command-level typed-error + zero-network + generic-path-preserved cases, await-ized existing tests.
- [ ] D2 `verify-connector-fixtures.ts`: halt-mapping gate pair; gallery broadened to every extracted `href`/`src` starting `./`; existing assertions preserved.
- [ ] D3 Verification: `bun test integrations/tests/lens.test.ts`, `bun run test:lens-connector`, `bun run integrations:verify`, `bun run framework:verify`, `bun run hooks:typecheck`.
- [ ] D4 Preservation: empty-folder refusal, mirror ordering, prune suppression, remote-set equality, review-link identity, two-tier liveness — existing tests green and unmodified in behavior.

## Rebuttal Addendum

Codex's independent position and mine agree on the entire load-bearing skeleton: discriminated union in place with verbatim reason strings, one exported readonly inventory, sequential eligible-file reads bounded to one HTML file in memory, `node-html-parser` decoded attributes, a positional srcset URL extractor, the single-slash rule plus the `<base href>` element clause, the typed error thrown only when a subpath violation exists, validation completing before the remote-before GET, the eleventh halt code landing with SKILL.md prose in one patch, and the same verification commands. The differences are five refinements I concede and two placements I hold.

**Conceded to Codex.**

1. *Gallery fixture through the real validator.* Codex writes the generated gallery to the fixture runner's temp directory and awaits the actual `validateMockupFiles`, where I proposed asserting a skill-local `./`-prefix property on extracted attributes. Codex's shape is better on three counts: it satisfies the planning checklist's literal instruction to assert the gallery "passes the classifier"; it avoids duplicating attribute-extraction logic inside the fixture script (a DRY defect in my version); and my import-locality objection was convention inference, not a stated contract — `integrations/docs/integration-contract.md` constrains registry-to-module imports only and says nothing prohibiting a skill script importing an integration module (`integrations/docs/integration-contract.md`). Residual for synthesis: this is the first `.claude/skills` → `integrations/` import; if synthesis judges that direction undesirable, the fallback is exporting the pure classifier (which I propose anyway) and importing only that.
2. *JSON-escaped diagnostics.* Escaping dynamic path/tag/attribute/reference fields in the error message closes a real forgery hole my format left open: a crafted filename or reference containing a newline could inject fake diagnostic lines into what is now protocol-adjacent text. Accept.
3. *Explicit ASCII-whitespace helper.* JavaScript `trim()` strips Unicode whitespace (` `, ` `) that HTML attribute-value processing does not; an explicit `\t \n \f \r space` helper matches the contract's stated ASCII bound exactly. My "trim ASCII whitespace" wording assumed this; Codex makes it executable. Accept.
4. *Exported code-token constant.* One exported `MOCKUP_ARTIFACT_NOT_SUBPATH_SAFE` string constant consumed by the error formatter and asserted by both test layers beats my implicit literal-in-the-message approach. Accept.
5. *Unified deterministic sort, no dedup.* Codex's single aggregate sort (path, then kind, then remaining fields) with repeated occurrences preserved is simpler than my two-section message layout and keeps per-file violations adjacent in diagnostics; the formatter renders the sorted array as-is. Accept, and adopt Codex's explicit no-deduplication rule — repeated identical references are separate occurrences.

**Held: error class placement in `shared.ts`, not `upload.ts`.** Codex defines `LensMockupSubpathSafetyError` in `upload.ts` "next to the policy." The host codebase already answers this: the lens integration's one existing error class, `LensHttpError`, lives in `shared.ts` beside the request helpers and types it serializes, and `upload.ts` today defines no types or classes — it is a thin command that imports everything from `shared.ts` (`integrations/lens/shared.ts`, `integrations/lens/commands/upload.ts`). The error's message formatter needs the violation union, the sort, and the escaping helper — all `shared.ts` residents under both positions — so placing the class in `upload.ts` forces either exporting formatting internals across the module boundary or splitting the format from its type. The *decision* of when to throw stays in `upload.ts` (that part of Codex's argument is right and is my step 7); the *class and its message contract* belong beside the union in `shared.ts`, matching `LensHttpError` precedent.

**Held: export the pure classifier.** Codex drives the entire rejection/allow matrix through the async validator with real temp files and rejects test seams. An exported `classifyMockupHtmlReferences(filePath, html)` is not a "second exported validator" — it is a pure component that only `validateMockupFiles` composes into the gate; upload's callable surface stays singular. The host convention supports it: `shared.ts` already exports its pure pieces (`validateMockupFiles`, `diffMockupSets`, `splitUploadBatches`) and `lens.test.ts` tests them directly as functions, with temp-dir setup reserved for command-level tests (`integrations/lens/shared.ts`, `integrations/tests/lens.test.ts`). A ~25-case HTML matrix as string-in/violations-out table tests is materially cheaper to write, read, and extend than 25 temp-dir fixtures, and it removes any temptation toward the injection seam Codex rightly rejects. Codex's own inventory-sharing rationale — one definition consumed by scanner and tests — argues for the same treatment of the scanner itself. If Codex's cross-tree gallery fixture is adopted (point 1 above), the exported classifier also offers the narrower import if synthesis wants one.

Both held points are placement-level; neither changes behavior, the protocol token, the classifier rules, or the transport sequence, so neither threatens the operator locks.

## Addendum Log

- 2026-07-13: Scaffold created at issue import.
- 2026-07-13: Independent implementation position written against the approved planning synthesis; grounded on live `shared.ts`, `upload.ts`, `connector-halt-codes.ts`, `lens.test.ts`, `verify-connector-fixtures.ts`, `publish.md`, and the installed `node-html-parser` typings.
- 2026-07-13: Rebuttal addendum against Codex's independent implementation position — five concessions (gallery fixture via real validator, escaped diagnostics, ASCII-whitespace helper, exported token constant, unified sort without dedup), two holds (error class in `shared.ts` per `LensHttpError` precedent; exported pure classifier per `shared.ts` exported-helper convention).
