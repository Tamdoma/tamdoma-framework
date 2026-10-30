# Page weight: blind notes, Slot B

2026-10-29. Live checkout observed at `66bf99d1ae83c6aa3a69bcf7a0b996248f761e8a`. No other website-page-weight slot was read. Paths below are repository-relative unless stated otherwise. Evidence tiers: T1 operator/intake, T3 primary source or documentation. Reporter measurements remain unverified.

## Q1. Produce smaller widths at photo intake

### Pick, reason and cost

**D1:** Extend the existing intake producer. Encode 640 and 1024 px WebP q80 candidates directly from the original, alongside the existing maximum-1920 derivative. Only emit widths strictly below the oriented primary width. Keep its actual width as the largest descriptor, never label a 1536 px output `1920w`. Preserve the primary fields and source identity. Record each candidate's path, hash, width, height and bytes in the photo entry. Increment the recipe version so existing freshness checks require regeneration.

The publisher remains a verifier/copier of photo bytes. Two extra encodes per large photo cost CPU and disk during intake, but remove repeated per-site photo work. Keep the website list local. Matching satellite's numbers does not justify coupling its separately frozen renderer pipeline.

Bundle staging must preserve the candidate group, not just flatten extra files into provenance. The reviewed bundle must bind every member and width to its primary delivered identity. Publishing a reviewed image must use that bundle's candidates, never today's pool. Treat candidates as reference closure of a referenced primary, so unused pool photos still stay unpublished.

### Rejected options

- **O1:** Publisher-generated widths. It would resize an already lossy derivative, introduce a second photo encoder, and leave mockups on the original one-size path.
- **O2:** Move pool photos into `astro:assets`. This replaces publication, URL identity, hash provenance, reviewed bundle and offer-path contracts to solve a smaller problem. Keep Astro assets for images already imported as modules.
- **O3:** AVIF now. Intake gives useful single-image results, but also a decode regression at full size. No representative corpus establishes a universal quality/CPU choice. WebP widths solve the missing-candidate mechanism without another format branch.
- **O4:** Add 1280 or import a shared width list into satellite. No evidence establishes the extra width's value. Frozen renderers cannot acquire a changed runtime dependency. Do not rebuild or edit any frozen copy for this issue.

### Evidence and proof

- **F1, T3, 2026-10-29:** `.claude/skills/_shared/scripts/photo-intake-optimizer.ts:37` defines one primary output per entry, `:150` owns the shared q80 encode, `:274` resizes once, and `:309` publishes the completed map. Cleanup at `:314` retains only primary paths today.
- **F2, T3, 2026-10-29:** `mockup-bundle.ts:119` checks recipe/hash/output membership, `:285` stages one primary, and `:428` verifies reviewed bytes independently of the pool. `site-media-publisher.ts:405` prunes unreferenced bundle members, `:524` resolves assigned pool primaries, and `:615` constructs URLs/files. These are mandatory adaptations, not incidental consumers.
- **F3, T3, 2026-10-29:** `.claude/hooks/validation/validate-photo-intake.ts:209` verifies one hash and `:217` treats every other managed output as unlisted. Merely adding files makes approval fail. `image-slot-assignment.ts:389` binds the primary hash/revision. `video-intake-optimizer.ts:764` and `validate-video-intake.ts:300` resolve declared posters through `resolveMappedOutput`; preserve that primary-returning API. `business-write-gate.ts:286` already permits the managed tree, so it needs no new path exception.
- **F4, T3, 2026-10-29:** `dev-render-satellite/scripts/site-dist.ts:596` copies the original and uses Bun.Image for 640/1024 candidates. This is a different input/encoding/freeze contract, not safely deletable duplicate code.
- Existing proof owners: `.claude/hooks/tests/photo-intake-optimizer.test.ts` (C1 recipe fidelity, C2 stable names, C3 exact-set cleanup, C6 logos, hash tampering, K1–K6 publication interruptions), `validate-photo-intake.test.ts` (staleness, interrupted revisions, unlisted outputs, undersized-photo holds), `photo-intake-resolve.test.ts`, `mockup-bundle.test.ts` (all freshness triggers, idempotence, reviewed-byte survival, corrupt/missing derivatives), `image-slot-assignment.test.ts`, `site-media-publisher.test.ts` (determinism, aliases/deduplication, reference closure, offer isolation, stale map, recorded hashes, ownership cleanup), `video-intake-optimizer.test.ts`, and `validate-video-intake.test.ts` for declared posters.
- Extend those tests to prove every candidate participates in freshness, staging, hash checks, revision switching and cleanup. Add 639/640/1024/equal-width and rotated-image cases, reviewed bundle surviving pool replacement, and a tampered non-primary candidate. Current tests alone do not prove new widths.
- Satellite regression owners if any shared recipe surface changes: `dev-render-satellite/test/site-dist-photos.test.ts`, `package-freeze.test.ts`, `renderer-pair-release.test.ts` (including every earlier frozen directory retaining committed bytes), `package-menu.test.ts`, and `menu-photo-release.test.ts`. Prefer a change that leaves their inputs untouched.

### Pitfalls and removals

- **R1:** Missing variants can look like a successful primary-only run. Publish the map only after the complete candidate group is ready, and retain all listed members during cleanup.
- **R2:** Recipe changes can silently replace reviewed bytes. Keep reviewed groups self-contained and hash-bound. Preserve the primary API used by posters and assignments.
- **R3:** More derivatives can publish the whole pool. Extend existing reference closure from each used primary to its candidates only.

No existing encoder can be deleted under this pick. The saving is avoiding another encoder in the publisher and manual derivative generation per site.

### Missing question

**Q7:** How are pre-existing reviewed bundles represented after the recipe change? Preserve their frozen primary bytes, explicitly represent that they lack candidates, and restage/review when responsive output is required. Never attach current-pool candidates by basename or silently manufacture a new reviewed rendition.

## Q2. Carry candidates into one image component and verify built output

### Pick, reason and cost

**D2:** Carry published candidate metadata through `site-media-map` and `SectionImage`, then extend the existing OptimizedImage kit component with a published-local form. Component-build must use it for SectionImage photos, including repeated decorative layers. Keep imported Astro metadata and remote URL behavior working. The local form renders the pre-encoded URLs directly and does not invoke another optimizer.

The component owns `srcset`, dimensions, loading and priority. Its caller owns `sizes`, because layout determines painted width. Any preload must use the same candidate list and `imagesizes`. Omit an unnecessary preload instead of retaining a competing primary-only fetch.

Extend the existing first-paint browser pass to inspect final photo `<img>` elements against the built media map. Refuse missing/wrong candidate sets and missing `sizes` when that photo has candidates. Use a narrow-layout fixture to prove `currentSrc` and network requests choose a smaller file. Do not impose “largest candidate on phone always fails”. Record the selected candidate for diagnosis. This adds no browser launch.

Cost: map/data/component contract changes and focused browser assertions. The component alone cannot prevent a generated section from bypassing it, hence the final-output check.

### Rejected options

- **O5:** Instructions alone. The kit already recommends OptimizedImage, but the publisher's `/media` strings cannot enter it. Instructions cannot prove emitted HTML.
- **O6:** Rewrite dist HTML after build. This adds another markup producer, must repair preloads and repeated layers, and cannot infer layout-correct `sizes` reliably.
- **O7:** Only inspect wired data or source imports. Neither proves the final browser receives candidates. Existing image wiring checks prove source existence/aliases, not responsive markup.
- **O8:** Fail whenever mobile fetches the primary. A tall cover image can require more source pixels than the viewport width. The existing painted-width rule explicitly permits that.

### Evidence and proof

- **F5, T3, 2026-10-29:** `dev-build-astro/kit/contracts.md:295` defines `SectionImage` with `src` only. `subroutines/phases/image-prop-wiring.md`, Step 3, resolves only the map entry's `url`. The adapter performs lookup, not copying. Extend that lookup rather than introduce another copy phase.
- **F6, T3, 2026-10-29:** `kit/pattern-optimized-image-template.astro` calls `new URL(src)` for every string and throws for `/media/...`. It already owns local Astro and remote Shopify candidate emission. Extend this owner rather than introduce a second competing image component.
- **F7, T3, 2026-10-29:** `libraries/performance-checklist.md`, “OptimizedImage Component (Recommended)”, defines painted-width `sizes` and prohibits DPR multiplication. `verify-first-paint.js` already opens fresh contexts for every route at 412×823, DPR 1.75, and 1440×900, DPR 1. The reporter's DPR 2.625 is different. Neither profile proves every phone picks 1024.
- Existing proof owners: `bun run test:image-prop-wiring`, `.claude/hooks/tests/site-media-publisher.test.ts`, `image-slot-assignment.test.ts`, `bun run test:remote-image` (local metadata, Shopify, other remote behavior), and `bun run test:sb-hero-first-paint`. Extend the first-paint fixture runner with repeated image tags, offer-prefixed URLs, matching responsive preload, missing candidate/size failures, a true narrow image and a legitimate oversized cover. Preserve its sentinel, visibility and off-host checks.
- Consumers needing coordinated updates: publisher map documentation/schema surface, wiring instructions and verifier, singular `image` alias, component-build Props examples, shared data emitted for all website/landing-page variants, and OptimizedImage callers. Satellite `image-manifest-v1` data remains a permitted separate source form without website photo candidates.

### Pitfalls and removals

- **R4:** URL identity is lost when publish rewrites data strings. Resolve the complete image record using the canonical map, including lookup by the resulting primary URL. Do not derive variant filenames.
- **R5:** Wrong `sizes` can make a technically valid `srcset` useless. Reuse the existing layout rule and verify real selection on representative layouts. Responsive syntax does not guarantee the reporter's score improvement.
- **R6:** Parent scoped CSS may stop reaching the child image. Preserve forwarded classes and follow component-build's existing `:global()` rule. A shared component must not change the reviewed layout.

Delete the redundant MIME table, `resolveFile` and `serveDist` in `verify-first-paint.js` when moving it onto `serveStatic(..., null)`. Keep route traversal and visibility logic. Test its 404 route behavior explicitly because the shared server correctly responds 404, while `loadRoute` currently rejects any non-2xx response.

### Missing question

**Q8:** Is the acceptance criterion responsive candidate delivery, or an unconditional phone byte reduction despite the locked painted-width rule? These differ for tall cover layouts. Recommend responsive delivery, measured selection and the existing quality rule, with no fabricated `sizes="100vw"` workaround.

## Q3. Measure selected mockup images before development

### Pick, reason and cost

**D3:** Add image-delivery measurements to the existing mockup review browser pass, not a new Lighthouse phase or intake-wide hard hold. For above-fold `<img>` elements at the existing review widths, report selector, `currentSrc`, `sizes`, dimensions and local file bytes. Deduplicate resource totals by URL while retaining both DOM instances. Review the selected hero against the existing mobile/desktop LCP byte budget and name an over-budget asset before client review. Candidate bytes already recorded by intake support the same diagnosis.

Keep the JSON as measurements and let the reviewing agent make the verdict, matching the existing review contract. Use the Rule 3 LCP budget as the single referenced hero budget and remove the contradictory generic hero row. This meets early detection without claiming a raw mockup predicts the final site's Lighthouse score. Cost: one small measurement in an existing pass and its fixture coverage, no additional Chrome process.

### Rejected options

- **O9:** No early measurement. D1/D2 remove one-size delivery but cannot ensure a noisy 1024 px q80 photo is cheap. The reporter's smaller WebP was still 216 KB.
- **O10:** Hard byte gate over the whole intake pool. Intake does not know hero selection, viewport or painted width. It would block unused photos and legitimate desktop assets.
- **O11:** Lighthouse against every mockup. Mockup dependencies and production bundling differ. Repeated expensive scores would measure a different delivery system.
- **O12:** Introduce another universal budget. Existing performance text already supplies budgets and conflicts. Choose one authority rather than add a third.

### Evidence and proof

- **F8, T3, 2026-10-29:** `performance-checklist.md:232` gives mobile hero maximum 150 KB and desktop 300 KB, while `:731` gives a generic hero budget below 200 KB. These are already present, not new performance requirements.
- **F9, T3, 2026-10-29:** `test-audit-design-impeccable/kit/scripts/review-variants.mjs:139` captures existing `VIEWPORTS`; `:150` already performs additional in-page reads. `_shared/libraries/page-measure.mjs:48` defines those widths as 360/1440. The script's header specifies measured JSON without verdicts. Neither currently records image weight.
- **F10, T1, 2026-10-29:** Intake #481 explicitly asks for feedback before phase 36. The blueprint's Phase 4b supplies mockups well before Phase 5c page assembly.
- Existing proof owner: `bun run test:variant-review`, especially `review-variants.mjs --self-test`; related `_shared/libraries/page-measure.test.ts` if its measurement surface changes. Add an oversized local above-fold image fixture whose JSON names exact bytes, a repeated-image fixture proving no double-counted network total, and a below-fold case. These additions are required. Existing self-tests do not prove this new field.

### Pitfalls and removals

- **R7:** Measuring the primary rather than what rendered repeats the defect. Measure `currentSrc` in a fresh viewport load and stat that served local file through the existing safe resolver. Do not equate `naturalWidth` to original encoded width under density correction.
- **R8:** A new warning can be ignored just like old prose. Put the measured hero bytes and budget comparison into the existing review decision before client selection. This is an early review finding, not a promise that all pages will pass 85.

Consumers: review JSON readers, review summary instructions and fixtures. Preserve the measured-fields-only contract and existing capture fields. Remove the duplicate generic hero budget rather than create a separate image-budget document.

### Missing question

**Q9:** Is the existing mobile maximum 150 KB intended as a hard stop or review guidance? Recommend review guidance here. A new hard stop is a separate operator decision, not implied by adding widths.

## Q4. Opt-in compression in the shared server

### Pick, reason and cost

**D4:** Add one explicit compression option to `serveStatic`, defaulting to its current identity behavior. Enable it in the Lighthouse gate. Negotiate Brotli/Gzip from `Accept-Encoding`, respecting weights and explicit exclusions, and use identity when allowed and neither encoding is accepted. Compress HTML, CSS, JS/MJS, JSON, SVG, XML and plain text by MIME type. Leave images, media and already compressed fonts unchanged. Keep Range responses over identity bytes and preserve the existing 206/416 behavior. Send the correct encoding, length and `Vary` headers.

Prepare reusable encoded text bodies before Lighthouse runs, rather than blocking its requests with expensive synchronous Brotli encoding. Apply HTML transforms before encoding when enabled. Cost: a small option and encoding preparation in the existing server, no new serving implementation or dependency. This models compressed delivery, not byte-identical Cloudflare settings.

### Rejected options

- **O13:** Always-on shared compression. The library explicitly promises exact bytes, and finished-site capture reports network byte measurements. Changing their meaning is outside #482.
- **O14:** Another server in the gate. That duplicates MIME, route safety, index/404 and Range behavior already tested here.
- **O15:** Claim Cloudflare always uses Brotli, or match all CDN behavior. Current documentation makes encoding depend on client, plan and rules. The floor needs compressed text, not a new CDN emulator.

### Evidence and proof

- **F11, T3, checked 2026-10-29:** [Cloudflare Pages: Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/), updated 2026-10-10, explicitly documents Gzip and Brotli serving. [Workers Fetch](https://developers.cloudflare.com/workers/runtime-apis/fetch/) documents automatic response compression in production. [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) connects the uploaded assets directory to Cloudflare serving. Local deploy source uses static asset configuration: `dev-cf-pages-deploy/scripts/deploy-core.ts:247` and `dev-cf-workers-deploy/scripts/deploy-core.ts` `wranglerConfigFromProject`.
- **F12, T3, checked 2026-10-29:** [Cloudflare content compression](https://developers.cloudflare.com/speed/optimization/content/compression/), updated 2026-04-17, lists these text MIME types, acceptance/status conditions and minimum sizes of 48 bytes for Gzip and 50 for Brotli. Compression can be disabled or changed. This documentation supports compressing local test delivery. It does not prove a particular deployed site's headers, exact compression level, or compressed byte count. No real deployed-site request was made.
- **F13, T3, 2026-10-29:** `_shared/libraries/static-http.mjs` never reads `accept-encoding`; `verify-lighthouse-floor.js:214` uses it without compression. `_shared/libraries/finished-site-review/site-capture.ts:369` reads `transferSize`/`encodedBodySize`; therefore an unconditional change would change recorded evidence even if screenshots matched.
- Existing proof owners: `_shared/libraries/static-http.test.ts` (exact bytes, MIME, directory/index, 404, traversal, transform, Range), `dev-build-astro/test/lighthouse-floor.test.ts` (captured verdicts plus two real runs), `test/lighthouse-floor/capture-fixture.mjs`. Extend server tests for raw compressed bodies, decompressed equality, encoding exclusions/weights, transformed HTML, MIME exclusions and Range. A browser/fetch API that transparently decompresses bodies does not prove wire bytes. Prove compressed text responses from the server actually used by the real gate.

### Pitfalls, consumers and removals

- **R9:** Global compression silently changes capture evidence. Retain identity defaults and update the `.d.mts` signature. Existing callers need no source edits.
- **R10:** Compression work contaminates timing. Prepare/cache responses before the measured navigation and keep encoded output stable across routes.
- **R11:** A compressed local result is presented as exact deployment parity. Record the negotiated encoding and scope of emulation. Do not infer zstd/rules/cache/HTTP2/edge latency parity from this fix.

Current direct importers to preserve, beyond the gate and its fixture capturer:

- Production capture/review: `_shared/libraries/{satellite-site-capture.ts,finished-site-review/site-capture.ts}`, `test-audit-satellite-network/scripts/audit-core.ts`, `test-audit-design-impeccable/kit/scripts/{review-variants.mjs,lib/motion-probe.mjs,lib/playback-probe.mjs}`, `test-verify/scripts/measure-text-contrast.ts`.
- Workflow: `.claude/workflow/scripts/{run-satellite-live-replay.ts,run-satellite-update-replay.ts,capture-chain-evidence.ts,check-homepage-contrast.ts,e2e/mockup-video-playback.spec.mjs,e2e/mockup-bundle.spec.mjs,e2e/satellite-live-replay.spec.mjs}`.
- Test importers: `_shared/libraries/{static-http,page-measure,page-measure-lifecycle,page-measure-full-id,satellite-site-capture}.test.ts`, `test-verify/test/file-format-capture.test.ts`, `test-audit-design-impeccable/kit/scripts/lib/{playback-probe,motion-probe-visibility}.test.ts`, `dev-render-satellite/test/{package-menu,menu-photo-release}.test.ts`, and `.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`.

These tests, `test-verify/test/site-capture.test.ts`, and the named E2E specs are regression proof owners when behavior they consume changes. Under the opt-in pick their default byte semantics remain intact. Do not run unrelated suites just to claim coverage. Frozen renderers do not import this live module. The concrete duplicate deletion is D2's first-paint server, which also remains on identity serving.

### Missing question

**Q10:** Is approximate compressed delivery sufficient, or must the floor reproduce a named deployment's exact encoding? Recommend the former. The latter requires a real target/header contract the chart has not supplied.

## Q5. Distinguish an unusable environment from a site failure

### Pick, reason and cost

**D5:** Use Lighthouse's own slow-host warning as a distinct environment verdict, checked before issuing a floor verdict. Identify it through the report's ICU message identity for `core/gather/driver/environment.js | warningSlowHostCpu`, not translated English text. Record benchmark index and all run warnings for every route. A warned run emits `LIGHTHOUSE_ENVIRONMENT_UNSUITABLE`, exits nonzero with a distinct code, and cannot pass or fail the site's 85 floor.

The phase remains unverified and defers the measurement until resources are available. Its recovery instruction must say rerun on a quiet/calibrated host without changing the site. Do not create a polling loop, silently pass, or keep automatically retrying. Cost: one verdict branch and recovery contract, no extra Lighthouse runs on the normal path.

This is limited protection. The upstream signal measures a roughly one-second CPU benchmark, not load throughout navigation. A benchmark above 1000 does not prove an unloaded run. The original disputed reports' benchmark values are absent, so this pick does not yet prove that their 52/71/81 results would be reclassified.

### Rejected options

- **O16:** Log load evidence while still emitting `LIGHTHOUSE_FLOOR` for a warned run. That preserves the false site-repair instruction. The opening-map B position was insufficient on that point.
- **O17:** An arbitrary load-average threshold. Load average is not CPU utilization, ignores core quotas/heterogeneity, and is not Lighthouse's calibration contract.
- **O18:** Three-run median as a load detector. Repeating scores reduces random variance but cannot remove sustained contention. It also multiplies the five-route gate's cost. Consider repeated runs for disputed performance changes, not as proof an environment was valid.
- **O19:** Treat a slow-host warning as proof the site passes, or invalidate on every Lighthouse warning. Both discard the distinction between environment evidence, actual page warnings and site performance.

### Evidence and proof

- **F14, T3, 2026-10-29:** Installed Lighthouse 12.8.2, `core/gather/driver/environment.js:78`–`:102`, only emits the warning for CLI, simulated/devtools throttling, the default CPU multiplier, and `BenchmarkIndex <= 1000`. This is explicitly an underpowered-host warning, not a general contention detector. [Pinned upstream source](https://github.com/GoogleChrome/lighthouse/blob/v12.8.2/core/gather/driver/environment.js).
- **F15, T3, 2026-10-29:** `core/lib/page-functions.js:189` averages two approximately 500 ms benchmark loops. `core/gather/base-artifacts.js:72` adds the warning. `core/runner.js:103`/`:108` exports warnings/index, and `:126` records ICU message identities in `i18n.icuMessagePaths`. This supplies a structured warning identity without copied thresholds or wording tests.
- **F16, T3, checked 2026-10-29:** [Lighthouse 12.8.2 variability guidance](https://github.com/GoogleChrome/lighthouse/blob/v12.8.2/docs/variability.md) describes resource contention and recommends multiple runs before conclusions. [Throttling guidance](https://github.com/GoogleChrome/lighthouse/blob/v12.8.2/docs/throttling.md) explains CPU calibration and simulated throttling's limits. This supports the limitation above, not a universal invalid-host threshold.
- Existing proof owner: `dev-build-astro/test/lighthouse-floor.test.ts`. Extend its real-report verdict cases with structured slow-host identity, an ordinary unrelated warning, absent score/runtime failure, healthy under-floor failure, and healthy pass. Update the existing phase recovery/registry assertions for the new result. Keep the existing real-run budget rather than adding many stress runs to CI.
- Scratch probe against a copied Lighthouse package confirmed warning boundaries: 999 and 1000 warn, 1001 does not. A copied current gate with a real fixture report altered to score .52/index 999 still returned `LIGHTHOUSE_FLOOR`. This proves the ignored field, not that concurrent load caused the reporter's scores.

### Pitfalls and removals

- **R12:** The classifier is described as comprehensive. Require a representative same-build quiet/loaded probe and record benchmark/warnings before claiming #482's load case is fixed. If those runs distort above the warning threshold, report the evidence and reopen this mechanism choice.
- **R13:** A distinct script code still routes to source repair. Update `subroutines/phases/post-build-gate.md`, Failure Recovery, and the registry description together. Existing nonzero blocking can keep the phase pending without a new lifecycle state. An unusable measurement is not a deployment waiver.
- **R14:** Matching warning prose breaks with locale. Test the ICU identity from an actual localized report and preserve missing-score failure handling.

Consumer change: gate output/result tests, post-build review instructions and recovery. No Lighthouse package patch and no load-monitoring service. No existing code deletion is justified beyond replacing the score-only result shape with mutually exclusive site/environment outcomes.

### Missing question

**Q11:** Did the original failing runs actually carry the slow-host signal? This is the critical proof gap. The intake supplies load averages and scores but no benchmark indexes or run warnings. Do not claim upstream's threshold detects every reported distortion.

## Q6. Two complete leaves

### Pick, reason and cost

**D6:** Keep one issue/leaf per report:

1. **A1, #481:** Intake candidates through reviewed bundle, publishing, wired data, component emission, early mockup measurements and final browser proof. Own D1–D3 and the first-paint duplicate-server deletion.
2. **A2, #482:** Opt-in compressed serving, environment outcome/recovery and gate proofs. Own D4–D5.

No functional dependency: either can improve the existing site alone. A1 can use `serveStatic(root, null)` before A2's additive compression option exists. They share regression surfaces, not an implementation prerequisite. Keep each leaf's proof commands explicit because `cheap` excludes hook and renderer suites.

### Rejected options

- **O20:** Separate producer, wiring and component leaves. None independently delivers phone candidates. They split a single data contract across merge states that cannot prove the outcome.
- **O21:** Separate compression and environment leaves. Both repair one gate's measurement/recovery contract and use the same expensive test harness.
- **O22:** One combined leaf. It unnecessarily couples image delivery to measurement reliability and enlarges review scope.

### Evidence and proof

- **F17, T1/T3, 2026-10-29:** #481 and #482 have different direct causes and acceptance outcomes. Their live file ownership above supports the two-leaf split. D2 first-paint changes are independent of D4's opt-in addition.
- A1 uses the Q1–Q3 named suites, including hook tests explicitly and final browser fixtures. A2 uses Q4–Q5 named server/gate tests. Frozen renderer tests are required if a shared change reaches their contract, not satisfied by a cheap check or a new source-only test.

### Pitfalls and removals

- **R15:** Splitting by file hides an unfinished cross-stage contract. Close A1 only after a built browser request proves a correctly selected published candidate and mockup review surfaces image bytes.
- **R16:** Fixture pass counts are mistaken for performance proof. A2 must prove real compressed responses and classify environmental warnings, with the load-detection limit recorded.

Delete only the concrete duplicate server/MIME implementation and contradictory hero budget identified above. Do not consolidate satellite encoders or broaden into general rendering cleanup.

### Missing question

No additional split question. Resolve Q7–Q11 before calling the corresponding leaf ready.

## Checks performed and limits

All execution used scratch copy `/tmp/page-weight-B-et675kc0`, with installed dependencies linked read-only and Lighthouse copied for the environment probe. Bun 1.4.4, Lighthouse 12.8.2, 2026-10-29.

- `bun test --isolate ./.claude/hooks/tests/photo-intake-optimizer.test.ts ./.claude/skills/_shared/libraries/static-http.test.ts`: 23 pass, 0 fail.
- `bun test --isolate -t 'registry|selection|floor verdict|fixture: captured' ./.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts`: 4 pass, 0 fail, 3 filtered. No new Lighthouse navigation was launched.
- Copied-package boundary probe: slow-host true at 999/1000, false at 1001. Current copied gate still emitted floor failure on the synthetic low-index report described in F16.

These checks establish current behavior and test ownership, not implementation success, the reporter's score deltas, exact deployed compression, or comprehensive load detection. Scratch files were removed after transferring these results. Only this return file was written in the repository.
