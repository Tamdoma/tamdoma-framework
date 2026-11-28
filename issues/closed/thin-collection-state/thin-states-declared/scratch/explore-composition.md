# Explore: composition gates lane — thin-states-declared

Repo: /home/ivan/.akrogon/worktrees/framework/thin-states-declared (HEAD bc8ea67550, branch thin-states-declared).
All paths below are repo-relative. Line numbers verified on this worktree 2026-11-25.
Confirmed: the literal word "thin" appears in none of the eight inspected files.

---

## 1. design-create-compositions/scripts/lib/candidate-binding.js (1086 lines)

### checkBinding — exact signature and inputs

Line 541: `function checkBinding(binding, inventory, componentProps, page, producer)` — the fifth argument is a producer string OR an options object (lines 542-545):

```js
function checkBinding(binding, inventory, componentProps, page, producer) {
  const options = producer && typeof producer === 'object' && !Array.isArray(producer)
    ? producer
    : { producer };
```

Inputs (header doc, lines 29-72):
- `componentProps`: `{ <prop>: { required?, shape?: 'scalar'|'array'|'object'|null, tsType?, itemFields? } }` — Props shapes parsed from the .astro file by the shared component loader, NOT the section-shape vocabulary.
- options keys today: `producer`, `siblings`, `authority` (`consumerId`, `component`, `sources`), `assetRoot`/`assetExists`, `fragments`, `businessContact`, plus `orderedStepUnits` (used line 741, passed by check-extracted-entries.js only).
- NO role spec, NO component map entry, NO `thin_form` anywhere. The only shapes the function sees are the .astro-derived `componentProps` shapes.

### How blank shown props are judged today

Blank-shown section, lines 843-858:

```js
  // --- blank-shown -----------------------------------------------------------
  const blankSeen = new Set();
  const shown = Array.isArray(binding.shown) ? binding.shown : [];
  if (knownProps.length > 0) {
    for (const prop of shown) {
      if (!Object.prototype.hasOwnProperty.call(props, prop)) {
        emitOnce(misfitSeen, 'props-misfit', prop);
      }
    }
  }
  for (const prop of shown) {
    if (outside.has(prop)) continue;
    if (!Object.prototype.hasOwnProperty.call(bindingProps, prop) || valueBlank(propValues[prop])) {
      emitOnce(blankSeen, 'blank-shown', prop);
    }
  }
```

Rules: a shown prop emits blank-shown when it is not in binding.props, or its resolved value is blank (`valueBlank`: null/undefined/empty-string/empty-array/empty-object — binding-resolution/index.js lines 77-83). Exemptions: `binding.outside` declared props (outside set built lines 601-611). CTA rule adds blank-shown for required action/submit props (lines 875-884) and for unbound/blank href and paired label props (lines 906-931). No distinction scalar vs collection; no coverage predicate. **blankShownCovered or equivalent logic does NOT exist in this file** — a blank shown prop is always a finding here (modulo outside). The coverage predicate only exists in the extraction lanes (section-contract.js, derive.ts, check-extracted-entries.js).

Other relevant ranges: `propsMisfit` helper lines 519-537 (shape judgment, literals only); binding-invalid lines 584-611; props-misfit block lines 824-841; unbound-unit sweep lines 1041-1072; module.exports line 1086.

---

## 2. design-create-compositions/scripts/check-candidate-bindings.js (738 lines)

### Component map loading — lines 405-413:

```js
  const componentMap = readJson(componentMapPath, 'component-map');
  // --component-root binds the root astroComponent resolves under (the
  // project's src/components, or src/offers/<slug>/components for an offer
  // build). The map's own folder is never a component root; a matched entry
  // with no bound root reports props-unavailable instead of guessing.
  const componentRoot = flags['--component-root'];
  const components = componentMap && typeof componentMap === 'object' && componentMap.components
    ? componentMap.components
    : (componentMap || {});
```

`component-map-json` is a REQUIRED positional (line 342-344 halt INVALID_INPUT without it). The full map object is in scope here — `components[id].thin_form` would be directly readable off the parsed entries.

### Per-section resolution — lines 539-557 (`normalizedSections`):

```js
  const normalizedSections = sections.map((section, index) => {
    const label = 'section order=' + (section.order !== undefined ? section.order : index + 1);
    const { normalized, consumer, authorityError } = authorityOf(section);
    const resolvedEntry = typeof section.component === 'string'
      ? sectionComponent(section.component, section, components) : null;
    const layoutMounted = resolvedEntry !== null && resolvedEntry.mount === 'layout';
    // A resolver finding names the resolved id; the loader reports that entry.
    const mapEntry = resolvedEntry && resolvedEntry.finding
      ? components[resolvedEntry.component] : resolvedEntry;
    const loadedEntry = componentPropsFor(section.component, mapEntry, componentRoot);
    const componentProps = loadedEntry.props || {};
    const unreadableComponent = loadedEntry.finding === 'unreadable' ? componentIdOf(mapEntry, components) : null;
    ...
    return { section, label, normalized, consumer, authorityError, layoutMounted, componentProps, unreadableComponent, authority };
  });
```

### checkBinding call site — lines 694-702:

```js
      const sectionFindings = checkBinding(binding, inventory, entry.componentProps, pageArg, {
        producer: PRODUCER,
        siblings,
        authority: entry.authority,
        assetRoot,
        fragments,
        businessContact,
      });
```

### Role info available here

`section.shape` and `section.content_atoms[].role` are present on composition sections (fixture recordings/stage-2/output/templates/service.json carries `"shape": "body-prose"` etc.) but the CLI never reads them for a role spec — the only content_atoms use is mount-anchors at line 614. `sectionContract`'s `declaredSectionRoles` logic (shape or content_atoms roles) is not imported here. **Role and thin_form must be threaded through two places: the normalizedSections build at lines 539-557 (map entry already in hand) and the checkBinding options object at lines 694-702.**

### needs-creation Props shapes — design claim VERIFIED

_shared/libraries/component-loader/index.js: `componentFileFor` returns null for any entry whose `status !== 'matched'` (lines 30-34), so `componentPropsFor` returns `{ props: null }` without reading any file; check-candidate-bindings.js line 550 `loadedEntry.props || {}` then yields `{}`. The spine test "real producer map: needs-creation entries read no file" (composition-spine.test.ts ~line 2521) proves every needs-creation entry (`astroComponent: ""`) passes with an empty Props map. Consequence: with empty Props, `checkBinding` cannot know which prop is a collection — shape info must come from the role spec, exactly as design correction 5 N1/N3 states.

---

## 3. dev-build-astro/scripts/lib/composition/section-contract.js (427 lines)

### loadSectionShapeContract — lines 95-133

Parses `<root>/.claude/skills/_shared/schemas/section-shape-contract.ts` with babel, walks the `SECTION_SHAPE_VOCABULARY` variable declarator. Extracts per entry exactly THREE fields (lines 109-124): `role` (key), `required_fields` (stringArrayValue), `fields` (stringArrayValue) and `field_roles` (stringRecordValue). **Design claim verified: `component_props` is NOT parsed** — it is not among the extracted objectProperty names (lines 113-117: 'role', 'required_fields', 'fields', 'field_roles' only). Returns `{ requiredFieldsByRole, fieldsByRole, fieldRolesByRole }` (line 133); loaded once at module scope line 140 (`loadSectionShapeContract(repoRoot)`) and throws if zero required_fields entries found (lines 129-131). `fieldRolesForEntry` (lines 74-93) throws when field_roles is absent/mismatched.

### shownFieldErrors — lines 304-319 (exact blank-prop judgment):

```js
function shownFieldErrors(section, entry, evidence) {
  const binding = section && section.binding;
  const shown = binding && Array.isArray(binding.shown) ? binding.shown : [];
  if (shown.length === 0) return [];
  const inventory = entryInventory(section, entry);
  const targeted = propTargetedProps(binding, inventory);
  const { values, units } = resolvePropValues(targeted, inventory, {});
  const outside = outsidePropsOf(binding);
  return shown
    .filter((field) => !outside.has(field)
      && !(Object.prototype.hasOwnProperty.call(targeted.props, field)
        && Array.isArray(entry[field]) && entry[field].length > 0)
      && (!Object.prototype.hasOwnProperty.call(values, field) || valueBlank(values[field]))
      && !blankShownCovered(field, { props: targeted.props, render: units, units: inventory, evidence }))
    .map((field) => ({ role: 'shown', field }));
}
```

Scalar vs collection today: the only collection-specific logic is the array exemption at lines 313-315 — a shown prop bound in binding.props whose entry already holds a non-empty array passes regardless of resolution (comment lines 287-302: "the same Array.isArray(entry[key]) presence rule check-extracted-entries' list-prop coverage applies (steps[], items[])"). Everything else — scalar or collection — falls through to `blankShownCovered` at line 317. resolvePropValues is called with an EMPTY componentProps map (`{}`, line 310), so array-vs-scalar joining never applies here either. **The role spec does not reach it**: the function receives only (section, entry, evidence); roles enter the module through `declaredSectionRoles` (lines 183-191) and are used by `requiredSectionFieldErrors` (lines 326-333) for role required_fields, but no role prop spec reaches shownFieldErrors. `evidence` is never passed by any caller in this lane — `validateRequiredSectionFields` (line 335-339) and `validatePropsOnlySectionFields` (lines 361-365) call `requiredSectionFieldErrors(section, entry)` with no third argument, so `blankShownCovered` always runs its render-claim form (evidence undefined → falsy → `renderClaimsCover()`).

### Module exports — lines 414-427. Note `loadSectionShapeContract` itself is NOT exported; only the derived maps (`FIELD_ROLES_BY_ROLE` exported; SECTION_REQUIRED_FIELDS_BY_ROLE/SECTION_FIELDS_BY_ROLE stay module-private).

---

## 4. dev-build-astro/scripts/verify-composition-coverage.js (1331 lines)

### CLI surface — lines 81-96:

`node verify-composition-coverage.js --project-path <path> --composition-maps-path <path> [--component-library-path <path>] [--no-strict]`. Strict default ON. Exit codes: 2 usage error (line 95), 1 violations (line 1324), 0 pass (line 1328). Emits .render-coverage-report.json into projectPath (lines 1249-1308).

### Component map loading — lines 253-259:

```js
  const componentMapResult = loadComponentMap([componentLibraryPath, projectPath]);
  if (componentMapResult.mapPath && componentMapResult.componentIds) {
    console.log(`--- Component Map ---`);
    console.log(`  Loaded _component-map.json from ${componentMapResult.mapPath}`);
    console.log(`  Known components: ${componentMapResult.componentIds.size}`);
  } else if (componentMapResult.error) {
    warnings.push(`_component-map.json at ${componentMapResult.mapPath} failed to parse: ${componentMapResult.error.message}`);
  }
```

lib/composition/component-map.js `loadComponentMap`: scans candidate paths for `_component-map.json`, parses it, returns `{ mapPath, componentIds, components, error }`. **Run without a component library: when no file exists at either candidate, it returns all-nulls and the run proceeds with NO warning** (silent skip) — `componentMapResult.componentIds` is null, passed to validateTemplateSectionAtoms (line 814) and validateImagePropWiring (lines 704, 961). The full `components` map object is available in scope as `componentMapResult.components` when found — thin_form readable there. This matches design correction 5 N3: "no component map declares no thin form" applies here.

### Where the role spec flows into the blank-prop check

The section object reaches the validators whole. Call sites of the blank-shown chain:
- CUSTOM entries: line 647 — `(auth.normalized.kind === 'props-only' ? validatePropsOnlySectionFields : validateRequiredSectionFields)({ scope, page, sectionId, section, entry, strict, violations, warnings })` then validateSectionContentPurity (line 656).
- TEMPLATE entries: line 936 — same pair with `expected.section`.

Neither passes any role spec, component map, or thin_form. The role is derivable inside section-contract.js via `declaredSectionRoles(section)` (content_atoms roles or section.shape). Threading points for thin-states-declared: the two validate* call sites at lines 647 and 936 (and props-only variants), or inside shownFieldErrors itself, plus componentMapResult.components reaching section-contract.js.

---

## 5. _shared/schemas/section-shape-contract.ts (498 lines)

### Verbatim type definitions — lines 1-28:

```ts
export type SectionFieldRole = 'copy' | 'link' | 'asset' | 'structure';

// Prop kinds (D2, closed set). A scalar prop carries the bare kind string; a
// collection prop carries a CollectionSpec whose item_fields name the member
// fields each item record holds. 'required' marks item fields that must be
// non-empty; 'nested' maps a member name to a nested collection spec
// (child-listing groups.items).
export type PropKind =
  | 'heading'
  | 'lead'
  | 'prose'
  | 'collection'
  | 'ordered-steps'
  | 'prose-units'
  | 'links'
  | 'quote'
  | 'rows'
  | 'groups'
  | 'gallery';

export interface CollectionSpec {
  kind: PropKind;
  item_fields: readonly string[];
  required?: readonly string[];
  nested?: Record<string, CollectionSpec>;
}

export type PropSpec = PropKind | CollectionSpec;
```

The seven collection kinds in use (the kinds appearing as CollectionSpec objects in the vocabulary): `collection`, `ordered-steps`, `prose-units`, `links`, `rows`, `groups`, `gallery`. The four scalar-only kinds: `heading`, `lead`, `prose`, `quote`. Detection of a collection prop: `typeof spec === 'object' && spec !== null` — exactly the `collectionSpec` helper in derive.ts lines 99-100:

```ts
const collectionSpec = (spec: PropSpec | undefined): CollectionSpec | undefined =>
  typeof spec === 'object' && spec !== null ? spec as CollectionSpec : undefined;
```

### How the four per-role keys relate

Each vocabulary entry carries: `fields` (every declared field path incl. items[].x), `field_roles` (per-field copy/link/asset/structure — what section-contract parses today), `required_fields` (entry-level required paths for UNBOUND sections), and `component_props` (Record<string, PropSpec> — the prop-to-kind map the thin rule needs). Example — list-items, lines 146-149:

```ts
    component_props: {
      heading: 'heading',
      intro: 'lead',
      content: 'prose',
      items: { kind: 'collection', item_fields: ['title', 'content', 'href', 'label', 'value'] }
    } as Record<string, PropSpec>,
```

The array closes `] as const;` at line 467. `SECTION_SHAPE_BY_ROLE` (lines 470-472) is the direct by-role lookup the derivation already imports. Roles in the vocabulary: hero, cta, body-prose, section-intro, list-items, testimonials, office-directory, tv-appearances, faq, process-steps, related-links, child-listing, client-gallery, stats, callout, service-area-grid. Design correction 5 says the thin count rule spans role spec kinds `collection`, `links`, `groups` (per correction 4) or all seven kinds (correction 5: "all seven kinds count"). The brief states all seven.

---

## 6. _shared/libraries/binding-resolution/index.js (277 lines) — blankShownCovered

### Signature — line 177: `function blankShownCovered(prop, options)` where options is `{ props, render, units, evidence }` (doc lines 160-176). Core logic lines 177-254:

```js
function blankShownCovered(prop, options) {
  const opts = options || {};
  const props = opts.props && typeof opts.props === 'object' && !Array.isArray(opts.props)
    ? opts.props
    : {};
  const bound = propBinding(props[prop]);
  if (bound.kind !== 'ref') return false;
  const refs = bound.refs.map(parseRef);
  if (refs.every(({ headingOnly }) => headingOnly)) return false;
  ...
  if (ownUnits.length > 0 && ownUnits.every(isHeading)) return false;
```

Coverage rule (verbatim contract lines 165-176): true means the blank shown prop stays covered. Requires a ref binding that can carry body text; coverage needs ANOTHER ref-bound prop rendering non-heading body text of the blank prop's own ref sources. Evidence map optional (`{ sourceHeadings, bodyTexts, entry }`): every H1/H2 text of each ref source must appear in propTexts, plus a bodyTexts match on normalized equality or either-way includes with an 8-char shorter side. **No scalar-vs-collection distinction exists inside the function at all** — it judges purely by ref/heading/body-text structure. The scalar/collection split the design describes lives only in caller-level exemptions (the array exemption in section-contract.js line 313-315 and the `items/groups` exemption in derive.ts line 1056).

### All callers (grep, complete)

1. `dev-build-astro/scripts/lib/composition/section-contract.js` line 317 — inside shownFieldErrors (above).
2. `dev-build-astro/scripts/lib/page-data/derive.ts` line 1063 — inside `shownErrors` (write/check derivation lanes).
3. `dev-build-astro/scripts/check-extracted-entries.js` line 1194 — the offer lane gate.
No other callers. checkBinding does NOT call it. The design's "three callers" statement matches exactly.

### shownErrors in derive.ts — lines 1020-1068 (export function shownErrors(section, role, values, claims, inventory, ctx)):

```ts
  for (const field of shown) {
    if (outside.has(field) || !known.has(field)) continue;
    if (!valueBlank(values[field])) continue;
    if (field === 'items' && !valueBlank(values.groups)) continue;
    if (propBinding(props[field]).kind !== 'ref') {
      if (valueBlank(values[field])) {
        errors.push({ code: 'SECTION_FIELD_EMPTY', ..., detail: `shown:${field}` });
      }
      continue;
    }
    if (!blankShownCovered(field, { props, render, units: inventory })) {
      errors.push({ code: 'SECTION_FIELD_EMPTY', ..., detail: `shown:${field}` });
    }
  }
```

Note: signature already takes `role: SectionRole` (line 1022) but uses it only indirectly — `known` is built from EVERY role's component_props keys (lines ~1046-1049), and collection spec info is available at this layer because derive.ts imports SECTION_SHAPE_BY_ROLE and CollectionSpec. No evidence argument is passed (render-claim form only). Called from extract-template-family.ts line 646 with `foldCtx.componentMap = check ? null : fold.components` — see lines 817-823: check mode substitutes `{}` for the components map and never reads the file, and write mode REQUIRES --component-map (halt INVALID_INPUT line 169). design claim verified verbatim.

### check-extracted-entries.js blank-shown lane — lines 1186-1202:

```js
      for (const finding of sectionFindings) {
        if (finding.rule === 'unbound-unit' || finding.rule === 'props-misfit') continue;
        if (finding.rule === 'blank-shown' && rawEntry && typeof rawEntry === 'object' &&
            norm(String(rawEntry[finding.target] ?? '')).length > 0) continue;
        if (finding.rule === 'blank-shown' &&
            blankShownCovered(finding.target, {
              props: bindingPropsOf(entry.section.binding),
              render: current.claimedByProp,
              units: inventory,
              evidence: { sourceHeadings: null, bodyTexts: null, entry: rawEntry },
            })) continue;
        report(unit.unit_id, finding.consumerId, finding.rule, finding.target);
      }
```

This lane re-runs checkBinding over synthesized bindings and post-filters blank-shown findings. `--component-map` is a REQUIRED flag here (line 893-895 halt), loaded line 908.

---

## 7. Tests

### composition-spine.test.ts (2676 lines)

Blank-shown / collection coverage / checkBinding exercise points:
- Stage 5 block starts line 554 ("stage 5: candidate-binding function check"). `checkPage` helper lines 285-345 mirrors the CLI's call shape (per-page inventory, siblings by shared sources, authority passed, assetRoot).
- Line 615-645: outside-declaration covers empty shown prop; undeclared empty array literal `items` yields `blank-shown` target items (the closest existing test to a blank collection prop — uses `items: { shape: 'array' }` componentProps).
- Lines 892-899: link CTA without label → blank-shown ctaText.
- Lines 923-950: "an emptied source reports blank-shown on that member page only".
- Lines 1076-1085: form CTA missing submit/action → blank-shown.
- Lines 1087-1101: shown optional CTA label requires its optional target.
- CLI-level spawn tests: lines 952-976 (n1-unresolved), 1273-1304 (scalar props-misfit), 1306-1341 (loadComponentProps on real stubs), 1398-1430 (props-unavailable), 1477-1526 (EVIDENCE unbound-unit exit 0).
- Component loader block ~lines 2500-2676: needs-creation reads no file (exit 0, empty output), inline no read, matched-unreadable named findings.
- Stage 6/7 (lines ~1645-1740): extraction derivation and `--check` mode over recordings.
- Stage 12 (~lines 2273-2470): render coverage over built dist incl. shown-prop synthetic variations.

Fixtures: `.claude/hooks/tests/fixtures/composition-spine/` — family/ (writer copy, component-library with real stub .astro components and _component-map.json, ia/architecture.md), extract-script/ goldens, stage11-site/ scaffold, recordings/.

### Recordings — do any replay model stages?

Yes — as STRUCTURAL replay, never re-running the model (test header line 38: "pure replay: no network, no claude spawn"). recordings/README.md: captured by scripts/capture.ts, each stage dir is verbatim evidence of one real `claude -p` session. Contents:
- `stage-2/`: one real design-create-compositions session — session.json (argv, model pin claude-sonnet-5-5/medium parent), transcript-child.jsonl (forked skill transcript), captures/ (PreToolUse/PostToolUse/SubagentStop hook blobs), handoff.json, output/ (templates/service.json, _vocabulary-manifest.json, composition notes), meta.json, log.md. The test asserts dispatch count, argv, child tier pin (STAGE2_PIN claude-opus-5-5/medium) — i.e. it re-verifies what the model session did, and stages 3/5/6/7 consume its output/ as input.
- `stage-10/`: one dev-assemble-batch session. `inputs/` captures the exact worker reads: composition.json (byte-equal to migrated stage-2 output, asserted lines 1650-1660), page-data/services/plumbing.json + drain-cleaning.json (committed derivation output), manifest.yaml, _batch-assignments.yaml, service-template.spec.yaml. output/ holds the assembled route file.
- `finalize/`: resolver-drafted design-create-compositions finalize session (draft-report.json, handoff.json binding ia_path, output/_composition-notes.md with Gates 0/12/13 pass text).
- `landing/`: three-stage walk — prep/ (design-create-compositions page-planner), compose/ (design-compose-batch), finalize/.
- `write-content/`, `page-planner/`, `design-compose-batch/`: listed in recordings.json (kinds writer/planner/composer); composition-spine.test.ts does not read them directly (grep negative) — they are provenance for the family/ fixture inputs.

Relevance to thin-states-declared: stage-2's output composition feeds stages 5/6/7 checks; if the blank-collection rule changes the Gate-12 verdict surface on any replayed recording, design says the re-record is cut into its own leaf (design "Exclusions").

### content-authority-normalizer.test.ts (183 lines)

Pure normalizer unit tests: authority union kinds, error codes, consumerId derivation. NO blank-shown, NO collection coverage, NO checkBinding usage. Untouched by the thin rule except that role/consumer derivation is upstream of it.

### template-shared-source.test.ts (30 lines)

Three cases (pass-template-shared-source-slices, fail-template-shared-source-unresolved, fail-template-shared-source-collision) driving `verify-composition-coverage.js` as a spawn against `extract-template-family-fixtures` — exercises the coverage CLI end-to-end including the shownFieldErrors chain indirectly, but fixtures have no thin/blank collection content. Notably the spawn passes NO --component-library-path: this is exactly the "no component library → no declared thin form" path (design criterion 3).

### reader-consistency.test.ts (360 lines)

Coverage boundary test (lines ~250-268) spawns verify-composition-coverage.js over the reader-consistency fixture (no component library either). Tests membership consistency across readers; does not exercise blank shown props directly. Fixture: `.claude/hooks/tests/fixtures/reader-consistency/`.

### conditional-consumer-ts-binding.test.ts (51 lines)

Uses recordings/stage-10/inputs/page-data entries and recordings/stage-2 composition + vocabulary manifest; spawns verify-composition-coverage.js against TS data modules. Exercises TS-binding key resolution, not blank-shown logic. Again no component library.

### Additional relevant suites found while grepping (not in the requested list but directly in lane)

- `extract-template-family-spine.test.ts`: write-mode derivation over spine recording; byte-equality goldens in extract-script/. Stage-6 adjacent.
- `verify-extract-template-family-fixtures.ts` (dev-build-astro/scripts/) runs the fixture suite incl. `pass-template-shown-prose-member` (a member writing prose for a collection prop — the design correction-5 fixture that must stay green by gaining a fixture component map declaring thin_form), `pass-template-shown-list-member`, `pass-empty-collection`, `fail-shown-empty`, `pass-shown-items-met-by-groups`, and the fail-template-shown-* family. Fixtures at `dev-build-astro/test/extract-template-family-fixtures/` with per-fixture compositions/*.json; none declares thin_form today (pass-template-shown-prose-member composition verified — binding.shown [heading, intro, items], no component map in the fixture).
- `page-data-build-entry.test.ts` and `removal-pins.test.ts` also reference extract-template-family-fixtures.
- grep for `blankShownCovered` in .claude/hooks/tests/*.ts: ZERO hits — the predicate is exercised only through these fixture/CLI lanes.

## canonical-list-binding state — verified

- Design says: "canonical-list-binding also changes shownErrors. Both edit one function with no dependency between them."
- Its leaf files are NOT present in this worktree. `git merge-base --is-ancestor` for both e518c4f92e ("feat: projection binding kind in the shared binding parser") and 2d98f6fb4c ("test: canonical-list-binding criterion proofs") = NOT ancestor of HEAD bc8ea67550. grep for 'projection' in binding-resolution/index.js and derive.ts: zero hits here.
- Issue state: /home/ivan/Work/infra/tamdoma/framework/issues/open/framing-plus-items/canonical-list-binding/state.yaml — phase: implement, created 2026-11-25, worktree /home/ivan/.akrogon/worktrees/framework/canonical-list-binding (exists, plus canonical-list-binding-u3). Its commits (dated 2026-11-25 16:25) sit on that leaf branch, unmerged. Its plan D5 edits the same `shownErrors` function in derive.ts (projection-kind skip in check mode) — a real same-file overlap for whichever leaf merges second.
- framing-plus-items ISSUE.md also lists a sibling leaf composition-contract-by-prop.

## Threading summary — exact seams for thin-states-declared (composition gates lane)

1. check-candidate-bindings.js: map parsed at lines 405-413; per-section entry resolution lines 539-557 (mapEntry in hand → thin_form readable); checkBinding options at lines 694-702. Role must come from section.shape/content_atoms (not currently read for this purpose).
2. candidate-binding.js checkBinding: signature line 541; blank-shown loop lines 843-858; needs the role spec + thin_form added to options.
3. verify-composition-coverage.js: loadComponentMap line 253 (components object available); validate call sites lines 647 and 936; section-contract.js loadSectionShapeContract lines 95-133 must additionally parse component_props; shownFieldErrors lines 304-319 receives no role spec or map today.
4. blankShownCovered (binding-resolution/index.js lines 177-254): collection-prop exclusion must apply at its three callers or inside the function with an added input — it currently cannot distinguish scalar from collection at all.
