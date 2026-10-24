# Slot B independent territory map

- Base: main `6a8e5a85b1857af3478ec38929567ba221ee7be7`.
- Read all 21 seeds, #357–#377, and inspected their owning code on main.
- No repository files edited. Existing dirty issue/lifecycle files were left alone.
- Ran one local test file and two in-memory diagnostics of its failing case. No paid inference, consumer-site requests, builds, captures, deployments, or live audits ran. Consulted public documentation only.
- Confidence describes the inspected mechanism, not independent verification of consumer screenshots or reported timings.
- Path abbreviations below are literal repository prefixes: `H=.claude/hooks`, `S=.claude/skills`, `R=.claude/skills/dev-render-satellite`, `W=.claude/workspaces/seo/satellite-network`, `T=.claude/skills/test-audit-satellite-network`, `SEO=.claude/skills/test-audit-technical-seo`.

## Per-seed findings

| Finding | Present on main | Confirmed cause and evidence on main | Confidence |
|---|---|---|---|
| F357 | yes | `S/_shared/scripts/batch-size-fit.ts:63` emits `package/name` from a manifest path, while `H/posttool/posttool-core.ts:143` compares the declaration with the resolved name by literal equality. Preserve package identity when fixing this. | high |
| F358 | partly | Failure reproduced: 9 pass, 1 fail. The suspected lost envelope is already addressed by immutable archive reads at `.claude/workflow/scripts/lib/satellite-trial-ledger.ts:75` and `:113`. Remaining cause: `:188`–`:199` sorts captures only by filesystem mtime, while `:253` searches only preceding attempts. Equal mtimes can order repair before gate. | high |
| F359 | partly | `H/infrastructure/deliverable-verification.ts:238` checks concrete filesystem paths, including inventory, with `existsSync` at `:248`. The prep script reports unit/handoff counts, not a complete concrete log inventory (`T/scripts/prepare-rendered-review.ts:455`). Recovery is still restricted by `H/infrastructure/enforcement/rules/verification-gate-failure.ts:61` and `H/validation/freshness-predicates.ts:287`. Main now reuses request fingerprints and unfinished outcomes (`T/scripts/prepare-rendered-review.ts:288`, `:319`), so “every retry blindly repeats all work” is stale. | high for contracts, medium for consumer deadlock |
| F360 | yes | `T/scripts/verify-rendered-review.ts:564` checks proposal conflicts, then emits assignments at `:579`, without loading each site's pinned module table. `R/scripts/variant-assignment.ts:171` validates assignments against their own version. Review prose still names current compositions (`S/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:90`). | high |
| F361 | yes | `H/infrastructure/hook-state-tracking.ts:487` expires lifecycle entries solely by age, although retained parents still reference children. `:1283` interprets missing child events as nonterminal. `H/scripts/recheck-completion.ts:225` refuses the suspended latest stop. This confirms the retention defect, not the separate transcript timing explanation. | high |
| F362 | partly | Post-deploy baseline requirement remains at `S/write-satellite-publish-cadence/scripts/run-drip-cadence.ts:199`–`:208`, and replacement checks consume update-cycle ideas (`S/write-satellite-content/scripts/verify-network.ts:808`). `S/arch-plan-satellite-network/scripts/network-plan.ts:363` rejects unrecorded swaps. Main now permits content-review re-entry (`.claude/workspaces/seo/blueprints/satellite-network-v2.md:10`), but that alone does not authorize or record a replacement. The old citation to cycle-commit.ts as baseline owner is stale. | high for missing ordinary pre-deploy swap entry |
| F363 | yes | `T/SKILL.md` Process Steps 1/3 still mandate mode-specific preflight/post-audit alongside route-only Dispatch. `T/scripts/audit-core.ts:374` reads config before mode validation. `T/scripts/audit-io.ts:67` assumes network_config_path exists. `T/scripts/audit-core.ts:1599` writes post-audit JSON into outputs.log_path after mode-conditional validation. | high |
| F364 | yes | `R/templates/styles.ts:145` has no general prose wrapping rule. Its only overflow-wrap rule is for header branding at `:177`. Existing table/image constraints do not cover long inline domains. Consumer capture discrepancy is not independently reproduced. | high for CSS omission, low for capture allegation |
| F365 | yes | `R/scripts/variant-assignment.ts:756` protects every built assignment, then `:770` rejects two protected holders of a pair. Profiles repeat the same rule at `:869`. Existing respread at `:699` applies only to unbuilt seed files with dropped modules, not built duplicate migration. | high |
| F366 | partly | `R/scripts/render-page.ts:281` uses source.title, wraps text in a card when a background exists at `:294`, and offers only fixed hero cases. `R/renderers/1.10.2/modules.json:1` has five slots, no homepage section composition. That confirms the capability limit. Arbitrary private mockup fidelity is not an established renderer input contract. | high for limitation, medium for requested design scope |
| F367 | yes | `R/templates/styles.ts:103` makes profile backgrounds scheme-dependent, while `:134` binds semantic foregrounds to the primary scheme. This mismatches light text tokens with dark profile backgrounds. Existing contrast audit already detects the result. | high |
| F368 | yes | `R/scripts/site-dist.ts:856` rejects body h1. `S/write-satellite-content/scripts/assemble-page.ts:334` already calls shared findBodyH1s and emits body_h1. `S/write-satellite-content/scripts/verify-network.ts:421` checks committed pages without that helper, and its repair-kind map at `:99` has no body_h1. Existing bodies therefore lack an actionable finding. | high |
| F369 | yes | `R/scripts/photo-gate.ts:364` rereads existing entries for keep without preserving target context. `:356` replaces page content hashes. `R/scripts/site-dist.ts:593` ordinarily rejects stale placement hashes, but keep renews those hashes before that protection can fire. | high |
| F370 | yes | `R/scripts/favicon-assign.ts:168` limits new allocation to the running version, then skips other targets at `:226`. `R/scripts/photo-gate.ts:510` repeats that assumption. Yet frozen `R/renderers/1.9.1/render.js:18307` names /favicon.png. Existing-record redraw at `R/scripts/favicon-assign.ts:265` does not allocate a missing record. | high |
| F371 | partly | `R/scripts/render-page.ts:290` emits inline CSS hero backgrounds, and `:526` preloads only fonts. `R/scripts/site-dist.ts:908` copies placed photos through copyHashedAsset without responsive re-encoding. Heavy undiscoverable-to-preload-scanner hero images are possible. The exact 82 score and causal split are consumer measurements, not reproduced here. Inline style is not an external CSS discovery chain by itself. | high for implementation, medium for measured attribution |
| F372 | partly | `R/scripts/site-dist.ts:833` and `:903` preload profileFaces[0]. `R/scripts/profiles.ts:245` filters faces without role priority, and `R/scripts/write-fonts.ts:48` sorts family names. `R/test/design-profiles.test.ts:310` asserts exactly one preload. Selection is arbitrary with respect to body usage. Claimed CLS improvement remains consumer evidence. | high for selection, medium for performance attribution |
| F373 | yes | `R/templates/styles.ts:196` paints summary above fixed nav panels starting at viewport top (`:231`–`:234`) without reserved toggle space. `S/_shared/libraries/page-measure.mjs:1181` tests last-link reachability/visibility and toggle closing, not all-link occlusion. `T/scripts/verify-rendered-review.ts:536` halts on page_content without an automatic renderer repair. | high for layout/check gap |
| F374 | yes | `R/scripts/variant-assignment.ts:653` accepts only target or build-record assignment versions. Its prepass writes migrated assignments for all targets at `:954` before per-site rendering (`R/scripts/render-sites.ts:483`, `:514`). A third version after partial failure is rejected. Prepass failures also occur before per-site networkBuildFailed accounting (`:509`). | high |
| F375 | partly | Photo intake now optimizes the photo pool, but generic staged assets retain source bytes (`S/_shared/scripts/mockup-bundle.ts:383`). Referenced non-photo bundle assets are published as brand bytes (`S/dev-build-astro/scripts/site-media-publisher.ts:380`–`:400`). `S/dev-build-astro/verification-gates.json:4` has no dist image-byte policy. Heavy textures remain possible, although this particular old project build was not reproduced. | high for bypass, medium for current project reproduction |
| F376 | yes | `SEO/subroutines/phases/whole-skill-crawl.md:62` leaves ranking as a separate instruction. `SEO/scripts/check-ingest-input-completeness.ts:16` excludes selectorless run artifacts and `:96` skips rows with no patterns. Ingest labels absent ranked data unavailable (`SEO/subroutines/validation/spider-findings-ingest.md:175`), even when raw measured data exists. Test at `SEO/test/seo-findings-ingest.test.ts:249` entrenches that omission. | high |
| F377 | yes | Local-business blueprint's development/deploy sequence has no measured speed obligation. `S/dev-build-astro/verification-gates.json:150` is first-paint visibility, explicitly aborting external requests at `:163`. `S/dev-cf-workers-deploy/scripts/deploy-core.ts` has no Lighthouse/PageSpeed run. Existing analytics execution check (`verification-gates.json:146`) verifies execution, not its loading cost. | high for missing measurement, medium for consumer timings |

## Categories, charts, leaves, and forks

- Chart codes also identify categories. Leaves are independently testable portions of that chart outcome.
- No global dependency chain is needed. Shared renderer release packaging is a coordination point, not a reason to serialize independent fixes.

### C1 — Batch handoffs identify the active blueprint (#357)

- Leaves: C1-L1 resolve both declared and active blueprint identifiers through the existing blueprint resolver before comparison, covering path/qualified/bare accepted inputs and package ambiguity.
- Fork C1-Q1: O1 normalize to a bare name at emission, O2 compare resolved blueprint identity. Pick O2, reusing resolution instead of proliferating string rewrites.
- O1 can merge equal names from different packages and leaves other handoff writers inconsistent. O2 must preserve existing ambiguity errors and avoid resolving against the wrong active workspace.
- Delete the raw-name equality assumption. Keep manifest paths readable for variant-plan verification. Do not build another identity registry or relax mismatch rejection.
- Evidence: F357. No dependency on other charts.

### C2 — Trial receipts keep causal order (#358)

- Leaves: C2-L1 consume existing append-ordered dispatch evidence for per-session attempt order instead of filesystem mtime. Retain explicit gate/repair links and immutable receipts. Give the existing regression equal timestamps deliberately.
- Fork C2-Q1: O1 add sleeps or higher-resolution mtimes, O2 use captured event order and causal references. Pick O2.
- O1 stays filesystem-dependent and invites flaky tests. O2 must not fabricate a total order across independent sessions. Apply gate references across sessions without treating tool-use IDs as sortable clocks.
- Delete mtime as the authority for predecessor relationships. Reuse the segment-guard append log already read by collectAttempts.
- Do not add a second receipt archive: linksOf/archivedCopyOf already provides it.
- Evidence: local test 9 pass/1 fail. A memory-only diagnostic with distinct mtimes linked repair to tu-v1. Forcing identical pretool mtimes produced order tu-v2, tu-r1, tu-v1 and null repair answers while its archived gate_handoff_id remained content-verify-1.

### C3 — Referenced lifecycle evidence outlives parents (#361)

- Leaves: C3-L1 retain lifecycle nodes reachable from retained dispatches/active parents, including descendant closure, and expire only unreferenced old records. Cover a parent resumed after TTL and its later pruning.
- Fork C3-Q1: O1 increase TTL, O2 collect unreferenced lifecycle records. Pick O2.
- O1 merely postpones failure and increases state size. O2 needs a precise root set and cycle-safe traversal so ancient abandoned parents do not retain everything forever.
- Reuse current dispatch/current-phase retention ownership at `H/infrastructure/hook-state-tracking.ts:443`. Preserve terminal facts needed by suspended completion replay.
- Do not reinterpret missing children as successful, bypass effort evidence, or add transcript reconstruction as a second source of lifecycle truth.

### C4 — Review-prep produces verifiable outputs and can recover (#359, #363)

- Leaves: C4-L1 make resolved routes the single execution authority, scope old pre/post audit operations to their actual modes, validate command inputs at the boundary, and keep machine audit status out of the execution-log path.
- Leaves: C4-L2 have prep expose its exact produced paths so execution logs can use concrete inventory without rediscovering files. Reuse its affected-site/request records and existing rerun selection.
- Leaves: C4-L3 provide the narrowly scoped resume-state regeneration/re-arm route needed to change a failed parked handoff, with digest refresh and explicit failed-attempt lineage.
- Fork C4-Q1: O1 glob-expand verifier inventory, O2 emit concrete inventory from the producer. Pick O2. O1 can hide missing outputs behind partial glob matches and creates a new matching language. O2 must keep the list tied to this request, not stale files from prior runs.
- Fork C4-Q2: O1 ignore parked digest or checker complaints, O2 admit the existing recovery operation for that failed context and re-arm its updated digest. Pick O2. O1 undermines authorization. O2 must not permit unrelated skills or automatically execute a changed handoff without the required authorization.
- Delete unconditional preflight/post-audit instructions that conflict with route dispatch. Reuse existing request fingerprints, batch outcome accounting, and resume-state machinery.
- Do not add wildcard semantics, a universal gate bypass, or a second batch retry system.
- C4-L1/L2 can land independently. C4-L3 needs no dependency on either, but must preserve the same recovery identity.

### C5 — Pinned renderer review and assets agree (#360, #370)

- Leaves: C5-L1 pass the resolved per-site module/profile choices into review and reject unrepresentable proposals before emitting repair batches. If spread cannot fit the pinned table, require an explicit supported renderer upgrade rather than impossible assignments.
- Leaves: C5-L2 plan a missing favicon for every target renderer that actually emits the reference, preserving recorded marks and existing allocation/redraw logic.
- Fork C5-Q1: O1 force every old site onto current renderer, O2 honor its pinned renderer's contract. Pick O2. O1 imports layout/content/performance migrations unexpectedly. O2 requires checking frozen bundle capabilities rather than assuming “not current means unsupported.”
- Existing frozen module/profile files are already the owner. For favicons, one feature-specific version predicate based on the feature's introduction is enough, reused by plan and photo gate. Inspect historical bundles before setting the boundary: inspected 1.7.0 already emits favicon.png (`R/renderers/1.7.0/render.js:18360`).
- Remove duplicated currentVersion favicon eligibility tests. Do not build a generic capability registry or hard-code the latest module names into review prose.
- These seeds share version-contract ownership but do not collapse to one local code patch. C5-L1 and C5-L2 have no order dependency.

### C6 — Assignment migration can recover from historical and partial builds (#365, #374)

- Leaves: C6-L1 introduce an explicit bounded reassignment operation over selected built sites, using the existing deterministic network spread. Release only those sites' occupancy after validating the complete planned network.
- Leaves: C6-L2 separate pure whole-network assignment planning from per-site persistence. Commit a site's planned assignment with its successful build, so audit failure cannot advance never-rendered sites' assignments.
- Leaves: C6-L2 must also accept and validate historical interrupted A-record/B-assignment state under an explicit C upgrade. Prevention alone strands existing consumers. Reuse retained upgrade intent where available, and verify source/target tables rather than accepting arbitrary version drift.
- Leaves: C6-L3 record prepass failure in the existing network-build failure accounting instead of only failures inside the site loop.
- Fork C6-Q1: O1 automatically redraw every built duplicate, O2 explicit selected reassignment. Pick O2. O1 silently discards operator-reviewed design choices and causes later visual churn. O2 must report untouched blockers and capacity before writing.
- Fork C6-Q2: O1 add an unfinished-upgrade journal to explain prepass writes, O2 stop pre-writing target assignments. Pick O2. O1 adds another mutable state machine. O2 must preserve network-wide reservations during the run and define the commit boundary without promising an unrealistic cross-file transaction.
- Reuse spread/capacity logic and existing build/upgrade records. Delete the eager persistent assignment migration, not the whole-network planning pass.
- C6-L1 and L2 can be designed independently. Their shared planner should be reconciled before implementation. L3 is independently deliverable.
- #360 looks related because the halt code matches, but invalid reviewer proposals are not migration corruption.

### C7 — Pre-deploy dead dilutors can be replaced (#362)

- Leaves: C7-L1 allow the existing dilutor replacement/update mechanism to start from a verified finalized-content baseline before first deploy, with affected-page repair, reassembly, and ordinary content/image/build/review invalidation.
- Fork C7-Q1: O1 add a separate pre-deploy swap lane, O2 share replacement semantics with the existing update cycle but use the correct baseline for the lifecycle stage. Pick O2.
- O1 duplicates eligibility, linked-page discovery, swap accounting and future bug fixes. O2 must keep post-deploy snapshot guarantees intact and never pretend an undeployed network has a deploy record.
- Reuse choice units, recorded swaps, assembly and verification. The entry point should record operator-authorized intent, not make a 403 equivalent to a dead page.
- Do not add a liveness bypass, silently remove citations, or hand-edit all hash-chain artifacts.
- Existing content-review re-entry already exists. Adding more entry phases does not solve this defect.

### C8 — Existing body h1s enter the normal repair flow (#368)

- Leaves: C8-L1 call existing `.claude/shared/satellite-markdown/body-h1.ts:23` from committed-page verification, map body_h1 to paragraph repair, and feed the ordinary assembly/finalize path.
- Fork C8-Q1: O1 strip headings at render, O2 repair the authored body. Pick O2.
- O1 masks invalid frozen content and can silently delete meaningful text. O2 changes body hashes and can invalidate placed photos, which the existing image freshness contract should expose.
- Reuse the exact h1 parser already used by assembly. Do not add a separate Markdown detector or special one-off migration script.
- No dependency on C9 to emit correct repairs. Deploying both gives consumers a complete, explicit recovery experience for images after body edits.

### C9 — “Keep photos” cannot silently change inline attachment (#369)

- Leaves: C9-L1 permit keep only when placed pages' recorded body hashes still match. Otherwise require explicit new placements via the existing done/placements route and preserve the old record until then.
- Fork C9-Q1: O1 store block identities and automatically remap, O2 enforce existing page-hash freshness on keep. Pick O2 for current scope.
- O1 adds ambiguous matching when paragraphs repeat, split or change and creates permanent migration requirements. O2 requests manual reconfirmation for harmless body edits too, but never falsely promises preserved attachment.
- Reuse the renderer's PHOTO_PLACEMENT_STALE invariant. Remove keep's ability to renew stale placement evidence without placement review.
- Do not build a fuzzy paragraph matcher or stable-block-ID subsystem from this one seed.

### C10 — Renderer output stays readable and usable (#364, #367, #373)

- Leaves: C10-L1 apply an inherited prose wrapping rule covering long URLs/domains, retaining intentional table/code scrolling.
- Leaves: C10-L2 resolve both semantic background and foreground aliases from the active scheme and actual profile surface, then let the existing contrast audit check them.
- Leaves: C10-L3 give the phone menu toggle and links separate layout space, preferably a shared layout with the control in flow, rather than magic padding tied to one header. Extend existing menu measurement to check link occlusion/reachability.
- Fork C10-Q1: O1 fix consumer content, suppress findings or clip overflow, O2 fix renderer layout and token ownership. Pick O2. O1 hides inaccessible text and repeats repair per network. O2 must cover light/dark, drawer/overlay/sheet, long labels and JS-off behavior.
- Prefer `overflow-wrap: anywhere` where min-content sizing matters. Use normal wrapping exceptions for intentionally scrollable code/tables. See MDN source E1.
- Scheme aliases must be emitted at the carrier level where custom properties inherit, not only changed at :root while light carrier aliases keep overriding them.
- Reuse current capture, contrast, and menu tests. No new accessibility service or parallel audit framework.
- These three seeds share renderer ownership and release validation, not one root cause. The three leaves can land independently.

### C11 — Satellite critical assets load intentionally (#371, #372)

- Leaves: C11-L1 publish placed-photo derivatives sized for their actual role and expose the hero LCP candidate in initial HTML. Prefer a positioned image/picture with explicit dimensions/priority for a photo hero, keeping its visual semantics.
- Leaves: C11-L2 select critical font preloads by actual body/heading role and used weights, deduplicate faces, and remove the exactly-one-preload assertion. Retain swap initially and measure before adding fallback-metric machinery.
- Fork C11-Q1: O1 preload the full original CSS hero, O2 optimize it and make it an HTML image candidate. Pick O2. O1 reduces discovery delay but leaves excessive transfer and background-only constraints. O2 needs care around decorative alt text, cropping, contrast and cache identity.
- Fork C11-Q2: O1 preload all profile faces, O2 preload the small critical set justified by usage. Pick O2. O1 competes with LCP images and scales poorly as profiles grow. O2 needs representative pages so body or bold heading faces do not arrive late.
- Reuse existing hashed-asset/photo-map conventions and installed image processing dependencies where applicable. Do not add a second unmanaged photo cache or new CDN dependency.
- Keep existing Lighthouse detection. “Valid photo placement” does not guarantee acceptable loading performance, and one favorable rerun does not prove a fix.
- #371 and #372 need separate leaves despite sharing a performance floor. #366 hero design and #375 generic Astro textures are different owners.

### C12 — Satellite homepage design fits a bounded renderer contract (#366)

- Status: discovery/chart decision first, not an immediate broad implementation mandate.
- Leaves: C12-L1 settle supported homepage content inputs and compositions with accessible examples. C12-L2 implement only the selected headline/photo hero and reusable hub-section structures with content-schema/plan wiring. C12-L2 depends on L1.
- Fork C12-Q1: O1 ingest arbitrary approved mockup HTML, O2 support a bounded declarative homepage composition, O3 keep today's renderer and state its limits. Pick O2 if the operator wants this outcome funded. O3 is valid if low renderer cost outranks fidelity.
- O1 creates another site builder and arbitrary-layout maintenance. O2 adds a durable content contract that must be versioned and migration-aware. O3 leaves the reported quality gap unresolved.
- Reuse sitemap/hub content and existing chrome/assignment contracts. A better h1 requires a real headline source, not renaming every Home label mechanically.
- Do not promise parity with inaccessible private mockups, import a general mockup interpreter, or add isolated slots for each example screenshot.
- No hard dependency on C11. Coordinate hero markup if both proceed.

### C13 — Astro builds expose expensive assets and measure speed before launch (#375, #377)

- Leaves: C13-L1 route referenced non-photo raster textures through the managed optimizer/publisher, preserve provenance and approved visual identity, and report expensive delivered assets from the existing final artifact checks.
- Leaves: C13-L2 add measured prelaunch performance to the existing build/review/deploy path, after production assets and analytics are assembled, with real third-party loading enabled. Persist route, environment, device profile, timings and blocking resources in the report.
- Fork C13-Q1: O1 ban every raster except AVIF/WebP, O2 optimize by asset purpose and delivered cost. Pick O2. O1 rejects useful small/lossless images, says nothing about huge WebP files, and invites growing extension exceptions. O2 needs a clear acceptance budget and visual review for lossy conversion.
- Fork C13-Q2: O1 add many static font/CSS/tag prohibition gates, O2 use measured representative-page performance plus artifact attribution. Pick O2. O1 misses new resource mechanisms and rejects valid designs. O2 must distinguish failed measurement from a measured bad result and account for noisy third-party conditions.
- Reuse existing media publisher, photo optimizer and available page-speed measurement surface where suitable. Keep first-paint visibility as a separate functional check, since it catches a different failure.
- Do not make stylesheet inlining, async font CSS, removing analytics or a particular image extension mandatory without measurement. These are possible remedies, not universal invariants.
- C13-L1 and L2 are independently deliverable. #375 is one source of #377's symptom but a measurement gate alone does not repair the asset path.

### C14 — Collected PageSpeed results reach SEO findings (#376)

- Leaves: C14-L1 make the analysis boundary produce the ranked projection from present raw PageSpeed data using the existing ranker before ingest. Derive missing-data findings from collection status, not absence of a derived file. Cover raw-only, absent, measured, partial and explicit collection-failure cases.
- Fork C14-Q1: O1 halt and request a separate ranking rerun, O2 derive ranked data at its consuming boundary. Pick O2 because ranking is local, deterministic and already implemented.
- O1 adds agent calls and retains a fragile two-command sequence. O2 must not silently recollect live data or retain a ranked file from an older raw input. Recompute the cheap projection from the selected crawl's raw input.
- Reuse `SEO/scripts/rank-pagespeed.ts:75`–`:94`. Delete the prose-only dependency as the sole guarantee and narrow the “absent ranked file is complete” test.
- No dependency on C13 or on a fresh crawl. This fixes existing measured audits without website changes.

## Lifetime pitfalls and what removes them

- R1 — Editing source templates alone leaves frozen consumer renderers unchanged. Release a new immutable renderer bundle for renderer-output changes, with aligned modules/profiles/assets, and test through the frozen bundle. Do not overwrite historical render.js files.
- R2 — New invariants strand older artifacts. Test upgrade paths from old duplicate assignments, legacy body h1s, absent favicon records, and interrupted A→B→C upgrades, not only fresh seeds.
- R3 — Adding producer/verifier rules in two places creates drift. Keep one resolver/parser/derived-output owner and pass its result through. Existing findBodyH1s, module tables, request records, and ranker already remove several duplications.
- R4 — Hashes can be “refreshed” into apparently valid evidence. Renew photo placement evidence only after authorized placement review, and recompute derived artifacts from the exact source input rather than trusting filename existence.
- R5 — Recovery weakens authorization when implemented as a bypass. Reuse scoped failed-attempt recovery and digest regeneration, keeping the required operator confirmation and phase identity.
- R6 — Broad reassignments overwrite approved designs. Validate whole-network capacity first, release only explicit targets, and preserve untouched occupancy.
- R7 — Age-based pruning deletes facts still needed for replay. Retain reachable evidence, then reclaim it when dispatch/parent references disappear.
- R8 — Performance scores vary. Keep measured context and diagnostic evidence, use controlled repeated local measurements when investigating borderline results, and do not retry until green. Chrome's primary documentation describes this variability (E4).
- R9 — Fixing one network repeatedly pays for avoidable work. Reuse request fingerprints, unfinished-unit selection and deterministic local transforms, rather than re-running agents or paid collection for cheap projections.
- R10 — New checks duplicate existing checks. Contrast, photo hash freshness, assembly h1 validation, and Lighthouse already catch their respective failures. Fix ownership/repair reachability instead of adding parallel gates.

## Drop, defer, or narrow

- D1 — Do not drop an entire seed as disproved. The set has remaining defects or a real bounded capability question. “Partly” rows explicitly separate stale claims from surviving work.
- D2 — Drop #358's proposed “archive repair envelope” fix. Main already archives it. Fix causal ordering instead.
- D3 — Drop #359's unconditional full-batch rerun claim. Main already reuses request fingerprints/outcomes. Preserve the concrete-inventory and authorized-recovery findings.
- D4 — Drop #362's “entry_phases is review-prep only” claim. Content-review re-entry already exists. Keep the missing recorded pre-deploy replacement path.
- D5 — Defer #364's separate capture-measurement allegation until a fixture reproduces it. Fix missing text wrapping now. Do not start a capture redesign from one contradictory report.
- D6 — Defer broad #366 mockup fidelity until bounded structures and content inputs are settled. Treat exact private design parity as a feature request, not a confirmed framework contract violation.
- D7 — Reject the premise that Lighthouse halt itself is a bug in #371/#372. The asset/font selection defects deserve fixes. Keep claims about exact scores/CLS provisional until frozen-bundle measurement.
- D8 — Reject #375's format-only gate as the outcome. Asset weight, purpose and visual quality matter more than extension.
- D9 — Do not generalize #377 into mandatory CSS inlining, disabled analytics, or forced font loading tricks. The framework defect is missing prelaunch measurement and actionable attribution.

## External evidence

- E1 — [MDN overflow-wrap](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow-wrap): anywhere adds emergency wrapping opportunities that participate in min-content sizing. Supports C10's wrapping choice.
- E2 — [Google web.dev, Optimize Largest Contentful Paint](https://web.dev/articles/optimize-lcp): initial-HTML discovery, priority and preloading affect the resource-load-delay part of LCP. Supports C11, not the consumer's exact timing attribution.
- E3 — [Google web.dev, Optimize web fonts](https://web.dev/learn/performance/optimize-web-fonts): fonts are discovered through CSS usage, preloads move discovery earlier, and font-display involves rendering tradeoffs. Supports role-based critical font loading, not a universal preload-everything rule.
- E4 — [Chrome for Developers, Lighthouse performance scoring](https://developer.chrome.com/docs/lighthouse/performance/performance-scoring/): underlying conditions can change scores. Supports preserving run context and avoiding retry-until-pass.
- E5 — [Google web.dev, Image performance](https://web.dev/learn/performance/image-performance): dimensions and bytes both matter, and HTML images and CSS backgrounds have different loading controls. Supports managed asset optimization rather than extension-only acceptance.

## Position

- First remove the blockers in the existing mechanisms: C1–C9 and C14.
- Ship renderer correctness and critical asset fixes through an immutable renderer release, with C10/C11 leaves developed independently.
- Add C13's measured prelaunch outcome using existing media and performance surfaces.
- Keep C12 a bounded product decision. Do not let it turn the repair work into a general site-builder rewrite.
