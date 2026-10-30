# Rebuttal, slot C: page-weight

Disagreement only. Tiers as in my blind notes (T1 live source, T2 committed test or fixture, T3 external doc or real request, T4 scratch measurement, T5 unverified intake), all rechecked or fetched 2026-10-29.

## R1. Q1: intake as producer (B)

Correction: publisher derivation is not a second photo encoder being introduced beside a copier. The publisher already encodes images today; it is a producer for the brand lane using the optimizer's own `applyPhotoWebpEncode`. B's stated benefit for mockups is also not automatic: staging candidate files into a bundle does not make hand-written mockup HTML emit `srcset`. That would need its own mockup instruction and check. The pre-existing reviewed-bundle problem B names cuts the other way: publisher derivation works on an old bundle's verified largest bytes with no restage, while intake candidates leave old bundles without candidates.

Evidence: T1, `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` `encodeBrandRaster` and its import of `applyPhotoWebpEncode`, 2026-10-29; T1, `.claude/skills/_shared/scripts/mockup-bundle.ts` `stageMockupBundle` stages files and provenance only, 2026-10-29.

## R2. Q2: hand-spread `srcset` string instead of the component form (A)

Correction: a ready string that every per-site section spreads by hand duplicates the parts that must stay together: candidate formatting, `sizes`, dimensions, `loading` and `fetchpriority`, and any preload coordination. The local string form is not an arbitrary third mode: the template already branches on the same discriminant (ImageMetadata, Shopify URL, other absolute URL), and the new form only accepts root-relative local strings that throw today.

Evidence: T1, `.claude/skills/dev-build-astro/kit/pattern-optimized-image-template.astro`, 2026-10-29: `isRemote` branch, Shopify sub-branch, absolute-URL throw, and `/media/...` shown as BAD in its usage notes; T5, INTAKE #481: the reported hand-rendered hero emitted the same photo twice as plain `<img>`.

## R3. Q2: printing Lighthouse `uses-responsive-images` instead of a first-paint refusal (A)

Correction: that audit is a diagnostic printed only when the page is already below floor, on only the up to five routes Lighthouse selects. It does not catch a plain `<img>` on a passing page or on any other route, so the regression that produced #481 can return silently. The first-paint pass already loads every route and can refuse on the real DOM.

Evidence: T1, `node_modules/lighthouse/core/audits/byte-efficiency/uses-responsive-images.js` (byte-efficiency waste estimate, not a gate), 2026-10-29; T1, `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js` `selectPages` caps at five routes while `verify-first-paint.js` iterates all built HTML routes, 2026-10-29.

## R4. Q2: guard also refusing missing `sizes` (B)

Correction: refuse missing `srcset` only. A full-width image with `srcset` and no `sizes` still functions under the browser default of `100vw`; it may be suboptimal for a contained slot, but that is not the shipped-no-candidates defect. The component can require a `sizes` prop for SectionImages as an authoring rule without the DOM guard false-firing on correct full-width images.

Evidence: T1, `.claude/skills/dev-build-astro/libraries/performance-checklist.md` painted-width guidance treats `sizes` values as breakpoint-dependent, including plain `100vw` examples, 2026-10-29.

## R5. Q2 cover-hero gap: my answer

Correction: sanction an explicit phone art-direction opt-in in the OptimizedImage local form, instead of leaving the reported hero class to honest `sizes` or to an understated `sizes` lie. When the caller passes a phone candidate chosen from `SectionImage.candidates` (the 1024 candidate in the reported case), the component renders a `<picture>` with `<source media="(max-width: 768px)" srcset="<phone candidate>">` over the normal `<img src srcset sizes>`. Desktop keeps the full candidate list and painted-width `sizes`; phones get the capped file regardless of DPR. Use it only for full-bleed cover heroes that act as background under a scrim, gradient, overlay or filter, where the phone already crops or upscales the source. Do not infer the opt-in from `treatment` strings: the contract types them as free strings, so the section component must choose it on purpose. Content photos where detail is the point do not opt in; they keep honest `sizes` and the floor judges the result. The leaf test is a `test:remote-image` fixture page asserting the `<source>` plus unchanged `<img>` output, and first-paint must not false-fire because the `<img>` still carries `srcset`.

Evidence: T5, INTAKE #481, 2026-10-29 read: forcing the 1024 WebP on phones scored 91 at LCP 3.2 s, rendered comparison 37.3 dB PSNR, the 1536 source already upscaled and two-thirds cropped under a 45% scrim and gradients; T1, `kit/contracts.md` SectionImage normalization: `treatment` fields are optional free strings (`objectFit`, `overlay`, `filter`), 2026-10-29; T1, `performance-checklist.md` line 72: `sizes` is the painted CSS width, `max(box width, box height × image aspect)`, which is exactly why this hero selects the largest candidate without art direction, 2026-10-29.

## R6. Q3: record above-fold image bytes in mockup review (B)

Correction: under the majority Q1 pick, mockups never carry publisher candidates, so mockup `currentSrc` and bytes would permanently report the pre-publisher single size. That measurement has no threshold, no consumer and no route to an action, and it does not describe shipped phone bytes. It only becomes meaningful if B's Q1 intake pick wins, and should not be added independent of that decision.

Evidence: T1, `.claude/skills/_shared/scripts/mockup-bundle.ts`, 2026-10-29: bundles stage photo-map outputs, so under publisher derivation they hold only the largest file; T1, `.claude/skills/_shared/scripts/photo-intake-optimizer.ts`, 2026-10-29: the photo map already records `bytes` per photo, so the mockup pass would restate existing data at a less relevant stage.

## R7. Q4: compression opt-in only for the gate (B)

Correction: the "Exact bytes" line is a comment on one internal loopback server, not a cross-repo contract that outweighs measuring delivered sites. Browser consumers decode transparently and still receive the exact resource; only transport metadata changes. What opt-in protects is the current wrong meaning of capture evidence: finished-site review records `transferSize` from an uncompressed loopback, i.e. byte counts the deployed site never has. Keeping that meaning by flag preserves two measurement truths.

Evidence: T1, `.claude/skills/_shared/libraries/static-http.mjs` header and identity-only body path, 2026-10-29; T1, `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` records `e.transferSize || e.encodedBodySize`, 2026-10-29; T3, Cloudflare content compression doc (updated 2026-04-17, fetched 2026-10-29) and the two real `content-encoding: br` requests already in the merged notes.

## R8. Q5: slow-host signal as the catch (B, C), against A's measurement

Correction: A's measurement defeats my blind-notes pick as the sole mechanism. I withdraw `benchmarkIndex <= 1000` as the answer to #482 and keep it only as a sufficient fast exit. The corrected mechanism: print `benchmarkIndex` on every route line; if it is at or below 1000 on a below-floor page, return the environment verdict at once; otherwise, a below-floor page gets up to two more runs (three total, stop early once one passes) and the best score governs, with every score and benchmark printed. Passing pages still run once. If all three are below floor, the verdict stays `LIGHTHOUSE_FLOOR` and the printed range tells the phase whether it saw a stable defect or an unstable run set before anyone edits the site. `post-build-gate.md` keeps the quiet-machine rerun remedy for environment verdicts.

Why this is the correction: A's host result (32 cores, load average 25.3, `benchmarkIndex` 4913.5, no warning) shows the threshold does not move under named load on the machine class the fixtures were captured on (3983.5 and 4077). That makes sense from the source: 1000 is a device-class bar about 4x below this host, fired by a short in-browser benchmark, and load below core saturation need not slow it. A's measurement does not prove the reporter's machine stayed above 1000 (the intake gives load 12 to 20 without a core count), so the reporter’s runs may or may not have tripped it. What it does prove is that a gate calibrated here cannot rely on it. My earlier objection to repeats was aimed at median-everything; A's scoping to below-floor pages only removes the cost objection. Best-of-three rather than median because the dist and server are identical across runs and contention mainly adds task and response time, so the best run is the least distorted estimate rather than a vote that keeps one distorted sample. Residual risks stay named: sustained load can fail all three runs, and a marginal true defect can pass one lucky run; the printed run set is the evidence that keeps both visible. One proof problem for the leaf: `evaluatePage` unit tests cannot prove a repeat loop in `main`, and the suite budgets exactly two real launches with no real below-floor page, so the leaf must either expose a decision helper fed synthetic report sets or consciously spend and recount real launches.

On signal form: if the fast exit is kept, use the numeric `environment.benchmarkIndex`, not the ICU message id (B). The number is in every report; the warning additionally depends on CLI channel and default throttling, which the gate relies on today but need not route through an i18n identity to read.

Evidence: A’s merged measurement, 2026-10-29 (load 25.3, benchmark 4913.5, CPU pressure some avg10 0.33% at load 11 to 18), host reconfirmed T1 by me 2026-10-29 (`nproc` 32); T1, `node_modules/lighthouse/core/gather/driver/environment.js` line 28 threshold 1000 and `getSlowHostCpuWarning` conditions, and `types/lhr/lhr.d.ts` line 80 `benchmarkIndex: number`, 2026-10-29; T2, committed fixtures `test/lighthouse-floor/pass-index.json` (3983.5) and `below-floor-index.json` (4077), captured 2026-10-24; T3, Lighthouse variability doc fetched 2026-10-29 (client resource contention high impact, multiple runs before conclusions); T5, INTAKE #482 (52, 71, 81 under load vs 85 and 85 quiet compressed).
