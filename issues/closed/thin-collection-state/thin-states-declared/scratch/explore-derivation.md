# Exploration report: write-mode/check-mode derivation lane (thin-states-declared)

Repo root: `/home/ivan/.akrogon/worktrees/framework/thin-states-declared`. All paths below are repo-relative. Line numbers verified against the working tree 2026-11-25.

Global negative findings first:

- `thin_form` appears **nowhere** in the repository. No component map key, no schema field, no code reading it.
- `data-state` / `data-thin-form` absent from all scripts read here.
- No code anywhere computes a "rendered member count" across collection props.
- The design text says "the component map the derivation already receives": the chain receives it, but `derive.ts` itself receives nothing; details below.

---

## 1. `.claude/skills/dev-build-astro/scripts/lib/page-data/derive.ts` (1076 lines, read fully)

### 1.1 `shownErrors` — exact signature and behavior

Signature and full body, lines 1020-1068 (the comment at 1017-1019 documents it):

```ts
1020  export function shownErrors(
1021    section: CompositionSectionShape,
1022    role: SectionRole,
1023    values: Record<string, unknown>,
1024    claims: Map<string, WriterUnit[]>,
1025    inventory: { units: WriterUnit[] },
1026    ctx: DeriveContext
1027  ): Misfit[] {
```

The judgment loop, lines 1053-1066:

```ts
1053    for (const field of shown) {
1054      if (outside.has(field) || !known.has(field)) continue;
1055      if (!valueBlank(values[field])) continue;
1056      if (field === 'items' && !valueBlank(values.groups)) continue;
1057      if (propBinding(props[field]).kind !== 'ref') {
1058        if (valueBlank(values[field])) {
1059          errors.push({ code: 'SECTION_FIELD_EMPTY', file: ctx.file, line: bindingLine(field), section: ctx.cid, detail: `shown:${field}` });
1060        }
1061        continue;
1062      }
1063      if (!blankShownCovered(field, { props, render, units: inventory })) {
1064        errors.push({ code: 'SECTION_FIELD_EMPTY', file: ctx.file, line: bindingLine(field), section: ctx.cid, detail: `shown:${field}` });
1065      }
1066    }
```

Facts:

- Only names in `binding.shown` are ever judged (line 1029, early return at 1030). A **bound but unshown** blank collection prop produces no finding today; its key is silently absent from the entry (see 1.4).
- `blankShownCovered` is called at line 1063 **with no kind discrimination at all** — no scalar-vs-collection distinction exists in this function. Every ref-bound blank shown prop, scalar or collection, goes through it. The only collection-shaped special case is line 1056: `items` blank is excused when `groups` is non-blank (child-listing fill rule).
- `render` is built at lines 1050-1051 from the derive claims map: `render[prop] = WriterUnit[]`. `blankShownCovered` is called **without** an `evidence` option, so it takes the render-claim form (see 1.1b).
- `known` (lines 1045-1048) is the union of all `component_props` names across every role in `SECTION_SHAPE_BY_ROLE`; unknown shown names are silently skipped.
- `line` for the finding comes from `bindingLine(field)` (lines 1034-1041): the earliest writer line the prop's refs resolve to, else the section marker line.
- `shownErrors` runs **before** `applyPropsPassthrough` in the caller, so `section.props` literals are not in `values` when judged. A blank literal in `section.props` (e.g. fixture `fail-template-shown-heading-only` which sets `"props": { "body": "", "items": [] }`) does not affect this judgment.

### 1.1b `blankShownCovered` implementation (lives outside derive.ts)

Imported at derive.ts lines 31-42 from `.claude/skills/_shared/libraries/binding-resolution/index.js`; the real implementation is there at lines 177-264 (JSDoc contract at 160-176). Key gates:

```js
182    const bound = propBinding(props[prop]);
183    if (bound.kind !== 'ref') return false;
...
185    if (refs.every(({ headingOnly }) => headingOnly)) return false;
...
191    if (ownUnits.length > 0 && ownUnits.every(isHeading)) return false;
```

and the coverage core, lines 207-221:

```js
207    const renderClaimsCover = () => {
208      for (const other of Object.keys(props)) {
209        if (other === prop) continue;
210        if (propBinding(props[other]).kind !== 'ref') continue;
211        for (const claim of claimsOf(other)) {
212          const unit = typeof claim === 'string' ? unitById.get(claim) : claim;
...
214          if (isHeading(unit) || !refSources.includes(unit.source_ref)) continue;
215          const text = normText(unit.text || '');
216          if (text.length === 0 || headingTextsOf(unit.source_ref).has(text)) continue;
217          return true;
```

No evidence option → line 224 `if (!evidence) return renderClaimsCover();`. So in derive.ts coverage means exactly: some **other** ref-bound prop claimed a non-heading body unit from the blank prop's own ref sources whose text is not a heading restatement. The evidence form (`sourceHeadings`/`bodyTexts`/`entry`, lines 226-263) is used only by check-extracted-entries.js and the section-contract tests.

### 1.2 `collectionSpec` and role-spec resolution

derive.ts lines 98-100, verbatim:

```ts
 98  const isScalarLinks = (spec: PropSpec | undefined): boolean => spec === 'links';
 99  const collectionSpec = (spec: PropSpec | undefined): CollectionSpec | undefined =>
100    typeof spec === 'object' && spec !== null ? spec as CollectionSpec : undefined;
```

Role specs resolve in `deriveBoundEntry` lines 415-426:

```ts
415  export function deriveBoundEntry(
416    section: CompositionSectionShape,
417    role: SectionRole,
418    cid: string,
419    sources: string[],
420    ctx: DeriveContext
421  ): ClaimOutcome {
422    const roleEntry = SECTION_SHAPE_BY_ROLE[role];
423    const componentProps = (roleEntry?.component_props ?? {}) as Record<string, PropSpec>;
```

The role itself comes from the composition section: `declaredRoles(section)` in extract-template-family.ts lines 249-262 reads `content_atoms[].role` or falls back to `section.shape`; the first role present in `SECTION_SHAPE_BY_ROLE` is used (line 581-582: `const roles = declaredRoles(section).filter(...); const role = roles[0];`).

The schema: `.claude/skills/_shared/schemas/section-shape-contract.ts`. `PropKind` (lines 8-20) is the closed set `heading, lead, prose, collection, ordered-steps, prose-units, links, quote, rows, groups, gallery` — 11 names. `CollectionSpec` (lines 22-26):

```ts
export interface CollectionSpec {
  kind: PropKind;
  item_fields: readonly string[];
  required?: readonly string[];
  nested?: Record<string, CollectionSpec>;
}
```

The seven kinds appearing as CollectionSpec objects in the vocabulary today: `collection` (hero cta, list-items, testimonials, tv-appearances, faq, child-listing items+groups-nested, service-area-grid), `ordered-steps` (process-steps `steps`), `prose-units` (body-prose `items`), `links` (related-links `items`), `rows` (office-directory `items`, stats `stats`), `groups` (child-listing `groups`, with `nested.items` a collection), `gallery` (client-gallery `photos`). Caution: `'links'` is **also a scalar bare-string spec** (e.g. hero `ctaHref: 'links'`, cta `ctaHref: 'links'`); `collectionSpec` only treats the object form as a collection, and `isScalarLinks` covers the string form. `quote` appears only as scalar. Every role ends with `allows_absent_when: 'conditional composition section is absent'` (or variant), which is documentation only, no code reads it here.

`collectionSpec` consumers inside derive.ts: phase 2 cta (line 527), phase 4 collections (line 606), phase 7 leftovers (line 721).

### 1.3 Write mode vs check mode, and the component map in derivation

**derive.ts has no mode.** No `check` parameter, no mode branching, no component map anywhere in its 1076 lines. `DeriveContext` (lines 72-83) holds `page, pageKind, file, role, cid, sectionById, misfits, reported, itemUnits?` — nothing else. Mode selection lives entirely in extract-template-family.ts (see section 2): the same `derivePage` runs byte-identically in both modes; `--check` only changes writes, fold inputs and output verbs.

Component map path today: `build-entry.ts --component-map` → `derive-page-data.ts` → `extract-template-family.ts --component-map` → parsed at extract-template-family.ts line 819-821 into `components` → `fold.components` → `foldCtx.componentMap` (line 599, **`check ? null : fold.components`**) → `foldSectionImages` in images.ts. **Nothing on this path reaches `deriveBoundEntry` or `shownErrors`.** The exact argument chain into derivation is extract-template-family.ts lines 628-646:

```ts
628      const deriveCtx = {
629        page: page.slug,
630        pageKind,
631        file: page.relFile,
632        role,
633        cid,
634        sectionById,
635        misfits: [] as Misfit[],
636        reported: new Set<string>(),
637      };
638      const { values, claims } = deriveBoundEntry(sectionEffective, role, cid, present, deriveCtx);
...
645      const inventory = { units: writerSources.flatMap((source) => sectionById.get(source)?.units ?? []) };
646      misfits.push(...shownErrors(sectionEffective, role, entry, claims, inventory, deriveCtx));
```

Note `shownErrors` receives `entry` as its `values` argument — the partially built entry object — not the raw derive `values`.

### 1.4 Blank collection prop detection today

There is exactly one detection path in write/check derivation: `shownErrors` above. Mechanics:

- A collection prop bound by ref whose sources produce no items writes **nothing** into `values`: phase 2 line 535 `if (items.length > 0) values[prop.name] = items;`, phase 4 lines 615/626 `if (produced.length > 0) values[prop.name] = produced;`, phase 7 lines 747-749 same pattern. The prop key is absent from the entry — the derived JSON simply lacks it (golden: fixture `pass-empty-collection/expected/src/data/services/plumbing.json` has no `items` key at all).
- The blank surfaces only when the prop is named in `binding.shown`: misfit object `{ code: 'SECTION_FIELD_EMPTY', file, line, section: cid, detail: 'shown:<prop>' }` (derive.ts lines 1059/1064). Printed by `emitMisfits` in extract-template-family.ts lines 334-341 as:

```
PAGE_DATA_MISFIT SECTION_FIELD_EMPTY <slug> <file>:<line> <cid> shown:<prop>
```

  Example pinned verbatim in fixture `fail-template-shown-metadata-as-body/fixture.json`: `PAGE_DATA_MISFIT SECTION_FIELD_EMPTY service-a service-a.md:11 services shown:items`. Member naming is the slug in the misfit line; the prop is in the trailing detail.
- A second, different lane exists for sections **without** binding.props (or props-only sections): `requiredSectionFieldErrors`/`propsOnlyFieldErrors` from `section-contract.js` (extract-template-family.ts lines 612-614 and 648-651) produce `{cid, error: {role, field}}` printed at line 340 as `SECTION_FIELD_EMPTY: <slug>/<cid>:<role>:<field>`. `propsOnlyFieldErrors` is invoked at line 612 **without evidence**; `shownFieldErrors` inside it still calls `blankShownCovered` (section-contract.js line 317).

### 1.5 `conditional` and the writer marker rule

Conditional handling is entirely in extract-template-family.ts `derivePage` (not in derive.ts):

```ts
521        if (cause.code === 'CONTENT_AUTHORITY_MISSING' && section.conditional) continue;
...
542        if (cause.code === 'CONTENT_AUTHORITY_MISSING' && section.conditional) {
543          console.log(`INFO: conditional section (unmapped) absent on ${page.slug} - skipped`);
544          continue;
...
553        if (section.conditional && absent.length === writerSources.length) {
554          console.log(`INFO: conditional section ${writerSources.join(', ')} absent on ${page.slug} - skipped`);
555          continue;
```

The writer marker rule as implemented: presence of a writer section is purely the presence of its `<!-- section: <id> -->` marker — `sectionById` is built from `parseWriterSections` (writer-units.ts line 245; marker regex `/^<!-- section: ([a-z0-9-]+) -->$/` at line 50, `markerLine` recorded at line 274). A present-but-empty marker section is still present: it derives, its collection props go blank, and `shownErrors` judges them. A conditional section is skipped only when **all** its writer sources lack markers (line 553); when some source is present it derives normally and blank props judge as usual. Non-conditional absence is `UNRESOLVED_CONTENT_SOURCE` (lines 556-560). So today: an empty writer section marker on a non-conditional section yields blank-collection findings exactly like a full member, no special-casing. The design says both `conditional` and this marker rule are excluded from the change.

---

## 2. `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (881 lines)

### 2.1 `main` entry and mode selection

`main()` at line 782; `if (import.meta.main) main();` at line 880. `parseArgs` lines 133-185. The mode split, lines 165-170 verbatim:

```ts
165    const check = flags.has('check');
166    if (!check && !args.out) halt('INVALID_INPUT', 'missing required --out (or pass --check)');
167    if (!check && kind === undefined) {
168      if (!args['site-media-map']) halt('INVALID_INPUT', 'missing required --site-media-map');
169      if (!args['component-map']) halt('INVALID_INPUT', 'missing required --component-map');
170    }
```

So: **write mode without `--component-map` halts INVALID_INPUT at line 169** (compositions lane only; `--kind secondary|status` never requires it). Check mode never requires it. `--check` is a bare flag (lines 141-144), everything else is `--flag value`.

### 2.2 What differs between modes

Only these inputs/outputs:

```ts
816    const mediaEntries = !args.check && args.siteMediaMap !== undefined
...
819    const components = !args.check && args.componentMap !== undefined
820      ? ((JSON.parse(readFileSync(args.componentMap, 'utf8')) as { components?: ... }).components ?? {})
821      : {};
822    const fold: FoldInputs = {
823      assignments: args.check || args.composition === undefined ? new Map() : loadAssignments(args.composition, args.assignmentManifest),
824      mediaEntries,
825      components,
826    };
```

and inside `derivePage` the fold context, lines 598-599: `mediaEntries: check ? null : fold.mediaEntries`, `componentMap: check ? null : fold.components`. Note the file **parses the map JSON even in check mode** when the flag is passed, then discards it (line 819 evaluates `!args.check` first — actually short-circuits, so check mode never even reads the file; `components` is `{}` regardless). Write mode additionally: writes `src/data/<family>/<slug>.json` with `derived: true` and logs `EXTRACTED` (lines 856-866); check mode logs `DERIVED` (line 868). Derivation itself — `deriveBoundEntry`, `shownErrors`, misfit collection, exit codes — is identical across modes.

### 2.3 Where the component map enters

Only `foldSectionImages` (section 4). **Absent**: any pass of the map or any map-derived fact into `deriveBoundEntry`, `shownErrors`, `section-contract.js` calls, or the misfit pipeline. There is no per-component logic anywhere in this file beyond `section.component` being copied into the entry (line 623) and validated non-empty (line 578-580).

---

## 3. `.claude/skills/dev-build-astro/scripts/build-entry.ts` (229 lines) and `derive-page-data.ts` (230 lines)

build-entry.ts: `--component-map` parsed at line 100 into `args.componentMap`; forwarded only into the derivation step, line 196:

```ts
196      if (args.componentMap !== undefined) deriveArgs.push('--component-map', args.componentMap);
```

It is optional in build-entry (no halt when missing). The website lane derivation runs derive-page-data.ts lines 184-199 of build-entry.ts.

derive-page-data.ts: `--component-map` parsed line 80, stored line 196, and forwarded to extract-template-family in `runExtract` lines 121-123:

```ts
121    if (invocation.kind === undefined) {
122      if (shared.siteMediaMap !== undefined) args.push('--site-media-map', shared.siteMediaMap);
123      if (shared.componentMap !== undefined) args.push('--component-map', shared.componentMap);
```

Note derive-page-data always invokes extract-template-family in **write mode** (it pushes `'--out', shared.out` at line 117 and never `--check`). Since extract-template-family write mode halts INVALID_INPUT without `--component-map`, an omitted map in build-entry/derive-page-data currently kills template-family extraction but not `--kind` runs. This is the required-map halt the design says stays.

---

## 4. `.claude/skills/dev-build-astro/scripts/lib/page-data/images.ts` (95 lines) — `componentMap` usage

`FoldContext.componentMap` typed at line 25 as `Record<string, Record<string, unknown>> | null`. Used exactly once, in `foldOne` lines 54-59:

```ts
54    const component = ctx.componentMap?.[typeof section.component === 'string' ? section.component : ''];
55    const imageVariant = isRecord(component) && typeof component.imageVariant === 'string'
56      ? ctx.componentMap?.[component.imageVariant]
57      : undefined;
58    const treatment = isRecord(imageVariant) ? imageVariant.imageTreatment
59      : isRecord(component) ? component.imageTreatment : undefined;
```

Only `imageVariant` and `imageTreatment` are read, only to annotate folded image props. Header comment lines 1-9 confirm: check mode reads neither fold file and writes no image prop. **No other key of the map is read anywhere in the derivation lane.**

---

## 5. `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (1283 lines, read fully)

This is the offer lane, still run by finalize/coverage.md Step 4/5 (the `### Step 4: Verify Content Coverage` block at coverage.md line 92 shows the exact command with `--component-map` at line 105).

### 5.1 Component map loading today

Required unconditionally at lines 893-895:

```js
893    for (const key of ['data', 'writer', 'component-map', 'manifest']) {
894      if (!args[key]) halt('INVALID_INPUT', 'missing --' + key);
```

Loaded at line 908 `const componentMap = readJson(args['component-map'], 'component-map');`, normalized at 927-929 to `components`. Its sole use: `normalizeSections` (lines 984-1011) resolves each section's component via `sectionComponent`/`componentPropsFor` to get **the component's Props interface** (`entry.componentProps`, lines 998-1006), which is passed to `checkBinding` at lines 1175-1182. The map's role here is Props-shape supply only; no collection/scalar or thin concept exists.

### 5.2 How blank collection props are checked today

The judgment is inherited from `checkBinding` in `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` (blank-shown block lines 843-858):

```js
853    for (const prop of shown) {
854      if (outside.has(prop)) continue;
855        if (!Object.prototype.hasOwnProperty.call(bindingProps, prop) || valueBlank(propValues[prop])) {
856        emitOnce(blankSeen, 'blank-shown', prop);
857      }
858    }
```

A blank collection in extracted data reaches this as follows: `synthesize` (check-extracted-entries.js lines 364-684) rebuilds a binding per entry; a key whose extracted array is empty has no matched units, so lines 668-679 write it as a literal — `binding.props[key] = { literal: [] }` — and `valueBlank([])` is true (binding-resolution lines 95-102). Both the synthesized-ref pass (line 1175) and the value/literal pass (line 1245) can emit `blank-shown` for it.

### 5.3 `blankShownCovered` here, and other suppressions

Lines 1186-1201, verbatim:

```js
1186        for (const finding of sectionFindings) {
1187          if (finding.rule === 'unbound-unit' || finding.rule === 'props-misfit') continue;
1188          // blank-shown fires on the entry's rendered value: a prop claimed
1189          // only by link units resolves to empty text while the entry value
1190          // itself still carries rendered copy.
1191          if (finding.rule === 'blank-shown' && rawEntry && typeof rawEntry === 'object' &&
1192              norm(String(rawEntry[finding.target] ?? '')).length > 0) continue;
1193          if (finding.rule === 'blank-shown' &&
1194              blankShownCovered(finding.target, {
1195                props: bindingPropsOf(entry.section.binding),
1196                render: current.claimedByProp,
1197                units: inventory,
1198                evidence: { sourceHeadings: null, bodyTexts: null, entry: rawEntry },
1199              })) continue;
1200          report(unit.unit_id, finding.consumerId, finding.rule, finding.target);
```

Notes: the suppression at 1191-1192 does nothing for empty arrays (`String([])` is `''`); `props` passed to `blankShownCovered` are the **composition's original** `binding.props`, `render` is the synthesized `claimedByProp` map; `evidence.sourceHeadings/bodyTexts` are `null` so headings derive from inventory units and the body test falls back to render claims (binding-resolution lines 240-252). A secondary-unit blank `content` reports `blank-shown` directly at lines 851/858 with no coverage check. The exact functions/blocks that must change for the thin rule: `synthesize` literal-write lines 668-679 (kind awareness), the suppression block lines 1186-1201 (collection exclusion), plus `checkBinding`'s blank-shown block in candidate-binding.js lines 843-858 and its CTA-adjacent copies at 911/938/954 — all of which are kind-blind today. Neither file currently computes collection kinds: check-extracted-entries.js imports only `blankShownCovered, bindingPropsOf, propBinding` from binding-resolution (line 100) and never reads `section-shape-contract` `component_props` specs; `FIELD_ROLES_BY_ROLE` from section-contract.js carries copy/link/asset/structure roles, not collection kinds.

---

## 6. Tests and fixtures

### 6.1 `.claude/hooks/tests/page-data-build-entry.test.ts` (689 lines)

Full real-build harness. Blank-shown contact: the `breakWriter` helper (lines 509-511) writes a hero section marker with no content, making shown `heading`/`content` blank — a **scalar** blank, no collection props involved anywhere in this file. Two tests depend on it: 'a failed derivation never sweeps' (line 513) and 'criterion 5' (line 525, expects non-zero and `plumbing.md:[1-9]` in stderr). One direct extractor check-mode invocation at lines 432-442 (expects exit 0 on clean fixture). Component map fixture written at lines 240-244: `comp-hero-service` with `status/astroComponent/source/category` — no `thin_form` (nowhere). Inline writer/composition fixtures, no fixture directories.

### 6.2 `.claude/hooks/tests/check-review-edit-derivation.test.ts` (465 lines)

Workspace-shaped fixtures built inline (no external fixture dirs). The critical test for this leaf, lines 87-96 and 412-426: `listlessSectionPage` writes section `types` with only `## Property Types` — a heading-only member; template binds `items` (list-items collection) with `shown: ['heading','items']`. Test 'blank shown field finding carries file:line' expects:

```
REVIEW_EDIT_FINDING binding_drift beta SECTION_FIELD_EMPTY <path>beta.md:<line>
```

This is the **check mode** lane (`--check` at check-review-edit.ts line 449) judging a blank collection prop today — under the design ("check mode loads no component map and does not judge blank collection props") this expectation cannot survive as written. Also relevant: `brokenCopyPage` exercises ITEM_FIELD_MISSING on a related-links collection (item-level, not blank-collection).

### 6.3 `.claude/hooks/tests/extracted-entries-regressions.test.ts` (194 lines)

Copies `.claude/skills/dev-build-astro/test/check-extracted-entries/landing-full` per test. No blank-collection coverage test; closest is the props-misfit object-keyed-array test at lines 90-115 (`items` objectified) and the evidence test. The fifth test also copies `.claude/skills/dev-build-astro/test/check-extracted-entries/fail-dropped-block` and `.claude/skills/design-create-compositions/test/action-check-fixtures`.

### 6.4 `.claude/hooks/tests/extract-template-family-spine.test.ts` (302 lines)

Uses `.claude/hooks/tests/fixtures/composition-spine/`: writer content under `family/content`, recorded composition `recordings/stage-2/output/templates/service.json` (migrated in-memory), goldens in `extract-script/`, and component map `family/component-library/_component-map.json` — contents: `comp-hero-service, comp-section-content, comp-section-stats, comp-section-cta, comp-header-main, comp-footer-main` with `astroComponent/status/source/category/markdownFields`; **no `thin_form`**. Tests are write-mode golden comparisons plus verify-composition-coverage; no blank-collection test. The child-listing test (lines 232-301) is a populated collection extraction.

### 6.5 `.claude/hooks/tests/page-data-guidance.test.ts` (227 lines)

Pure literal/pin tests over guidance markdown and fixture JSON. No derivation behavior. Relevant pins: stage 6/7 provenance must name extract-template-family.ts and check mode (lines 54-62); `comp-section-note.md` is listed in BLOCK_TOKEN_FILES (line 43); one test pins coverage.md Step 4 scoping away from derived pages (lines 213-226).

### 6.6 `.claude/hooks/tests/heading-only-extraction.test.ts` (408 lines)

Two lanes. Lane A: write-mode extraction of a process-steps fixture built inline, then verify-composition-coverage; test at lines 179-225 deletes `binding.props.steps` from the composition and expects `SECTION_FIELD_EMPTY` + `shown:steps` **from the composition gate** — a blank collection judgment with a populated-but-stale entry. Lane B: direct `requiredSectionFieldErrors` unit tests — these are the sharpest existing probe of blank-collection semantics:

```ts
// 'a blank shown list passes when the same source renders prose' (lines 232-241)
requiredSectionFieldErrors(section, {
  heading: 'Signs of Bed Bugs',
  intro: 'Bites in a line and dark specks on mattress seams.',
  items: [],
}) === []   // passes today ONLY through blankShownCovered over a blank COLLECTION
```

paired with 'a blank shown list fails when the source renders only its heading' (items blank + intro blank → `items` reported). Also the 'writer evidence' describe (lines 263-344) exercises the evidence form of blankShownCovered, all with blank `items: []` — every one of these cases is a collection prop whose coverage excuse the design deletes. Note these tests run with `shape: 'feature-blocks'` / `'section-intro'` — fake/section-intro roles, no component map at all (direct library calls; design says direct library calls declare no thin form).

### 6.7 Fixture directories under `.claude/skills/dev-build-astro/test/extract-template-family-fixtures/`

57 directories: decoy, fail-check-mode, fail-collection-mixed-units, fail-consumer-collision, fail-consumer-id-required, fail-duplicate-source, fail-empty-source-list, fail-field-empty, fail-group-without-prop, fail-hero-display-props-skipped, fail-hero-no-subheadline, fail-image-alt-missing, fail-image-identity-missing, fail-item-field-missing, fail-link-led-body, fail-missing-fold-files, fail-mixed-authority, fail-multi-misfit, fail-office-rows-unlabeled, fail-orphan-content, fail-partial-write, fail-prop-dual-source, fail-prop-not-in-role, fail-props-only-empty, fail-props-only-missing-label, fail-props-only-missing-value, fail-shown-empty, fail-table-columns, fail-template-shared-source-collision, fail-template-shared-source-unresolved, fail-template-shown-heading-only, fail-template-shown-intro-repeat, fail-template-shown-metadata-as-body, fail-template-shown-wrong-source, fail-two-source-partial-conditional, pass-check-clean, pass-consumer-override-two-instances, pass-empty-collection, pass-grammar-forms, pass-groups, pass-hero-h1-in-section, pass-image-fold, pass-images-multi-no-alias, pass-label-value-rows, pass-literal-passthrough, pass-multi-source, pass-office-rows, pass-props-only, pass-shown-items-met-by-groups, pass-template-shared-source-slices, pass-template-shared-source-whole-source, pass-template-shown-list-member, pass-template-shown-prose-member, pass-three-families, pass-two-source-conditional-absent, pass-two-source-first-wins, pass-two-source-order, pass-two-source-reversed, synthetic-faq-lead-ins.

**Component maps in fixtures**: only five fixture dirs carry a `_component-map.json` — fail-image-alt-missing, fail-image-identity-missing, pass-image-fold, pass-images-multi-no-alias, pass-three-families — all image-fold inputs (imageVariant/imageTreatment shapes only, e.g. pass-image-fold's map has `comp-hero-service` + `comp-hero-service-image` with treatments). None declares anything like `thin_form`. The runner `verify-extract-template-family-fixtures.ts` (218 lines) writes an empty stub `{"components":{}}` when absent (lines 133-135) and always passes `--component-map` in write mode, never in check mode (lines 92-101: `run.check` pushes only `--check`).

### 6.8 `pass-template-shown-prose-member` — full shape

Three files total. `compositions/service.json`: one list-items section, `component: comp-features`, `sources: [types]`, `props` = heading/intro/items all `{ref: types}`, `shown: [heading, intro, items]`. `fixture.json`: one family, `expectStatus: pass`. `writer/service-a.md` entire body:

```
<!-- section: types -->

## Property Types

Ants nest in kitchens, wall voids and slab cracks across Harrison homes.

<!-- /section -->
```

The member writes prose only — zero list items. How it passes today: `items` produces nothing (absent key), shown `items` is blank, but `intro` is a ref-bound prop that claims the prose paragraph unit — a non-heading body unit of the same source `types` — so `renderClaimsCover` returns true and the blank finding drops. This is exactly the "passes today through collection coverage" case the design names: under the thin rule it must keep passing by gaining a fixture component map declaring `thin_form` for `comp-features`. Its sibling `pass-template-shown-list-member` is the positive control (same composition, member writes `- Ant: kitchens` / `- Roach: wall voids` list lines, items render normally). Other fixtures in this cluster: `pass-empty-collection` (items bound but NOT in shown — passes silently today, no judgment at all), `fail-shown-empty` (items shown, heading-only member, expects `SECTION_FIELD_EMPTY` + `shown:items`), `fail-template-shown-heading-only` / `-intro-repeat` / `-metadata-as-body` / `-wrong-source` (the four coverage-negative cases), `pass-shown-items-met-by-groups` (the items/groups fill rule of derive.ts line 1056), `pass-check-clean` and `fail-check-mode` (the only `check: true` fixtures; fail-check-mode expects ITEM_FIELD_MISSING, not blank-shown).

---

## 7. `check-review-edit.ts` `deriveWebsiteFindings` — check mode with no map

`.claude/skills/write-review-copy/scripts/check-review-edit.ts` lines 396-528. Invocation lines 440-452:

```ts
440        const run = spawnSync(
441          'bun',
442          [
443            EXTRACTOR,
444            '--family', template.key,
445            '--composition', join(templatesDir, template.key + '.json'),
446            '--members', membersFile,
447            '--writer-manifest', join(resolve(target), 'manifest.yaml'),
448            '--writer', resolve(target),
449            '--check',
450          ],
```

Confirmed: no `--component-map`, no `--site-media-map`, no `--out`. It consumes the stderr lines: `PAGE_DATA_MISFIT <code> ...` at line 465-481 (`COPY_SHAPE_CODES` at lines 377-386 classify copy_shape vs binding_drift — `SECTION_FIELD_EMPTY` is not in the copy-shape set, so it lands as binding_drift) and the bare `SECTION_FIELD_EMPTY: <slug>/<cid>:<role>:<field>` form at lines 483-497, also binding_drift. Because check mode runs the identical derivation, blank shown collection props produce findings here today; the design states check mode stops judging them and this consumer "stays valid".

---

## Critical exact line ranges (quick index)

| What | File | Lines |
|---|---|---|
| `shownErrors` full body | scripts/lib/page-data/derive.ts | 1020-1068 |
| blankShownCovered call in derive | scripts/lib/page-data/derive.ts | 1063-1065 |
| `collectionSpec` helper | scripts/lib/page-data/derive.ts | 99-100 |
| role spec resolution | scripts/lib/page-data/derive.ts | 422-423 |
| collection write conditions (absent-when-blank) | scripts/lib/page-data/derive.ts | 535, 615, 626, 747-749 |
| derive entry invocation + shownErrors call site | scripts/extract-template-family.ts | 628-646 |
| check/write mode arg split + INVALID_INPUT halt | scripts/extract-template-family.ts | 165-170 |
| mode-dependent inputs | scripts/extract-template-family.ts | 816-826, 598-599 |
| conditional skip logic | scripts/extract-template-family.ts | 521, 542-545, 552-555 |
| `emitMisfits` output forms | scripts/extract-template-family.ts | 334-341 |
| build-entry map forwarding | scripts/build-entry.ts | 100, 196 |
| derive-page-data map forwarding | scripts/derive-page-data.ts | 80, 121-123, 196 |
| images.ts componentMap use | scripts/lib/page-data/images.ts | 25, 54-59 |
| check-extracted-entries map requirement/load | scripts/check-extracted-entries.js | 893-895, 908, 927-929 |
| blank-shown suppressions incl. blankShownCovered | scripts/check-extracted-entries.js | 1186-1201 |
| synthesize literal write (blank arrays) | scripts/check-extracted-entries.js | 668-679 |
| checkBinding blank-shown core | design-create-compositions/scripts/lib/candidate-binding.js | 843-858 (plus 911, 938, 954) |
| blankShownCovered implementation | _shared/libraries/binding-resolution/index.js | 177-264 |
| section-contract shownFieldErrors + call | scripts/lib/composition/section-contract.js | 304-319 |
| deriveWebsiteFindings check-mode invocation | write-review-copy/scripts/check-review-edit.ts | 396-528, esp. 440-452 |
