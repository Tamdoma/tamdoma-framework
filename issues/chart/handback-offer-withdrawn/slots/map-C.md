# Territory map C: #336, #342-#356 (read at main bdf91be0b, 2026-10-21)

Evidence tiers: OP=operator observation in seed; PR=my code read at main 2026-10-21; MK=model knowledge. Every "holds" below is PR unless marked.

## Per report

### #336 Hero hidden behind opacity-0 reveal, mobile LCP +2-3s
- Holds. `design-create-mockup/libraries/motion-reference.md` "Staggered reveals" still teaches `.reveal{opacity:0}` with no hero exemption; `dev-build-astro/libraries/performance-checklist.md` Rule 2 still only states the ban; `verify-motion-coverage.js` has no LCP/hidden check (PR). One nuance: kit `pattern-motion-styles.css:13` now hides only `[data-animate][data-motion-armed]` (JS-armed), so the kit path is less bad than the seed says, but arming still hides before reveal and the mockup `.reveal` path is untouched (PR). mockup-delivery chart covered motion recognition, not LCP visibility (PR, its motion-analysis fork).
- F1 Where to exempt: (a) mockup guidance only: cheap, unenforced, repeats this bug. (b) Build check fails when a first-section/LCP candidate starts hidden: catches all sources, but needs a working definition of LCP candidate in built HTML and can false-fail transform-only heroes. (c) Kit CSS never hides first-section content (`:not` first section): fixes kit sites, leaves hand-ported mockup CSS broken. (b)+(a) is the durable pair.
- F2 Hero video/keyframe case (`heroFade 0%{opacity:0}`, OP): a class-based check misses keyframes. Checking computed opacity at first paint in a rendered probe catches it but adds a browser step to build verify.

### #342 Withdrawn SubagentHandback offer never terminal
- Holds exactly. `effort-evidence.ts offerSignal` reads only `addedNames`, returns null for a `removedNames` delta; `resolveHandbackOffer` keeps last non-null signal (PR). Merged completion-evidence-gate and resumed-agent-completion fixed refused-call and never-offered cases, not withdrawal (PR, their forks).
- F1 Treat `removedNames` containing SubagentHandback as `not-offered`: minimal, mirrors countermand. Risk: a delta that removes then re-adds must resolve by latest signal (already the rule). Risk if harness removes the name for a reason other than withdrawal (MK: no such case known); then a worker that owes a handback could close without one.
- F2 Parent side: `hook-state-tracking.ts evaluateAgentStopBefore` only counts child events before the parent stop (PR). Fixing F1 alone still needs a fresh parent stop. Decide whether recheck may re-judge the parent's last stop against now-terminal children. Changing that weakens the recorded-stop rule the completion gate is built on.

### #343 Duplicate h1 (65/85) and section-id headings on home pages
- Holds. `render-page.ts heroModule:272` always emits h1 from `source.title`; `page-kind-article.md:19`, `page-kind-blog_post.md:16` still say "`title`: H1 matching..."; `page-kind-home.md` still gives only section ids and "Required sections exist in order"; no h1 count in `audit-core.ts` (PR). satellite-page-titles chart fixed home h1 text ("Home" to business name, renderer 1.8.8) and title casing only, not duplication or section labels (PR, its forks).
- F1 Single h1 owner: (a) renderer hoists body's first `# ` into hero (consumer 1.8.7 workaround, OP): keeps writer text, but body token indexes and photo targets must not shift, and sitemap title vs body title can now disagree silently. (b) Templates forbid a body `# ` and assembly rejects one: clean contract, breaks every existing body on next rebuild until rewritten. (c) Renderer drops body `# ` when it duplicates: hides writer/renderer title mismatch instead of surfacing it.
- F2 Home headings: template must require reader headings per section, and some check must reject heading text equal to a section id. But see #348: one audit currently requires literal heading text. The two fixes must agree on whether headings are reader copy or machine markers.
- F3 Add an audit count of h1 per page: cheap and catches all sources; decide whether it fails the build or only the review.

### #344 Plain look-alike satellite sites pass every check
- Holds in structure. `satellite-network-v2.md` has no design skill; `modules.json` (now renderer 1.9.1, 2-4 options per slot) plus color tokens is the whole design variance; `siteMenu` in render-page.ts still emits bare `<details>`; `favicon-assign.ts` still draws letter marks independent of logo; rendered-satellite-review.md:78 still checks `header_fit` only at 1024/1440, :71 advisory/density findings never fail, :88 `main` fails only on shared hero+columns (PR). satellite-favicon chart deliberately made favicon "separate from its logo" (PR, its Destination), so "#344 favicon must match logo" directly reverses a locked fork and needs an explicit reopen, not a quiet change. satellite-network-simplify locked "near-similarity metric advisory until labelled calibration" (Q11) and per-site renderer pinning (Q16) (PR).
- F1 The big fork: (a) add a real design step (design-system/mockup per site or per network) before render: highest quality gain, highest cost per network, changes the blueprint's economics for disposable SEO sites. (b) Enrich the renderer template system (type scales, styled menu with close control, more layout variance, logo-derived favicon): keeps one-step build, still template-bounded. (c) Only make the review able to fail (phone header_fit, menu styling/close check, visual-similarity fail): without (a) or (b) this creates a gate no current output can pass, stalling every network at review.
- F2 What "looks different" is measured on: module-slot pairs (current, gameable), rendered screenshots, or CSS/type tokens. Screenshot judgment is model-graded and needs calibration examples (the Q11 lock).
- F3 Logo quality: 8 fixed templates vs model-drawn SVG (currently ruled out, OP). Model-drawn invites inconsistent or trademark-adjacent marks and non-deterministic rebuilds under renderer pinning.

### #345 prepare-rendered-review truncates handoff paths at first space
- Holds. `prepare-rendered-review.ts:437` still `.split(" ")[0]` on `batch-lane.ts create` output of `<path> <count>` (PR). test-paths-with-spaces chart covered file-URL `.pathname` sites and preload argv, not stdout formats (PR).
- F1 Fix the parser (strip trailing count) vs fix the format (batch-lane prints path-only or JSON lines). Format change is the class fix but every other consumer of `create` stdout must be found first; seed grep found no other `split(" ")[0]` (OP), unverified for non-grep consumers (PR: I did not re-grep all consumers).

### #346 404 message twice on lede heroes
- Holds. `render404` sets both `metaDescription: notFound.body` and `bodyMarkdown: notFound.body + return link`; `heroModule` prints metaDescription as lede for all variants except hero-plain (PR).
- F1 Fix point: (a) render404 passes an empty/distinct meta description: but metaDescription also fills the HTML meta tag, so emptying it may drop the 404's meta description; check what noindex 404 should carry. (b) heroModule suppresses lede when it equals the body's first paragraph: general guard, also covers any page whose meta repeats its intro, but silently changes normal pages that do that on purpose. (c) render404 body drops the repeated paragraph and keeps only the return link: 404 main then holds only a link, thinnest page but arguably correct.
- Check thank_you for the same shape before choosing (seed flags it uninspected, OP).

### #347 No way back from network-human-gate to content phases
- Holds. Blueprint still `entry_phases: [review-prep]`; `admin-satellite-reject/scripts/resolve-gate.ts:116` reenters at most review-prep and null when no sites named (PR). satellite-network-simplify locked "one human gate" but did not model rework from it (PR).
- F1 Re-entry target: (a) extend `entry_phases` (content-review, network-build): simple, but ledger/evidence from the stopped gate and already-approved phases must be invalidated honestly, and enter-blueprint behavior on a resolved gate is unproven. (b) A reject-with-rework route that names the earliest dirty phase and reruns the chain: more machinery, but the invalidation is explicit. Either way decide what happens to photo/content hashes and review evidence recorded against the old bodies.
- F2 Who picks the re-entry phase: operator naming it (can pick too late and skip a needed review) vs derived from which inputs changed (needs input-diff machinery that may not exist).

### #348 topn_list heading "The ranking" passes content, fails build audit
- Holds. `audit-core.ts firstRankedListItem:1017` finds the list only under an h2 canonicalizing to `*-ranked-list`; `page-kind-topn_list.md` never states required heading text; no ranked-heading check in write-satellite-content scripts (grep hits only a comment) (PR).
- F1 Agreement point: (a) content phase enforces literal `## Ranked list`: fast, but forces a machine label as reader copy on every top-N page, the same defect class as #343's section-id headings, and identical headings across sites work against #344 distinctness. (b) Audit finds the ranked list structurally (first `<ol>` whose first item holds the client link/host sentinel): frees heading copy, but must not match a dilutor or steps list earlier in the page. (c) Renderer marks the section (data attribute from the section id): most explicit, touches content-weaver, renderer and audit together.
- F2 Whichever side moves, the check must also run at assembly so the failure is not discovered one full build later (the seed's actual cost, OP).

### #349 Failed-then-rebuilt reviews merged instead of SITE_REVIEW_STALE
- Holds. `satellite-review-records.ts reviewFreshness` and `reviewFreshnessSync` both return `"failed"` before `freshnessFromHashes`; `verify-rendered-review.ts` halts affected sites only on missing/stale and merges "failed-but-current" (PR).
- F1 Reorder (hashes first, then failed) vs split the type (freshness and result as separate axes). Reorder is minimal but changes what `"failed"` means for the other callers: `admin-satellite-approve/scripts/resolve-gate.ts`, status gather, live-replay check (named in seed, OP; I confirmed the two functions, not each caller, PR). A stale failed review at approve must not become approvable under any option.
- F2 Peer asymmetry: peers halt PEER_REVIEW_STALE on anything not fresh, including a current failed peer (PR). Decide if that stays once stale-failed is representable.

### #350 Pinned older renderer + version-blind favicon audit = FAVICON_RECORD_MISMATCH
- Holds. `render-sites.ts:286-343` verifies/commits favicon only when `rendererVersion === RENDERER_VERSION` (now 1.9.1) under the comment "older pins ship no favicon"; `audit-core.ts verifyFavicon:664` runs whenever favicon-assignment.json exists (PR). Current render-page.ts emits the icon link from `ctx.assets.favicon` (PR); which frozen bundle first emitted it is unproven (seed also uninspected, OP). satellite-favicon migration fork said existing networks "fail Q1 on their next update until the operator upgrades them" (PR), so part of this pain was a locked decision; the defect is that the failure is a mismatch halt mid-build, not that decision stated up front.
- F1 (a) Audit requires favicon only when the pinned renderer emits the link (read the built HTML or a per-version capability table): capability table must be built by inspecting frozen bundles under `renderers/<version>/`. (b) Renderer commits favicon for any pin whose bundle emits the link: changes output of a pinned reproducible render, which pinning (simplify Q16) exists to prevent. (c) Refuse at run start with "upgrade required" naming sites: honors the migration lock, still blocks but before rendering site-1 and with the remedy attached.

### #351 Sitemap alias 301 halts bring-up; missing smoke hidden until confirmed go-live
- Holds. `deploy-core.ts fetchSitemapResource:1183` fetch has no `redirect` option (defaults follow); `classifySitemapRoots` has no alias case; `assertConfigSyncSmokeSettled:1066` returns early on dryRun (PR). workers-deploy-run and emdash-launch charts did not cover sitemap aliasing (PR).
- F1 Alias detection: (a) `redirect:"manual"` and treat a 3xx from one root to the other root as that root: must handle relative Location, cross-host redirects (should still fail?), and redirect chains. (b) Follow but compare final URL (`response.url`): simpler, but a root redirecting to an unrelated page could pass if the body parses as a sitemap. Also decide whether child sitemaps fetched later (`fetchSitemapResource` reuse) keep following redirects.
- F2 Dry run surfacing missing smoke: warn vs halt. Halt makes dry runs fail for every pre-bring-up project; warning needs a channel operators actually read. Same question returns in #352.

### #352 Go-live halts CSP identity after domain attach on Workers-Builds EmDash site
- Holds with one correction. `readPublishedCspHeader:3913` runs after `assertReadyCustomDomain`, reads `<project_root>/.build-published.json`, and its halt skips completed_at/live_commit/evidence writes (PR). Correction to the seed: an EmDash flow does write that file locally, `dev-build-emdash/scripts/crawl-compare.ts:334`, but only when the convert/crawl flow ran in this checkout, so a Workers-Builds-only site can still lack it or hold a stale one (PR). csp-authority chart made the build's CSP writer the sole `_headers` author (PR), which matters for F1(b).
- F1 Expected-CSP source for remote builds: (a) require a local crawl-compare before go-live: adds a local build the remote flow exists to avoid, and its CSP may still differ from the remote build's. (b) Read expected policy from the repo's committed `public/_headers`: exists for remote builds, but served header was Report-Only (OP) so name and mode must be reconciled, and this trusts source over built output. (c) Fetch the policy from the pre-cutover workers.dev build of the same commit: proves the actual build, needs workers.dev still on and the same commit deployed there.
- F2 Ordering, independent of F1: every precondition readable before attach must be checked in preflight/dry-run. Decide the general rule (no new file reads after attach) vs moving this one read.

### #353 EmDash pattern `cloudflareEmail({from: string})` cannot send mail
- Holds at the pattern: `pattern-emdash-astro-config.mjs:69` and the test fixture still pass a plain string (PR). The binding rejecting nameless `EmailAddress` is OP (probe Worker, 4 payloads) plus MK; the installed `@emdash-cms/cloudflare` copy is not in this repo to re-read (PR: not found).
- F1 Pattern becomes `from: { email: '[EMAIL_FROM]', name: '[SITE_NAME]' }`: needs the kit substitution docs (README/quickref) and fixture updated together, and a decision for sites already built from the pattern (they keep failing until edited; is there a fleet check?). F2 Whether a deploy-time send test belongs in bring-up (see #354): costs a real email per launch, catches this whole class.

### #354 Passkeys die at go-live rpId change; magic link is sole fallback
- Holds structurally. Go-live writes `EMDASH_SITE_URL=https://<canonical_host>` and `workersDev:false` under disable_after_config_sync (deploy-core.ts EmDash go-live path, PR); WebAuthn rpId binding and EmDash `allowedOrigins` limits are OP/MK (installed emdash dist not in this repo). No passkey re-registration step found in deploy or dev-build-emdash skills (PR grep). emdash-launch chart covered setup claim, not post-cutover admin continuity (PR).
- F1 Continuity model, operator must pick: (a) pre-cutover gate: go-live refuses until a magic-link round trip is proven on the pre-cutover host and warns passkeys will die; (b) post-cutover step: scripted passkey re-registration on the canonical host (setup-claim playwright pattern exists) before workers.dev is disabled; (c) keep workers.dev enabled until a canonical-host login is proven, then disable: changes the disable_after_config_sync meaning. (b)/(c) need an authenticated session to register from, which is the thing that just broke, so ordering against the siteUrl rewrite is the crux.
- F2 The saved `EMDASH_ADMIN_PASSKEY` automation credential (OP) is bound to the old host too: whatever model is picked must re-mint it or fleet automation breaks silently later.

### #355 Focus-order capture stops at repeated link label
- Holds. `page-measure.mjs measureFocusOrder:920` keys `seen` on `tag|id|text` (PR). Note the loop also caps at 20 Tabs regardless (PR), so long pages truncate even after the fix; decide if that cap is part of this work.
- F1 Element identity: index in `getElementsByTagName('*')` (consumer workaround, OP) is stable within one page state but shifts if the DOM mutates during tabbing (menus opening); a generated per-element marker set via eval is sturdier but mutates the page under measurement. Either way the recorded `desc` output shape should stay so reviewers' evidence format does not change.

### #356 hooks:verify ENOENT on ignored files with spaces
- Holds. `checkout-guard-shared.ts snapshotIgnoredEntries` runs `git status --porcelain --ignored` without `-z` and lstats the quoted path; sibling `run-with-checkout-guard.ts:33` already uses `--porcelain=v1 -z` (PR). test-paths-with-spaces did not cover git output parsing (PR).
- F1 Switch this reader to `-z` (note: `-z` also changes rename field layout, irrelevant for `!!` lines) vs unquote C-style paths. `-z` matches the sibling. Then grep the hooks/scripts tree for other non-`-z` porcelain readers so the class closes once; I found only these two call sites (PR, hooks/scripts only).

## Practitioner questions and lifetime pitfalls

- Q1 Satellites: is per-site visual sameness actually a ranking/footprint risk the operator wants to pay design cost against, or an aesthetic call? #344 F1 pricing depends on the answer (MK).
- Q2 Renderer pinning vs fixes: #343/#346/#350 renderer changes only reach pinned sites via an operator-approved upgrade. Every satellite renderer fix needs a stated policy for already-built and already-deployed sites, or fixes will look done while live sites keep the defect.
- Q3 EmDash upstream drift: #353/#354 both hinge on installed-package behavior (email plugin, passkey config) at one compatibility_date. Fixes should pin or probe the installed version, not assume (MK).
- Pitfall: #343 and #348 pull opposite directions on heading text. Settling one without the other re-breaks the other.
- Pitfall: making reviews able to fail (#344) before output can pass stalls all networks; sequence capability before enforcement, same pattern as #351/#352 dry-run halts.
- Pitfall: consumer repos carry local patches for #343, #355 (OP). Framework fixes that differ in shape will conflict on their next update; match or explicitly supersede them.

## External operations to prove with a real call, and operator-supplied items

- E1 #353/#354: real `send_email` from a deployed Worker on the target compatibility_date, both `from` shapes, to a real inbox; and a magic-link round trip. Needs: Cloudflare account token, verified sender domain, an inbox the operator controls.
- E2 #354: passkey register + login on workers.dev host, then after siteUrl change on canonical host, in a real browser. Needs: operator present for WebAuthn, a disposable EmDash site.
- E3 #351/#352: bring_up and go_live (dry and confirmed) against a real Cloudflare account/zone with an aliased sitemap and a Workers-Builds EmDash site. Needs: CF API token (existing deploy registry), a throwaway domain/zone, Workers Builds trigger. Confirmed go-live is irreversible-ish, so the proof site must be disposable.
- E4 #336: mobile PageSpeed/Lighthouse on a deployed built site before/after (lab LCP). Needs: a deployed test site; PageSpeed API key only if scripted.
- E5 #344: none external; needs operator visual judgment on rendered captures at 360/390/1440, which is a human call, not a call.
- E6 #342, #345, #347-#350, #355, #356, #343, #346: local only (transcript fixtures, spaced-path checkout, fixture network build, browser capture). #347 needs a network actually sitting at network-human-gate (sanara network was stopped, OP), so proof may need a fixture gate state.

## Proposed split (shared outcome, not file overlap)

- C1 Satellite page headings and repeated text (#343+#348+#346): one destination, a rendered satellite page shows each heading and message once, written for readers, with the audit finding lists structurally. #346 is mechanically independent but the same visible outcome and same review gap; it can land as its own leaf inside or beside C1.
- C2 Satellite sites look finished and distinct (#344 alone): design capability plus a review that can fail it. Reopens satellite-favicon (favicon vs logo) and simplify Q11 locks explicitly.
- C3 Satellite rework loop (#347+#349): after a rebuild or a gate finding, the workflow routes back to the right phase and never merges stale evidence. Same observable: honest rerun.
- C4 Pinned-renderer build contract (#350 alone): renderer pin and audit agree before rendering starts. Interacts with C3 (upgrades trigger the rebuilds #349 mishandles) but a different destination; sequence C4 after or alongside C3, no code dependency.
- C5 Spaced paths (#345+#356): framework commands work from a checkout whose path or filenames contain spaces. Both are stdout/git-output format choices; one grep class closes both.
- C6 Handback withdrawal (#342 alone): extends the two merged completion charts with the third offer-ending signal.
- C7 Hero visible at first paint (#336 alone): mockup-to-Astro pipeline never hides LCP content, build verify proves it.
- C8 Go-live learns blockers before cutover (#351+#352): dry run/preflight surfaces every precondition, nothing new is read or required after the domain attaches. Different defects, one operator-visible outcome.
- C9 EmDash admin access survives go-live (#353+#354): after cutover the operator can log in. #354's fallback is exactly #353's fix, so they must settle together; #353's pattern change alone is a leaf that can land first.
- C10 Focus-order evidence complete (#355 alone): small enough for a direct route; only feeds C2's review quality, no dependency.
- Dependencies: C1 before C2 enforcement on home/topn pages (heading rules feed review). C3 is what lets an in-flight network actually receive C1/C2/C4 fixes, so for the stuck sanara/sbb networks C3 is first in practice. C9's #353 leaf before any further EmDash go-live.
