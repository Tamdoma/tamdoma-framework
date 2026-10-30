# Blind notes, slot C: package-seams

Evidence tiers used below: `E1` live source read at HEAD 4561e7959c on 2026-10-29. `E2` INTAKE.md reports, unverified intake in the consumer repos. `E3` claims carried in Carries from the shared map, not re-run by C.

## Q1. Phone menu toggle label and glyph (#471)

### Pick

Renderer reads `chrome.json` `menu_label` for the `<span class="menu-label">` text, and the glyph rules leave the renderer. The package owns the glyph through the `.menu-icon` span, which stays as an empty hook.

Reason: `menu_label` is already a required, validated field (1-3 words, 22 chars max). Reading it deletes a dead field instead of adding one. The package stylesheet already wins by source order, so moving glyph ownership there matches the stated model that package markup and CSS own header behaviour. Keeping the span keeps existing packages that override `.menu-icon::before` as a workaround working.

Cost: packages that never style `.menu-icon` lose the hamburger and show only the label text. That is usable and still accessible. The designer instructions must name the hook once.

### Rejected

1. Renderer reads the label and keeps the default glyph. Every site that does not override still ships the same glyph, which is the visible half of the reported fingerprint. It fixes the dead field and keeps the defect.
2. Package chrome owns the whole toggle markup. The toggle script locates its menu through `document.currentScript.previousElementSibling` and Escape and focus behaviour are renderer-owned by contract ("No `<script>` anywhere — menu behavior is renderer-owned"). Handing markup to each package means each designer can break that pairing, and the save check would need a new rule to catch it. More code, more failure modes, no extra value over owning the glyph in CSS.

### Evidence

- E1 `site-package-render.ts` `packageMenuHtml` writes the literal `Menu` and is called with only `packageNav(loaded)` at both render and save-check sites. `loaded.chrome` is in scope at both, so the label needs one new argument or a read from `loaded`.
- E1 `templates/styles.ts` `packageStylesheetLines` emits the three `.menu-icon` rules before the verbatim package stylesheet, with the comment that model-owned rules win by source order.
- E1 `_shared/libraries/chrome-copy.ts` `parseChromeJson` requires `menu_label`; `chromeStrings` includes it in cross-site repeat detection.
- E1 `write-satellite-content/scripts/dedupe-chrome.ts` only treats strings of 4+ words as repeatable, and the chrome-copy instruction exempts short conventional labels. A one-word `menu_label` is never flagged as a repeat.
- E2 #471 reports sites 1-4 of one network sharing the toggle, word and glyph.

### Pitfalls

- P1. Reading `menu_label` alone does not make labels differ. Nothing pushes writers to vary it, and dedupe exempts it, so most sites will keep the word "Menu". Removed by deciding in Q1's unasked question below whether the shared word itself is a defect. If it is, the fix is one line in the chrome-copy instruction plus treating `menu_label` as repeatable in dedupe, not renderer code.
- P2. `menu_label` is optional on the parse path when `chrome.json` is absent (nav falls back to depth-0 pages plus section roots). Removed by keeping a plain `Menu` fallback for the no-chrome path only, in the same expression that reads the label.
- P3. The label is writer text going into HTML. Removed by passing it through the existing `esc()` used for nav titles in the same function. `requireLabel` already bounds length but does not escape.
- P4. Existing packages on older pins keep the old behaviour. See Q5: no pin moves outside a redesign, so the #471 origin network keeps its rejected menu until the operator redesigns those sites. Removed only by stating that in the leaf so nobody expects the code fix to repair built sites.

### Unasked question

Is the shared word "Menu" itself a defect, or only the identical glyph and markup? The fork's three options all assume the renderer reading the field fixes sameness, but the field's current value is "Menu" everywhere and the writing rules exempt it from repeat checks.

## Q2. Section-background photos under any package (#472)

### Pick

Renderer-owned default rule that shows the photo around an inset card, overridable by the package. Keep it to visibility only: the section gets background sizing and padding, the card gets an inset. No decorative styling.

Reason: the renderer injects this markup, so the renderer is the only owner that can guarantee it renders under every package. One default rule in `packageStylesheetLines`, where the other renderer-owned rules already live, removes the whole class. Package CSS wins by source order, so any designer who styles `section[data-section]` still gets their design.

Cost: sites whose package never styles the wrapper share the same plain inset layout. That is a weaker sameness than an invisible photo, and photos plus copy differ per site.

### Rejected

1. Package contract names the wrapper and the save check renders a sample section photo. This adds contract text, a fake photo in the save check, and still relies on every designer styling it well. A mechanical check can prove the markup exists, not that the photo is visible in CSS. It guards the fragile part instead of removing it.
2. Drop `section-background` placements on package sites. Placements already exist in consumer `photos.json` files and the placement agent uses the type. Dropping it silently changes what placed photos do, and removes a layout option the photo gate offers, to avoid writing one CSS rule.

### Evidence

- E1 `render-page.ts` `bodyWithPhotos` emits `<section data-section="…" style="background-image: url('…')"><div class="bg-surface-card">` and closes with `</div></section>`. No other renderer rule touches `section[data-section]`.
- E1 `templates/styles.ts` `.bg-surface-*` carriers paint an opaque background plus foreground aliases, so an unstyled card fully covers the section's background image.
- E1 `site-package-render.ts` `checkPackagePagesRender` builds its context with `photos: []`, so the save check never emits this wrapper. `site-dist-photos.test.ts` already covers emission at build level and asserts `data-section="…"` in output.
- E1 `design-satellite-homepage/subroutines/units/site-design.md` tells the designer to read `photos_path` but never names `section[data-section]` or `.bg-surface-card` as an injected wrapper.
- E2 #472 reports one site shipping the white box while checks passed, and two sibling sites escaping only because their CSS happened to style `data-section`.

### Pitfalls

- P1. A shared default becomes its own fingerprint across unstyled packages. Reduced by keeping the default to background sizing, position and padding only, and by the designer already reading `photos_path` during design. Not fully removed, accepted as the cost of guaranteed visibility.
- P2. The default rule could fight a package that wants the card edge-to-edge. Removed by source order: package rules come later and win, the same mechanism as every other renderer-owned rule in that function.
- P3. With no save-check sample photo, a future renderer change could break the wrapper silently again. Removed by one assertion in the existing `site-dist-photos.test.ts` build test that the emitted stylesheet carries the default section rule. No new gate.
- P4. The #472 report also notes the wrapper has a surface class but no text-role class. `bg-surface-*` carriers set the foreground aliases the text roles read, so contrast resolves through the carrier. Removed by the leaf confirming this against the semantic-carrier check in the same build test, not by adding classes to the emitted markup.

### Unasked question

Should a `section-background` photo be allowed to be non-decorative? It renders as a CSS background with no alt text path. The fork asks how the photo becomes visible, not whether meaning-bearing photos belong in a placement that cannot carry alt text.

## Q3. Photo-gate on a package-era site with no package (#480)

### Pick

Photo-gate never renders a package-era site that has no package. For a site with no site-design package resolving at or above `PACKAGE_MIN_RENDERER`, skip the whole per-site prepare branch. Folder creation, the request, placement and target validation, and `photos.json` writes proceed. Previews happen only where a package exists.

Reason: nothing the gate needs from prepare is needed to collect or validate photos. Target validation reads markdown bodies and the target catalog from the site root, hashes come from markdown, and tokens and favicons for a package site come from the package, which does not exist yet. The preview a frozen 1.12+ bundle would produce for a package-less site cannot exist anyway, and a pooled-style preview would show a design the site will never ship.

Cost: the placement agent loses no-photo preview pages for fresh sites and places from markdown alone. That is the same input it uses to pick section targets, which come from the body.

### Rejected

1. Move `network-photo-gate` after `network-homepage-design`. The design unit reads `photos_path` as an input, so design loses knowledge of placed photos. The blueprint also carries handoff gate rows for both phase transitions, so the reorder touches blueprint, hooks and phase docs to work around one branch in `photo-gate.ts`.
2. Remove the standalone phase and collect only through the design detour. The detour only triggers on a `binding-repair.json` with `missing: photo` for a site that already has a package. A fresh network never triggers it, so photos would never be collected until new trigger code is added. It also moves an operator wait, photos are operator-supplied, inside the design phase and serialises design behind it.

### Evidence

- E1 `satellite-network-v2.md` orders `network-photo-gate` before `network-homepage-design` and lists both in `entry_phases`.
- E1 `photo-gate.ts` runs the per-site prepare loop to completion before the `input.reply === undefined` return and before any reply branch, so `skip` hits prepare too. Package sites go through `prepareSiteDist`; package-less sites fall to `prepareSite`, which spawns the frozen bundle that halts `SITE_PACKAGE_MISSING` at 1.12+.
- E1 `photo-gate.ts` `buildPhotosDoc` validates through `pageBodiesBySlug` and `listPhotoTargets(siteRoot, slug)` and hashes markdown bodies. No preview file is read.
- E1 `design-prep.ts` pushes a site into `needs_photo_gate` only when `pkg !== null` and an unconsumed binding-repair has `missing === 'photo'`.
- E1 `subroutines/phases/photo-gate.md` placement instructions tell the agent to read the page markdown and open the no-photo preview. Markdown stays available under the pick.
- E2 #480 reports the halt on a fresh 10-site network and the workaround of jumping phases with `--at`.

### Pitfalls

- P1. Skipping prepare also skips the favicon commit and variant side effects in that branch. The network variant-assignment pre-pass runs before the loop and stays. The favicon for a package site is committed from the package's mark through `commitPackageFavicon`, which needs the package, so deferral is correct. Removed by the leaf naming exactly which writes the skip drops and checking the design and build phases produce them later.
- P2. `photo-gate.ts` does not import `PACKAGE_MIN_RENDERER` today (render-sites exports it, site-dist keeps a twin). Removed by importing the existing export, not copying the constant a third time. The map already flags this constant living in multiple files.
- P3. The phase doc promises previews and tokens as outputs. Removed by editing those lines in the same leaf so the doc stops claiming artifacts a fresh site no longer gets from this phase.
- P4. A site pinned below 1.12.0 without a package must keep today's behaviour. Removed by gating the skip on resolved version at or above `PACKAGE_MIN_RENDERER` only, leaving `prepareSite` for pooled sites.

### Unasked question

Why does prepare run before the reply is even read, for any site? A `skip` reply needs no previews anywhere, package or not. The fork asks how the phase completes without a package, not whether prepare should move behind the reply check for all sites. Moving it would also make `skip` fast on package sites.

## Q4. Contact page inbound link guarantee (#473)

### Pick

One rendered-HTML inbound-link rule for every indexable sitemap page, used by the package save check and the audit, and delete the markdown section-root check in `verify-network.ts`. The home page is exempt as the entry point. Only `<a href>` links from other routes count.

Reason: contact is one instance of the orphan-page class. A child article linked from nothing is the same defect with no rule at all. Rendered HTML is the only surface where nav, footer, items lists and body links all exist together, and the client-link rule already proves one function can serve the save check on in-memory pages and the audit on dist. Deleting the markdown check removes a rule that guesses reachability before the chrome that creates most links exists.

Cost: the audit leg will newly fail already-built networks that carry orphan pages beyond contact. Failures also surface later than content-verify, at design save-check time. The designer owns `chrome.html`, so the repair is in the hands of the seat that gets the violation.

### Rejected

1. The same rule for the contact page only. Keeps two reachability rules on two surfaces (markdown for roots, rendered HTML for contact), which is the rule-written-twice loop the map names. The next orphan kind reopens the same report.
2. Migration adds contact to `nav_routes` plus a content check. The chrome instruction says `nav_routes` is composed deliberately by the writer, and contact is already selectable there. Forcing it in puts a contact entry in every header menu, which is sameness by construction. It also cannot work as written: the roots contract forbids a label for contact, and the routes parse refuses a selected route with no label, so the migration would have to invent label copy. And `design-prep.ts` migrates only sites with a design unit emitted in that run, so previously designed sites never get it.

### Evidence

- E1 `verify-network.ts` refuses only a section root omitted from `nav_routes` that the home markdown body never links, using `bodyLinks` on the home body alone.
- E1 `chrome-copy-instruction.md` selection contract: home, contact and any section page are all selectable in `nav_routes`, and roots-contract sites must never give contact a label.
- E1 `chrome-copy.ts` routes parse throws when a selected route has no `nav_labels` entry.
- E1 `site-package-render.ts` `checkPackagePagesRender` already builds `htmlByRoute` for every sitemap page plus 404 and runs `evaluateClientLinkPlan` on it. `audit-core.ts` runs the same function on dist HTML. The inbound rule needs the same two call sites and the same map.
- E1 `link-payload-core.ts` `evaluateClientLinkPlan` already parses anchors out of rendered HTML per route, so anchor extraction exists.
- E1 `design-prep.ts` finds the contact page by `page_kind === 'contact'` in the sitemap, and the sitemap carries `noindex` per page. Indexable set is derivable from the sitemap alone.
- E2 #473 reports 2 of 5 sites shipping an unlinked contact page while audit and rendered review passed.

### Pitfalls

- P1. Self-links must not count. A page in the nav links to itself on its own page, and breadcrumbs link ancestors. Removed by counting only anchors whose source route differs from the target route. Nav routes still pass because the nav appears on every other page too.
- P2. The home page has no natural inbound requirement and thank-you and 404 pages are noindex. Removed by scoping the rule to sitemap pages that are not `noindex` and not the home route.
- P3. Any-inbound is weaker than reachable-from-home: two orphan pages linking each other would pass. Accepted for this leaf. A reachability walk is more code for a case no report shows, and any-inbound catches every reported instance. The leaf should state the rule is any-inbound so nobody reads it as a crawl guarantee.
- P4. Deleting the `verify-network.ts` check removes the early content-stage signal three phases before design. Partially removed by the chrome instruction already permitting contact and roots in `nav_routes`, so a writer can still guarantee reachability at writing time. The rest is the accepted cost in the pick.
- P5. Old pooled sites below 1.12.0 have no package save check, so only the audit leg covers them. Removed by the audit call site, which runs on dist HTML regardless of renderer era.

### Unasked question

Does any indexable page exist today that is intentionally reachable only through `sitemap.xml`? If a satellite pattern relies on sitemap-only pages, the every-page rule breaks it by design and the leaf needs an explicit exemption field instead of silent passes. I found no such pattern named in the sources read.

## Q5. How the renderer changes ship (#471, #472, #494)

### Pick

One new frozen version carrying both #471 and #472, with the #494 fix in the same leaf. Patch version, `1.13.1`. No existing pin moves outside a redesign.

Reason: neither change alters an input contract. `menu_label` is already required in `chrome.json`, the photos schema already has `section-background`, and both changes only make output match what the inputs already declare. That is patch behaviour. One freeze writes one ~24k-line bundle; splitting writes two. The freeze runs the render-satellite suite, so leaving the order-dependent #494 failure in place risks the freeze leaf's own verification going red for an unrelated reason.

Cost: one more frozen directory (37 exist, 34 MB total). Built sites keep their build-record pins and do not pick up either fix until redesigned.

### Rejected

1. Separate leaves per renderer fix plus a freeze leaf blocked by them. Two freezes, two frozen directories, and an intermediate frozen version no site should ever pin. The two fixes touch adjacent code in the same skill and share one test suite.
2. Minor version `1.14.0`. Recent minors carried features (1.13.0 contact-form profiles). Nothing here adds an input or capability, and a minor implies a contract step that design-prep upgrade logic and operators may read as bigger than it is.
3. Moving existing pins to the new version automatically. Build records pin the renderer so re-renders are reproducible and audit evidence stays tied to the version that produced it. A silent upgrade changes menus and CSS on built, audited sites with no design pass, and the package stylesheets on those sites were written against the old glyph rules.

### Evidence

- E1 `render-sites.ts` exports `RENDERER_VERSION = "1.13.0"`, `resolveRendererVersion` returns the build-record pin for built sites and `RENDERER_VERSION` for fresh sites, with a comment that the pin keeps re-renders reproducible.
- E1 `freeze-renderer.ts` refuses to freeze over an existing `render.js` and demands a version bump, then bundles source into `renderers/<version>/`. `renderers/` holds 37 versions.
- E1 `design-prep.ts` writes `renderer-upgrade.json` selecting only sites with a design unit emitted in that run whose build record pins below `RENDERER_VERSION`.
- E1 `renderer-pair-release.test.ts` keeps a hardcoded `NEW_VERSION = "1.11.1"` and skips that version in the byte-identity test, so the new frozen directory is checked like every other committed one.
- E3 Carries records B's scratch proof that the #494 `cwd` fix takes the failing invocation from 20/1 to 21/0.
- E2 #471's origin network runs 1.12.1 with separate packages, so it receives nothing from a new freeze until an operator-run redesign.

### Pitfalls

- P1. Source changes land in `.ts` but production rendering uses the frozen `render.js`. Removed by running `freeze-renderer.ts` in the same leaf and never editing `render.js` by hand. A leaf that only edits source fixes `dev_source` renders and nothing else.
- P2. The freeze expectations fixture may need a new version file (`test/fixtures/renderer-expectations/`). Removed by following the freeze script's own header note in the leaf.
- P3. Consumer repos update the framework by snapshot, so even fresh consumer sites wait for a framework release. Outside this leaf's control. Removed only by the leaf stating the fix is in framework source at 1.13.1 and reaches consumers on their next snapshot update.
- P4. Packages on sites that do get redesigned lose the default glyph (Q1). Removed by the designer instruction naming the `.menu-icon` hook landing in the same change, so the first redesign under the new renderer already knows.

### Unasked question

Nothing in this chart reduces the 37 frozen versions or the per-fix freeze cost, which is the loop that makes every small renderer fix expensive. Is there a retention rule for frozen versions no live site pins, or is every version kept forever? Outside the picks above, but it is the systems question the operator's words point at.

## Settled items: challenge

### #489 legacy homepage-design binding check

Agree with the settled fix. `render-sites.ts` already fetches `rendererVersion` inside that loop from `versionBySiteId`, so the gate is one condition using the same file's `PACKAGE_MIN_RENDERER`. Two additions:

1. The same loop throws `DESIGN_VERSION_UNSUPPORTED` for a homepage-design site below `DESIGN_MIN_RENDERER`. Gating the whole loop body on below-package-min keeps that throw reachable exactly for the pooled sites it protects. The leaf should gate once at the top of the loop, not skip only the `resolveHomepageDesign` call.
2. `hasHomepageDesign` has one other source reader, `homepageDesignFamilies`, and I found no live TypeScript caller of it outside its own library file. So the pre-pass gate closes the build-path class. Agree the framework never deletes the legacy folder: it is consumer site state from an earlier cycle, and a delete would be the first framework code that destroys design input it no longer reads. No existing test covers the check, so the leaf owes one test with a package site, a stale legacy folder, and a passing build.

### #494 hash-object cwd

Agree, with one widening. The `ls-files` spawn ten lines above already sets `cwd: SKILL_DIR`, so the settled fix makes the file consistent with itself. But the same file has a second spawn without `cwd`: the `bun render.js` spawn in `runBundle`. It inherits the same possibly-deleted cwd in a mixed invocation and would fail the same way in a different grouping. Setting `cwd: SKILL_DIR` there too is one line and removes the class in this file instead of the one reported instance. The frozen bundle chdirs into its own assets dir on entry, so the spawn cwd does not change bundle behaviour.
