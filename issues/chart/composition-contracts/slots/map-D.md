# Map D: composition-contracts

Slot D, 2026-11-21. Framework main at HEAD 0977bcd96b. Seeds #742, #743, #744, #748.

Method: I read the named files on main, diffed Buffalo Exterminators against main, and ran four Haiku surveys whose cited lines I spot-checked where a pick depends on them. I read no other map file. Nothing was edited outside this file.

Evidence tiers used below:
- `main` = better-than-training, inspected on framework main 0977bcd96b on 2026-11-21.
- `buffalo` = practitioner, read from the Buffalo Exterminators consumer repo on 2026-11-21 (run dated 2026-11-19).
- `seed` = agent-filed intake, unverified until matched to `main` or `buffalo`.
- `model` = model-knowledge, not checked here.

Paths are relative to `.claude/skills/` unless they start with `.claude/` or `issues/`.

## Picks at a glance

| Code | Seed | Pick | Fix site |
|---|---|---|---|
| F1 | #742 | The checker reads office phones from `facts/gbp-profiles.yaml` itself. `--phone` stays one main number. | `check-candidate-bindings.js`, `candidate-binding.js` contact rule, Gate 13 text |
| F2 | #743 | The publisher resolves an explicit identity through any recorded copy (bundle, brand, photo-map). The assigner label stays. | `site-media-publisher.ts` reviewed branch |
| F3 | #744 | Family key is the template file basename, not `templateType`. | `family-membership.ts`, `image-slot-assignment.ts` assign mode, one `page-assembly.md` sentence |
| F4 | #748 item 1 | Keep the lead agent's decision: form-ness from the binding, Props sweep deleted. | `candidate-binding.js` |
| F5 | #748 item 2 | Keep the built-output fragment check inside the existing href-gate, with its own repair route. | `verify-href-gate.js`, `post-build-gate.md` remediation row |

## The system

Who produces each value, who checks it, and where the check and the producer disagree.

| Value | Producer | Checker | Whom the finding blames | Defect caught late | Loop that cannot close |
|---|---|---|---|---|---|
| Contact phones | Business records (`facts/gbp-profiles.yaml` offices, prose `business/info.md`). The expected value is retyped by the finalize agent as `--phone`. | `candidate-binding.js` contact-mismatch, called only from Gate 13. | design-create-compositions | No. Same phase. | Yes on main. A second office number false-fails and no composition edit fixes it. |
| Custom `media_path` | Three writers: Step 6b mockup enrichment, direct mode (input dir is the managed tree), `targeted/missing-slots.md` (writes a pool `source_path`). | Gate 3 path safety (prefix and file exists), then `image-slot-assignment.ts`, then `site-media-publisher.ts`. | The halt names an identity, no producer. | Yes. Written in design, refused two phases later in dev-build-astro `site-media-map`. | Yes. Only a hand apply-change on consumer data closed it on Buffalo. |
| Family membership | Composer writes `templateType` and `pages`. Planner scripts fix the file name and `unit_id`. | `family-membership.ts` `resolveFamilies`. | Nobody. It exits 0. | Yes. Pages vanish silently and fall out of coverage scope. | No loop. A silent loss, which is worse. |
| Form props | Component Props (design-create-components) and the binding (composer). | `candidate-binding.js` `checkBinding`, called by Gate 12 and by dev-build-astro `check-extracted-entries.js`. | design-create-compositions or the extractor. | No. | Yes on main. 115 + 32 `blank-shown` findings on optional props nobody shows (seed). |
| Fragment ids | Component library specimens at composition time. The built page at build time. | Composition-time anchor join in `check-candidate-bindings.js`. Nothing on built output. | n/a | Yes. A dead `#id` link reaches the finished site. | Not yet. F5 adds one unless the remediation row is fixed. |

## F1. #742 phone source

### Pick

The checker reads the office phone set itself. One new path flag on `check-candidate-bindings.js` names the business data dir. The script calls the existing typed reader `readGbpProfiles` (`admin-add-business-records/scripts/business-facts.ts`) and passes `offices[].phone` plus the single `--phone` value into the contact rule as a set. The rule becomes set membership.

Reason: the expected value must not be typed by the agent whose output is being checked. The same record already feeds the writer (`write-content/subroutines/prep/extract-unit-specs.md:200` copies office phones into `inputs.offices`), so writer and checker then agree by construction.

Cost:
- Script: one flag, one read, one `Set` in the rule. `check-candidate-bindings.js` already requires `.ts` modules (`:197`, `:354`).
- Model-facing text: the Gate 13 command line and the `--phone` sentence in `finalize/composition-validator.md`, plus a `business_data_path` input in that subroutine's frontmatter. The input name already exists in `.claude/workflow/skill-dependencies.yaml:47`.
- Recordings: see F7.

### Rejected

- O1, Buffalo's hunk (agent-typed comma list). The agent both types the list and wants the finding gone. Buffalo's own notes show it chose a different list per file by hand (`_composition-notes.md:68`: both numbers on contact and locations, only the Niagara number on Niagara templates, the main number elsewhere). Buffalo changed no validator text, so its instruction still says one phone.
- O3, derive the business dir from `<asset_root>` with no new flag. In landing mode `<asset_root>` is the landing output path, not the repo root (`composition-validator.md` Gate 12 landing command paragraph). The derived path would be wrong there.
- O4, parse `business/info.md` for all phones. It is prose ("Main phone: 716-800-2847 (Buffalo and Sanborn offices)"). A parser of prose is a new fragile part.

### The third-number case

A multi-office page that wrongly shows a number belonging to no office:
- Main today: fails. So does every correct second-office number.
- O1: fails until the agent adds the number to its list. Nothing records or checks the list.
- Pick: always fails. The only ways to pass are fixing the copy or changing the business record, which is operator-owned and create-only.

### Callers

- Gate 13 is the only caller that passes contact flags (`composition-validator.md` Gate 13 command and the sentence that ends "Absent flags skip contact checks").
- `dev-build-astro/scripts/check-extracted-entries.js` calls `checkBinding` twice and passes no `businessContact` (spot-checked at the first call: `producer`, `siblings`, `authority`, `assetRoot` only).
- Landing tests pass no contact flags. Whether a live landing finalize passes `--phone` was not observed. Low confidence.
- `.claude/hooks/tests/composition-spine.test.ts:1999` passes `--phone +1-555-0100` over a recording and expects no finding.

### Evidence

- `main`: `check-candidate-bindings.js:376-378` builds `businessContact` only when a flag is present. `candidate-binding.js` contact rule compares every phone prop and `tel:` href to one `expectedPhone` after `normPhone`.
- `main`: `_shared/business-data-discovery.md` never mentions phones or offices. The validator subroutine declares no business path input.
- `buffalo`: `facts/gbp-profiles.yaml` holds three offices and two distinct numbers. `business/info.md:15-16` holds them as prose.
- `buffalo`: hunk turns `expectedPhone` into `new Set(businessContact.phone.split(',').map(normPhone))`.

### Pitfalls

- R1. Absent flags skip the rule silently, and the recorded finalize run omitted them. The pick does not remove this. Removed only if the chart decides the office set alone (no `--phone`) arms the rule. See Q1.
- R2. Set membership accepts any office number on any page. A Niagara page showing the Buffalo number passes. Main never proved right-office-on-right-page either. A template file serves many pages, so the composition-time checker cannot know the office. Not removable in this chart.
- R3. Non-local routes have no `gbp-profiles.yaml`. `factsFileExists` tells absent from malformed. Absent means an empty office set. Malformed must throw, with no fallback.
- R4. Fixture cases pin the finding text (`phone-mismatch`, `phone-format-match`, `contact-match`, `writer-phone-match`, `writer-phone-mismatch`, text `expected=15550100`). A one-member set must print the same text. Removed by keeping the single-value form when the set has one member.
- R5. After the release, a consumer habit of `--phone a,b` fails loud, because `normPhone` joins the digits. That is the 6a outcome, with no old-shape fallback. Name it in the finding line.
- R6. Three copies of the phone-normalising rule exist (`normPhone`, `build-gbp-profiles.ts:48-51`, the writer path). Stored values like `+1716-800-2847` pass `normPhone`. No change needed. Do not add a fourth.

## F2. #743 `media_path` identity

### Pick

The wrong party is the publisher's reading. In `site-media-publisher.ts`, the reviewed branch treats "explicitly bound by the composition" as "physically inside the bundle or the brand lane". Add one exact lookup after bundle and brand: the identity equals a `photo-map.json` entry's `output_path` or `source_path`, and the assignment hash equals that entry's recorded hash for the same path. Publish the entry's derivative under the verbatim identity, as the brand alias already does. Anything else still throws `SITE_MEDIA_DERIVATIVE_MISSING` by name.

Reason: all three documented writers produce a value that is legal under the composer contract and that the publisher refuses.
- Step 6b never says how a mockup `src` becomes `media_path` (`build/page-composition.md` Step 6b).
- Direct mode points the composer at the managed tree (`.claude/workflow/orchestrator/input-resolution.md:150`: `media_path = "/.spec/shared/business/media/web/photos/"`).
- `targeted/missing-slots.md` writes `media_path: <assigned.source_identity>`, which is a pool `source_path`.

A composer prose rule would fix one of the three. The three trees hold the same photo by record: `_shared/scripts/mockup-bundle.ts` `stageMockupBundle` copies each `output_path` to `assets/photos/<same relative path>` and requires the hash to equal `output_hash`. The published URL is also the same shape for both lanes (`mediaRoot + 'photos/' + rel`).

Under 4a this fixes a false check. The refused value was valid, and its bytes are recorded and hash-checked.

Cost: one branch in one file, plus tests. No composer text changes, so no re-record.

### Rejected

- O1, prose rule in Step 6b ("write the bundle copy"). The agent can still write another tree, and it is caught two phases later. Direct mode and missing-slots stay broken. It also changes a recorded family's input.
- O2, the assigner labels by evidence (a fill equal to a pool path becomes a pool assignment). I held this pick until I found the second reader of the label. `image-slot-assignment.ts:431` and `:557` exempt `pool_revision === 'reviewed'` from `shared_identity`. Tests `image-slot-assignment.test.ts:808` and `:845` pin that an explicit fill may repeat across pages. Relabeling would raise false `shared_identity` gaps, which route to the missing-slots repair, which cannot fix a photo the composer chose on purpose.
- O3, a script rewrites `media_path` to the bundle path. `image-slot-assignment.test.ts:534` pins that assign leaves `media_path` verbatim. A rewriter is a new moving part.
- O4, a composition-time gate that fails non-bundle fills. A new gate, barred by 4a, and wrong in direct mode where no bundle exists.

### Can a script derive the bundle identity

Yes, in both directions, from records that exist today. Managed path to bundle copy is a fixed prefix swap with equal bytes. `assets/provenance.json` records `{ delivered_path, source_path, derivative_hash, kind }` per copy. So no prose rule is needed. The pick uses the photo-map record at the reader that already holds all three records.

### What else reads `media_path`

- `image-slot-assignment.ts` custom fill branch and template `by_page` branch. Both label 'reviewed' and hash the bytes at the path.
- `site-media-publisher.ts` data rewrite. The verbatim composition string must equal a map identity, so the alias under the verbatim identity keeps it working.
- `dev-build-astro/scripts/extract-template-family.ts:565,580`.
- Gate 3 path safety (`kit/quickref.md` Path Safety: `/.spec/` or `/public/` prefix).
- `site-media-publisher.ts:452` and `:517` filter reviewed assignments through `containedIdentity`. The leaf must read both before adding the branch.

### Evidence

- `main`: `image-slot-assignment.ts` custom fill branch writes `{ source_identity: decl.fill, derivative_hash: sha256Hex(bytes), pool_revision: 'reviewed' }` with no tree check.
- `main`: `site-media-publisher.ts` reviewed branch tries `containedIdentity`, then the brand lane, then throws. The pool map is never read for a reviewed identity. The pool branch keys `poolBySource` by `source_path` only.
- `seed` matched to `buffalo`: 4 of 4 homepage slots named the managed tree, and the halt text matches the publisher's throw.
- `buffalo`: `assignment-manifest.json` now holds 4 reviewed slots repointed at bundle paths. That is the apply-change workaround, consumer data, not the fix (6a).

### Pitfalls

- R7. Hash meaning differs by path. For an `output_path` identity the assignment hash is the derivative's hash. For a `source_path` identity it is the original's hash, while the published bytes are the derivative. The leaf compares against `output_hash` or `source_hash` to match. Removed by one fixture per path kind.
- R8. `site-media-publisher.test.ts:897` must keep failing: a managed-tree path that no record names. It does under the pick. So must `:761` (a path outside provenance and outside the photo-map).
- R9. A stale bundle copy and a re-optimised pool file with the same name and different bytes hit `SITE_MEDIA_NAME_COLLISION` for `.webp`. That exists today and is the right loud failure. No change.
- R10. Missing-slots repair, then a rerun of `assign`, relabels a pool pick 'reviewed' with the original's hash, and today the publisher halts. By code reading only, no test covers it. The pick closes it. Add it as a fixture.
- R11. A fill named by no record is still written in design and refused in dev-build-astro prep. The halt names the identity but not the producer skill. See Q3.
- R12. Template `by_page` members carry the same label. The publisher-side pick covers them with no assigner change.

## F3. #744 family key

### Pick

The family key is the template file basename. It equals the planner `unit_id` in `manifest.yaml`, it is planned by script, and the filesystem makes it unique. Rename the field on `TemplateComposition` so it no longer says `templateType`, and let typecheck walk every reader. In `image-slot-assignment.ts` assign mode, give each template doc its own `pages` after `resolveFamilies` returns ok, as check mode already does, and drop the duplicate loader rule.

Reason: every downstream reader already assumes `templates/<family>.json`. The planner splits one type into several files on purpose (`design-create-compositions` `page-planner.md:121,225,273`). `templateType` is typed by a model and repeats across those files.

Cost:
- `family-membership.ts` loader and `families` map, `image-slot-assignment.ts` assign mode.
- One sentence in `dev-build-astro/subroutines/phases/page-assembly.md` step 2. It defines the route param as "the template composition's `templateType`, lowercased". The leaf greps for the same phrase elsewhere.
- Fixtures: none change. In every fixture the basename equals the lowercased type.

### Rejected

- O1, fail on duplicate `templateType`. It keeps a model-typed identity and blames the composer for doing what the planner asked. The repair loop could not close.
- O2, a composite key (`templateType` plus basename). Two names for one thing.
- O3, key by a `unit_id` read from `_composition-plan.yaml`. That file is written by prose only, has no schema, and no runtime script parses it. Its `template_types.types[].type` does equal the stem on Buffalo. The basename gives the same value with no new parser.

### What breaks for templateType-keyed readers

- B1. `image-slot-assignment.ts` assign mode joins on `resolved.families` by `templateType`. Today every file sharing a type gets the surviving file's page list. Fixed by the pick.
- B2. `dev-build-emdash/scripts/lib/route-families.ts` imports `loadCompositions` and keeps the first file per type. `build-seed.ts` keeps the last and assumes the basename equals the raw type. The rename breaks their typecheck, which forces a visit. See the split, L4.
- B3. `finalize/coverage.md` scopes coverage to the resolved sets. Lost pages were invisible. Fixed as a consequence.
- B4. `_shared/scripts/unit-outcomes.ts:396` `script_families` and `extract-template-family.ts` (`--family <slug> --composition <file>`) already take explicit files. Unchanged in behavior where basename equals type.
- B5. Error text `EMPTY_FAMILY` and `PAGE_IN_TWO_FAMILIES` names two files by one shared type today ("families service-location service-location"). Basenames make the message usable.

### Evidence

- `main`: `family-membership.ts:177` builds `families` with `Object.fromEntries` over `templateType`, so a later file with the same type overwrites. `:194-206` says "templateType (lowercased) wins over basename".
- `main`, Haiku probe: two files typed `SERVICE-LOCATION` with disjoint pages exit 0, and one file's pages vanish from all three output sets.
- `buffalo`: 10 template files, six typed `SERVICE-LOCATION` (17, 5, 6, 29, 15, 16 pages), two typed `LOCATION`. `manifest.yaml` `unit_id` equals the basename for all ten.
- `buffalo`: templates declare no image slots, so the assign-mode corruption (B1) is proven by code reading, not by Buffalo data.
- The seed understates the impact. `families` is consumed in process by `assignImageSlots`, and coverage scope drops the lost pages.

### Pitfalls

- R13. A consumer built on the old key has `src/data/_approved/<family>/` folders and route files under old names. 6a applies: no migration. The finding line names the re-copy and the rebuild.
- R14. `page-assembly.md` assigns route params "over the family keys in sorted order" with a numeric suffix on collision. More keys change which family gets which param on a rebuild. Harmless for a clean build. Covered by the existing rule.
- R15. `.claude/hooks/tests/family-membership-spine.test.ts:524-547` runs the live resolver over a recording and expects `out.families['service']`. It stays green only while the recorded file is `templates/service.json`. The leaf confirms this before the rename.
- R16. `template-composition.md` never says what `templateType` a split unit writes. Under the pick nobody reads it for identity, so no text is needed. Do not add one.
- R17. Multiple root rest routes, one per family, grow from 4 to 10 on Buffalo. Astro static builds allow this when the emitted paths differ (`model`). The existing one-family-per-route-file rule already covers it.

## F4. #748 item 1, form-ness

### Pick

Keep the lead agent's decision. `isForm` reads the binding (`shown` plus bound props), and the Props-wide action/submit sweep is deleted. The `shown` loop already checks every shown prop and honors `outside`.

Reason: nothing on main or in a lock contradicts it, and it removes a check instead of adding one. The file's own comment says Props must stay out of the test, and the code on main contradicts it (`candidate-binding.js:790`). `lib/action-check.js` already reads `binding.shown` for the same question.

Cost: two hunks in one function, one new fixture case (`form-optional-unshown`, Buffalo-only today).

### Rejected

- O1, keep the sweep and exempt optional props. Form-ness would still be a property of the component, so one component serving form and formless variants keeps failing.
- O2, wait for `loader-props-forms`. Not a dependency. Binding-side `isForm` no longer reads loader output for this decision.

### Evidence

- `main`: `:790` `Object.keys(props).some(...)`. `:898-905` sweep requires every action/submit prop in Props to be bound unless in `outside`.
- `buffalo`: `isForm = [...shown, ...Object.keys(bindingProps)].some(...)`, sweep gone. Notes say all gates 0 to 13 pass.
- `seed`: 115 + 32 false `blank-shown` findings through `check-extracted-entries.js`.

### Pitfalls

- R18. `isForm` also picks the branch for href props. A form-capable component rendered formless now takes the link-CTA branch, which requires every required, bound or label-used href prop to be bound and to resolve. That is stricter than before for those sections. New `blank-shown` or `unresolved-ref` findings can appear, in Gate 12 and in `check-extracted-entries.js`. Removed by a fixture for "form-capable component, formless binding, unresolved href", and by running the live replays in F8. A flipped verdict on a recording is a finding to report, not a recording edit.
- R19. A component with a required `action` prop that the binding neither shows nor binds now passes this rule. I found no other composition-time rule for it. Removed by a fixture that names what catches it (the `shown` rule, the build, or nothing). If nothing does, that is a chart question, not a silent gap.
- R20. `action-check.js` keeps its own copies of the three name patterns ("Keep in sync"). The action fixture suite is the agreement test. No change.
- R21. Do not port the `looksLikeRef` hunk (owned by `path-like-copy`) or the `sectionComponent` hunk (owned by `variant-component-lookup`).

## F5. #748 item 2, missing fragment

### Pick

Keep the built-output check inside the existing href-gate. No new gate. Add a remediation row for `missing-fragment` that routes a composition-caused dead link to design-create-compositions.

Reason, under 4a: nothing else catches it. I checked each candidate.
- Composition time: `check-candidate-bindings.js` (`--component-library` path, `:413-426` and `:574-596`) joins every inner id of every mounted `comp-*` specimen into the route's anchors, whichever variant the binding renders. It is an upper bound, so `#inspection-form` passes when the rendered variant has no form.
- Extraction: `check-extracted-entries.js` `leafTargetVerdict` accepts any non-empty fragment.
- Build: `dev-build-astro/scripts/lib/link-resolution.js` `hrefTarget` drops fragments (`:249`, `:258`).
- No script under `dev-build-astro/scripts/` parses ids from built HTML (grep, 2026-11-21).
- `finished-site-review.md` has no fragment or anchor wording (grep, 2026-11-21).

The seed's `Not in scope` rules out the composition-time variant-aware check. Main agrees it is not buildable now: `lib/architecture/composition-page-map-resolver.js` `sectionComponent` knows only the `image` variant, so no form-variant specimen exists to resolve against.

Cost: one hunk and one self-test case in `verify-href-gate.js`, one remediation row in `subroutines/phases/post-build-gate.md`. `node-html-parser` is already a dependency.

### Rejected

- O1, fix the composition-time check instead. Ruled out by the seed and by the missing variant data. It also would not see ids added or dropped at build.
- O2, a separate fragment gate. A new gate where an existing one already walks every built href.
- O3, drop the check. A dead form link then ships on a lead-generation site with nothing to catch it.

### Evidence

- `main`: `verify-href-gate.js` main loop treats `#...` as skip and `/route#frag` as a pathname only.
- `buffalo`: hunk adds `pageIds`, `fragmentTarget` (null for an empty id or `top`), `idsByPathname`, the finding `HREF_TARGET_MISSING:<page>:<href>:missing-fragment`, and self-test case `fragment-targets`.
- `main`: `verification-gates.json` gate `href-gate` is blocking. `dev-build-emdash/verification-gates.json:113` runs the same script.

### Pitfalls

- R22. Wrong repair. `post-build-gate.md` tells the agent to "Replace each named href with its final URL at its origin: the site's source data files and components". For a composition that never shows the form, that edit diverges the data from the composition and the finding returns on the next extraction. Removed by the new remediation row. This is the loop the chart must not create.
- R23. False pass. Buffalo's hunk checks only when the fragment's pathname is an exact built pathname (`idsByPathname.has`). Trailing-slash variants and redirected routes are skipped silently. Removed by resolving the fragment against the page that `resolveHref` already accepted for that href.
- R24. False finding. An id rendered only by a `client:only` island is absent from built HTML (`model`, and `islands-patterns.md:55,80` names the directive). Removed by a self-test case, and by the leaf stating the rule: a link target id must be server-rendered.
- R25. dev-build-emdash runs the same gate. Server-rendered pages have no built file, so the guard skips them. That is a silent skip in a second builder. State it in the leaf. Do not widen the leaf to fix emdash.
- R26. Finding volume. One dead id in shared chrome fails every page. `HREF_TARGET_GROUPED` exists for this. The leaf checks the new detail groups the same way.
- R27. `top` and the empty fragment are exempt in Buffalo's hunk. Skip-link targets such as `#main` are real ids and must exist. Add one self-test case each.

## F6. Overlap with handed leaves

Same function, or only the same file? A dependency exists only where one leaf consumes another's output.

| Handed leaf | Its surface | Touches this chart's functions | Consumed-output dependency |
|---|---|---|---|
| `extracted-entries-truth/path-like-copy` | `looksLikeRef` in `candidate-binding.js`, `checkLeafTargets` | Same file as F1 and F4, different function | No |
| `extracted-entries-truth/variant-component-lookup` | Component selection in `check-candidate-bindings.js` and `check-extracted-entries.js` through `sectionComponent` | Same file as F1, different hunk | No |
| `extracted-entries-truth/loader-props-forms` | `_shared/libraries/component-loader` `tsTypeShape`, `loadComponentProps` | Changes `componentPropsFor` results that `checkBinding` reads | No for F4. Binding-side `isForm` stops reading Props for form-ness. R18's href branch still reads Props, so the two leaves can shift each other's findings, but neither needs the other to be checkable. |
| `extracted-entries-truth/shown-rule-one-definition` | Blank-shown handling in `check-extracted-entries.js`, `section-contract.js`, a new shared predicate | Not `candidate-binding.js`. Same finding name (`blank-shown`) as F4 from a different rule | No. The brief did not name this leaf. Both change which `blank-shown` findings the entry checker prints, so their fixtures must not assert each other's counts. |
| `form-component-wiring` | Prompts and one fixture | None of this chart's files | No |
| `forms-script-declaration/forms-declared-by-script` | New `declare-forms.ts`, finalize prose | None | No |
| `forms-script-declaration/form-declarations-gate` | `verification-gates.json`, `post-build-gate.md`, the exclusion list in `gate-route-binding-replay.test.ts` | Same two files as F5, different rows | No |
| `planned-status-routes/status-page-schema-graph` | `post-build-gate.md`, reads `fileUrl` used by `verify-href-gate.js` | Same file as F5 | No |
| `extraction-finding-owners/*` | `check-extracted-entries.js` `main` and `report`, `coverage.md` | None of this chart's functions | No |

No open leaf names `action-check.js`, `image-slot-assignment.ts`, `site-media-publisher.ts`, `composition-validator.md` or `page-composition.md`.

Result: no blocked-by edge from this chart onto a handed leaf. File overlap is a merge-order matter only: `candidate-binding.js` (three leaves), `check-candidate-bindings.js` (two), `post-build-gate.md` (three).

## F7. Recordings

Fact first: no replay test compares a recording to the live text of `composition-validator.md`, `page-composition.md`, `template-composition.md` or a compositions kit file (`.claude/hooks/tests/composition-spine.test.ts:133`: "a later pin change does not re-record it"). An edit breaks no test. The recordings go stale by content only.

Which pick changes a model-facing input:

| Pick | Model-facing edit | Recordings that embed that file | Re-record owed under 5a |
|---|---|---|---|
| F1 | Gate 13 command and sentence, one input in `composition-validator.md` | composition-spine `finalize`, `landing/finalize`, `stage-2`. declared-surfaces `composer` | Yes by the rule as written. See Q2. |
| F2 | None | n/a | No |
| F3 | One sentence in `page-assembly.md` step 2 | composition-spine `stage-10`, schema-spine `worker` | Already owed by assembly-finalize. Add this leaf to those drafts' blocked-by. |
| F4 | None expected. The leaf confirms no validator or kit text describes the Props sweep. | n/a | No |
| F5 | One remediation row in `post-build-gate.md`, the gate description in `verification-gates.json` | gate-route-binding `build-verify` | The replay excludes `verify-href-gate.js` from its command comparison. The delivered prompt still changes. Add this leaf to the held `gate-route-binding-rerecord` blocked-by. No new re-record leaf. |

Live scripts run over recorded output, so these replays can turn red on a behavior change and need no paid run:
- `composition-spine.test.ts:968` and `:1991` spawn `check-candidate-bindings.js` on recorded compositions and expect no findings. F1 keeps `:1999` green (one number, in the set). F4 can flip it (R18).
- `family-membership-spine.test.ts:524-547` runs the live resolver (R15).
- `media-intake-spine.test.ts:209-250` runs live `image-slot-assignment.ts check`. Check mode is unchanged by F2 and F3.

Per the N1 corrections, a re-record leaf stays where it was first drafted and gains blocked-by. So this chart drafts at most one new re-record leaf, and only if Q2 says the composition-validator edit needs it.

## F8. Split

One leaf per outcome that can be checked alone. Blocked-by only where an output is consumed.

| Leaf | Outcome | Seed | Blocked-by |
|---|---|---|---|
| L1 `office-phones-from-records` | A correct second-office number passes, a number in no record fails, with no agent-typed list | #742 | none |
| L2 `explicit-photo-identity` | An explicit `media_path` naming any recorded copy of a pool photo publishes, and an unrecorded path fails by name | #743 | none |
| L3 `family-key-basename` | Two template files sharing a type keep all their pages in the resolver, the assigner and coverage | #744 | none |
| L4 `emdash-family-key` | dev-build-emdash route families and seed keep both files of a shared type | #744 | L3 (consumes the renamed loader field) |
| L5 `binding-side-form-rule` | An unshown optional `action?` or `submitLabel?` gives 0 findings, a shown blank `submitLabel` still fails | #748 item 1 | none |
| L6 `built-fragment-targets` | A fragment link to an id the built page lacks fails href-gate, and its remediation names the right owner | #748 item 2 | none |

Notes:
- L4 is a separate leaf only because its outcome is checked in a different builder. If L3's rename leaves `route-families.ts` and `build-seed.ts` failing typecheck, L3 cannot merge alone. Then fold L4 into L3. The chart decides after reading those two files. See Q4.
- #748 completes when L5 and L6 both land. One completion owner, two leaves, per signpost 1a.
- L5 and L1 both edit `checkBinding`. That is file overlap, not a dependency.

## F9. Proof

No paid or live run. Consumer data is evidence only.

| Leaf | Proof |
|---|---|
| L1 | New action-check fixture cases: two offices and both numbers pass, a third number fails, a single `--phone` with no records behaves as today, a malformed record file throws. `bun test --isolate ./.claude/skills/design-create-compositions/test/`, `verify-composition-rules-fixtures.js` (it requires the validator to keep `--component-library` in each gate command and its `HALT:` strings), `composition-spine.test.ts`. |
| L2 | `site-media-publisher.test.ts`: an `output_path` identity and a `source_path` identity each publish, a hash mismatch fails by name, `:897` and `:761` still fail, the data rewrite still maps the verbatim string. `image-slot-assignment.test.ts` unchanged. |
| L3 | New fixture: two templates, one type, disjoint pages, through `family-membership.ts check` and `image-slot-assignment.ts assign`. One shared page still fails and names both files. `family-resolver.test.ts`, `family-artifact.test.ts`, `family-secondary-conflicts.test.ts`, `family-membership-spine.test.ts`, `reader-consistency.test.ts`, `build-routes.test.ts`, `bun run hooks:typecheck`. |
| L4 | `route-families` and `build-seed` tests with the same two-file fixture. |
| L5 | `form-optional-unshown` case ported as a synthetic fixture, a shown blank `submitLabel` case, the R18 and R19 cases. `bun run test:check-extracted-entries`, `composition-spine.test.ts`, `writer-proof.test.ts`. |
| L6 | href-gate self-test with `fragment-targets`, plus trailing-slash, `client:only` and skip-link cases. `gate-route-binding-replay.test.ts` stays green because the gate list is unchanged. |
| All | `bun run hooks:verify`. Each new case fails on main and passes after. |

`contracts-verify.ts` fails on a stale `.claude/workflow/skill-dependencies.yaml`. L1 adds a subroutine input, so L1 regenerates that file. Whether frontmatter feeds it was not checked. Low confidence.

## Questions the chart should ask

- Q1. Should the office set alone arm the contact rule when `--phone` is absent? Today absent flags skip the rule, and the recorded finalize run passed none. My pick: yes when the records flag is given, because a rule that the agent can switch off by omission checks nothing. Cost: more Gate 13 text.
- Q2. Does the F1 edit to `composition-validator.md` owe a paid re-record of composition-spine `finalize`, `landing/finalize` and `stage-2`, and of declared-surfaces `composer`? The rule says yes. No open leaf anywhere re-records declared-surfaces `composer`, image-slot-assignment `repair` or apply-change-routes `compositions`. My pick: widen the held `composition-spine-rerecord` draft by these stages and add L1 to its blocked-by. Record declared-surfaces `composer` as stale by content with a named owner, not as a silent gap.
- Q3. `SITE_MEDIA_DERIVATIVE_MISSING` names an identity but no producer skill. After F2, the remaining case is a path no record names. Should the finding name design-create-compositions so the repair goes to the phase that wrote it? Not covered by any seed.
- Q4. Does L3's rename leave dev-build-emdash compiling? If not, L4 folds into L3.
- Q5. `composition-validator.md` Gate 0 says family-membership errors go to stderr. The code writes stdout. Outside these seeds. Seed it or leave it, but do not fix it inside L3.
- Q6. The main phone lives only in prose (`business/info.md`). A structured main-contact record would remove the last agent-typed expected value. New capability, out of this chart. Worth a seed.

## Low confidence

- Whether a live landing finalize run passes `--phone` (F1 callers).
- R10, the missing-slots then re-assign halt. Code reading only.
- R17 and R24. `model` tier.
- The Haiku recording table rests on title-string grep. A recording holding part of a file without its title line would be missed.
- B2's emdash collision behavior comes from a Haiku survey. I did not open those two files.

## What matters most

Two picks differ from the obvious port. F2: do not add a composer rule and do not relabel in the assigner. The 'reviewed' label has a second reader (`shared_identity` exemption), so the publisher's reading is the fix site. F5: the Buffalo hunk is right, but the existing remediation text sends the repair to the wrong owner and would create a loop. F3 is the widest change because the key rename reaches a second builder.
