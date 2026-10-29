# Map C: checker-false-reports (#448, #449, #452, #453, #455, #458)

Slot C, blind. HEAD checked: `867f672f` on main, 2026-10-28. No repo files changed; probes ran in /tmp scratch (removed).

Evidence tiers: T1 = ran the code on HEAD, 2026-10-28. T2 = read the code on HEAD. T3 = field report in INTAKE (consumer runs, 2026-10-27, releases 8e87f3ad / 7427df845). Note: 8e87f3ad is not an ancestor of HEAD (release branch), so no diff against it; every line the reports cite is byte-present on HEAD per grep (T2).

All six defects still exist on HEAD. All six are one-file or two-file checker fixes. None needs new machinery.

## Per issue

### #448: "Dvojnica: muhara" heading reported as unresolved-ref. Exists. T1.

Mechanism: `candidate-binding.js:163` `EXTERNAL_SCHEME = /^[a-z][a-z0-9+.-]*:/i` (no `\S` after the colon). `looksLikeRef` (:498-501) returns true for "word: rest", so the literal-value branch in `checkBinding` (:835-848) sends the heading to `refValueResolves`, which returns false at :456 on the same regex. Probe on HEAD: `checkBinding` with literal heading "Dvojnica: muhara" emits `unresolved-ref heading=Dvojnica: muhara`. Controls from the same probe: `https://…` and `mailto:…` pass (earlier branches), `ftp:files` (no space) flags, which stays correct after the fix, because a real scheme token has no space either.

The fix already exists in the other copy: `check-extracted-entries.js:87` has `/^[a-z][a-z0-9+.-]*:\S/i` with the comment about prose. The library copy was never changed. `check-extracted-entries.js` already requires candidate-binding (:69), so the two copies can become one without new wiring.

Fix shape (see D1): change the library regex to `:\S` and delete the local copy in check-extracted-entries in favor of the exported one. Changing only the library regex is safe at both library call sites: href props go through `refValueResolves` directly, where "Dvojnica: muhara" falls through to the leading-slash check and still returns false, so a prose string in an actual href prop stays flagged.

### #449: two-link writer paragraph reported unbound-unit. Exists. T2 + T1 inventory probe + T3.

Mechanism, three passes in `check-extracted-entries.js` all miss the paragraph unit:

1. Direct pass (:391-413): a paragraph certifies when one entry value fits its whole raw or stripped text. Stripped text of `[A](/a/) · [B](/b/)` is "A · B". The data holds four values (label, href, label, href). None contains "A · B".
2. Joint pass (:420-439): joins consecutive values with spaces, giving "A /a/ B /b/", which never contains "A · B" (hrefs sit between labels, separator `·` is not in the data).
3. Link pass (:462-474): certifies the two link units (label + href both present) but never the paragraph.

`auditCoverage` (:519-541) then reports the paragraph. It already has a container rule, but only for table rows: a row counts covered when all its row-parts are covered. Paragraphs with link children have no such rule. `checkBinding`'s own unbound-unit findings are suppressed in this flow (:932), so auditCoverage is the only reporter, and the fix location is unambiguous.

Trap found by probe (T1): link units do not point at their paragraph. `deriveRelations` creates them with `container = paragraph id` (candidate-binding.js:365), then `assignContainers` runs after (:414) and overwrites `container` with the current heading for every non-heading unit except table-row-parts. Probe inventory for `## Features / [A](/a/) · [B](/b/) / ## Next`: both link units show `container = feature-grid#next` (the last heading), not the paragraph. Any fix that looks up "link children of this paragraph" via `container` finds nothing until this is addressed. See D2.

Single-link paragraphs pass today because the stripped text equals the one label value. The fix must not cover a paragraph whose non-link words were dropped: the leftover text after removing the link markdown must be separator, punctuation, or whitespace only.

### #452: gate fails `<p set:html={mdInline(...)}>`, which the build rules prescribe. Exists. T1.

Writer side: `content-rendering-helpers.md` defines `mdInline` as `marked.parseInline` with the doc "No wrapping `<p>`". Hard rule 3 bans only `<p set:html={md(...)}>`; rule 4 says use mdInline "inside existing `<p>`". `component-build.md:106,125` allow mdInline for inline contexts. `marked.parseInline` emits inline HTML only, so `<p set:html={mdInline(x)}>` cannot produce nested `<p>`.

Checker side: `checkNestedParagraphSetHtml` pattern `/<p\b[^>]*set:html\s*=\s*\{md(?:Inline)?\(/g` (rendering-checks.js:16) matches both. Probe on HEAD: the mdInline file and the md file both flag; Fragment and span forms pass. The wrong rule is locked in by the fixture `fail-nested-mdinline` and the self-test assertion in `verify-astro-architecture.js:118-127`, which runs in the gate via `test:sb-arch-selftests` (framework:verify:rest-c). The gate stays green while enforcing the wrong rule.

Fix shape (D3): checker stops matching mdInline; the fixture flips to a pass case; a `<p set:html={md(...)}>` fail case must exist after the change so check 8 keeps a negative proof. The header comment (verify-astro-architecture.js:13) and the violation message name mdInline and need updating in the same pass. No writer-text change needed: the subroutine text is the correct side.

### #453: check 12 never applies map proseClasses for path-valued entries. Exists, plus two sibling defects. T1.

Main defect: `checkContentAreaClasses` keys `proseClassesByFile[entry.astroComponent]` (:175, a path like `src/components/layout/SectionWhatItIs.astro`) and looks up `proseClassesByFile[path.basename(file)]` (:187-188). Lookup always misses for path entries, so the check falls into the legacy branch and demands a `contentAreaClasses` identifier. The returned message still says `[map-parity]`, which hides which branch ran. Probe: path entry + exact prose classes inline fails with "missing contentAreaClasses".

Sibling defects, both probed on HEAD:

1. Tag scan truncates at the first `>`: `tagContent` is cut at `openingTag.indexOf('>')` (:205-206), so a Tailwind `[&>p]:` variant inside the class value ends the tag early. Probe: `class="[&>p]:mt-2 prose prose-lg"` fails, `class="prose prose-lg [&>p]:mt-2"` passes, same classes. The walk-back loop (:195-203) counts raw `<`/`>` the same way and has the same exposure.
2. `class:list` is matched only by accident: the map-parity string-includes test hits class strings inside a `class:list` array, but the legacy regex and the variable-binding extraction both require `class\s*=`, which `class:list=` never matches. Probe: `class:list={[contentAreaClasses]}` fails in legacy mode.

Also probed: basename keying has a collision mode. Two files named `SectionX.astro` in different folders both receive the one basename-keyed entry, so the unrelated file is judged against prose classes that were never its map entry.

The correct normalizer already exists in the same file: `findComponentMapEntryForFile` (:289-294) matches the project-relative path first and falls back to basename only when the declared value has no `/`. Check 12 hand-rolled its own key instead of reusing it.

Why it shipped: check 12 has no fixture and no self-test at all. `checkContentAreaClasses` appears in verify-astro-architecture.js only at import (:66) and the real run (:851). Nothing in `framework:verify` exercises it.

### #455: ref bound to an object-typed prop always reports props-misfit. Exists, and the class is wider than reported. T1.

Mechanism: the shared component loader (`_shared/libraries/component-loader/index.js:68-100`) maps any named type reference (`season: Fact`) to shape `object`. `resolvePropValue` (binding-resolution/index.js:80-101) resolves a ref to unit texts and returns a string, or a string array for array props. It can never return an object. `propsMisfit` (candidate-binding.js:519-521) flags shape `object` when the value is non-blank and not an object. So every ref-to-object binding misfits by construction. Probe on HEAD confirms: ref→object misfits, literal object→object passes.

Wider class, probed: ref→array prop whose spec carries `itemFields` (inline object-literal item type) also always misfits, because the resolver returns `string[]` and `propsMisfit` requires each item to be an object with the fields (:510-518). Named item interfaces (`Link[]`) escape only because `collectItemFields` reads fields solely from inline type literals, leaving `itemFields` empty.

The per-field escape does not exist. Probe: binding `season: {label: {ref: …}, value: {ref: …}}` is classified as a literal by `propBinding`, so the inner refs never resolve, no units are claimed, the check emits unbound-unit, and even refs to nonexistent sources produce no dangling finding. It is a hole, not a form. No section-shape contract text documents a per-field form (searched design-create-compositions and binding-resolution; the writer instructions in page-composition.md:153 describe only ref, ref-list, and literal).

The stage ordering matters: check-candidate-bindings runs at composition time, before extraction creates the actual objects. At extraction time the real object values exist as literals and the same `propsMisfit` judges them correctly (`fail-props-misfit` fixture proves the literal side). The object sensor is not missing downstream; it is duplicated too early, where its input cannot satisfy it.

### #458: render coverage halts on the analytics sink. Exists. T1 (extraction) + T2 (pairing).

Mechanism: `extractDataFiles` (data-extractor.ts:56-89) walks `src/data`, skipping `shared/`, `_`-prefixed names, `.ts`, and non-JSON. `analytics.public.json` matches no skip, so it becomes a data file. `pairDataFilesToRoutes` (route-pairing.ts:20) then halts `PAIRING_UNMATCHED_FILE` because no `.page-map.json` entry names it. Probe on HEAD with a scratch project: `extractDataFiles` returns the sink in `dataFiles`, `skippedFiles` empty.

One condition: when `src/data/_approved` exists, the walk root becomes `_approved` (:63-64) and the sink at `src/data/` root is outside the walk, so no halt. The reporting consumer hit it on every run (T3), which means their tree has no `_approved` root at coverage time. The defect is conditional, not universal.

The sink path is locked by the analytics contract: `config-schema.yaml:44` sets it as a `const`, pinned by `.claude/hooks/tests/analytics-config-contracts.test.ts:427`. Moving the sink is not an option. No other framework producer writes a fixed non-page JSON under `src/data` (searched `src/data/*.json` references across skills; the rest are page data or prohibited-bundle names). The skip list in `extractDataFiles` is the de-facto registry of non-page files, and the sink was never added to it.

## System view: why these reached consumers

- S1. Duplicated rule, fixed in one copy (#448). The scheme regex exists twice; the prose fix landed in the consumer checker only. No agreement test guards the pair. Standing design line "writer and checker share one rule definition" covers this and was not met.
- S2. Fixture encodes the checker side of a writer/checker disagreement (#452). The gate asserts mdInline-on-p fails, so the gate is green while components built to the subroutine text fail. The test proves the wrong rule.
- S3. Untested check with a hand-rolled duplicate (#453). Check 12 has zero fixtures, and it re-implements file matching that `findComponentMapEntryForFile` already does correctly in the same file for check 13.
- S4. Sensor placed before its input exists (#455). Composition refs resolve to text by design; object shape can only be judged on extracted literal data one stage later. The checker asks its own resolver for a value the resolver cannot produce.
- S5. Two contracts share one directory with no shared registry (#458). Analytics fixes a sink inside `src/data`; render coverage assumes every JSON there is page data. The skip list is where the two contracts meet, and the sink was never registered.
- S6. Recorded structure overwritten downstream (#449). The link unit's parent is recorded at creation, then clobbered by a later pass that exempts only table-row-parts. The coverage audit later grew a container rule for table rows only, so link paragraphs had neither the data nor the rule.

Common root: the fixture pools lack the consumer shapes. No fixture holds a "Label: text" heading value, a two-link line, a path-valued `astroComponent`, a ref bound to an interface prop, or an analytics sink. The one mdInline fixture asserts the wrong outcome. I ran the three directly relevant suites on HEAD (`test:check-extracted-entries`, `test:sb-arch-markdown-fields`, `validators:verify-render-coverage-fixtures`); all pass today, which is the point: the gate cannot see these six.

## Forks and picks

- D1 (#448, one regex or two). O1: change only the library regex to `:\S`, leave the check-extracted copy. O2: change the library regex and delete the local copy, exporting the one definition from candidate-binding, which check-extracted-entries already requires. Pick O2: it removes the drift class (S1) for one deleted constant. O1 is what produced this issue.
- D2 (#449, where the paragraph-to-links link comes from). O1: exempt link units from the `assignContainers` overwrite in candidate-binding (the table-row-part precedent: a container set at creation is meaningful), then add the all-link-children-covered rule to `auditCoverage` with the separator-only leftover condition. O2: leave inventory alone and re-derive paragraph links inside check-extracted-entries by re-parsing paragraph text and matching link units by label and href. O3: add a join-pass variant that compares label sequences. Pick O1: the overwrite is the root defect, the recorded parent becomes true for every consumer, and auditCoverage stays parallel to the existing table-row rule. O2 duplicates link extraction; O3 makes the join pass guess at value ordering. What O1 could break: `checkBinding` skips a unit whose container is unclaimed (:1039), so a link's skip condition changes from its heading to its paragraph. A claimed paragraph or heading expansion still claims the links first, and an unclaimed paragraph reports itself while its links skip, which is the same one-report behavior as today. The leaf must run every inventory-consuming suite to prove no finding set changes beyond the target case.
- D3 (#452, which side moves). O1: checker stops matching mdInline, fixture flips to pass. O2: writer rules change to the Fragment form and every consumer component is rewritten. Pick O1. `parseInline` cannot emit a `<p>`, so the invalid-HTML claim behind O2 is false, and O2 churns every built consumer for nothing. What O1 could break: nothing structural; `<p set:html={md(...)}>` still flags. Risk is only losing the negative proof if the fixture flip removes the last failing case (R4).
- D4 (#453, fix scope). O1: key fix only, reusing `findComponentMapEntryForFile`. O2: key fix plus `class:list` recognition plus a quote-aware tag scan (the tag ends at a `>` outside quotes and braces). O3: rewrite check 12 on a real Astro parser. Pick O2. O1 leaves two of the three reported failure modes in place (the intake shows 30 containers forced off `class:list`), so the issue stays open in practice. O3 is price without a proven need; the string scan only needs to respect quotes. What O2 could break: maps that declare bare basenames must keep working, which `findComponentMapEntryForFile` already preserves; fixture both forms plus the duplicate-basename case. Exact-string prose parity stays as designed (writer rule 2 says use the map value verbatim); it is not part of this issue.
- D5 (#455, abstain or construct). O1: the checker abstains from shape judgments its resolver cannot produce for ref-bound props (object shape, and array item-field shape), while literal values keep full misfit checking at both stages. O2: teach `resolvePropValue` to build objects from units, which needs a field mapping that does not exist for named interfaces and would be a new feature. O3: downgrade the finding to a non-counting warning, which still leaves residue on every run. Pick O1, including the array-itemFields sibling (same mechanism, one condition; the door may cut it to object-only if it wants strict #455 scope, but that leaves a proven twin false report in place). What O1 could break: a ref bound to an object prop whose section cannot really supply the fields passes composition. It is then judged on real data at extraction (`propsMisfit` on literals) and by Astro type-checking. The sensor moves to the stage that has the input; it is not deleted. Implementation note: the misfit loop (:868) sees only resolved values; it needs the bound kind from `propBound` to know a prop was ref-bound.
- D6 (#458, skip where). O1: skip the sink in `extractDataFiles` by its data-root relative path `analytics.public.json`, reason "analytics config" (upstreams the consumer's local patch). O2: skip any JSON the page map does not name, at pairing. O3: skip the pattern `*.public.json`. Pick O1. O2 deletes the sensor that catches a real page data file dropped from the page map, turning a loud halt into silent coverage loss. O3 generalizes a convention with exactly one user. What O1 could break: a page data file actually named `analytics.public.json` cannot exist, because the analytics schema reserves that path by `const`.

## Pitfalls and what removes each

- R1 (#448): the fix lands in one copy again. Removed by D1 O2 (one exported definition) plus a fixture on the finalize path that holds a "Label: text" heading and a real bad-scheme token side by side.
- R2 (#449): a blanket "paragraph covered when its links are covered" rule masks dropped prose around links ("See [A](/a/) and [B](/b/) today" with the words lost). Removed by the separator-only leftover condition and a negative fixture with real words around the links.
- R3 (#449): the `assignContainers` change shifts finding sets in other inventory consumers. Removed by running `test:check-extracted-entries`, `test:composition-rules`, `test:action-check`, and `test:hero-check` in that leaf's checks (all already in framework:verify).
- R4 (#452): flipping the fixture deletes check 8's only negative proof. Removed by keeping or adding a `<p set:html={md(...)}>` fail fixture in the same self-test.
- R5 (#453): dropping basename keying breaks maps that declare bare filenames, or keeps the duplicate-basename false match. Removed by reusing `findComponentMapEntryForFile` (path match first, basename only when the declared value has no `/`) and fixtures for path form, basename form, and duplicate basename.
- R6 (#455): abstention becomes a hole if some route never runs the extraction check. Removed by criteria that keep the literal-side misfit proven (`fail-props-misfit` stays green) and name extraction as the judging stage in the leaf design.
- R7 (#458): skipping by basename anywhere in the tree could skip a same-named file under `_approved`. Removed by matching the data-root relative path only.
- R8 (all): criteria written against the release copies drift from HEAD. Removed by writing every test against HEAD behavior; the releases are not ancestors of HEAD.

## Proposed leaf split

Five leaves. No functional dependencies between them. L1, L2, L3 all touch `candidate-binding.js` in different functions, so they can run in parallel with a likely trivial rebase at merge; if the door wants zero file overlap, run L1 first (smallest), then L2 and L3 in parallel. L4 and L5 touch no shared files and parallelize freely.

- L1 (#448): candidate-binding scheme regex + delete the check-extracted copy (D1 O2). Proof home: a new fixture in `test:check-extracted-entries` (already in framework:verify:rest-b) where a "Label: text" heading passes and a real scheme token in an href still fails. Small.
- L2 (#449): `assignContainers` link exemption in candidate-binding + the paragraph rule in `auditCoverage` (D2 O1). Proof home: `test:check-extracted-entries` fixtures: pass (two-link separator line stored as `links: Link[]`), fail (prose words around links dropped), fail (one of two links missing). Checks must add the R3 suites. Medium; the inventory change is the delicate part.
- L3 (#455): ref-bound abstention in the checkBinding misfit loop (D5 O1). Proof home needs a decision: there is no check-candidate-bindings fixture suite in the gate today. Cheapest real home is a function-level test next to `action-function-regressions.test.ts` (bun test over `buildInventory` + `checkBinding`, exactly the probe shape used here), registered in an existing script, plus `test:check-extracted-entries` staying green for the literal side. Adding a whole new fixture harness for check-candidate-bindings would be machinery this leaf does not need. Small to medium.
- L4 (#452 + #453): one leaf. Same file (`rendering-checks.js`), same self-test entry (`--self-test-markdown-fields`, in `test:sb-arch-selftests`, rest-c). Check 8 narrows to `md(` and its fixture flips with a kept md fail case; check 12 reuses `findComponentMapEntryForFile`, recognizes `class:list`, scans tags quote-aware, and gets its first fixtures inside the same self-test (avoiding new package.json wiring). Splitting #452 and #453 into two leaves is possible but they would serialize on the same test file anyway; one leaf, two criterion sets. Medium.
- L5 (#458): one skip line in `extractDataFiles` (D6 O1) plus two fixtures in the render-coverage kit (`validators:verify-render-coverage-fixtures`, rest-b): pass with the sink present in `src/data`, and a halt fixture proving an unmatched real page JSON still halts (no `PAIRING_UNMATCHED_FILE` negative fixture exists today). Small.

Suggested order if serialized at all: L1 and L5 first (smallest, unblock finalize and coverage in consumers at next release), then L4, L3, L2. This is a convenience order, not a dependency.
