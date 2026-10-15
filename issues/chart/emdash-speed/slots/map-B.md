# Slot B opening map

Inspected main `28d1f011c` on 2026-10-15. Paths below are repository-relative. This is an independent source review, with one public HTTP probe for #266. No implementation or test suite was run. Consumer timings and storage totals remain reported observations unless stated otherwise.

## Per-report findings

### F260 — #260: present. Small.

`.claude/blueprints/advertising-landing-page.md:43` declares copy-verify and `:47` dispatches the writing route. The writing verifier assumes the write-content contract: `.claude/skills/test-verify/scripts/check-writing-pages.ts:43` resolves a supplied manifest or `contentRoot/manifest.yaml`, `:49` reads its units, and `:105` requires that units array. `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md:65` builds its census from IA, wireframes and manifest pages. Landing-copy execution does not supply that write-content manifest.

Give landing-copy verification an explicit route/input contract over the landing copy and its authoritative section sequence, retaining actual section coverage and writing checks. Do not manufacture a write-content manifest solely to satisfy the wrong reader, or accept a recurring infrastructure residue. Fold into blueprint-walk, whose outcome must include completing copy-verify after copy execution.

### F261 — #261: present. Medium.

`.claude/workflow/scripts/advance-phase.ts:749` handles ordinary phases without gate/manifest requirements. Its failed-record loop at `:757` requires acceptance for each historical failure, without the supersession test its refusal text promises. Manifest handling already has a narrower supersession path at `:380`. `:506` builds superseded windows only with a manifest, and `:518` determines stale hard breaks using dispatch-window identity and presence of failure evidence. A later same-key run that still has accepted residue is not the same as a clean window, so this identity test can preserve an old hard break. Acceptance at `:216` also examines the record's whole problem set. `.claude/hooks/infrastructure/residue-triage.ts:433` keeps hard breaks current.

Use the locked current-obligation disposition for both admission and completion, with attempt identity and explicit replacement by the later relevant completed attempt. Preserve historical evidence. An unfinished rerun or an unrelated successful handoff must not clear a failure. A still-current hard break remains unacceptably blocking. This repairs phase-outcomes through the open walk-resume chart, not a second acceptance mechanism.

### F262 — #262: present. Small, including focused gate tests.

`.claude/skills/design-create-design-system/verification-gates.json:17` applies token-contrast to every phase. `:21` interpolates three alternative paths together, including optional `design_system_path`. This binds an update input even when creation has produced tokens elsewhere. The satellite gate at `:11` also has a route-specific pair of paths and should be checked against its actual producer.

Bind the applicable route's one authoritative tokens artifact, rather than interpolating every possible location. Keep missing required inputs fatal. There is a second trap: `scripts/verify-token-contrast.ts:395` chooses the first existing candidate and `:397` returns success when verification finds none. Simply dropping an unresolved argument can turn the blockage into a false green. Require the applicable artifact before contrast verification, or make this verifier require its selected artifact while scheduling it only where tokens are required. Fold into walk-resume's gate-binding work, preserving composition-contract's producer requirements.

### F263 — #263: partly. Medium.

The short freshness setting is present. `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-astro-config.mjs:42` uses `cacheCloudflare()`, with homepage and sitemap `maxAge: 300, swr: 86400` at `:44`. `.claude/skills/dev-build-emdash/scripts/write-profile.ts:523`, `:533`, and `:544` generate the same policy for pages, families and sitemap. `scripts/lib/offer-routes.ts:71` covers offers. A homepage-only edit would leave inconsistent route behavior.

The stronger assertion that every low-traffic request after five minutes must be cold, and that every save correctly invalidates every dependent page, is not proven by those constants. `swr` is a provider-level behavior that must be traced through the pinned Astro Cloudflare implementation. Cloudflare's Cache API does not itself implement stale-while-revalidate. Cache residency is local to a data center and a long TTL is not a residency guarantee. See S1.

Prefer a finite longer public-page freshness period, provisionally 86400 seconds, after proving invalidation and private-session bypass on the actual provider. Keep browser caching revalidatable. Exercise update, unpublish/delete, listing/navigation dependencies and any scheduled publication path. Do not translate “until save” into permanent residency or an unbounded TTL. This is a new cache-freshness outcome, constrained by emdash-cms/runtime-shape, not first-launch or live-adoption recovery work.

### F264 — #264: present in the adapter, partly a breach of already locked work. Medium.

`.claude/skills/dev-build-astro/kit/emdash/adapters.ts:180` processes media metadata. `:190` only synthesizes `src` when absent, and `:191` points it to `/_emdash/api/media/file/<storageKey>`. `:195` also leaves string URLs intact. `:215` invokes this conversion when a sibling alt field exists. Thus rewriting this one URL expression would miss other existing-source and rendering paths.

Restore the existing emdash-cms media decision: retain the stored image value and render appropriate image fields through EmDash's image component with dimensions, responsive sizes and hero/loading behavior. `issues/chart/emdash-cms/forks/media.md:19` already requires this, and `:35` records the component's stored-object contract. Keep original uploads available as source/download assets. Do not globally turn every media URL into a fixed 1920px WebP URL or pre-generate another image library. Transformation capability exists through the Images binding (S2), but binding presence alone does not prove a consumer uses it.

Treat this as implementation repair of locked media work, with a focused follow-up owner. Prove generated image markup, actual smaller response bytes, dimensions/alt, and behavior for non-image media. The reported live `/_image` success is useful evidence, not a guarantee for every generated site. Do not fold this into live-adoption just because both touch EmDash.

### F265 — #265: present. Small for a bounded CSS resolver, medium for browser-based resolution.

`.claude/skills/_shared/scripts/check-font-delivery.ts:87` reads font-family text, `:90` splits on commas without understanding functions, and `:92` excludes only known generic family names. `:151` compares these strings against the note. Therefore `var(--font-body)` becomes a purported family. Nested fallbacks containing commas also break. License/file/access checks at `:105` are separate and should remain.

The fix must compare real family names, including variable resolution, without treating arbitrary skipped declarations as success. Prefer resolving families through the browser used by mockup verification if that result can be consumed without a second browser lifecycle. Otherwise a bounded CSS-aware resolver must explicitly support the producer's custom-property scope/fallback contract and report unsupported dynamic cases. A global regex replacement is not CSS cascade resolution. New focused font-verification follow-up, bound by mockup-delivery's existing font-note and delivery rules.

### F266 — #266: present, confirmed against the reported live URL. Medium pending delivery choice.

`.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs:31` sends the original request to ASSETS and `:33` returns non-HTML unchanged. The wrapper does not remove Range, but supplies no remedy if the binding ignores it. On 2026-10-15 at 12:12:49 UTC, a GET with `Range: bytes=0-1023` to the seed's lobby-tour MP4 returned HTTP 200, `content-length: 2764747`, and no Content-Range. This probe had `cf-cache-status: MISS`, so the reported symptom is not limited to HIT responses.

Production matters: `scripts/deploy-core.ts:634` emits a static configuration, `:641` uses the static renderer for go-live, whereas `:658` introduces the review wrapper. `:2759` rejects a review-off configuration containing main, binding or run_worker_first. Adding slicing only to the review wrapper cannot satisfy the requested production outcome.

Prefer a delivery path with proven native byte-range support for video in both modes. Before choosing it, prove whether the existing asset/cache path can provide it on cold and warm requests. Cache API's documented range support (S1) is not proof that ASSETS supports it. If the current path cannot, choose between a dedicated media backend and a narrow persistent media Worker. Do not buffer every large video in memory to implement a convenient slice. Range semantics must cover bounded, suffix and open-ended requests, valid unsatisfiable requests, HEAD and validators. The seed's blanket “Range means 206” is too broad under HTTP (S3).

A new media-byte-ranges chart is cleaner than expanding workers-deploy-run's prep/review outcome into a new media-serving architecture. Carry its production config decision back into workers-deploy-run. Retaining a production Worker must explicitly revise the static review-off contract rather than silently leaving review routing enabled.

### F267 — #267: present. Medium as a complete inventory repair.

`.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts:80` parses CSV without removing its leading BOM. `:190` looks for exact Address. `:200` selects successful rows without MIME filtering, and `:121` reduces source identity to pathname while rejecting fragments. `:131` rejects canonical fragments too. `:243` invokes the crawl with only the URL. Consequently asset-query collisions, missing profile control and fragment failures have current mechanisms. Missing JS-menu pages in a particular crawl remains a reported observation, not proven completeness of any replacement profile.

Normalize BOM at ingestion, select the declared redirect inventory's content types before URL projection, expose the existing crawl profile option, and remove conventional anchors from server redirect identities. `integrations/seo-spider/commands/pull.ts:20` already accepts config. Reuse that input rather than invent another crawler. Distinct query resources still need an explicit policy and collision reporting. Hash-based application routes are not ordinary anchors that a server redirect can preserve by stripping.

Create redirect-inventory, separate from handed-off redirect-crawl-input, whose handoff/input wiring does not settle inventory semantics. Carry crawl evidence/run identity through this change. Reading a mutable latest pointer (`:146`) after a pull must not attach another concurrent run's inventory.

### F268 — #268: partly historical, current recurrence from the cited writers is not established. Small audit/closure, medium only if a concrete remaining lifecycle gap is found.

`.claude/hooks/tests/batch-scripts.test.ts:24` creates a scratch repository, `:28` creates .temp under it, and `:85` cleans the scratch. `.claude/skills/_shared/libraries/fixture-install/index.mjs:29` creates a fresh OS-temp root, `:31` rejects roots inside a Git checkout, `:39` excludes copied node_modules/build residue, `:45` installs with copyfile, and `:58` disposes on request and process exit. Installation failure removes the root at `:68`. Current migrated callers include the Astro mpa-navigation and EmDash kit tests. `.claude/workflow/scripts/lib/context-acceptance-consumer.ts:176` also builds an external backing fixture rather than the old large persistent root.

The seed says the old stock was manually deleted. Do not treat those past sizes as current leaks, or add recurring blanket deletion. worktree-isolation's disk-stock/output decisions already own retirement of persistent writers, removal of old stock, and scratch lifecycle. Verify cited producers leave no new checkout stock after a real run, and determine whether abrupt termination is covered by that existing reconciliation owner. Process exit hooks do not cover SIGKILL. The package's existing clean:scratch command is not proof of safe periodic cleanup. This is a locked-work closure/follow-up, not a new disk-cleaner chart and not test-paths-with-spaces merely because both involve tests.

## Grouping and ownership

G1 — Fold #260 into blueprint-walk. One outcome: landing copy can be prepared, executed and verified without inventing unrelated artifacts.

G2 — Fold #261 and #262 into walk-resume. Keep separate repairs for attempt disposition and gate binding. Both unblock a correctly completed phase. phase-outcomes and composition-contract remain binding, not reopened architectural choices.

G3 — New emdash-cache-freshness for #263. Keep it independent of emdash-launch and emdash-live-adoption. A working launch is needed for deployed proof, not for implementing this policy.

G4 — #264 is a repair follow-up to locked emdash-cms/media, with an owner for generated consumers and their verification. Do not ask the operator to choose original-only serving again. A new chart is needed only if the proposed delivery contract changes that lock.

G5 — New font-family-verification for #265, carrying mockup-delivery's delivery/note decisions. Resolve its CSS semantics fork before selecting implementation size.

G6 — New media-byte-ranges for #266. Link workers-deploy-run for configuration compatibility, rather than making all deployment fixes wait on media architecture.

G7 — New redirect-inventory for #267. Carry redirect-crawl-input and existing crawl provenance constraints.

G8 — #268 stays with worktree-isolation/verify-speed closure evidence. If a fresh run reveals an uncovered persistent writer, name that writer and reopen the bounded lifecycle outcome. No generic cleanup service.

## Material decisions

D1 — Cache freshness: retain five-minute freshness plus verified SWR, choose finite longer freshness, or cache indefinitely until invalidation. Pick finite longer freshness after invalidation proof. Short freshness has less stale exposure but may incur unnecessary rendering. Indefinite caching makes missed dependency invalidation a lasting publication bug. A finite policy limits that consequence but cannot make incorrect invalidation acceptable. Exact TTL is secondary to demonstrating cache/private-state behavior across the provider.

D2 — Font semantics: a bounded CSS resolver or browser-computed families. Pick existing browser verification as semantic authority where it can be reused. It handles cascade and inherited variables, but must cover relevant variants/states and avoid introducing a separate slow browser run for each file. A bounded resolver is smaller only if the accepted producer syntax is narrow and explicit. An unbounded home-made CSS engine is the wrong trade. Skipping var() entirely loses stale-note detection and is not an option I recommend.

D3 — Byte ranges: preserve static serving if a deployed native solution is proven, move video to a range-capable media origin, or introduce a persistent narrow media Worker. Prefer the first, otherwise a native media origin with the least existing-system change. A new origin adds upload/URL/access lifecycle work. A Worker adds production routing and HTTP protocol responsibility. Neither should be smuggled into a review-only patch. Establish native support with a small deployed proof before locking the branch.

D4 — Inventory scope: HTML/PDF page continuity or every downloaded resource. Pick HTML/PDF for the reported redirect page inventory, preserving a visible count of excluded resource rows. Otherwise harmless cache-busted assets can dominate page mapping. If old assets themselves must survive a migration, give them an explicit migration outcome. Do not silently promise that page redirects preserve all asset URLs. Use an explicit crawl profile when rendered navigation is required. JS rendering is a coverage choice with cost and state-dependent behavior, not a guarantee of completeness.

## Lifetime pitfalls and removal

R1 — Historical failure becomes current again through another reader. Remove parallel disposition logic and test same-key and new-key reruns, accepted current residue, unresolved current hard break, and unfinished attempts through real admission and close paths.

R2 — A gate checks a convenient old file or no file. Remove candidate-path guessing from applicable gates. Test creation, update and satellite output selection with missing and deliberately stale alternatives.

R3 — Generated configuration drifts across homepage, pages, collections, offers and sitemap. Keep one owned policy rendered into all supported routes, then check the generated consumer. Do not stop at a template assertion.

R4 — Cache/media tests pass only when warm or in preview. Probe cold/warm and review/production independently. Preserve anonymous/private separation and publication invalidation. Do not use broad browser max-age as a substitute for edge policy.

R5 — Filtering and normalization erase evidence. Preserve excluded inventory counts and reject unresolved query collisions or unsupported hash routes with their original URLs. Pin the inventory to its own crawl result.

R6 — Cleanup destroys active runs or retained proof. Delete per-run scratch by ownership at completion, reconcile abandoned owned roots, and retain explicitly named evidence separately. A timer deleting all .temp or fixture node_modules cannot distinguish these states.

## Order and proof limits

A1 — Land #261/#262 first in walk-resume, because they block otherwise correct work. #260 can proceed in parallel with blueprint-walk's producer contract, then verify the entire copy path.

A2 — Repair #265 and #267 independently next. Both block useful delivery checks or migration preparation without depending on Cloudflare deployment changes.

A3 — #264 can restore the locked image contract independently. Use a launched fixture with Images for byte/dimension proof. #263 needs provider/invalidation proof before choosing a new cache duration. Neither needs the live-adoption cutover fork to settle first.

A4 — Start #266's native-support proof early, then settle the production delivery fork. Coordinate configuration changes with workers-deploy-run without blocking its unrelated prep and header repairs.

A5 — Close #268 with fresh lifecycle evidence after checking the named migrated producers. Reopen only a demonstrated remaining writer or missing abandonment cleanup. Do not turn historical disk totals into a standing maintenance requirement.

Low confidence: #263's reported latency cause and save-purge completeness, #264's full consumer component coverage, and #268's crash-reconciliation completeness need implementation/runtime evidence. #266's HTTP response was reproduced, but this review did not reproduce Safari playback or prove the best replacement serving backend. No current source inspection justifies claiming every listed consumer is already repaired by a framework update.

## Primary outside references

S1 — Cloudflare Workers Cache API, checked 2026-10-15: https://developers.cloudflare.com/workers/runtime-apis/cache/ . Cache contents are local to the serving data center. Cache API does not implement stale-while-revalidate. cache.match can serve a Range response from an object with Content-Length, while cache.put does not accept a 206 response. These are Cache API properties, not an ASSETS-binding guarantee. This makes cold-path proof essential for a cache-based media proposal.

S2 — Cloudflare Images binding, checked 2026-10-15: https://developers.cloudflare.com/images/optimization/binding/ . The binding supports input streams, resize transforms and output formats including WebP. This supports on-demand image processing, not the assumption that any plain original-media URL is automatically resized.

S3 — HTTP Semantics, RFC 9110 section 14 and status sections 15.3.7/15.5.17, checked 2026-10-15: https://www.rfc-editor.org/rfc/rfc9110.html#name-range . HTTP permits a server to ignore Range. Satisfiable honored ranges, unsatisfiable ranges and failed If-Range conditions have different response rules. Here the product requires working video seeking, so mere HTTP permission to return 200 does not satisfy the intended outcome.
