# Position

The approved planning decision is executable without a new subsystem. The smallest safe change is to strengthen the existing `dom-utils.ts` serialization boundary, route each HTML document rewrite through it, replace the pipeline's incomplete aggregate shape comparison, and extend the existing verifier and fixture conventions. The current code already centralizes parse/serialize helpers, typed halt data, quarantine, verifier predicates, and fixture construction, so implementation should reshape those primitives rather than introduce a policy registry, persisted baseline, alternate failure path, or parallel test layout. (`.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts`; `.claude/skills/dev-anonymize-dom/libraries/halt.ts`; `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`; `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts`)

Implement this in dependency order: shared structural primitives first, pass wiring second, pipeline/verifier integration third, and focused regressions last. Keep HTML-document guarding separate from SVG rewriting: class hashing and inner-reference re-salting currently send both `.html` and `.svg` through the same parse/serialize helpers, but the locked head/body contract applies only to HTML pages. (`.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`; `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`)

# Recommended Direction

1. **Build narrow shared primitives in `dom-utils.ts`.**
   - Add a typed structural-byte signature and a single-pass scanner that counts opening/closing `html`, `head`, `body`, `header`, `main`, and `footer` tags while skipping comments plus raw-text/RCDATA contents. Expose one validity result so both the checked serializer and standalone verifier use identical token semantics.
   - Add a parentage-preserving element-tree representation. Preserve child order by default; for the permutation policy, normalize order only below the exact nodes selected by `permute-non-semantic-dom`.
   - Add one discriminated `HtmlMutationPolicy` union and one `serializeHtmlChecked` entry point. It should parse the original source for the expected tree, compare the mutated tree under the selected policy, serialize once, compare input/output structural signatures, and throw `AnonymizerHaltError` with `failedPass`, relative page path, and a concise delta under one structural-integrity error code. The current `serializeHtml` wrapper is the common unguarded boundary, and the halt type already carries exactly those fields. (`.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts`; `.claude/skills/dev-anonymize-dom/libraries/halt.ts`)
   - Model strip's exception explicitly at the call site: comments may disappear without affecting the element tree, and only generator `<meta>` nodes matching the existing fingerprint data may be omitted from the expected tree. Do not encode fingerprint patterns globally in `dom-utils.ts`; pass the narrow allowed-removal predicate/data in the strip policy. (`.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts`; `.claude/skills/dev-anonymize-dom/data/generator-fingerprint-patterns.json`)

2. **Wire the four HTML rewriters without widening scope.**
   - `strip-generator-fingerprints.ts`: pass source, mutated document, dist-relative file path, pass name, and strip policy to the checked serializer.
   - `hash-css-classes.ts` and `re-salt-inner-content-hashes.ts`: split HTML-document serialization from SVG serialization; HTML uses the tree-identical checked policy, while existing SVG behavior remains outside the head/body contract.
   - `permute-non-semantic-dom.ts`: retain the selected parent nodes/identities during the existing walk and provide that exact scope to the permutation policy, so legal sibling shuffles pass but deletion or reparenting fails. The live pass only shuffles `childNodes` for `data-permutable="true"`, `service-grid`, and `testimonial-deck` parents. (`.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts`)
   - Leave `hash-asset-filenames.ts` alone because it does not serialize HTML; guard only actual HTML mutation boundaries.

3. **Replace the incomplete pipeline gate and add the semantic stylesheet baseline.**
   - Add one helper that parses every HTML page and returns a sorted dist-relative page-to-active-stylesheet-count map. An active stylesheet is a parsed `<link>` whose `rel` token list contains `stylesheet`; do not count raw `<link` text.
   - Capture before `stripGeneratorFingerprints`, compare after `permuteNonSemanticDom`, and halt before standalone verification if either the page-key set or a page's count changes. Compare counts, not href strings, because asset rename and re-salting legitimately rewrite hrefs. (`.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`; `.claude/skills/dev-anonymize-dom/scripts/hash-asset-filenames.ts`; `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`)
   - Remove `shapePreRewrite`/`shapeBeforePermutation` and its `VERIFY_FAILED` compare only after all four checked serializer call sites are wired. Preserve the final `shapeAfter` calculation and `dom_shape_hash` summary field. The current aggregate window starts after strip, ends before permutation, and therefore cannot guard either boundary pass. (`.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`)

4. **Extend the verifier in place.**
   - Read each HTML file's untouched bytes once. Run the shared structural scanner before parsing, then parse for direct `html > head` and `html > body` ownership and to reject structural page containers placed under `head`.
   - Resolve stylesheet links semantically. Strip query/fragment, exclude external and protocol-relative URLs from satisfying the check, resolve root-relative paths from `distPath` and page-relative paths from the page directory, enforce containment beneath `distPath`, and require an existing file. A page passes only when at least one active local stylesheet resolves.
   - Add `html_structure_intact` and `stylesheets_resolvable` after the existing residual-content predicates and before schema predicates. Preserve the boolean report shape and fail through `haltPipelineFailed`, with the first page/reason included in the failure text rather than adding a second report schema. The current verifier is one predicate object followed by the first-failure halt, so this is the existing extension point. (`.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts`)

5. **Prove guard, verifier, and pipeline behavior separately.**
   - Extend the existing fixture builder or add sibling fixture builders under `test/_fixtures/`; do not create another fixture root. (`.claude/skills/dev-anonymize-dom/test/_fixtures/README.md`; `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts`)
   - Extend `post-anonymization-validation.test.ts` for the observed corrupt byte pattern, missing/unresolvable stylesheet cases, and both named check keys.
   - Add a focused checked-serializer test that deletes and reparents elements and asserts the structural code, producing `failedPass`, and page path.
   - Add a full `runPipeline` failure test asserting rejection, dist quarantine, `anonymizer-failure.json`, and absence of success artifacts; preserve one healthy full-pipeline fixture.
   - Keep the malformed-comment case explicitly labeled as a hypothesis probe. It must test scanner behavior, not claim to reproduce the incident.

# Risks

- **Policy false positives:** comparing the flat existing `collectDomShape` output would reject legal permutation, while a tag multiset would miss reparenting. Use a tree representation with policy-scoped order normalization, not either shortcut. (`.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts`; `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts`)
- **SVG regression:** applying the HTML head/body signature to `.svg` would break two existing mixed-markup rewrite paths. Branch by file type at those call sites and leave SVG semantics unchanged. (`.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`; `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`)
- **Scanner false positives:** regex-only counting can see fake tags in comments, scripts, styles, titles, or textareas. Use one bounded stateful scanner shared by guard and verifier.
- **Stylesheet path escape:** resolving untrusted hrefs without a containment check could inspect outside `distPath`. Normalize and containment-check before filesystem access.
- **Failure attribution drift:** routing guard failures through `haltPipelineFailed` would report `validation`, losing the producing pass. The checked serializer must throw `AnonymizerHaltError` directly; only final verifier failures should remain `validation`. (`.claude/skills/dev-anonymize-dom/libraries/halt.ts`; `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`)
- **Premature gate removal:** deleting the aggregate shape check before all HTML call sites use the checked serializer creates a temporary enforcement gap. Make removal the final pipeline-wiring step.
- **Determinism/idempotency regression:** serialization and new checks must not mutate report inputs or add persisted baseline data. The skill contract requires deterministic output, clean second-run behavior, drift detection, and distinct failure artifacts. (`.claude/skills/dev-anonymize-dom/SKILL.md`)

# Simpler Alternative

Only adding the two verifier predicates would stop bad output from reporting success and is the smallest patch, but it would not satisfy the approved requirement for producing-pass attribution or prevent a bad pass from continuing through later mutations. Conversely, only adding the checked serializer would not independently catch corrupt bytes that arrive outside a guarded pass or stylesheet resolution failures. The recommended two-layer design is therefore the minimum complete implementation: one shared guard at mutation time plus one final verifier using the same structural scanner.

# Checklist

- [ ] Add shared structural scanner, canonical tree shape, policy union, and checked serializer in `libraries/dom-utils.ts`.
- [ ] Add one structural halt code using the existing `AnonymizerHaltError` fields.
- [ ] Route strip, class hash, re-salt, and permutation HTML serialization through the checked boundary.
- [ ] Preserve SVG rewriting outside HTML-document structural rules.
- [ ] Add parser-backed stylesheet baseline capture/compare in `run-pipeline.ts`.
- [ ] Remove only the superseded aggregate shape comparison; retain final `dom_shape_hash`.
- [ ] Add both verifier predicates and path-safe local stylesheet resolution.
- [ ] Add corrupt, deletion/reparenting, hypothesis-probe, and healthy fixtures under `_fixtures`.
- [ ] Assert typed pass attribution, verifier failure, quarantine/failure artifact, and healthy success.
- [ ] Run `bun test ./.claude/skills/dev-anonymize-dom/test`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Confirm determinism, `ALREADY_ANONYMIZED`, `DIST_DRIFT_DETECTED`, permutation safety, and failure-artifact separation remain green.

## Rebuttal Addendum

Claude's execution seams are mostly stronger than my initial wording, and three should be adopted directly. First, permutation scope must be represented by one shared target predicate rather than mutated-tree node references: the comparator reparses the source, so references cannot identify corresponding nodes across the two trees. Second, a `haltStructuralIntegrity` helper that accepts the producing pass fits the existing helper-per-error-code convention while preserving pass attribution. Third, extending `haltPipelineFailed` with structured page/reason context is cleaner than embedding diagnostic detail into the reason string. (`.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts`; `.claude/skills/dev-anonymize-dom/libraries/halt.ts`)

One material correction is required: standalone SVG must not be routed through the HTML checked serializer in this issue. A live probe of the current `parseHtml`/`serializeHtml` boundary turns `<svg ...></svg>` into `<html><head></head><body><svg ...></svg></body></html>`. Therefore Claude's proposed relative signature comparison would see zero input `html`/`head`/`body` tokens and one output set and halt every standalone SVG rewrite; allowing that change would require a fourth SVG-specific policy outside the planning decision's three HTML policies. The implementation should instead branch at the class-hash and re-salt dispatch points: `.html` uses `serializeHtmlChecked`, while `.svg` retains the existing rewrite path and behavior. The verifier's absolute structural checks likewise remain `.html`-only. (`.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts`; `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`; `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`)

That also means the four integrations are not literal drop-in replacements with their present signatures. `rewriteHtmlClasses` receives no page path, and `rewriteHtmlRefs` is reached for both HTML and SVG from `rewriteTextRefs`, including text assets processed during dependency finalization. Those helpers need the smallest path-aware split necessary to provide the checked HTML call with `pagePath` while leaving CSS, JS, and SVG dispatch unchanged; no wider pass restructuring is needed. (`.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts`; `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts`)

The stylesheet baseline must also enforce the approved equality contract, not only reject missing pages or reduced counts. The pre-strip and post-permutation maps must have identical page-key sets and identical per-page counts in both directions. None of the intervening passes is allowed to add an active stylesheet link, so an increase is structural drift just as a decrease is loss. (`.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts`)

With those corrections, there is no architectural disagreement. The synthesized implementation should use Claude's shared permutation predicate and halt-context refinements, retain the planning decision's HTML-only checked boundary, compare stylesheet maps for exact equality, and keep the same dependency order and regression suite proposed by both positions.

## Addendum Log

- Scaffold created at seed import.
- Independent implementation position written after operator approval advanced the issue to `I-draft`; the implementation brief remains for dual-consult synthesis.
- Rebuttal round 1 adopted Claude's predicate and halt-context refinements while correcting SVG guard scope, path-aware call-site wiring, and exact stylesheet-map equality against live code.
