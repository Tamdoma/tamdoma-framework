# Review B: offer-join-deploy

Verdict: **fix**. Ten blocking findings below.

Base: `37ca7c8d231cb6d030451097d692de0b79b553c5`
Reviewed head: `62e214d468e5518fb52a7710ec79e7c375843562`
Phase: initial `check.review`, slot B, 2026-09-30.

Read the plan, implementation notes, design, report, grounding index and affected behavior docs before reviewing the diff. This leaf has `debate: no`, so no positions/rebuttal artifacts exist. No peer review was read and no peer was contacted. Reviewed code was not edited.

## Fixes

### F1. Reserve the privacy route that assembly can create

Priority: P1. Criteria: AC5 privacy split and AC7 declared-additions gate. Decisions D8/D9 and the design's writer/checker agreement require the generated offer routes to agree with `offers.yaml`.

`dev-build-astro/scripts/reserve-offer.ts:78` never reserves `/<slug>/privacy` or its sitemap URL. `subroutines/phases/page-assembly.md:110` requires that page when vendors or purposes differ. No subsequent writer declares that route.

Reproduction used the real `reserveOffer`, `captureSite` and `compareSites`: reserve `offer-b`, keep the existing `/` identical, then add the declared `/offer-b` and the required `/offer-b/privacy`. Result:

```json
{"pass":false,"routesCompared":1,"notBuilt":[],"diffs":[{"route":"/offer-b/privacy","kind":"undeclared","detail":"route built in candidate but not present live and not a declared route"}]}
```

The supported privacy split cannot pass join prep. Declare its route and sitemap addition through the reservation contract, and exercise this output through the actual gate. The current privacy fixture writes the page but never feeds it to that checker.

### F2. Carry offer scope through content finalization and media integration

Priority: P1. Criterion: AC5, specifically writes only under `src/offers/<slug>/` and `public/offers/<slug>/`, with shared data unchanged.

The changed extraction contract moves data to the offer root, but the blueprint still routes `data-extraction-finalize` to `finalize/content-extraction-finalize.md`. That procedure has no offer-scoped behavior. It invokes media integration using shared paths at lines 69-89, writes `src/data/shared/team-directory.json`, and its hero gate searches only `src/data/...` at lines 117-120.

Concrete media case: an existing hub has `src/data/pages/home.json`, the new offer has `src/offers/offer-b/data/pages/home.json`, and its media manifest contains `pages/home`. `phases/media-asset-integration.md:232-245` selects and overwrites the hub file, leaving the offer file untouched. The same procedure copies brand files into `public/images/brand/` at line 129 and provisions photos outside the reserved public folder. This is a trace of the actual agent procedures, not an executed agent run.

Extend the scope through these existing finalize calls and their checks. Include a media-bearing two-offer case that verifies the existing data and assets remain identical. The current scoping model does not execute this finalize path.

### F3. Make the font checker consume the scoped note

Priority: P1. Criterion: AC5 scoped fonts. The changed font procedure explicitly requires checks 20-21 after writing the scoped note.

`phases/font-setup.md:60` and `:166` claim verification resolves `src/offers/<slug>/font-delivery.json`. The actual `scripts/lib/architecture/css-checks.js:169` reads only `<project>/font-delivery.json`, and `verify-astro-architecture.js:789` passes only the project root. Neither has offer support.

Called the real `checkFontDeliveryEvidence` on a project containing `src/offers/offer-b/font-delivery.json` and built HTML. Result:

```json
{"ok":false,"files":[],"message":"Missing note: font-delivery.json not found at project root"}
```

A hub with an old root note also rejects a new offer's font family as undeclared because the checker scans all built CSS against only that old note. Implement the documented reader behavior and verify scoped notes with the real checker, rather than the fixture's independent font-writing model.

### F4. Detect a branch move during the deployment wait

Priority: P1. Criterion: AC9, `JOIN_HEAD_MOVED` on a moved production head. This concerns an ordinary production-branch push, separate from the accepted manual-deploy/rollback correlation limit.

`deploy-core.ts:1553` reads the production head once, before `pollJoinDeployment`. After the potentially long wait, it never checks the head again and persists the candidate as `live_commit_sha`.

Reproduction called the real `runJoinBringUp` with real REST clients over stubbed external fetch responses. The initial branch read returned the prepared candidate. During the deployment-list response, the production head moved to `cccccccccccccccccccccccccccccccccccccccc`, and that response returned the later deployment. All route probes returned 200. The function completed, made exactly one head read, and recorded the old candidate `0449f63f372df223fbb91827da0b4762e71d64af` as live.

Recheck the production head after the wait and before accepting the deployment/advancing live evidence. Add a moved-head-during-poll case to the existing tests. The current test moves the head before bring-up starts, so it misses this case.

### F5. Preserve existing sitemap origins in comparison

Priority: P1. Criterion: AC7, only declared sitemap additions may differ.

`unchanged-output.ts:144-152` discards each `<loc>` URL's origin and keeps only `pathname + search`. Join bring-up/go-live do not run the create flow's sitemap-host verifier, so this loss is not checked later.

Real captures of identical HTML with a sitemap changed from `https://hub.example.com/` to `https://unrelated.example.com/`, with no declared additions, produced:

```json
{"pass":true,"routesCompared":1,"notBuilt":[],"diffs":[]}
```

Changing every existing sitemap URL to another domain can ship through this gate. Preserve the existing full URLs while matching allowed new route declarations against the appropriate origin. Add this wrong-host case to the real capture/gate fixtures.

### F6. Normalize relative loaded-asset references

Priority: P2. Criterion: AC7, the renamed-asset/same-bytes case must pass. Design normalization replaces each loaded URL reference, and nothing else.

`unchanged-output.ts:229-239` replaces only the absolute response URL and its root-relative pathname. It does not resolve a reference such as `assets/old.css` in the HTML.

Real capture/gate reproduction: existing `/` loads `<link rel=stylesheet href=assets/old.css>`; candidate changes only that reference to `assets/new.css`, with byte-identical CSS. No additions were declared. Result:

```json
{"pass":false,"routesCompared":1,"notBuilt":[],"diffs":[{"route":"/","kind":"html","detail":"normalized markup differs"}]}
```

Normalize the actual references relative to the document URL. Cover relative references as well as the current fixture's root-relative references.

### F7. List request-time routes in actual join-prep evidence

Priority: P2. Criterion: AC7, request-time routes must be listed as `not_built`. This is the documented gate limitation for runtime hubs.

`deploy-core.ts:1464-1468` captures both sides only from their dist directories. `captureSite` discovers only HTML files at `unchanged-output.ts:256`. A running route absent from both builds therefore never enters either route set, so `compareSites` cannot report it.

Reproduction executed the real `runJoinPrep`, `buildAtCommit`, captures and comparison in an isolated two-commit repository. The config's known running route was `/runtime-page`, with no built HTML for it. The candidate added a declared offer. Gate evidence was:

```json
{"pass":true,"routesCompared":1,"notBuilt":[],"diffs":[]}
```

Carry known running routes into the actual prep comparison and report those absent from build output. Retain the blocking behavior for deletion of a route that was previously built. The request-time fixture tests a served live capture, but production prep never uses that route inventory.

### F8. Reject collisions with existing endpoint routes

Priority: P2. Criterion: AC4, reservation refuses routes already present in the site.

`reserve-offer.ts:87-95` recognizes only `.astro` and `.md` source files. It ignores an existing Astro endpoint route, and does not inspect built routes.

Created `src/pages/offer-b.ts` containing a prerendered `GET` handler, then called the real `reserveOffer` for `offer-b`. It returned `ok: true`, declared `/offer-b`, and wrote `offers.yaml`, despite the existing route. The report acknowledges this restriction, but the approved collision criterion contains no such exception.

Check the site's actual route inventory or cover its supported route source forms. Add a collision fixture for an endpoint route and confirm the reservation file stays untouched on refusal.

### F9. Keep form_entries consistent with the agreed interface

Priority: P2. Criteria: AC6/AC7 and D10. The binding design's Interfaces section explicitly says `form_entries` contains `forms.yaml` entry keys, with `[offer-b-lead]` as its example.

`finalize/forms-declaration.md:76` instead replaces these keys with provider `form_id` values. Its fixture model makes the same replacement at `test/offer-forms/run-fixtures.ts:196`. The saved AC13 `offers.yaml` contains `twkw2eee6` rather than the agreed `offer-b-lead` key. The reservation procedure still says finalize replaces the placeholder with form keys.

The checker also adopts the incompatible meaning: `unchanged-output.ts:361` uses `action.includes(entry)`, but a Formspark action contains the provider ID, not the form key carried by `_redirect`. This is a writer/reader contract change, not a wording preference.

Keep the agreed entry-key meaning and make the gate resolve/check that declaration consistently. Exercise the reservation/finalize output with its real reader instead of adjusting both fixture sides to provider IDs.

### F10. Correct the documented failed-hub mode rule

Priority: P2. Criterion: AC2, a recorded hub that fails verification halts and must never fall back to create.

`advertising-landing-page.md:822` says a bound offer "without a verifying hub runs create mode". This includes the recorded-but-failing case, which the runtime correctly halts with `HUB_CHECK_FAILED`. The deploy skill documents the correct halt rule.

State separately that no recorded hub selects create, while a recorded hub that fails verification halts. The blueprint currently teaches the wrong recovery behavior for the central safety rule.

## Verification

- V1. Final-head configured checks: `AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify` passed. Parity: 17 pass, 0 fail. Contracts: ok, with the existing `test-audit-backlink-portfolio` warnings. This also executes the configured `test`/`test_changed` check bodies.
- V2. Final-head `bun run hooks:selftest` passed: 1,974 tests, 0 failures, 11,218 assertions, 127 files, 85.97 seconds. Rechecked final-head evidence after the report's two slow-run repairs. Existing deploy-core and fixture suite results in the report were reused where no new concern required a rerun.
- V3. Seven isolated functional reproductions above ran the actual affected functions. Browser captures used headless Chromium. F4 stubbed external responses, not the unit under test. F7 used real git worktrees, installs and builds. F2 is a static trace of agent procedures. F9/F10 are direct contract/document disagreements.
- V4. Live surface: fetched `/`, `/privacy`, and index, variant, disclaimer and thank-you routes for both offers on `https://offer-test-hub.tamdoma.ai`. All ten returned HTTP 200 with HTML. Offer-a index/variant contained its own `xRuzB3IVL` action and offer-b index/variant contained `twkw2eee6`. No form submission was made.
- V5. Read the retained AC13 prep, hub, gate, bring-up, go-live, offers and deploy artifacts. The happy-path gate passed and deployed candidate `f3378bf0711d4d95f5e5436f0a27e07f4f2c4400` has ten passing route statuses. That static happy path does not cover the findings above.
- V6. No `AREA.md` is changed in this diff, so no changed-area path inventory applies. Followed the grounding index, both skill entry points and affected/unchanged procedures and checker pointers. F2/F3/F10 identify inaccurate or incompatible documented behavior. No index edits are required by the observed file additions. Checked the cited subprocess/type-fixture lesson claims against their history and implementation. `learnings/LESSONS.md` was consulted only to format the required new lesson entry after reaching the verdict, not as review input.
- V7. All reproduction repositories and scripts were temporary and removed. Worktree remains clean at the reviewed head. One lesson/history entry was written under the registered checkout's `learnings/`, left uncommitted for the operator.

Request: `check.fix` for F1-F10. No operator blocker and no unresolved question.

## Repair re-check, 2026-09-30

Verdict: **fix**. Six blockers remain: F2, F3, F6, F11, F12 and F13.

Repair base (previous reviewed head): `62e214d468e5518fb52a7710ec79e7c375843562`
Reviewed repair head: `3700a59e1016b0faa93a512349859ec0ff372b1c`

Inspected only the repair diff and the affected writer/reader paths needed to confirm the original findings. F11-F13 are defects introduced by this repair. No peer review was opened, no peer was contacted, and no implementation code was edited.

### Original finding status

| Finding | Status | Evidence |
| --- | --- | --- |
| F1 | Resolved for its original own-privacy case | Reservation now declares the privacy route and sitemap addition. Its new shared-privacy regression is F11. |
| F2 | Partly repaired | Finalize data, hero checks and the parent media instructions now scope outputs. The mandatory delegated photo copier still receives the project root and writes shared paths. |
| F3 | Partly repaired | Scoped note selection and CLI forwarding work. The reader still checks all hub fonts against only that offer's note. |
| F4 | Resolved | Head is checked after deployment polling. The moved-head-during-poll test passes. |
| F5 | Resolved | Full sitemap locs are preserved and existing-file origins constrain additions. The reported wrong-host fixture passes. |
| F6 | Partly repaired | Plain relative references normalize. Loaded `../` references still falsely fail the identical-bytes case. |
| F7 | Resolved | Prep passes known routes to the gate. Real prep tests confirm missing-in-both routes become `notBuilt`, while a deleted previously built route still halts. |
| F8 | Resolved | Reservation scans routed page and endpoint extensions. The endpoint collision fixture passes. |
| F9 | Resolved for its original key-contract disagreement | Writer, model and gate now use form entry keys. The new extractor's scope defect is F13. |
| F10 | Resolved | Blueprint distinguishes no hub from a recorded hub that fails verification and requires the latter to halt. |

### F2. Forward the offer destination through photo provisioning

Priority: P1. Criterion: AC5, writes only under the offer folders and shared assets remain byte-identical.

The scoped parent instructions at `dev-build-astro/subroutines/phases/media-asset-integration.md:67-77` repair data mapping and direct brand delivery. However, Step 1A still mandates reading/executing the resolver with `target_base_path = project root` at lines 116-120. Step 1B likewise calls the preparation helper with the project root at lines 132-134. Neither call supplies an offer destination.

The unchanged resolver forwards that argument to the preparation helper (`_shared/subroutines/media/resolve-assets.md:50-57`). Its copy contract is `<target_base_path>/public/images/<subdir>/`, preserving source names and overwriting existing files (`_shared/subroutines/prep/media-asset-preparation.md:66-80`). It accepts no offer scope or destination override.

Concrete trace: an offer source contains `hero/banner.webp`, and the hub already has `public/images/hero/banner.webp`. Following either mandatory provisioning call with the supplied project root overwrites the hub file. It does not create `public/offers/offer-b/images/hero/banner.webp`. The parent's scoped summary and the delegated writer contract disagree. This is a trace of agent procedures, not an executed agent run.

The new media fixture synthesizes scoped bytes itself at `test/offer-scoping/run-fixtures.ts:207-223`; it does not exercise either delegated provisioning contract. Carry the destination through those calls and their verification so the existing copy authority can satisfy the scoped contract.

### F3. Validate a scoped note against the correct font inventory

Priority: P1. Criterion: AC5, offer-scoped fonts in a multi-offer hub.

`dev-build-astro/scripts/lib/architecture/css-checks.js:168-173` now selects the offer note. Lines 196-198 still collect every stylesheet in `dist`, and lines 272-278 reject every family absent from that one note.

Called the real `checkFontDeliveryEvidence(projectRoot, { offerSlug: "offer-b" })` on a hub with a valid root note declaring `HubFont`, a valid offer-b note declaring `OfferFont`, and built font faces/files for both. Result:

```json
{"ok":false,"files":[{"detail":"dist @font-face family \"HubFont\" is undeclared in font-delivery.json"}],"message":"Font delivery evidence failed: dist @font-face family \"HubFont\" is undeclared in font-delivery.json"}
```

Selecting the scoped note alone reverses the original mismatch: another valid hub font is now undeclared. Align the checked inventory with its declarations while retaining undeclared-font detection. The new scoped-success selftest uses an empty font list without another offer's font, so it misses this case.

### F6. Normalize loaded parent-relative references

Priority: P2. Criterion: AC7 and D11, renamed loaded assets with identical bytes pass and only their references normalize.

`unchanged-output.ts:238-258` now constructs relative needles, but line 252 excludes dot-prefixed paths. Real Chromium captures for `/offer-a/v/a` used `<link rel="stylesheet" href="../shared/old.css"><h1>hub</h1>` and the candidate's identical stylesheet at `../shared/new.css`. Both files were loaded and their bytes matched. The real comparison returned:

```json
{"pass":false,"routesCompared":1,"notBuilt":[],"diffs":[{"route":"/offer-a/v/a","kind":"html","detail":"normalized markup differs"}]}
```

The added ponytail comment and repair note describe this ceiling but do not satisfy the agreed normalization contract. Resolve actual loaded references rather than requiring authors to rewrite valid relative URLs as absolute ones.

### F11. Do not require an optional privacy page to return 200

Priority: P1. Criteria: AC5 privacy sharing, AC9 bring-up route checks and AC10 go-live route checks. Introduced by the F1 repair.

`reserve-offer.ts:78-79` now always reserves `/<slug>/privacy`. Page assembly correctly omits that page when vendors and purposes equal shared `/privacy`. `deploy-core.ts:1314` uses reservation routes as the smoke inventory, and both join phases probe all of them at lines 1575 and 1616.

Reproduction used the real `reserveOffer`, `runJoinBringUp` and `runJoinGoLive`, with real REST clients over stubbed external responses. The hub and required offer routes returned 200. Only the legitimately absent `/offer-b/privacy` returned 404. Both phases halted with `CUSTOM_DOMAIN_HTTP_FAILED`, and `failed_routes` identified that route. Reserved routes were:

```json
["/offer-b","/offer-b/v/a","/offer-b/disclaimer","/offer-b/thank-you","/offer-b/privacy"]
```

An allowance for a page that assembly may emit cannot also assert that the page exists. Keep the declaration and actual route inventory consistent for both shared and split privacy, and test both cases through reservation plus the real join phase readers. The retained AC13 registry predates this universal reservation, so its successful rerun does not cover the new writer output.

### F12. Restrict asset normalization to URL references

Priority: P1. Criterion: AC7 and D11, existing HTML content may not change and normalization replaces loaded-URL references only. Introduced by the F6 repair.

New short relative needles at `unchanged-output.ts:249-254` are replaced everywhere in raw HTML at line 258, including visible text. A real Chromium/gate reproduction used:

```html
<!-- live: resource Alice contains {} -->
<h1>Alice</h1><script>fetch("Alice")</script>
<!-- candidate: resource Bob contains identical bytes -->
<h1>Bob</h1><script>fetch("Bob")</script>
```

With no declared changes, the actual result was `{"pass":true,"routesCompared":1,"notBuilt":[],"diffs":[]}`. The new relative needle replaces the heading as well as the reference and hides the visible content change. A stylesheet filename appearing in paragraph text reproduces the same error.

Normalize resolved URL-reference occurrences, preserving unrelated text even when it equals a loaded resource name. Cover that distinction with the real capture/gate path.

### F13. Read form keys only from the form redirect control

Priority: P2. Criteria: AC7 declared form additions and D10's `_redirect` entry-key contract. Introduced by the F9 repair.

`unchanged-output.ts:200-202,263` applies `[?&]form=...` to all raw HTML. It treats unrelated links as form declarations.

The real captured candidate `/offer-b` contained its declared Formspark form with hidden `_redirect` ending in `?form=offer-b-lead&variant=main`, plus a support link to `https://example.test/support?form=contact`. Only `offer-b-lead` was declared. Capture returned `formKeys: ["contact", "offer-b-lead"]`; comparison failed with:

```json
{"route":"/offer-b","kind":"undeclared","detail":"form key contact not in declared form_entries"}
```

A support URL is not an added form. Read the actual form's `_redirect` control and parse its URL query, then test a valid declared form alongside an unrelated `form` query.

### Re-check verification

- V8. At the repair head, configured parity and contracts checks passed: `AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify`. Parity was 17/17. Contracts were ok with the existing warnings. These execute the configured test/test_changed bodies.
- V9. Targeted `deploy-core.test.ts` tests for moved-head-during-poll, unbuilt known routes and deletion of a live-built route passed: 3 pass, 0 fail, 16 assertions, 25.35 seconds. Reservation fixtures passed all four cases, including endpoint collision. Forms fixtures passed both cases and their contract checks.
- V10. Reused the report's after-head full results: deploy-core 202/0, unchanged-output fixtures 15/15, font-delivery 13/13, scoping/privacy fixtures green, hooks:verify (including selftest), typecheck and skills scan green. No unchanged full suite was repeated without a specific concern. The concrete cases above are absent from those green suites.
- V11. Isolated reproductions called the actual font reader, reservation, join phases and Chromium capture/comparison functions. Only external HTTP responses and wait delays were stubbed for the privacy join test. F2 is explicitly a static delegated-procedure trace. All temporary reproduction folders were removed.
- V12. Rechecked the public live surface on `https://offer-test-hub.tamdoma.ai`: `/`, `/privacy`, and index, variant, disclaimer and thank-you for both offers all returned HTTP 200. No form submission was made. Reused the report's final-code live join rerun evidence, with the reservation coverage limitation stated in F11.
- V13. No repair changes an `AREA.md`. Followed the changed behavior docs and their existing child/checker pointers. Incompatible documented/delegated behavior remains in F2. Worktree is clean at the reviewed repair head. Recorded the optional-declaration/liveness lesson under the registered checkout's `learnings/`, left uncommitted for the operator.

Request: `check.fix` for F2, F3, F6 and F11-F13. No operator blocker and no unresolved question.

## Repair round 2 re-check, 2026-09-30

Verdict: **fix**. Five blockers: F3, F12, F13, F14 and F15.

Repair base (previous reviewed head): `3700a59e1016b0faa93a512349859ec0ff372b1c`
Reviewed repair head: `6908d25f4297adcaeb0f5884e5cf6a6297fb0689`

Reviewed the repair diff, updated plan notes/report, affected behavior docs and their downstream readers. No peer review was read or peer contacted. No implementation code was edited. F14/F15 are regressions introduced by this repair. F3/F12/F13 continue the previously reported reader-scope defects.

### Previous blocker status

| Finding | Status | Evidence |
| --- | --- | --- |
| F2 | Resolved | Both media integration calls forward `offer_slug`; the resolver forwards it to preparation; preparation scopes photo/brand destinations, boundary checks and verification. Manifest prefixes are not doubled. The media fixture now copies seeded source bytes, and the scoped/unbound cases pass. |
| F3 | Partly repaired | Merging the root and current-offer notes fixes the earlier root-font case, but still omits a previous offer's valid scoped note while scanning its CSS. |
| F6 | Resolved | Actual captures of fixture 19 pass the identical-byte `../shared/old.css` to `../shared/new.css` rename. |
| F11 | Resolved for shared privacy | Real reservation plus real join phase tests pass absent shared-privacy pages at 404 and present split pages at 200. The new unconditional acceptance of a missing emitted page is F15. |
| F12 | Partly repaired | Fixture 17 now rejects the direct heading change. All script/style text is still normalized, including content values that are not resource references. |
| F13 | Partly repaired | Fixture 18 passes the valid form plus support-link query. Input-shaped text inside HTML comments is still treated as a real form control. |

### F3. Include prior offers in the font reader's inventory

Priority: P1. Criterion: AC5, scoped fonts across the two-offer chain.

`dev-build-astro/scripts/lib/architecture/css-checks.js:174-176` merges only the root note and the currently checked offer note. Lines 205-207 scan every built stylesheet, and lines 281-287 reject families absent from that incomplete inventory.

Called the real checker on a hub with valid notes for `HubFont` at the root, `OfferAFont` under `src/offers/offer-a/`, and `OfferBFont` under `src/offers/offer-b/`. Built CSS contains all three declared faces, with matching font files. Checking `{ offerSlug: "offer-b" }` returns:

```json
{"ok":false,"files":[{"detail":"dist @font-face family \"OfferAFont\" is undeclared in font-delivery.json"}],"message":"Font delivery evidence failed: dist @font-face family \"OfferAFont\" is undeclared in font-delivery.json"}
```

The earlier offer's font is valid under the agreed scoped-note contract. The new merged-note selftest has a shared root font and one scoped offer, rather than the required pair of scoped offers. Match the full checked font inventory to its declarations, retaining rejection of genuinely undeclared families. Exercise root plus two scoped offer notes.

### F12. Preserve non-URL content inside scripts and styles

Priority: P1. Criterion: AC7/D11, normalize loaded-URL references and nothing else.

`unchanged-output.ts:314` makes the entire script/style body a substitutable span. Line 397 replaces every matching substring in that span, including application content.

Real Chromium captures used a resource named `Alice` on the live side and an identical-byte resource named `Bob` on the candidate side, with this HTML difference:

```html
<!-- live -->
<h1></h1><script>document.querySelector("h1").textContent="Alice";fetch("Alice")</script>
<!-- candidate -->
<h1></h1><script>document.querySelector("h1").textContent="Bob";fetch("Bob")</script>
```

With no declared additions, `compareSites` returned `{"pass":true,"routesCompared":1,"notBuilt":[],"diffs":[]}`. Both the `fetch` argument and the unrelated `textContent` value normalized to the same digest. Separate Chromium reads confirmed the actual heading changes from `Alice` to `Bob`.

Narrowing substitution to whole script/style bodies does not satisfy F12. Replace actual resource-reference occurrences while preserving other code/content, and cover a rendered content value equal to an asset name.

### F13. Exclude commented input text from form-key extraction

Priority: P2. Criterion: AC7/D10, form entries come from actual redirect controls.

The new `eachTag` scanner at `unchanged-output.ts:243-258` does not skip an HTML comment as a unit. At `<!--` the name match fails and the cursor advances one character; a later `<input>` inside that comment is then yielded as a real tag. `formKeysFromHtml` consumes it at lines 324-334.

Actual capture of a new `/offer-b` page with its valid declared `offer-b-lead` form plus this harmless source comment:

```html
<!-- sample control: <input type="hidden" name="_redirect" value="https://docs.example.test?form=example"> -->
```

returned `formKeys: ["example", "offer-b-lead"]`. Comparison rejected the page with `form key example not in declared form_entries`. The comment is not a form control. Make the reader consume actual controls, and cover a commented example alongside the valid form. This continues the original false-form detection defect rather than introducing a new criterion.

### F14. Normalize loaded URLs in inline CSS

Priority: P2. Criterion: AC7/D11, identical-byte asset renames must pass. Introduced by the F12 normalization repair.

`unchanged-output.ts:209,307-314` limits attribute spans to `action`, `href`, `poster`, `src` and `srcset`. It omits the `style` attribute, even when Chromium loads an asset referenced by its CSS. The previous root-relative substitution covered this case.

Real captures compared `<h1 style="background-image:url(/old.svg)">Hub</h1>` with the same HTML referencing `/new.svg`. Both SVGs have identical bytes, and the old SVG appears in the recorded network responses. The real gate fails with:

```json
{"pass":false,"routesCompared":1,"notBuilt":[],"diffs":[{"route":"/","kind":"html","detail":"normalized markup differs"}]}
```

Normalize actual loaded CSS URL references in inline styles while preserving their other CSS content. Add this common image-delivery case to the actual capture/gate tests.

### F15. Require an emitted offer privacy page to be live

Priority: P1. Criteria: AC5 privacy split, AC9 route checks and AC10 completion only on a full route pass. Introduced by the F11 optional-route repair.

Reservation now leaves an offer privacy route optional even when assembly emits that page. `deploy-core.ts:1331-1332` accepts 404 for every optional route without checking whether the candidate contains it. Consequently, the shared-privacy fix also accepts a broken split-privacy deployment.

Reproduction used real reservation, real capture/comparison and real join phases with real REST clients over stubbed external responses. The candidate contains both `src/pages/offer-b/privacy.astro` and built `/offer-b/privacy/index.html`. Its gate passes. All required deployed routes return 200, while that emitted privacy route returns 404. Both phases complete, and go-live advances `completed_at`:

```json
{"bringUp":{"url":"https://offer-test-hub.tamdoma.ai/offer-b/privacy","status":404},"goLive":{"url":"https://offer-test-hub.tamdoma.ai/offer-b/privacy","status":404},"completedAtAdvanced":true}
```

Assembly requires offer pages to link their own privacy page when vendors/purposes differ (`page-assembly.md:110-119`). A dead emitted page must fail. Keep permission to emit a route separate from evidence that the candidate did emit it. Require 200 for emitted privacy pages and permit absence only for the shared-privacy case. Cover split privacy with a 404 through both real join readers, including no go-live completion timestamp.

### Round 2 verification

- V14. Repair-head configured parity/contracts checks passed: parity 17/17, contracts ok with the existing warnings. Ran `AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify`, executing the configured test/test_changed bodies.
- V15. Font delivery selftests passed 15/15. The three new real-reservation join tests passed, including optional 404, optional 200 and optional 500: 3 pass, 0 fail, 15 assertions. Reservation and scoped-media fixture runners passed, including copied-source-byte checks and unbound parity.
- V16. Reran actual capture/comparison for the four new gate fixtures: 16 and 18 passed, 17 correctly failed the direct content change, and 19 passed the parent-relative rename. The five isolated functional counterexamples above ran actual affected readers, with headless Chromium and explicit rendered-heading checks. Only external HTTP responses were stubbed for the privacy join reproduction. Temporary folders were removed.
- V17. Reused the report's final-head full results: deploy-core 209/0, gate fixtures 19/19, all offer fixtures green, hooks:verify including selftest, typecheck, contracts, parity and skills scan green. No full unchanged suite was repeated after these focused checks. Its passing cases do not cover the five counterexamples.
- V18. Live HTTP recheck: `/`, `/privacy`, and index, variant, disclaimer and thank-you for both offers on `https://offer-test-hub.tamdoma.ai` all returned 200. No submission occurred. Reused the final-code live prep evidence. The retained pair has no new `optional_routes`, so that live state does not verify F15's split-page failure case.
- V19. No changed `AREA.md` requires a path inventory. Checked changed docs and delegated/checker pointers. The unresolved contracts are identified above. Worktree remains clean at the reviewed repair head. Extended the existing reader-inventory and route-liveness lesson histories under the registered checkout, with active entries left uncommitted for the operator.

Request: `check.fix` for F3, F12-F15. No operator blocker and no unresolved question.

## Repair round 3 re-check, 2026-09-30

Verdict: **fix**. Three blockers: F12, F15 and F16.

Repair base (previous reviewed head): `6908d25f4297adcaeb0f5884e5cf6a6297fb0689`
Reviewed repair head: `1fb1934dcaf66965ebd19604f860b5851fa20bd9`

Reviewed only the repair diff and affected writer/reader contracts, including the updated plan notes/report and changed reservation documentation. No peer review was opened or peer contacted. No implementation code was edited. F12/F15 remain incomplete. F16 is a functional regression introduced by this repair, confirmed against the actual prior-head implementation. The report identifies this as the final allowed repair round; that limit does not change the correctness verdict.

### Previous blocker status

| Finding | Status | Evidence |
| --- | --- | --- |
| F3 | Resolved | The scoped check now includes every present sibling offer note. Its real-reader selftest includes root plus offer-a and offer-b fonts and passes. Undeclared-font rejection still passes. |
| F12 | Partly repaired | Fixture 22 now rejects the plain script assignment. The new module matcher still treats exported content initializers as URL references and hides their changes. |
| F13 | Resolved | The scanner consumes comments as units. Actual capture/comparison of fixture 20 passes a valid form with a commented example redirect. |
| F14 | Resolved | Inline styles use CSS URL spans. Actual capture/comparison of fixture 21 passes the identical-byte SVG rename. |
| F15 | Partly repaired | Known emitted routes in new prep evidence require 200. Missing emission metadata or missing go-live prep evidence still defaults to an empty inventory and accepts a dead emitted page. |

### F12. Distinguish module specifiers from exported content values

Priority: P1. Criterion: AC7/D11, only loaded-URL references may normalize.

`unchanged-output.ts:362,373-379` matches any `import` or `export` keyword, then treats the next quoted value within 1,000 characters as a resource reference. An exported constant's initializer is not a module specifier.

Actual Chromium captures used resources `Alice` and `Bob` with identical bytes and this HTML difference:

```html
<!-- live -->
<h1></h1><script type="module">export const title="Alice";document.querySelector("h1").textContent=title;fetch("Alice")</script>
<!-- candidate -->
<h1></h1><script type="module">export const title="Bob";document.querySelector("h1").textContent=title;fetch("Bob")</script>
```

With no declared additions, the real gate returns `{"pass":true,"routesCompared":1,"notBuilt":[],"diffs":[]}`. Both the exported content value and the real fetch URL normalize to the same digest. Separate Chromium reads confirmed the rendered headings are `Alice` and `Bob`.

The narrowing therefore still hides a real content change. Identify actual module specifiers and loader URL arguments instead of choosing the next string after a keyword, and test this valid exported-value case alongside fixture 22.

### F15. Do not treat missing emission evidence as an empty inventory

Priority: P1. Criteria: AC5 privacy split, AC9 route checks and AC10 completion only on full route success.

`deploy-core.ts:1561` converts absent or non-array `emitted_optional_routes` to `[]`. `runJoinGoLive` also uses `[]` when the entire prep file is missing at lines 1661-1664. The JSON schema leaves the new field optional. These defaults mean all optional privacy routes may return 404 even when the candidate emitted them.

Reproduction used real reservation, Chromium capture, `emittedOptionalRoutes`, and real join phases with real REST clients over stubbed external HTTP. The actual candidate capture includes `/offer-b/privacy`; the real emission helper returns `["/offer-b/privacy"]`. A retained valid older prep artifact without the new field is then consumed by the phase readers. Required routes return 200 and the emitted privacy route returns 404. Both phases complete and go-live advances `completed_at`:

```json
{"bringUp":{"url":"https://offer-test-hub.tamdoma.ai/offer-b/privacy","status":404},"goLive":{"url":"https://offer-test-hub.tamdoma.ai/offer-b/privacy","status":404},"completedAtAdvanced":true}
```

Removing the prep file entirely and running confirmed standalone go-live likewise accepts that 404 and advances `completed_at`.

The new-field happy-path tests correctly fail the dead route, but unknown emission state is not proof that the page was omitted for shared privacy. The plan's compatibility fallback preserves the defect, and it is not an exception to AC5/AC9/AC10. Require or reconstruct valid emission evidence before accepting a 404. Missing/invalid evidence must not become a successful empty inventory. Cover older evidence and absent go-live evidence with an emitted-but-dead privacy page.

### F16. Normalize the URL argument of XHR.open

Priority: P2. Criterion: AC7/D11, identical-byte renamed assets loaded by JavaScript pass. Introduced by the F12 script-span repair.

`unchanged-output.ts:361,366-371` treats the first string after every matched loader call as the URL. For `xhr.open("GET", "/old.json")`, that selects the HTTP method and misses the actual URL argument.

Actual captures compared this live script with a candidate referencing `/new.json`, with identical JSON bytes:

```html
<h1>Hub</h1><script>const xhr=new XMLHttpRequest();xhr.open("GET","/old.json");xhr.send();</script>
```

Chromium recorded `/old.json` in the loaded responses. At the repair head, comparison fails with:

```json
{"pass":false,"routesCompared":1,"notBuilt":[],"diffs":[{"route":"/","kind":"html","detail":"normalized markup differs"}]}
```

Ran the exact same input through the actual library from the previous reviewed head, loaded in a temporary module: it passes with one route and no diffs. This is a new regression rather than a pre-existing untested case. Read the actual URL position for the loader being handled and cover this XHR rename through capture/comparison.

### Round 3 verification

- V20. Configured parity/contracts checks at the repair head passed: parity 17/17, contracts ok with existing warnings. Ran the configured test/test_changed bodies with `AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify`.
- V21. Real font-reader selftests passed 15/15, including root plus two scoped offer notes. Targeted emitted-route intersection, shared/split privacy and emitted-privacy 404 tests passed: 5 pass, 0 fail, 21 assertions. The go-live failure test confirms `completed_at` stays unchanged when the new emission field is present.
- V22. Actual captures of new gate fixtures 20/21 pass and 22 correctly fails the plain content change. The exported-content, XHR and missing-emission counterexamples above used real readers. Browser reads independently confirmed changed headings. External HTTP responses alone were stubbed for the privacy phase reproduction. The XHR regression was also run against the actual prior-head library. All temporary modules and reproduction folders were removed.
- V23. Reused report evidence at this exact head: deploy-core 215/0, gate fixtures 22/22, all offer fixtures green, hooks:verify including selftest, typecheck, skills scan, contracts and parity green. Its migrate typecheck has only the documented pre-existing sibling errors. No unnecessary full-suite repeat was performed. The three blocking cases above remain outside the green suites.
- V24. Rechecked the public live surface: `/`, `/privacy`, and index, variant, disclaimer and thank-you for both offers on `https://offer-test-hub.tamdoma.ai` all return 200. No form was submitted. Reused the final-code real prep rerun, which records `emitted_optional_routes: []` on the retained shared-privacy pair and does not exercise missing emission evidence for an owned privacy page.
- V25. No changed `AREA.md` needs a path inventory. Followed the changed behavior docs and reader/schema pointers. F15 conflicts with the documented requirement that an emitted optional page return 200. Worktree is clean at the reviewed head. Recorded the loader-reference lesson and extended the route-liveness history in the registered checkout's `learnings/`, left uncommitted for the operator.

Request: `check.fix` for F12, F15 and F16. No physical operator blocker and no unresolved question. The lifecycle command owns the exhausted repair-limit outcome.

## Operator-assisted repair re-check, 2026-09-30

Verdict: **fix**. Two remaining blockers: F12 and F16. F15 is resolved.

Repair base (previous reviewed head): `1fb1934dcaf66965ebd19604f860b5851fa20bd9`
Reviewed repair head: `ec7d2a3f4b88d90ddd06c96e1f14dcdb551721d1`

Reviewed only this repair diff and affected reader contracts. Read the plan and implementation report before the diff. Both still end with the preceding automatic repair, so current-head checks were run independently. No peer review was opened or peer contacted. No implementation code was edited. The two counterexamples below confirm incomplete repairs of existing findings, rather than adding unrelated findings.

### Previous blocker status

| Finding | Status | Evidence |
| --- | --- | --- |
| F12 | Partly repaired | Fixture 23 correctly rejects the exported-value change. The replacement module regex still identifies an apparent import inside a content string as a resource reference and hides displayed-content changes. |
| F15 | Resolved | The schema requires `emitted_optional_routes`; the reader requires a string array and go-live requires prep evidence. Real-phase tests halt on older or missing evidence and leave completion/live-SHA state unchanged. Existing emitted-404 rejection and shared/split privacy success tests pass. |
| F16 | Partly repaired | Fixture 24 passes the GET rename. The second-argument selection depends on a finite method-name list and still misses the URL for a browser-proven PROPFIND request. |

### F12. Preserve module-like text inside content strings

Priority: P1. Criterion: AC7/D11, only loaded-URL references may normalize.

`unchanged-output.ts:364,387-389` matches bare `import` text without determining whether it is already inside another string. It consequently selects a double-quoted word inside a single-quoted content value as a module specifier.

Actual Chromium captures compared these pages. Resource files `Alice` and `Bob` both contain `{}`. There are no declared additions.

```html
<!-- live -->
<!doctype html><h1></h1><script>document.querySelector("h1").textContent='import "Alice"';fetch("Alice")</script>
<!-- candidate -->
<!doctype html><h1></h1><script>document.querySelector("h1").textContent='import "Bob"';fetch("Bob")</script>
```

The real gate returns:

```json
{"pass":true,"routesCompared":1,"notBuilt":[],"diffs":[]}
```

Both pages normalize the displayed string to `import "sha256:44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a"`. Independent Chromium heading reads return `import "Alice"` and `import "Bob"`. The repair therefore still conceals a visible content change. Select actual reference syntax outside existing strings/comments and preserve content literals. Cover this case through the real capture/comparison reader.

### F16. Select the XHR URL by its argument role

Priority: P2. Criterion: AC7/D11, identical-byte renamed assets loaded by JavaScript pass.

`unchanged-output.ts:366,374-378` chooses the second argument of `open` only when the first literal matches `HTTP_METHOD_RE`. For PROPFIND it instead selects the method string, leaving the actual resource URL literal unchanged.

Actual Chromium captures compared this page with a candidate using `/new.json`; the old and new JSON files both contain `{}`.

```html
<!doctype html><h1>Hub</h1><script>const xhr=new XMLHttpRequest();xhr.open("PROPFIND","/old.json");xhr.send();</script>
```

Chromium recorded `/old.json` in the loaded responses. The real gate returns:

```json
{"pass":false,"routesCompared":1,"notBuilt":[],"diffs":[{"route":"/","kind":"html","detail":"normalized markup differs"}]}
```

This is the same unresolved URL-position defect as F16, now masked for the listed methods by the repair. Select the URL argument by the loader's argument role, independently of the method's spelling. Cover this valid request through capture/comparison alongside GET.

### Operator repair verification

- V26. Current-head configured test/test_changed bodies passed with `AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify`: parity 17/17 and contracts ok with the existing `test-audit-backlink-portfolio` warnings. `bun run hooks:typecheck` exited 0.
- V27. `bun run hooks:selftest` passed using its configured isolated execution: 1,974 pass, 0 fail, 11,218 assertions across 127 files in 88.31 seconds.
- V28. Full current-head deployment suite passed: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`, 218 pass, 0 fail, 1,019 assertions in 156.67 seconds. This includes all 24 gate fixtures, URL/dist capture equality, actual build worktrees and the new missing-emission tests. Independently captured fixtures 23/24 also produced their expected false/true verdicts, respectively.
- V29. The two remaining counterexamples used the actual capture/comparison library and Chromium, with independent rendered-heading reads for F12. No mocks replaced the gate. Temporary reproduction folders were removed. Green fixtures 23/24 verify the specific repaired examples but do not cover these residual defects.
- V30. Public HTTP GET checks on `https://offer-test-hub.tamdoma.ai` returned 200 for `/`, `/privacy`, and index, variant, disclaimer and thank-you for both offers. No form submission occurred. No new live deployment or prep run was performed. Reused the preceding real prep evidence for the unchanged writer, which already emits `emitted_optional_routes: []` for the retained shared-privacy pair; current real-phase tests establish the new missing/invalid-evidence behavior.
- V31. No changed `AREA.md` requires a path inventory. Followed affected behavior documentation and reader/schema pointers. No documented behavior change beyond the repair contracts above was identified. The worktree is clean at the reviewed head. Updated the existing loader-reference lesson/history in the registered checkout and left it uncommitted for the operator.

Request: `check.fix` for F12 and F16. No physical operator blocker and no unresolved question. The lifecycle command owns the repair-limit/state outcome.

## Repair round 4 re-check, 2026-09-30

Verdict: **fix**. One remaining blocker: F12. F16 is resolved.

Repair base (previous reviewed head): `ec7d2a3f4b88d90ddd06c96e1f14dcdb551721d1`
Reviewed repair head: `346c919335ac6e59d3848d909c3eb324ff756e22`

Read the updated plan/repair brief and implementation report before inspecting this repair diff. Reviewed only the new script masker, literal selection and fixtures, under the operator's all-literals rule recorded in the plan/brief. No peer review was opened or peer contacted. No implementation code was edited. F12 below confirms the existing content-preservation defect remains in a valid nested-template case.

### Previous blocker status

| Finding | Status | Evidence |
| --- | --- | --- |
| F12 | Partly repaired | Fixture 25 correctly rejects the preceding single-quoted content change. The masker still exposes literal text in a nested template interpolation, allowing module matching to hide the displayed content change. |
| F16 | Resolved | The method list is removed. All literal loader arguments are selected under the updated rule. The real-reader fixture 26 passes PROPFIND's identical-byte rename; GET remains covered by fixture 24. |

### F12. Keep nested template strings inside the mask

Priority: P1. Criterion: AC7/D11, non-reference content stays unchanged. Also contradicts the round-4 plan/brief claim that template interpolation holes remain masked and masking only fails safe.

`unchanged-output.ts:369-384` treats the next matching quote as the end of a template without accounting for a nested template inside `${...}`. At line 378, the inner opening backtick is mistaken for the outer closing backtick. Its content is exposed to the module regex at lines 426,470-471.

Actual Chromium captures used the following live page and a candidate with both `Alice` values changed to `Bob`. Resource files `Alice` and `Bob` both contain `{}`. No additions are declared.

```html
<!doctype html><h1></h1><script>document.querySelector("h1").textContent=`Hello ${`import "Alice"`}`;fetch("Alice")</script>
```

The real comparison returns:

```json
{"pass":true,"routesCompared":1,"notBuilt":[],"diffs":[]}
```

The normalized HTML is identical on both sides. In addition to the actual fetch reference, the gate rewrites the inner content value to `import "sha256:44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a"`. Chromium recorded the `/Alice` response. Independent browser heading reads return `Hello import "Alice"` and `Hello import "Bob"`.

This is a false acceptance of a visible change, not the documented safe false rejection of a dynamic reference. Preserve complete template/interpolation boundaries when masking, so nested content cannot reach the loader/module matcher. Add this counterexample through actual capture/comparison alongside fixture 25.

### Round 4 verification

- V32. Ran `bun --no-env-file test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'gate wiring: (25-import-in-string|26-propfind-rename)'`: 2 pass, 0 fail, 2 assertions, 218 filtered out in 10.88 seconds. These tests consume declared additions through the real join reader and run actual capture/comparison.
- V33. The nested-template counterexample ran the actual library and Chromium at this repair head, with separate rendered-heading reads. The gate was not mocked. Its temporary dist folders were removed in `finally`; no persistent helper or fixture was added.
- V34. Reused the implementation report's current-head evidence: full deploy-core suite 220/0, gate fixtures 26/26, offer-reservation/scoping/forms/privacy runners and font tests green, hooks:verify, skills scan, typecheck, contracts, parity 17/17 and configured checks green. No unchanged full suite was repeated after the focused checks. The green fixtures do not cover the nested-template false acceptance.
- V35. Current public HTTP GET checks returned 200 for `/`, `/privacy`, and index, variant, disclaimer and thank-you for both offers on `https://offer-test-hub.tamdoma.ai`. No form submission occurred. Reused the report's real join prep rerun at this final head: gate pass, 7 compared routes, no diffs/not-built routes, hub 5/5, site untouched and scratch restored. No cloud mutation was needed for this review.
- V36. No changed `AREA.md` requires a path inventory. Followed the unchanged behavior documentation and the updated repair contract. The claim that nested template holes remain masked is contradicted by F12's concrete result. The worktree is clean at the reviewed head. Extended the existing loader-reference lesson/history in the registered checkout and left it uncommitted for the operator.

Request: `check.fix` for F12. No physical operator blocker and no unresolved question. The lifecycle command owns the repair-limit/state outcome.

## Repair round 5 re-check, 2026-09-30

Verdict: **fix**. F12's nested-string case is resolved. One new repair-introduced blocker: F17.

Repair base (previous reviewed head): `346c919335ac6e59d3848d909c3eb324ff756e22`
Reviewed repair head: `741503e845db9e021e441994adf31cb0d5fb1f31`

Read the updated plan/repair brief and implementation report before the diff. Reviewed only the nesting-aware masker and fixture 27. No peer review was opened or peer contacted. No implementation code was edited. F17 was run against both actual library versions to establish that this repair introduces the wrong behavior.

### Previous blocker status

F12: resolved for the reported nested-template content case. Fixture 27 consumes the exact reproduction through the real join reader and correctly fails its content change. A separate actual-capture check confirms that a genuine `fetch` call inside a template interpolation now normalizes an identical-byte resource rename and passes. F16's selection logic is unchanged by this repair.

### F17. Exclude regex literal data from template-hole code matching

Priority: P1. Criterion: AC7/D11, only loaded-URL references may normalize and existing offer content must remain unchanged. Introduced by this repair's interpolation-as-code scan.

`unchanged-output.ts:451` now exposes `${...}` expressions to `scanCode`. At lines 393-435 that reader distinguishes strings, templates and comments, but leaves regex literal bodies as apparent code. The module matcher at lines 472,516-517 then treats text inside a regex as an import reference.

Actual Chromium captures compared this live page with a candidate changing both `Alice` values to `Bob`. Resource files `Alice` and `Bob` both contain `{}`. No additions are declared.

```html
<!doctype html><h1></h1><script>document.querySelector("h1").textContent=`Hello ${/import "Alice"/.source}`;fetch("Alice")</script>
```

At the new repair head, the actual gate returns:

```json
{"pass":true,"routesCompared":1,"notBuilt":[],"diffs":[]}
```

The regex content and the real fetch URL both normalize to the same digest. Normalized HTML is identical. Independent Chromium heading reads return `Hello import "Alice"` and `Hello import "Bob"`; the live capture records the `/Alice` response. This is a false acceptance of a displayed content change.

The exact input through the actual previous-head library returns:

```json
{"pass":false,"routesCompared":1,"notBuilt":[],"diffs":[{"route":"/","kind":"html","detail":"normalized markup differs"}]}
```

The previous mask preserves the regex content while normalizing the real fetch URL. This input contains neither `//` nor `/*` in the regex, so no comment-opener ceiling is involved. Keep regex literal bodies outside the code visible to loader/module matching, while retaining executable references inside interpolation expressions. Cover this current/prior-head counterexample through the actual capture/comparison reader.

### Round 5 verification

- V37. Ran `bun --no-env-file test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'gate wiring: (03-|14-|18-|27-)'` with an owned alternate `TMPDIR`: 4 pass, 0 fail, 4 assertions, 217 filtered out in 20.36 seconds. The exact F12 fixture and all three cases that timed out in the reported loaded run pass through real capture/comparison and the join declaration reader.
- V38. F17 ran through the actual current and prior-head libraries, with real Chromium captures and separate heading reads. Only an unmodified temporary copy of the prior library was used; no gate mocks or source substitutions were involved. Also verified the intended real-fetch-inside-template-hole rename: current head passes with no diffs, while the preceding head reports an HTML diff because it leaves that genuine reference literal.
- V39. Current-head configured test/test_changed bodies passed with `AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun --no-env-file run hooks:parity && bun --no-env-file run contracts:verify`: parity 17/17 and contracts ok with the existing `test-audit-backlink-portfolio` warnings. Reused the current report's clean typecheck, skills scan, offer/font runners and 27/27 standalone gate fixtures.
- V40. The full current-head deploy-core report records 218 green cases and three browser-crash timeouts, followed by isolated green reruns of all three. V37 independently confirms those three plus fixture 27. No unnecessary full deployment-suite repeat was performed. The F17 regression remains outside the green cases. Parent-head hooks:verify evidence covers unchanged hook/skill/contract surfaces; the configured selftest is checked separately below.
- V41. Public HTTP GET checks at this pass returned 200 for `/`, `/privacy`, and index, variant, disclaimer and thank-you for both offers on `https://offer-test-hub.tamdoma.ai`. No submission occurred. Reused the report's current-head real join prep proof: gate pass, 7 compared routes, no diffs/not-built routes, hub 5/5, site untouched and scratch restored. No changed `AREA.md` requires a path inventory. The library's loaded-reference-only documentation and updated repair notes were followed; F17 violates that intended normalization behavior.
- V42. Current-head `bun --no-env-file run hooks:selftest` passed: 1,974 pass, 0 fail, 11,218 assertions across 127 files in 87.36 seconds. The first run used repo-local scratch because `/tmp` had only 77 free inodes; it yielded 1,972 pass and two Git-negative fixture failures. Those fixtures remove `.git`, then inherited the surrounding worktree and skipped successfully instead of producing their expected Git errors. Reran the full configured command with owned `TMPDIR` under `/home/ivan/.cache`, verified outside any Git repository. No hook or test code was changed. Both previously failing cases pass in that complete green run.
- V43. The worktree remains clean at the reviewed head. Removed all owned scratch, prior-library copies, reproduction folders and selftest logs after capturing the results. Extended the loader-reference lesson and recorded the Git-fixture scratch lesson under the registered checkout's `learnings/`, left uncommitted for the operator.

Request: `check.fix` for F17. No physical operator blocker and no unresolved question. The lifecycle command owns the repair-limit/state outcome.

## Repair round 6 re-check, 2026-09-30

Verdict: **fix**. One realistic repair-introduced blocker: F18. F17 is resolved and nonblocking under the operator's revised review rule.

Repair base (previous reviewed head): `741503e845db9e021e441994adf31cb0d5fb1f31`
Reviewed repair head: `e4a452b75b9ba980069002df03b0b0372fef4834`

Read the updated plan and implementation report before reviewing only the AST-span replacement and fixture 28. Applied the operator's instruction, also recorded in [Tamdoma/akrogon#43](https://github.com/Tamdoma/akrogon/issues/43): crafted cases without plausible real build/user/integration input are Nits and do not open repair. No peer review was opened or peer contacted. No implementation code was edited.

### Deferred follow-ups

- F17 (Nit, resolved): the historical regex/template case deliberately makes content resemble a loaded URL. It is nonblocking under the operator's realism rule. The AST rewrite now correctly rejects it through fixture 28. No repair is requested for this case.

### F18. Preserve literal resource URLs inside conditional loader arguments

Priority: P2. Criterion: AC7/D11, an identical-byte resource rename loaded by JavaScript must pass. Introduced by this repair's narrower argument selection. Realism evidence: two actual Astro 7.3.3 builds using responsive JSON resource loading, executed in Chromium at both gate widths.

`unchanged-output.ts:438,443` calls `pushStaticText` only on each whole argument node. That helper handles `StringLiteral` and interpolation-free `TemplateLiteral`; a `ConditionalExpression` is ignored. Walking its children later does not collect their strings. The existing `.src` branch already collects strings inside its right-hand expression at line 446.

The live Astro source uses this ordinary responsive fetch:

```astro
<h1>Offer</h1><p id="details"></p>
<script is:inline>
fetch(window.matchMedia("(min-width: 768px)").matches ? "/wide.json" : "/narrow.json")
  .then(response => response.json())
  .then(details => {
    document.querySelector("#details").textContent = details.headline;
    document.body.dataset.layout = details.layout;
  });
</script>
```

The candidate renames `wide.json` to `desktop.json` and `narrow.json` to `mobile.json`, updating only those two URL literals. Each payload retains its bytes. Both isolated projects declare the installed Astro 7.3.3 dependency and run the real `astro build`; both builds exit 0. Astro emits the conditional fetch in the HTML script. No additions are declared.

| Payload | Live resource | Candidate resource | SHA256 of both |
| --- | --- | --- | --- |
| Mobile | `/narrow.json` | `/mobile.json` | `601bdbbf087b191ce06f17be72723d02c0d0b02cded065e88a1b8b9acd125e5e` |
| Desktop | `/wide.json` | `/desktop.json` | `d2208b671942e607485ad1c4c2550859b3fbcea431921b9ad0e2aa2b63469518` |

Actual capture records both payloads at 390px and 1440px. Separate rendered-DOM reads confirm both versions show `Offer details` with layout `mobile` at 390px and `desktop` at 1440px. Both URL branches are genuine fetched resources selected by the browser viewport.

Through the new head's actual library, the gate rejects the rename:

```json
{"pass":false,"routesCompared":1,"notBuilt":[],"diffs":[{"route":"/","kind":"html","detail":"normalized markup differs"}]}
```

The exact same built directories through the unmodified previous-head library pass:

```json
{"pass":true,"routesCompared":1,"notBuilt":[],"diffs":[]}
```

Preserve the preceding argument-expression coverage using the real AST: collect static URL literal leaves inside allowed loader arguments, including conditional branches. Reuse the existing subtree collector where appropriate. Cover this responsive Astro build/rename case through actual capture/comparison.

### Round 6 verification

- V44. Ran `bun --no-env-file test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'gate wiring: (08-|10-|13-|18-|28-)'` with owned non-repository `TMPDIR`: 5 pass, 0 fail, 6 assertions, 217 filtered out in 26.51 seconds. All four reported timeout cases and the new regex fixture pass through the real join declaration reader and capture/comparison.
- V45. Built both responsive projects with the already-installed Astro 7.3.3 dependency, recorded in their package manifests; no dependency installation occurred. Compared their actual dist output through both real library versions and Chromium. The loaded payload digests and separate rendered-DOM checks establish the unchanged behavior above. The gate and build were not mocked. Prior-library source was copied without alteration.
- V46. Current-head configured test/test_changed bodies passed with `AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun --no-env-file run hooks:parity && bun --no-env-file run contracts:verify`: parity 17/17 and contracts ok with the existing `test-audit-backlink-portfolio` warnings. Inspected the installed Babel 7.29.3 parser API/types; its default dynamic-import representation matches the visitor's `CallExpression`/`Import` handling.
- V47. Reused current report evidence: full deploy-core 218 green plus four browser-crash timeouts followed by isolated green reruns, standalone gate fixtures 28/28, 12 AST probes green, clean typecheck/skills scan and only the known sibling migrate-typecheck errors. V44 independently confirms all four timeout cases. Reused V42's complete 1,974/0 configured selftest result for the unchanged hook/test/dependency tree; `git diff --quiet` confirms `.claude/hooks`, `package.json` and `bun.lock` are unchanged from that tested parent. No unnecessary full-suite repeats were performed. F18 is not covered by those green cases.
- V48. Public HTTP GET checks returned 200 for `/`, `/privacy`, and index, variant, disclaimer and thank-you for both offers on `https://offer-test-hub.tamdoma.ai`. No submission occurred. Reused the report's current-head real join prep proof: gate pass, 7 compared routes, no diffs/not-built routes, hub 5/5, site untouched and scratch restored. No cloud mutation was needed for this review.
- V49. No changed `AREA.md` requires a path inventory. Followed the normalization behavior documentation and updated repair notes; F18 violates the existing resource-rename contract with real emitted Astro output. The worktree remains clean at the reviewed head. Removed all owned scratch, real-build projects, dependency symlinks and prior-library copies. Updated the loader-reference lesson/history under the registered checkout, left uncommitted for the operator.

Request: `check.fix` for F18 only. F17 does not open repair. No physical operator blocker and no unresolved question. The lifecycle command owns the repair-limit/state outcome.

## Operator-assisted F18 repair re-check, 2026-09-30

Verdict: **ready**. F18 is resolved. No new realistic defect was found in the repair.

Repair base (previous reviewed head): `e4a452b75b9ba980069002df03b0b0372fef4834`
Reviewed repair head: `9075ee8dfec1f11120dbfcbd036533382fd0d7b7`

Read the authoritative plan, design and report before inspecting only this repair diff. The report stops at the preceding head, so current-head verification is recorded below. The repair reuses the existing AST subtree collector for loader call and constructor arguments and adds fixture 29. No peer review was read or peer contacted. No implementation code was edited.

### F18 resolved

`scriptRefSpans` now calls `collectStrings(node.arguments)` for recognized loader calls and constructors. Static URL leaves in conditional expressions are selected through the same helper already used for `.src` expressions. The real responsive Astro 7.3.3 reproduction from F18 now passes with no declared additions:

```json
{"pass":true,"routesCompared":1,"notBuilt":[],"diffs":[]}
```

The unmodified previous-head library rejects those exact built directories with a normalized-markup difference. Both builds exit 0. Chromium captures both mobile and desktop JSON payloads, whose paired digests remain `601bdbbf087b191ce06f17be72723d02c0d0b02cded065e88a1b8b9acd125e5e` and `d2208b671942e607485ad1c4c2550859b3fbcea431921b9ad0e2aa2b63469518`. Independent DOM reads show `Offer details` and the expected mobile/desktop layout in both versions at 390px and 1440px. The builder, browser capture and comparison were not mocked.

### Deferred follow-ups

- F17 (Nit, resolved): the historical crafted regex/template content case remains nonblocking under the operator's realism rule. Fixture 28 still rejects it. No repair is requested for it.

### Verification

- V50. New regression fixture through the real join declaration reader: `bun --no-env-file test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'gate wiring: 29-'` passed, 1/0, one assertion, 222 filtered out, 5.46 seconds. It also passed in the full suite.
- V51. Rebuilt the two isolated responsive projects using the already-installed Astro 7.3.3 dependency declared in their manifests. Current and unmodified previous libraries compared the same actual output, with the opposite verdicts recorded above. Separate rendered-DOM reads verified both viewport branches. No dependency installation occurred.
- V52. Full deploy-core run: 222 pass, one browser timeout, one consequent browser-closed error, 1,023 assertions, 223 tests in 478.37 seconds. The sole timeout was fixture 04 at `page.setViewportSize`, before script normalization. An isolated rerun of that exact case passed, 1/0 in 5.49 seconds. Every case therefore has passing current-head evidence, including fixture 28, fixture 29, URL/dist capture equality and real build-at-commit. The preceding report also records intermittent browser timeouts followed by green isolated reruns. A redundant gate-only probe stalled in its first browser case and was stopped without counting it as passing evidence.
- V53. Configured test/test_changed bodies passed with the original `AKROGON_BASE`: parity 17/17 and contracts ok, with only the existing unrelated backlink-portfolio warnings. Reused V42's configured selftest evidence, 1,974 pass and zero fail. `git diff --quiet e4a452b..HEAD -- .claude/hooks package.json bun.lock` confirms that tree is unchanged.
- V54. Strict TypeScript checking of the changed gate library passed using the registered checkout's installed compiler. Skill scan passed: 90 compliant, zero failures, shape findings, regressions or orphans.
- V55. Public HTTP GETs returned 200 for all ten previously verified routes on `https://offer-test-hub.tamdoma.ai`: hub and privacy, plus index, variant, disclaimer and thank-you for both offers. No form submission or cloud mutation occurred. The prior real AC13 deployment and prep evidence remain applicable to the unchanged integration mechanics. Current-head gate behavior was independently verified with real emitted Astro builds.
- V56. No changed `AREA.md` requires a path inventory. Followed the existing D11 normalization contract and repair notes. No documented behavior changed. The worktree remains clean at the reviewed head. Removed owned review scratch, prior-library copy, dependency symlinks, isolated projects and test fixture directories. Recorded the F18 closure in the existing lesson history under the registered checkout, left uncommitted.

Request: `merge` with verdict `ready`. No blocking finding, physical operator prerequisite or unresolved question remains.

## Merge rebase, 2026-09-30

Prior reviewed head: `9075ee8dfec1f11120dbfcbd036533382fd0d7b7`
Old AKROGON_BASE: `37ca7c8d231cb6d030451097d692de0b79b553c5`
Rebase target and refreshed AKROGON_BASE: `499729fb2e64f43d8c4cc766a3690e1dcc2206c6` (origin/main)
Resolved head: `9889edc6e81caf3a69ee62de71ed40bfe973535f`

Resolved additive halt-code, quick-reference, skill-input and handoff-schema conflicts by preserving both branches' entries. In deploy-core, retained join dispatch before create-profile handling, main's EmDash dependencies/logic and the join evidence return type, plus live-commit/completion recording with EmDash go-live evidence. Kept both EmDash and join test blocks and their imports. No unrelated edits or outstanding scoped changes. Both reviews permit merge. Completion-owner context gathered from all three landing-multi-offer leaf briefs before any folder move.

Range comparison: `git range-diff 37ca7c8d231cb6d030451097d692de0b79b553c5..9075ee8dfec1f11120dbfcbd036533382fd0d7b7 499729fb2e64f43d8c4cc766a3690e1dcc2206c6..9889edc6e81caf3a69ee62de71ed40bfe973535f`

```text
 1:  33d66b7a1 !  1:  515fd8879 offer-join-deploy U1: deploy foundations (halt codes, REST reads, live-commit regions)
    @@ Commit message
     
      ## .claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json ##
     @@
    -         "CUSTOM_DOMAIN_CONNECT_FAILED",
    -         "CUSTOM_DOMAIN_CERTIFICATE_FAILED",
    -         "CUSTOM_DOMAIN_HTTP_FAILED",
    --        "CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE"
    -+        "CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE",
    +         "ACCESS_PROOF_FAILED",
    +         "ACCESS_DELETE_UNPROVEN",
    +         "ACCESS_GATE_ALREADY_OPEN",
    +-        "ACCESS_FREEZE_WORKERS_DEV_ENABLED"
    ++        "ACCESS_FREEZE_WORKERS_DEV_ENABLED",
     +        "HUB_CHECK_FAILED",
     +        "JOIN_HEAD_MOVED",
     +        "FORM_INTAKE_MISSING",
    @@ .claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json
     
      ## .claude/skills/dev-cf-workers-deploy/kit/quickref.md ##
     @@ .claude/skills/dev-cf-workers-deploy/kit/quickref.md: go_live:
    - - `CUSTOM_DOMAIN_CERTIFICATE_FAILED`
    - - `CUSTOM_DOMAIN_HTTP_FAILED`
    - - `CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE`
    + - `ACCESS_DELETE_UNPROVEN`
    + - `ACCESS_GATE_ALREADY_OPEN`
    + - `ACCESS_FREEZE_WORKERS_DEV_ENABLED`
     +- `HUB_CHECK_FAILED`
     +- `JOIN_HEAD_MOVED`
     +- `FORM_INTAKE_MISSING`
    @@ .claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts: export type C
     +  listDeployments(scriptName: string): Promise<Array<{ id: string; created_on: string }>>;
     +  listWorkerDomains(): Promise<Array<{ hostname: string; service: string }>>;
        createBuildTrigger(input: BuildTriggerInput): Promise<string>;
    +   setTriggerBuildVariables(triggerUuid: string, vars: Record<string, string>): Promise<Record<string, { value: string }>>;
        setTriggerBuildEnvironment(triggerUuid: string, site: string): Promise<void>;
    -   triggerBuild(triggerUuid: string, branch: string): Promise<string>;
     @@ .claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts: export const createCfRestClient = (
            return response.result;
          },
    @@ .claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts: export const
     
      ## .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts ##
     @@ .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts: export type ProjectDeployConfig = {
    -     build_poll_budget_seconds?: number;
    +     emdash?: EmdashConfig;
        };
        builds: ProjectDeployBuilds;
     +  live_commit_sha?: string;
    @@ .claude/skills/dev-cf-workers-deploy/scripts/libraries/github-rest.ts: export co
     
      ## .claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts ##
     @@ .claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts: export const HALT_CODES = [
    -   "CUSTOM_DOMAIN_CERTIFICATE_FAILED",
    -   "CUSTOM_DOMAIN_HTTP_FAILED",
    -   "CUSTOM_DOMAIN_CERT_PACK_SCOPE_UNAVAILABLE",
    +   "ACCESS_DELETE_UNPROVEN",
    +   "ACCESS_GATE_ALREADY_OPEN",
    +   "ACCESS_FREEZE_WORKERS_DEV_ENABLED",
     +  "HUB_CHECK_FAILED",
     +  "JOIN_HEAD_MOVED",
     +  "FORM_INTAKE_MISSING",
 2:  7c52b8f2b =  2:  44df5917f offer-join-deploy U3: unchanged-output gate library plus fixtures
 3:  b35f680b8 =  3:  c81fdfe78 offer-join-deploy U5: reserve-offer script, subroutine, route, fixtures
 4:  c81b1b898 !  4:  2c017fc84 offer-join-deploy U2: hub-check library, join-mode schemas and SKILL docs
    @@ Commit message
     
      ## .claude/skills/dev-cf-workers-deploy/SKILL.md ##
     @@ .claude/skills/dev-cf-workers-deploy/SKILL.md: inputs:
    -     - key: analytics_config_path
    -       type: path
    -       description: "Analytics config carrying `security.headers`; prep copies the header set into `public/_headers`."
    +     - key: emdash_alert_inbox
    +       type: string
    +       description: "Prep-only per-project alert inbox. Required when `runtime: emdash`."
     +    - key: offer_slug
     +      type: string
     +      description: "Bound offer slug on prep, bring_up or go_live. Runs join mode on the recorded hub; absent runs today's create flow."
    @@ .claude/skills/dev-cf-workers-deploy/SKILL.md: When the resolved route carries n
     
      ## .claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json ##
     @@
    -               "canonical_host": { "type": "string" },
    -               "build_poll_budget_seconds": { "type": "integer", "minimum": 15 },
    -               "analytics_config_path": { "type": "string" },
    +                 "additionalProperties": false
    +               },
    +               "emdash_alert_inbox": { "type": "string" },
     +              "offer_slug": { "type": "string", "minLength": 1, "pattern": "^[a-z0-9-]+$" },
                    "dry_run": { "type": "boolean" }
                  },
 5:  7df3b4da9 =  5:  9f074c049 offer-join-deploy U6: offer-scoped build docs plus chain fixture
 6:  9a167ddda =  6:  f3a5f7a47 offer-join-deploy U8: join-mode notes in landing blueprint deployment phases, offer routes in Pages Required
 7:  bfd3ac33d !  7:  30a8c8290 offer-join-deploy U4: join-mode branches in deploy-core plus live-commit recording
    @@ Commit message
         offer-join-deploy U4: join-mode branches in deploy-core plus live-commit recording
     
      ## .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts ##
    -@@
    - import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "fs/promises";
    --import type { Dirent } from "fs";
    -+import { existsSync, type Dirent } from "fs";
    - import { createRequire } from "module";
    - import path from "path";
    - import { XMLValidator } from "fast-xml-parser";
    -@@ .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: import { assertWranglerVersion, createWranglerRunner } from "./libraries/wrangle
    +@@ .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: import { redact } from "../../_shared/libraries/secret-env";
      import registrySchema from "../data/deploy-accounts.schema.json";
      import projectDeploySchema from "../data/project-deploy.schema.json";
      import { renderWorkersStaticAssetsConfig, WorkersStaticAssetsConfig } from "../../_shared/libraries/cf-workers-deploy";
    @@ .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: const writePublicHe
     +    if (deployModeFor(join?.config ?? null, join?.hubCheck ?? null) === "join" && join !== null && offerSlug !== undefined) {
     +      return await runJoinPrep(runId, handoff, offerSlug, join);
     +    }
    -     const noindex = await detectAllNoindexDist(path.join(handoff.inputs.project_root, handoff.inputs.output_dir), "validation/preflight");
    -     if (!noindex.allNoindex) assertSitemapFinalizerPair(handoff);
    -     await assertAstroBuildScript(handoff);
    -@@ .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: export const runReviewDeploy = async (
    -   }
    - };
    - 
    --export const runBringUp = async (handoffPath: string): Promise<BringUpEvidence> => {
    -+export const runBringUp = async (handoffPath: string): Promise<BringUpEvidence | JoinBringUpEvidence> => {
    +     const emdash = handoff.inputs.runtime === "emdash";
    +     const noindex = emdash
    +       ? { allNoindex: false, pageCount: 0 }
    +@@ .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: const runEmdashBringUp = async (context: EmdashBringUpContext): Promise<BringUpE
    + export const runBringUp = async (
    +   handoffPath: string,
    +   deps: BringUpDependencies = {},
    +-): Promise<BringUpEvidence> => {
    ++): Promise<BringUpEvidence | JoinBringUpEvidence> => {
        const runId = deployRunId("bring-up");
        const handoff = await requireBringUpHandoff(handoffPath);
        const recovery: RecoveryResources = { readback_status: "not_attempted_recorded_state_primary" };
    @@ .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: export const runRev
          let config = await readProjectConfig(handoff.inputs.project_config_path);
          const registry = await readRegistry(handoff.inputs.registry_path);
          const account = resolveAccount(registry, config);
    -@@ .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: export const runBringUp = async (handoffPath: string): Promise<BringUpEvidence>
    +@@ .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: export const runBringUp = async (
          recovery.first_build_uuid = firstBuildUuid;
          const firstBuildStatus = await pollBuild(client, firstBuildUuid, config.worker.build_poll_budget_seconds ?? defaultBuildPollBudgetSeconds);
          if (firstBuildStatus !== "success") halt("BUILD_POLL_FAILED", "first Workers Build reached a non-success terminal state", "validation/build-poll", { build_uuid: firstBuildUuid, status: firstBuildStatus });
    @@ .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: const turnReviewMod
     +  return { config: nextConfig, commitSha };
      };
      
    - export const runGoLive = async (
    + const readBackEmdashSiteUrl = async (client: CfRestClient, workerName: string, expected: string): Promise<string> => {
    +@@ .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: export const runGoLive = async (
        handoffPath: string,
        readinessDependencies?: CustomDomainReadinessDependencies,
        dependencies: GoLiveDependencies = defaultGoLiveDependencies,
    @@ .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: export const runGoL
     +      go_live: { ...config.go_live, completed_at: new Date().toISOString() },
     +    };
     +    await writeYamlAtomic(handoff.inputs.project_config_path, config, projectDeploySchema);
    -     return await writeGoLiveEvidence(customDomainResults, canonicalRedirectStatus, livenessCheck, customDomainReadiness, wranglerInvocations, precutoverSnapshotPath);
    +     return await writeGoLiveEvidence(customDomainResults, canonicalRedirectStatus, livenessCheck, customDomainReadiness, wranglerInvocations, precutoverSnapshotPath, emdashSiteUrl);
        } catch (error) {
          if (error instanceof ReadinessHalt) await writeFailure(handoff.outputs.log_path, runId, error, error.readiness, undefined, wranglerInvocations);
 8:  e1e0a4057 =  8:  6664941aa offer-join-deploy U7: offer-scoped page assembly, variant _redirect, key_env merge, forms/privacy fixtures
 9:  3894ea57d !  9:  55396f652 offer-join-deploy U9: consolidate deploy-core tests, add join/hub/gate coverage
    @@ Commit message
     
      ## .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ##
     @@
    - import { afterEach, beforeEach, expect, test } from "bun:test";
    --import { existsSync } from "fs";
    + import { afterEach, beforeEach, describe, expect, test } from "bun:test";
    +-import { existsSync, readFileSync } from "fs";
     +import { existsSync, readdirSync, readFileSync } from "fs";
      import { chmod, cp, mkdir, readFile, rm, writeFile } from "fs/promises";
      import path from "path";
    @@ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts: import deployLogS
      import { DeployHalt } from "../scripts/libraries/halt-codes";
      import { PROJECT_DEPLOY_OWNED_REGIONS } from "../scripts/libraries/contracts";
      import type {
    +   DeployAccountsRegistry,
     +  DeployAccount,
        DnsRecord,
        DryRunReviewProbe,
    -   ProjectDeployConfig,
    +   EmdashConfig,
     @@ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts: type ReadinessDependencyOptions = {
        route_calls?: string[];
        cert_pack_status?: Awaited<ReturnType<CustomDomainReadinessDependencies["certificatePacks"]>>;
    @@ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts: test("missing acc
        const client = createCfRestClient({
          label: "primary",
          cf_account_id_env: "CF_WORKERS_ACCOUNT_ID",
    -@@ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts: test("REST dry run performs no fetch for mutating methods", async () => {
    +@@ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts: test("REST attach custom domain uses the PUT workers/domains endpoint", async ()
      
      test("REST production trigger build environment sends SITE as a non-secret variable", async () => {
        const requests: Array<{ method: string; url: string; body: string | null }> = [];
    @@ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts: test("repo provis
      
        await expect(provisionRepository({
          owner: "tamdoma",
    -@@ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts: test("prep rejects native absolute project_root as INVALID_HANDOFF", async () =>
    - 
    -   await expect(runPrep(quotedFixture.prepHandoffPath)).rejects.toMatchObject({ code: "INVALID_HANDOFF" });
    +@@ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts: describe("emdash go-live", () => {
    +     expect(restoredRecords).toEqual([emdashOccupiedRecord]);
    +   });
      });
    -+
     +// ---- join mode: hub check, mode rule, join prep/bring_up/go_live, gate wiring ----
     +// specRootForConfig derives the spec root three levels under the project config
     +// path, so join-mode side inputs live under <root>/.spec/workspaces/... and the
10:  6ce316beb = 10:  306294a9f offer-join-deploy: register offer-reservation in vocabulary allowlist and context-loading targets
11:  80362589a ! 11:  50eb79276 offer-join-deploy: fix specRootForConfig depth so join reads the shared registry (AC13 slow-run repair)
    @@ .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts: const gateResultSch
        path.join(specRootForConfig(configPath), "shared", "infrastructure", "deploy-accounts.yaml");
     
      ## .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts ##
    -@@ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts: test("prep rejects native absolute project_root as INVALID_HANDOFF", async () =>
    +@@ .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts: describe("emdash go-live", () => {
    +   });
      });
    - 
      // ---- join mode: hub check, mode rule, join prep/bring_up/go_live, gate wiring ----
     -// specRootForConfig derives the spec root three levels under the project config
     -// path, so join-mode side inputs live under <root>/.spec/workspaces/... and the
12:  62e214d46 = 12:  74d74306b offer-join-deploy: parse workers deployments envelope and replay the recorded response (AC13 slow-run repair)
13:  295e41f57 = 13:  39ef160fc offer-reservation: reserve privacy route and detect endpoint source collisions (R1)
14:  879a4efb9 = 14:  d883b6542 offer-join-deploy: correct blueprint key_env and join-mode contract sentences (R5)
15:  1cfad73f6 = 15:  36c475e22 offer-join-deploy: declare form_entries as entry keys in forms-declaration doc and fixtures (R4b)
16:  78d10a4d0 = 16:  a3f5d3f81 offer-join-deploy: gate full sitemap origins, relative needles, form keys, knownRoutes (G1)
17:  de628ae58 = 17:  1d71f4193 offer-join-deploy: scope font-delivery note lookup by offer slug (R7)
18:  a220cec34 = 18:  4fd64330b offer-join-deploy: recheck production head after deploy poll and feed join routes to the prep gate (D1)
19:  3700a59e1 = 19:  4dbab1604 offer-join-deploy: scope finalize and media-asset-integration writes by offer slug (R6)
20:  f23aeb881 = 20:  1cf59b5bb offer-join-deploy: scope normalization to URL refs, _redirect form keys, parent-relative needles (G2)
21:  190683bae = 21:  df254d349 offer-join-deploy: merge root and scoped font inventories for bound runs (R7b)
22:  e3bfbc63f = 22:  eeb6d15bd offer-join-deploy: split reserved routes into required and optional privacy routes (D2)
23:  7f5abdcc4 = 23:  215222bff offer-join-deploy: thread offer_slug through delegated photo provisioning (R6b)
24:  6908d25f4 = 24:  aa91247b6 offer-join-deploy: merge optional_routes in the gate fixture runner (A direct repair)
25:  1fb1934dc = 25:  8de2a9b23 offer-join-deploy: round-3 self-repair for F3, F12, F13, F14, F15
26:  ec7d2a3f4 = 26:  161ed5ede offer-join-deploy: operator-assisted repair for F12, F15, F16
27:  346c91933 = 27:  58c8283b1 offer-join-deploy: repair G3 — mask strings/comments in script scan, all-literal loader args
28:  741503e84 = 28:  623706b97 dev-cf-workers-deploy: nesting-aware script masker + fixture 27
29:  e4a452b75 = 29:  374594bc4 offer-join-deploy: script spans from babel AST nodes instead of text masking
30:  9075ee8df = 30:  9889edc6e offer-join-deploy: operator-assisted repair for F18, collect static strings across loader argument subtrees + fixture 29
```

### Merge verification at 9889edc6e

All configured checks were rerun with `AKROGON_BASE=499729fb2e64f43d8c4cc766a3690e1dcc2206c6` and owned non-repository `TMPDIR`. Bun commands used `--no-env-file`; no env file was opened or printed.

- V57. `checks.parity`: 17 pass, zero fail.
- V58. `checks.contracts`: contracts ok, only the existing unrelated backlink-portfolio warnings.
- V59. `checks.test`: parity 17/17 and contracts ok.
- V60. `checks.test_changed`: the required base guard passed, parity 17/17 and contracts ok.
- V61. `checks.selftest`: 1,974 pass, zero fail, 11,218 assertions across 127 files, 88.79 seconds.
- V62. Additional conflict verification: `bun --no-env-file test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t '^(?!gate wiring:)'` passed, 210/0, 1,100 assertions, 29 filtered out, 41.36 seconds. This includes both EmDash and join flows. `hooks:typecheck` passed. The gate library and fixture tree are byte-identical to reviewed head 9075ee8df (`git diff --quiet` exit 0), so the current-head gate proof already recorded above is reused.
- V63. All ten public hub/offer routes returned 200 again. No submission or cloud mutation occurred. No advisory commands are configured. Worktree clean, diff check passed. Removed the 146 fixture directories owned by this integration run; other runs' scratch remains untouched. No outstanding Nit B holds requires a new lesson.

Merge checks are green. Next operation: fast-forward push of `9889edc6e81caf3a69ee62de71ed40bfe973535f` to `origin/main`.

### Fast-forward retry

The first push was rejected as non-fast-forward. Fetched origin and rebased cleanly onto `7025ba6787cbb129d131ebc6fe745ae3f29ca93a`; refreshed `AKROGON_BASE` from config to that commit. New head: `73a9111abcc9bb23309232d33373bb1632b6281f`.

The intervening main commit changes only issue records and a lesson history. `git range-diff 499729fb..9889edc6e 7025ba678..73a9111ab` reports all 30 leaf commits equal. `git diff --quiet 9889edc6e..73a9111ab -- .claude package.json bun.lock` passes. Code and integration are unchanged, so V61's 1,974/0 selftest and V62's deployment/typecheck evidence are reused under the merge rerun rule. The other four configured checks are rerun with the refreshed base before retrying the push.

V64. Retry checks parity, contracts, test and test_changed all exited 0 with the refreshed base. Each parity run passed 17/17; contracts ok with the same pre-existing warnings. V61/V62 remain valid because the tested code and integration are unchanged. No advisory command or outstanding scoped change remains.

### Confirmed push

V65. Fast-forward push succeeded: `7025ba678..73a9111ab HEAD -> main` on origin. Final pushed head: `73a9111abcc9bb23309232d33373bb1632b6281f`. Completion-owner briefs were gathered before the lifecycle call. Removed all owned merge scratch. No branch/worktree cleanup is performed by this seat.
