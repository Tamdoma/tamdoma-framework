# Slot B territory map

## Basis and result

All six reported mechanisms remain on main at `867f672f99e92e22e2489c2060563b73a6aecaf0` (2026-10-28). #458 is conditional: the analytics sink enters the census when `src/data/_approved` is absent. An existing `_approved` directory changes the census root and avoids this particular failure.

Evidence date: 2026-10-28. Source and measurements used the revision above. No consumer checkout or live website was inspected. Consumer observations and release IDs remain intake evidence, not independently verified runtime facts.

Evidence tiers used here:

- **T1:** real checker CLI invoked with synthetic inputs in an archived HEAD scratch copy.
- **T2:** real exported checker functions invoked with synthetic inputs in that copy.
- **T3:** current source, writer instructions, contracts, and test wiring.
- **T4:** supplied consumer report in `INTAKE.md`.

Only this map was written in the repository. Other slots' files were not read. Scratch measurements did not edit the working source. The installed standing design was read at `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`.

## Findings

### F1: #448, prose classified as a URL scheme

**Confirmed, T1 + T2 + T3.** `candidate-binding.js:163` still uses `/^[a-z][a-z0-9+.-]*:/i`. `looksLikeRef` at 498 sends a literal heading through target validation, and `refValueResolves` at 445 rejects it as an unsupported scheme. The extraction CLI imports this checker at `check-extracted-entries.js:69`, despite its own whitespace-sensitive scheme regex at 87.

The copied `pass-full` extraction fixture, with writer and extracted intro heading both changed to `Dvojnica: muhara`, exits 1 with exactly:

```text
plumbing intro unresolved-ref heading=Dvojnica: muhara dev-extract-batch
```

A direct binding invocation also rejects `Essential: $9/mo`. Ordinary heading text and a valid HTTPS URL pass. `javascript:alert(1)` remains rejected.

**Mechanism reaching consumers:** two definitions of the same classification rule disagree inside one invocation. Fixing the extraction-local regex did not repair its imported checker. Existing supported/unsafe destination tests do not exercise colon-space prose through both layers.

### F2: #449, link-only paragraphs remain uncovered

**Confirmed, T1 + T2 + T3.** `synthesize` in `check-extracted-entries.js:317` can certify each link through label and href values, but direct and joint paragraph matching still require the whole paragraph's normalized text. An array containing label, href, label, href does not contain `Alpha · Beta`. `auditCoverage` at 519 has a composite coverage rule for table rows, but none for this representation.

In a copied `pass-full` fixture, the intro paragraph was replaced with `[Alpha](/contact/) · [Beta](/services/plumbing/)`, data with two corresponding link records, Props with `links: Link[]`, and shown props with `heading, links`. The real CLI exits 1 with exactly:

```text
plumbing intro unbound-unit intro#paragraph-1 dev-extract-batch
```

The inventory adds a paragraph and two link units. Important correction to the intake hypothesis: `deriveRelations` initially assigns each link's paragraph container, but `assignContainers` at `candidate-binding.js:377` overwrites that with the current heading. After inventory construction, both links and their paragraph have the heading as container. A fix cannot simply query paragraph children by the existing `container` field.

**Mechanism reaching consumers:** the census treats a presentation container as additional missing copy after its structured contents certify. Existing fixtures cover a single CTA link and lost targets, but not separated multi-link paragraphs stored as records. A diagnostic paragraph `Read [Alpha](/contact/) before [Beta](/services/plumbing/).` with only those link records also fails today, correctly, because its prose is missing. Preserve that distinction.

### F3: #452, valid inline HTML rejected as nested paragraphs

**Confirmed, T2 + T3.** `checkNestedParagraphSetHtml` at `rendering-checks.js:8` uses `md(?:Inline)?`, treating block and inline helper outputs alike. A real checker function invocation rejects both `<p set:html={mdInline(body)} />` and the genuinely invalid block-helper form. The equivalent inline Fragment child passes.

The named `Content Rendering Pattern` section in `content-rendering-helpers.md` implements `mdInline` through `marked.parseInline`, says it has no wrapping paragraph, and permits it inside an existing paragraph. `component-build.md`, Steps 2 and 4, also makes helper choice depend on block versus inline context. Hard rule 1 in the helper instructions nevertheless says every Markdown value must use `md()`, so that sentence also needs reconciliation within this fix.

**Mechanism reaching consumers:** writer instructions and the blocking checker disagree. Worse, `runMarkdownFieldSelfTest` in `verify-astro-architecture.js` explicitly expects `fail-nested-mdinline` to fail. The positive markdown-field fixture itself contains the same valid `<p set:html={mdInline(statement)} />`, but the positive path checks markdown-field rendering only. Separate checks give contradictory results while the suite passes.

### F4: #453, prose parity depends on file and attribute spelling

**Confirmed, T2 + T3, including contributing defects.** `checkContentAreaClasses` stores map classes under `entry.astroComponent` at `rendering-checks.js:175` and looks them up using only `path.basename(file)` at 188.

For a real `src/components/layout/Sample.astro` containing correct literal `class="prose"`, invocation results are:

| Map declaration | Result |
|---|---|
| `Sample.astro` | pass |
| `layout/Sample.astro` | false failure, missing contentAreaClasses |
| `src/components/layout/Sample.astro` | false failure, missing contentAreaClasses |

With a basename declaration isolating the other mechanisms, inline class `[&>p]:mb-4` falsely fails because `>` breaks tag scanning. `class:list={[proseClasses]}` with a frontmatter constant `"prose prose-lg"` falsely fails. Ordinary `class={proseClasses}` passes. An unrelated frontmatter variable with a plain container correctly fails.

Two traps matter:

- The nearby `findComponentMapEntryForFile` at 289 supports component-relative paths and bare filenames. Its `normalizeComponentPath` only normalizes slashes and leading `./`. It does **not** strip `src/components/`. Reusing it unchanged does not solve the reported project-relative form.
- A test using only map value `"prose"` can pass accidentally because `tagContent.includes(mapProseClasses)` matches the identifier `proseClasses`. Multi-token class values expose the actual `class:list` failure.

**Mechanism reaching consumers:** lookup identities differ, and the style sensor recognizes selected source spellings rather than the bound classes. No direct `checkContentAreaClasses` regression was found in the targeted test surfaces. The existing markdown-field tests exercise a different check.

### F5: #455, source-text proxy mistaken for the future object value

**Confirmed, T2 + T3, with T1 evidence for the existing downstream enforcement.** `resolvePropValue` at `binding-resolution/index.js:80` produces non-link unit strings, returning an array only for array Props and otherwise joining them. An object prop therefore receives a synthetic string. `propsMisfit` at `candidate-binding.js:508` correctly rejects a string as an object, but the value being checked is the wrong representation.

A direct binding `{season: {ref: 'season'}}` against a nonempty source and object-shaped `season` produces exactly `props-misfit season`. A literal object can pass its outer type check, but does not claim the writer source and still produces uncovered copy. Dotted `season.label` and `season.body` bindings fail prop membership and leave the shown root prop blank.

The `Candidate Binding` section of `design-create-compositions/kit/contracts.md` requires keys to name real component props. It permits refs, ref lists, and approved literals. It does not define dotted field bindings or recursively resolved object bindings. The section-shape contract describes extraction projections, not an executable generic object constructor for source refs.

There is already a suitable enforcement boundary: `check-extracted-entries.js:932` discards shape findings from synthesized refs, then its literal pass at 940 validates actual extracted values. Using the same copied fixture and `season: Fact` Props, a real object carrying the writer body exits 0. Supplying that body as a string exits 1 with exactly `props-misfit season`.

**Mechanism reaching consumers:** composition checks apply value-type rules to provenance information before projection exists. The later gate already distinguishes those representations. Existing primitive and array misfit tests do not cover object refs.

### F6: #458, analytics configuration enters the page census

**Confirmed, T2 + T3, with narrower applicability than “every analytics site.”** `extractDataFiles` at `data-extractor.ts:56` scans `_approved` when present, otherwise all of `src/data`. It skips shared projections, underscore-prefixed files, TS files, and non-JSON files. The analytics JSON has no exclusion. `route-pairing.ts:20` then requires every extracted file to appear in `.page-map.json`.

With `src/data/analytics.public.json` containing a public GA4 ID, no `_approved` directory, and a valid empty page map, the real extractor returns that file and the real pairer throws `RenderCoverageHalt` with `PAIRING_UNMATCHED_FILE`. Adding `_approved` makes the extractor ignore the root sink by selecting that other root.

The producer fixes the committed path at `arch-create-analytics-config/kit/config-schema.yaml:44`. `analytics-config-contracts.test.ts:427` confirms it. The producer contract passes while render coverage rejects its output.

**Mechanism reaching consumers:** the page census assumes every eligible JSON file is page content. The analytics contract and the rendering contract have isolated tests, with no case joining their boundaries.

## Decisions and consequences

| Decision | Material options and pick | Risk and what removes it |
|---|---|---|
| **D1, #448** | O1: patch the second regex independently. O2: use one whitespace-sensitive scheme predicate through the existing shared checker import. **Pick O2**, in an existing module, without another library or registry. | **R1:** relaxing prose classification could weaken actual target checks. Keep href/media fields unconditionally validated and retain unsafe/unsupported URL negatives. Probe both the composition and extraction paths. Colon-without-space ambiguity is outside this report. |
| **D2, #449** | O3: preserve parent text alongside link records. O4: recognize link-only paragraph coverage from its certified link pairs. **Pick O4**, using the paragraph's actual markdown and existing certification facts. | **R2:** “all links covered” can hide deleted surrounding prose, and heading containment cannot identify paragraph children. Derive the paragraph's own link pairs from its text, require no unaccounted prose, and retain order/multiplicity rather than accepting an arbitrary set of links. Agree which presentation separators are immaterial. Do not globally discard punctuation or all paragraph units. |
| **D3, #452** | O5: rewrite valid components to satisfy the current check. O6: restrict nesting rejection to block `md()` and align its existing instructions and fixtures. **Pick O6.** | **R3:** deleting the entire nesting check loses a real invalid-HTML check. Keep the block-helper negative, make the inline form positive, and remove the obsolete opposite expectation with its reason. |
| **D4, #453** | O7: require imported constants and one class syntax everywhere. O8: match component identity and inspect actual class attributes for the already used literal/constant/template/`class:list` forms. **Pick O8.** Reuse and extend the existing lookup helper for the declared roots. | **R4:** basename flattening selects the wrong nested component, angle scanning truncates quoted classes, and arbitrary text search certifies unrelated identifiers. Match full normalized paths, retain bare-name compatibility only for bare declarations, scan attribute boundaries with quote/expression awareness, and require tokens to come from a bound class value. Do not add a generic JavaScript evaluator or a new parser dependency for these cases. |
| **D5, #455** | O9: add nested binding syntax and a generic object projector. O10: treat refs as provenance at composition, checking concrete value shape when extraction exists. **Pick O10.** Keep known-prop membership, ref resolution, claims, relationships, and shown-copy checks. Apply shape checks to concrete literals, not synthesized ref text. | **R5:** a blanket removal of `props-misfit` permits invalid literals and invented prop names. Keep those checks. Preserve the existing extraction value pass, and prove valid object extraction passes while a string for that object fails. No new projection grammar is needed. D5 changes the meaning of reference shape checking and should be explicitly settled by A before handoff. |
| **D6, #458** | O11: census only page-map-listed files. O12: exclude the exact framework-owned analytics sink before content extraction. **Pick O12.** Keep the pairer's unmatched-file failure. | **R6:** page-map-only discovery hides accidentally unmapped page data. A basename-wide analytics exclusion could also hide a real nested page-data file. Exclude only the contract's project-relative sink path. Keep the path copy justified by the producer contract and use a functional agreement case that reads that contract. Do not add a general ignore-list configuration or move the sink. |

## System view

**S1, target and inputs.** The target is “approved content reaches the right rendered component with valid links and markup.” The inputs are writer copy, composition provenance, component Props, class decisions, and producer-owned configuration files.

**S2, faulty sensors.** These gates substitute syntax for that target: colon prefixes for links, paragraph text for structured link contents, helper-name matching for emitted HTML shape, basename/class spelling for styling, flattened source text for projected object values, and JSON extension for page ownership. Each sensor can report a defect even when its input satisfies the writer's intended contract.

**S3, feedback loop.** Nonzero findings block finalize or page assembly. Re-running the writer cannot change a deterministic classifier fault. Consumers then rewrite equivalent markup, duplicate classes, accept residue, or patch installed framework copies. Those outputs cost more without improving content. The release reports show the operational effect, while this map's local runs establish the current mechanisms.

**S4, prevention within scope.** Put the scheme rule in one existing shared implementation. Align the inline rendering rule and remove its false fixture. For composition refs, stop asserting a projected type before projection exists. Join the analytics producer contract to the render census in one functional case. Add missing structured-link and prose-parity cases to existing suites. These changes repair the sensors and their tests without a new policy registry, orchestration layer, or model-based judge.

## Proposed leaf split

All six outcomes are independently checkable and have no product dependency edges. A should settle D1–D6 before emitting contracts. Shared-file overlap affects merge coordination, not dependency order.

| Leaf | Outcome and owned scope | Cheapest sufficient proof |
|---|---|---|
| **L1, prose scheme classification (#448)** | One scheme classifier used by candidate binding and extraction. Candidate module and extraction import/use, with their regression cases. | Fail-first colon-space prose through the real extraction CLI and composition checker. Preserve valid HTTPS/tel/mail targets and unsafe or unsupported actual-target failures. |
| **L2, structured link paragraph coverage (#449)** | Link-only paragraph coverage in extraction, without hiding missing surrounding prose. Avoid changing inventory containment globally unless the implementation demonstrates it is required. | Existing extraction fixture runner: separated multi-link records pass. Dropped label or href, changed target, missing prose, and lost/reordered links still fail under the agreed order/separator semantics. |
| **L3, inline helper rule parity (#452)** | Block-only nesting failure, correct inline acceptance, corrected existing self-test and directly conflicting helper wording. | Existing architecture self-test checks valid direct inline, equivalent Fragment, and invalid block-helper paragraph. Test the same positive fixture through the relevant checks so contradictory results cannot recur. |
| **L4, prose class parity (#453)** | Component identity and bound class recognition for the reported source forms. Rendering checker, existing lookup helper, focused architecture regressions. | Real exported checker over fixture projects: basename, component-relative and project-relative declarations, quoted `>` selectors, `class:list` constants and ordinary class bindings pass. Wrong/missing bound classes and same-basename nested components remain distinguishable. Exercise existing markdown-field cases because the helper is shared with Check 13. |
| **L5, object ref semantics (#455)** | Composition ref provenance is not rejected as a materialized object, while concrete values remain checked. Checker condition and binding-contract clarification only where needed. | Existing composition tests: valid object ref passes, missing/undeclared refs and unknown prop names fail, invalid literals fail. Existing extraction CLI: real object passes and string-for-object fails. Keep current claim/relationship negatives. |
| **L6, analytics census boundary (#458)** | Exact analytics public-ID sink excluded and reported as skipped, while unknown page-data files still require routes. Extractor and contract-bound regression. | Real extractor + pairer, or existing render-coverage fixture runner, without `_approved`: legitimate page and producer-declared sink pass. An unrelated unmapped JSON file still produces `PAIRING_UNMATCHED_FILE`. |

No prerequisite test-machinery leaf is needed. Existing Bun tests, fixture runners, and temporary directories are sufficient. Browser runs, fresh model calls, new recordings, and consumer-wide rebuilds do not prove these local deterministic rules more cheaply.

## Verification and limits

All baseline commands ran against an archived copy of HEAD, using the installed project dependencies:

- **V1:** `bun run test:check-extracted-entries`, passed, including all existing extraction cases.
- **V2:** `bun run test:sb-arch-markdown-fields`, passed, including the incorrect inline-helper negative expectation.
- **V3:** `bun run validators:verify-render-coverage-fixtures`, passed, 12 fixtures.
- **V4:** `bun test ./.claude/hooks/tests/composition-spine.test.ts ./.claude/hooks/tests/analytics-config-contracts.test.ts`, passed, 100 tests.

These are baseline and reproduction results, not implementation completion claims. The full framework verification was not run for this read-only map.

The tests are reachable from the existing full gate: extraction and render fixtures through `framework:verify:rest-b`, architecture markdown tests through `test:sb-arch-selftests` in `rest-c`, and both hook test files through `hooks:selftest`. Each leaf should put its regression in those existing paths, demonstrate failure before the fix and success after it, then run its affected suite. The full `framework:verify` remains the merge gate.
