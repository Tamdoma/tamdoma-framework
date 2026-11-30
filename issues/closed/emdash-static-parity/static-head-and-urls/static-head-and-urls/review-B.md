# Slot B initial review

Verdict **fix**.

Base `ce5386cbb1bf6a007a0e7366b0c20a74df1d7409`. Reviewed head `33d6160336c654a42efaf987bcabc528215baf29`.

## Fixes

- **F1. Repeating conversion overwrites the approved static build (C4, #900).** The normal converter runs write-profile before build-seed. On the unchanged conversion fixture, I converted and filled it, ran a real EmDash production build, then reran write-profile with the same inputs. It exited 0. The approved `dist-static/about.html` disappeared, and the production `dist/server/wrangler.json` moved into `dist-static/server/wrangler.json`. After picking the approved tree at `write-profile.ts:414`, the stage at `write-profile.ts:630` deletes it and renames the EmDash tree into its place. The next build-seed reads EmDash output from the static path. Preserve the approved tree across write-profile and prove the second-stage read with both outputs present. The current C4 test stops at the policy file written before the destructive stage. [Rerun evidence](implementation/check-review-b-real-profile-rerun-1795956667682-1914351.log)
- **F2. Crawl rejects the valid default Astro slash policy (D1/D6).** I removed the explicit trailingSlash setting from the conversion fixture and rebuilt through Astro and the real build hooks. They emitted `format=file` and `trailing_slash=ignore`. Write-profile and build-seed succeeded. Crawl then exited 1 with `CRAWL_COMPARE_FAILED` for `trailing_slash "ignore"`. The pinned Astro schema defaults to `ignore`, the framework URL-policy reader accepts it, and D1 includes it. Carry and consume it consistently so converting a valid build can reach crawl and its gates. [Build and crawl evidence](implementation/check-review-b-static-policy-and-storefront-1795956570611-1909723.log)
- **F3. The sitemap gate fails the root-routes offer conversion (C3, D8).** I ran the existing `fixture-root-routes` production conversion with `--offer-slug spring-sale`, then ran the normal EmDash sitemap gate. Crawl exited 0 and the gate exited 1 with `SITEMAP_EXTRA_ROUTE:/spring-sale` and `SITEMAP_MISSING_ROUTE:/contact`. Fill includes the new offer in the page-entry map and sitemap, while crawl walks the approved static page map, which has no offer. It also captures the kept `/contact` page, which the existing root-routes integration explicitly expects the sitemap to omit. The new `expectedPages` input treats the parity snapshot as the sitemap inventory. Align that input with the live route contract while keeping the pathname comparison and page-map completeness check. Prove the gate on this existing conversion path. [Production gate evidence](implementation/check-review-b-root-conversion-sitemap-1795956612001-1912250.log)
- **F4. A noindex storefront page becomes indexable (C3, D9).** The standard fixture's product is a real retained, prerendered route. I rebuilt it with a route-scoped `noindex, follow` tag in the static layout, then converted, filled and served the site in workerd. `/products/widget-a/` answered HTML with no robots meta and appeared in the sitemap. `route-families.ts:239` writes `robots: null` for retained routes and `sitemap-builder.ts:81` appends every static route. Carry the HTML's noindex decision to the retained page and its sitemap membership, with a regression case on the real product path. [Static build and production response](implementation/check-review-b-static-policy-and-storefront-1795956570611-1909723.log)
- **F5. The EmDash quick reference names a diagnostic the gate removed (D8).** A conversion operator following the failure-code guide is sent to `SITEMAP_COLLECTION_COUNT_MISMATCH` for route drift. The standalone gate and the documented convert sequence now report missing, extra or listed noindex paths by pathname. Update `dev-build-emdash/kit/quickref.md:65` so the guide matches the actual failure a conversion reports. The skills index still resolves. No AREA.md changed.
- **F6. Three parts of the C1 proof can pass when the required behavior breaks.** In `static-parity.test.ts`, the API check accepts any response except 307, including the 404 that #884 reports. The editor-menu check looks for the label and href separately, and the seeded navigation already has that href twice. Assert the real slashless API result against never-slash behavior and the href on the actual `Editor Pick` link. In `worker-response.test.ts`, the non-HTML 200 case uses a reserved API path and the `/_astro` case has an extension. Use non-overlapping cases so dropping either guard turns its assertion red. The existing integration and worker harnesses can prove all three.
- **F7. The C5 rest-route 404 has no regression assertion at the required boundaries.** The kit e2e fixture has no `[...route].astro`. Its unknown paths exercise the entry, offer and offer-variant routes. Both tests with new production 404 body assertions build the legacy fixture. The production root-routes test builds the rest route but checks crawl parity without checking the unknown response or `404.html`. The review probe observed the root-routes 404 status and noindex body on the current head. Restoring the rest route's plain-text response would still leave the planned 404 body tests green. The existing served-rest-routes and root-routes production fixtures can pin status and the real 404 body. [Root-routes proof observation](implementation/check-review-b-root-conversion-sitemap-1795956612001-1912250.log)

## Evidence and runner review

- The implementation receipt for the reviewed head is green for the configured `cheap` check. The previous head had an unwired-test failure, and the final commit adds the integration lane to merge verification. [Final cheap log](implementation/check-cheap-1795956333899-1888444.log)
- Read the red-first and implementation evidence. Green summaries include C1–C3 integration 3/3 at `5882375e80`, worker/adapters 82/82 in the six-file W2 lane, compare 34/34, sitemap 12/12, write-profile 64/64 after the import fix, build-seed 19/19, C5 kit e2e 16/16, and final production crawl 9/9. Wider worker/adapters invocation retained both planned files and their cases. Renamed run labels kept their underlying planned commands. The final wiring commit touches no product source or fixture. The observed defects and the missing cases above explain why these runs can pass.
- On the reviewed head, the new merge lane's `bun run test:static-parity` command also passed all 3 cases under `--isolate`. [Final integration lane](implementation/check-review-b-final-static-parity-lane-1795956759856-1916626.log)
- All three review probes ran on the reviewed head with the configured frozen setup and repo fixtures in local scratch. Their outer tests pass after emitting the observed product results, including nonzero product exits. No paid or external live proof ran during review. The report and kept worker runs account for six implementation sessions, one per unit with a 40-minute ceiling each.

## Test-Change trailers

Audited all 25 trailers in `origin/main..HEAD` using the path rule in akrogon `src/test-files.ts`. Paths below are relative to `.claude/skills/`.

| Commit | Trailer path | Judgment |
| --- | --- | --- |
| `002f47029b` | `dev-build-emdash/test/write-profile.test.ts` | C1/C2 record and C4 precedence additions cite the brief; existing assertions preserved. F1 records the gap. |
| `002f47029b` | `dev-build-emdash/test/crawl-compare.test.ts` | C5 adds the real body assertions. F7 records the fixture gap. |
| `002f47029b` | `dev-build-emdash/test/unit/compare.test.ts` | C3 default-token and nofollow cases cite the required behavior. |
| `002f47029b` | `dev-build-emdash/test/gates/sitemap-emdash.test.ts` | D8 replaces both missing-route count assertions with route findings and adds the listed noindex case. |
| `002f47029b` | `dev-build-astro/test/emdash-kit/adapters.test.ts` | C6 replaces the generated delivery URL expectations with q=80. The explicit URL passthrough case remains. |
| `002f47029b` | `dev-build-astro/test/emdash-kit/e2e.spec.ts` | C5 adds body checks. D3 supersedes the old canonical and robots expectation. The moved assertion still uses the updated entry. F7 records the rest-route gap. |
| `002f47029b` | `dev-build-emdash/test/gates/fixtures/sitemap-emdash/pass/dist-emdash/sitemap.xml` | D8 requires pathname comparison. The fixture now reflects the build-site host that real crawls emit. |
| `002f47029b` | `dev-build-astro/test/emdash-kit/worker-response.test.ts` | C1 adds worker cases while preserving existing expectations. F6 records the overlapping exclusions. |
| `024c16a027` | `dev-build-emdash/test/static-parity.test.ts` | C2 requires bare titles. The real fixture has a suffix in both data and rendering, so the second strip makes the intended input. Assertions unchanged. |
| `e5457a1c1f` | `dev-build-emdash/test/write-profile.test.ts` | The C4 harness referenced an unimported fs function. The import reaches the same cases and assertions. |
| `1bcd2a0642` | `dev-build-astro/test/emdash-kit/site/src/emdash/adapters.ts` | Canonical adapters mirror covers D3/D11. |
| `1bcd2a0642` | `dev-build-astro/test/emdash-kit/site/src/pages/index.astro` | Home pattern mirror covers D3/D5. |
| `1bcd2a0642` | `dev-build-astro/test/emdash-kit/site/src/pages/404.astro` | 404 pattern mirror covers D5. |
| `1bcd2a0642` | `dev-build-astro/test/emdash-kit/site/src/pages/blog/[slug].astro` | Entry pattern with blog binding covers D3/D5/D10. |
| `1bcd2a0642` | `dev-build-astro/test/emdash-kit/site/src/pages/locations/[slug].astro` | Entry pattern with locations binding covers D3/D5/D10. |
| `1bcd2a0642` | `dev-build-astro/test/emdash-kit/site/src/pages/about.astro` | Entry variant with fixed pages binding covers D3/D5/D10. |
| `1bcd2a0642` | `dev-build-astro/test/emdash-kit/site/src/pages/[offer_slug].astro` | Parametric offer pattern covers D3/D5/D10. |
| `1bcd2a0642` | `dev-build-astro/test/emdash-kit/site/src/pages/spring-sale/v/[variant].astro` | Offer-variant pattern with fixture offer binding covers D3/D5/D10. |
| `01445de4cd` | `dev-build-astro/test/emdash-kit/site/src/emdash/static-build.json` | D1 new fixture matches the never-slash/suffixed kit site. |
| `01445de4cd` | `dev-build-astro/test/emdash-kit/site/src/worker.ts` | Worker pattern mirror covers D4. |
| `01445de4cd` | `dev-build-astro/test/emdash-kit/site/src/emdash/worker-redirects.ts` | Redirect helper mirror covers D4. |
| `01445de4cd` | `dev-build-astro/test/emdash-kit/site/astro.config.mjs` | Config mirror carries D1/D4 policy with fixture config inputs. |
| `01445de4cd` | `dev-build-astro/test/emdash-kit/site/src/emdash/sitemap-builder.ts` | Sitemap builder mirror carries D1/D6 policy. |
| `01445de4cd` | `dev-build-astro/test/emdash-kit/site/src/pages/sitemap.xml.ts` | Sitemap route mirror reads the converter-owned D1 record. |
| `5882375e80` | `dev-build-emdash/test/static-parity.test.ts` | Actual rebuilds exposed Svelte dev island bytes from inherited NODE_ENV. The production-default rebuild keeps all cases and assertions. The corrected kept integration run is green. |

## 2026-11-29 check.repair

Initial reviewed head `33d6160336c654a42efaf987bcabc528215baf29`. Slot A Fix 1 duplicates F6's editor-link case. Slot A's `ignore` observation is covered by the verified real Astro input in F2. The other nits remain deferred.

### Handed to A

- F1. Preserve the approved build during a real conversion rerun and add a regression proof that checks the surviving tree and build-seed's read. Existing tests inspect the record before the overwrite.
- F2. Carry a valid Astro `ignore` build through conversion and crawl, with a regression for the real default-policy build. Existing proofs only exercise `always` and `never`.
- F3. Bring the EmDash sitemap gate and crawl inventory into agreement on offer conversion and retained-page exclusions, with a proof running the gate on the root-routes offer fixture. The existing root-routes crawl proof exercises no sitemap gate.
- F4. Preserve noindex head and sitemap parity for retained storefront pages and prove it with the production product route. Existing noindex proofs cover EmDash entries.

### Repaired by B

- F5 in `474b68d1ca`. D8 removed `SITEMAP_COLLECTION_COUNT_MISMATCH`. The quick reference now names `SITEMAP_MISSING_ROUTE`, `SITEMAP_EXTRA_ROUTE` and `SITEMAP_NOINDEX_LISTED` for pathname differences. It also gives the collection-sitemap rule as any status other than 404, matching the live gate.

- F6 and slot A Fix 1 in `5b2f1421f1`. Covers the C1 API and editor-link result in the existing local workerd conversion test and the independent prefix and content-type conditions in the existing Bun worker suite.

- F7 in `1e082b6812`. C5 now sends a missing path to the real rest template in the existing Playwright kit fixture. The existing Bun production crawl case for the root-routes offer fixture asserts the probe's 404 in the manifest and the site's noindex page in `404.html`.

### Repair evidence

- C1 integration previously accepted any API status other than 307 and asserted the menu label and href independently. With an unauthenticated API 404 and an editor item resolved with policy `never`, all three original integration cases passed. The strengthened proof expects the genuine 401 JSON authentication response and checks the hrefs on anchors labeled `Editor Pick`. A local production never-slash reference run confirmed 401 `application/json`. The API break alone now fails with 404 where 401 is required. [Original integration](implementation/check-repair-b-c1-old-integration-with-breaks-1795957499888-1944708.log) [Never-slash reference](implementation/check-repair-b-c1-never-api-reference-1795957628957-1959671.log) [API red](implementation/check-repair-b-c1-api-break-1795957582214-1949127.log)
- C1 worker proof previously used a file extension under `/_astro` and a reserved namespace for the JSON response. All 14 original cases passed with both relevant guards removed. The revised proof keeps those inputs and adds an extensionless `/_astro/chunk` and a JSON `/feed` outside reserved prefixes. Each guard removal now independently turns the corresponding 200 assertion red with a 307. Restoring the guards gives 14/14 passes. [Original worker suite](implementation/check-repair-b-c1-old-worker-with-breaks-1795957442104-1944709.log) [Prefix red](implementation/check-repair-b-c1-astro-prefix-break-1795957528552-1949143.log) [Content type red](implementation/check-repair-b-c1-html-type-break-1795957530029-1950392.log) [Worker green](implementation/check-repair-b-c1-worker-green-1795957557567-1953821.log)
- C1's isolated home-menu break changed only the primary menu policy to `never`. The corrected test reported the editor item at `/locations/north-town` while requiring `/locations/north-town/`. The other two integration cases passed. [Menu red](implementation/check-repair-b-c1-menu-break-1795957646180-1956744.log)
- C5 deliberate break restored the rest template's plain-text 404. The entire Playwright suite ran and the new nested path failed on the body with `Not Found` (15 pass, 1 fail). The entire Bun production crawl suite ran and the root-routes case failed on the same body (8 pass, 1 fail). The test fixtures, runners and other cases stayed in scope. [Playwright red](implementation/check-repair-b-c5-rest-e2e-break-1795957584882-1949163.log) [Production red](implementation/check-repair-b-c5-rest-crawl-break-1795957715425-1949164.log)
- At repair head `1e082b6812`, the planned C1 conversion and worker commands passed 3/3 and 14/14. The planned C5 kit Playwright command passed 16/16. [C1 conversion](implementation/check-repair-b-c1-integration-green-1795957812018-1969834.log) [C1 worker](implementation/check-repair-b-c1-worker-final-1795957745935-1969833.log) [C5 Playwright](implementation/check-repair-b-c5-e2e-green-1795957779062-1969835.log)
- The planned C5 production crawl command passed 9/9 on `1e082b6812`, including the root-routes 404 regression. All temporary product breaks were restored. The branch has only the three docs and test commits recorded above. [C5 production green](implementation/check-repair-b-c5-crawl-green-1795957926050-1969837.log)

## 2026-11-29 check.review round 1

Verdict **fix**.

Base `ce5386cbb1bf6a007a0e7366b0c20a74df1d7409`. Prior reviewed head `33d6160336c654a42efaf987bcabc528215baf29`. Slot B's verified repair anchor is `1e082b6812`. This re-check covers slot A's six commits through `1cf94baa482be6cfcd081a07bebfceb20c6a0927`. The branch base stayed fixed.

### Findings

- **F8. Static builds can own a `server/` directory (C4, F1 repair regression).** The new check in `write-profile.ts` treats any root `dist/server/` as evidence of an EmDash build. I rebuilt the existing Astro fixture after adding a normal public asset at `public/server/readme.txt`. The real Astro output contained that copied directory and its root `.build-origin.json`. Write-profile and build-seed exited 0, but write-profile skipped staging the approved tree. Crawl then exited 1 with `APPROVED_BUILD_MISSING`. The stage must preserve the approved build after an EmDash build and recognize verified static builds with site-owned `server/` paths. [Astro rebuild and conversion result](implementation/check-rereview-b-static-server-directory-1795961752960-2278259.log)
- **F9. Capturing conversion-added offers breaks the blocking page-map gate (C1, D8, F3 repair regression).** I ran the normal root-routes offer conversion with `--offer-slug spring-sale` in local workerd. The crawl and sitemap gate exited 0. The new inventory loop writes `dist-emdash/spring-sale.html`, although conversion creates the offer without a corresponding approved static `.page-map.json` row. The standard page-map gate then reports `PAGE_MAP_MISSING_ROUTE:/spring-sale` and exits 1. Its other finding for the fixture's existing `about-team.json` route field is independent. Keep the sitemap inventory compatible with the approved parity snapshot and exercise both blocking gates on a real offer conversion. The added F3 test uses a handcrafted gate tree with no offer HTML, so it misses the new interaction. [Production offer gates](implementation/check-rereview-b-root-offer-page-map-1795961802051-2279311.log)

- **F4 remains open. The retained storefront route emits a canonical for a noindex page (C3).** I rebuilt the real product fixture with `noindex, follow` and no canonical for `/products/widget-a`, the form the static sitemap-shape gate requires. The converted page now emits `robots=noindex`, but the repaired `rewriteStaticRoute` explicitly keeps the canonical pinned. The production crawl exits 1 with a canonical mismatch. The added F4 case leaves the static canonical in place and never asserts the required absence. Make retained noindex output omit the canonical and exercise the valid static input in the regression. [Production storefront head](implementation/check-rereview-b-storefront-head-and-real-rerun-1795961888126-2281944.log)

### Verification

- The configured cheap receipt at `1cf94baa48` is green. Read the runner summaries from write-profile (65/65), build-seed (19/19), crawl (10/10), sitemap gate (13/13), kit (160/160), complete static parity (4/4) and kit Playwright (16/16). The planned files and their existing cases remain active. Observational probes reused scratch projects and local workerd. Two worker launches stopped at argument parsing (`Unknown option: --effort`) before model use. The two successful sessions match the recorded budget. This review launched no paid or external live proof. [Cheap](implementation/check-cheap-1795961603796-2248886.log) [Static parity](implementation/check-fix1-static-parity-full-1795961545672-2230803.log) [Playwright](implementation/check-fix1-e2e-proof-1795961579516-2245164.log)
- F2's real source now converts and crawls cleanly. With the explicit setting removed, Astro built and recorded `ignore`, and production crawl passed all seven routes. The combined probe's first attempt at the storefront setup did not produce a noindex input, so its storefront result was discarded. The default-policy and offer observations completed. [Default Astro production crawl](implementation/check-rereview-b-conversion-boundaries-1795961743384-2274381.log)
- Read `dev-build-emdash/subroutines/convert.md` and the kit quick reference. The documented conversion runs the same shared gates over crawl output. The page-map contract in `verification-gates.json` explains F9's effect. The sitemap diagnostic correction from F5 still matches the gate. No AREA.md changed.

- The normal F1 rerun now passes with an actual EmDash production build in `dist/`. Write-profile and build-seed exited 0, the approved page stayed byte-identical, and the EmDash worker output still existed. F8 covers the newly excluded static build. F3's original sitemap failure is cleared, with the downstream F9 failure. F4's robots and sitemap exclusion are covered by the current static-parity run. [Production rerun](implementation/check-rereview-b-storefront-head-and-real-rerun-1795961888126-2281944.log)

### Repair Test-Change trailers

Paths are relative to `.claude/skills/`. Slot B's four trailers were recorded with its repair evidence above.

| Commit | Trailer path | Judgment |
| --- | --- | --- |
| `cce938f14e` | `dev-build-emdash/test/write-profile.test.ts` | Matches the real EmDash build's client/server directory shape and preserves the existing tests. The actual production rerun also passes. F8 covers static output with the same directory name. |
| `5890d6314e` | `dev-build-emdash/test/crawl-compare.test.ts` | D1 and the real Astro build support `ignore`. The test isolates the policy reader with fixed files and a local static server. The review independently checked the actual converted workerd runtime. |
| `82a0d4c60c` | `dev-build-emdash/test/gates/sitemap-emdash.test.ts` | The prior reproduction supports both mount differences in D8. The handmade gate case misses the new offer HTML produced by crawl; F9 records the real downstream failure. |
| `0d3fe3910a` | `dev-build-emdash/test/static-parity.test.ts` | The retained product is the real F4 route. The test proves robots and sitemap exclusion, but the input and assertion omit C3's canonical requirement. |
| `70b0fdcecd` | `dev-build-astro/test/emdash-kit/site/src/pages/sitemap.xml.ts` | Matches the canonical kit route's noindex filter and was exercised by the full kit lane. |

## 2026-11-29 check.repair round 2

Reviewed head `1cf94baa482be6cfcd081a07bebfceb20c6a0927`. The three findings require a product change and an accepting regression proof. The existing written proofs leave each reproduced failure undetected.

F4 repeated because the earlier repair applied the HTML noindex decision to robots and sitemap membership while preserving the generated canonical. Its regression input kept the approved canonical, so parity could pass. Searched both write-profile call sites for `rewriteStaticRoute` and the five EmDash entry templates. Both kept-route callers share the same canonical generator. The five entry templates use `kitSeoMeta`, which already clears the canonical for noindex entries. The real canonical-free storefront build fails on the reviewed head. [F4 before-run](implementation/check-rereview-b-storefront-head-and-real-rerun-1795961888126-2281944.log)

### Handed to A

- F4. Omit the canonical for retained noindex pages through their shared head generation and correct the storefront proof to use a valid canonical-free noindex Astro page. The unchanged storefront proof still supplies a canonical, and the separate entry proof never renders a retained route. [Production head](implementation/check-rereview-b-storefront-head-and-real-rerun-1795961888126-2281944.log)
- F8. Recognize approved Astro output containing a site-owned `server/` directory while preserving the existing safe rerun after an EmDash build. The existing tests cover ordinary static output or a worker-shaped `dist/` and need a proof of the actual Astro output collision. [Static build reproduction](implementation/check-rereview-b-static-server-directory-1795961752960-2278259.log)
- F9. Preserve the page-map and sitemap gate contracts together for a conversion-added offer. The existing offer gate fixture has no offer HTML, and the real root-routes crawl case does not run both gates. The repair needs a proof with both gates over the same real output. The fixture's independent `about-team.json` route mismatch must be accounted for in the proof so it cannot mask the offer result. [Production gate reproduction](implementation/check-rereview-b-root-offer-page-map-1795961802051-2279311.log)

## 2026-11-29 check.review round 2

Verdict **fix**.

Base `ce5386cbb1bf6a007a0e7366b0c20a74df1d7409`. Reviewed `1cf94baa482be6cfcd081a07bebfceb20c6a0927..504f536b3a5582c40ee6297c780b01c2d25bc11d`. The branch base stayed fixed.

### Findings

- **F8 remains open. A downloadable `server/wrangler.json` still prevents static staging (C4).** I added a sample Worker configuration to `public/server/wrangler.json` in the Astro fixture and ran its real build. Astro copied the public download to `dist/server/wrangler.json` and emitted valid `dist/.build-origin.json`. Write-profile and build-seed returned 0, but the narrowed filename guard skipped staging. Crawl failed with `APPROVED_BUILD_MISSING`. Public assets can still collide with the classifier. Use build-owned evidence to identify the source, and keep the regression for a genuine EmDash rerun. The new F8 test proves the public readme case only. [Astro build and crawl](implementation/check-rereview-b-round2-marker-and-noindex-offer-1795965043005-2451494.log)
- **F10. The sitemap gate rejects a correctly omitted noindex offer (C3, D8).** On the normal root-routes offer conversion, I updated the conversion-added `/spring-sale` through the local EmDash SEO API with `noIndex: true`. The page returned 200 with a robots noindex tag, and the production sitemap correctly omitted it. Crawl and page-map passed, but the sitemap gate returned `SITEMAP_MISSING_ROUTE:/spring-sale`. The F9 repair drops offer HTML from the parity directory and the gate assumes every member without HTML is indexable. The recorded HTTP status does not carry the observed robots decision. Preserve the runtime indexability evidence for inventory routes and keep offer HTML outside the page-map parity snapshot. Prove that the gate accepts the omitted offer and rejects it if listed. [Workerd editor action and gate results](implementation/check-rereview-b-round2-marker-and-noindex-offer-1795965043005-2451494.log)

### Verification

- F4 is fixed. The corrected test removes the approved storefront canonical, then asserts the real crawl emits robots noindex, leaves out the canonical and omits the sitemap entry. Its red-first test and the four-case green run cover the original failure. The ordinary F9 offer now passes both gates in the same real production crawl. F10 covers the indexability regression introduced by preserving the parity directory. [F4 green](implementation/check-fix2-static-parity-full-1795963513811-2363369.log) [F9 red](implementation/check-repro-f9-red-1795962282588-2297659.log)
- The leaf cheap check recorded exit 0 at `504f536b3a`. Write-profile ran 66/66, sitemap gate 13/13, kit Playwright 16/16, and the served-rest fixture 9/9. The crawl lane in the implementation report started at the U10 commit, before U9 changed write-profile and the route generator. The review reran the full planned crawl lane on the final head and it passed 10/10, including both gates on the ordinary offer. Two worker sessions appear in the kept evidence. The review probes only used local scratch projects. [Cheap](implementation/check-cheap-1795963575502-2372672.log) [Write-profile](implementation/check-lane-write-profile-after-u9-1795963433600-2354454.log) [Playwright](implementation/check-fix2-e2e-proof-1795963551452-2370762.log) [Final crawl](implementation/check-rereview-b-round2-final-crawl-1795965239349-2454121.log)
- The ad hoc offer-join run in the report is outside the configured checks and the plan. Both logs show `FIRST_OFFER_CHANGED`. The base run ends during setup, so it does not establish the baseline for the later head-only `PREVIEW_MISMATCH` cases. The test does invoke write-profile for its hub, but its legacy static fixture takes the same classifier and retained-head paths before and after this repair. The reported preview failure compares script captures; round 2 changes no script capture or preview-render input on that path. This evidence is recorded separately from the green receipt. [Base setup red](implementation/check-base-offer-lane-1795964180379-2408174.log) [Optional full lane](implementation/check-fix2-offer-join-lane-1795964691126-2412269.log)
- Read the EmDash convert route, the quick reference, and the SEO guidance for writes live on save. The documented crawl and both gate contracts still apply. No AREA.md changed.

### Repair Test-Change trailers

Paths are relative to `.claude/skills/`.

| Commit | Trailer path | Judgment |
| --- | --- | --- |
| `1f04d7c62a` | `dev-build-emdash/test/write-profile.test.ts` | The original F8 rebuild supports the public `server/readme.txt` shape; this test keeps both prior conversion cases. The narrower collision is recorded above. |
| `c960854c5d` | `dev-build-emdash/test/static-parity.test.ts` | C3 requires canonical-free noindex. Removes the fixture canonical, retains robots and sitemap assertions, and checks the production head. |
| `66fb4385a4` | `dev-build-emdash/test/crawl-compare.test.ts` | Runs both blocking gates on the real offer output that failed F9 and preserves the C5 assertions. |
| `66fb4385a4` | `dev-build-emdash/test/fixture-root-routes/src/data/pages/about-team.json` | Matches the fixture's existing `/about/team` page-map binding and removes the independently reproduced route-field mismatch. The escaped text decodes to the same value. |

## 2026-11-29 check.repair round 3

Reviewed head `504f536b3a5582c40ee6297c780b01c2d25bc11d`. F8 and F10 each require a product change and a regression that the existing tests do not cover. The reviewed final crawl suite remains green on its existing cases. [Failure reproductions](implementation/check-rereview-b-round2-marker-and-noindex-offer-1795965043005-2451494.log) [Reviewed crawl suite](implementation/check-rereview-b-round2-final-crawl-1795965239349-2454121.log)

F8 repeated because both repairs inferred the build from a path Astro can copy from `public/`. The round-2 test used a public readme, so it passed once the classifier checked a specific filename. I traced staging in write-profile, the Astro integration's build-origin record, and the EmDash production launcher. The only staging veto based on the public path is in write-profile. The launcher's use of `dist/server/wrangler.json` runs after a successful EmDash build, where the adapter output is known. The real static build already emits a root build record, and the recorded EmDash build puts its record under `dist/client/`. [Static collision](implementation/check-rereview-b-round2-marker-and-noindex-offer-1795965043005-2451494.log) [Real EmDash rerun](implementation/check-rereview-b-real-profile-rerun-1795956667682-1914351.log)

### Handed to A

- F8. Classify approved static output from its build-owned evidence so public filenames cannot veto staging. Keep preserving the existing approved tree when EmDash production output is in `dist/`. Pair the change with the downloadable `public/server/wrangler.json` regression, which the existing readme and worker-output tests do not exercise.
- F10. Use the actual noindex answer for conversion-added inventory members while retaining the F9 page-map snapshot boundary. Pair the change with a real root-routes offer SEO edit that proves the sitemap gate accepts omission, rejects an incorrectly listed offer, and still passes the page-map gate. The existing ordinary offer and in-snapshot noindex cases do not cover the status-only member row.

## 2026-11-29 check.review round 3

Verdict **fix**.

Base `ce5386cbb1bf6a007a0e7366b0c20a74df1d7409`. Reviewed `504f536b3a5582c40ee6297c780b01c2d25bc11d..9de1864750ecc7c8ce56c921bd485e74711f1e96`. The branch base stayed fixed. The final trailer-only commit has the same tree as `d7079657e5`, so the tree-keyed green cheap receipt applies.

### Findings

- **F10 remains open for always-slash offers (C1, C3, D8).** I built a real always-slash Astro site, converted it with `--offer-slug spring-sale`, and marked the offer noindex through the local EmDash SEO API. In workerd, `/spring-sale` returns 307 with `Location: /spring-sale/`; `/spring-sale/` returns HTML 200 with robots noindex. The inventory loop fetches the bare page-entry-map route with redirects set to manual and only extracts robots from a 2xx response, so its manifest row contains the 307 and no robots. Crawl parity and the page-map gate pass. The sitemap gate wrongly fails with `SITEMAP_MISSING_ROUTE:/spring-sale` when the sitemap correctly omits the offer, then wrongly passes when the slashed noindex URL is inserted. Obtain robots from the final HTML URL selected by the carried slash policy while retaining the route's manifest identity and the F9 snapshot boundary. Prove both outcomes on the real always-slash conversion. The new inventory test supplies a 200 on the bare URL, so it does not catch this. [Always-slash workerd and both gates](implementation/check-rereview-b-round3-always-noindex-offer-1795966999183-2560430.log)

### Verification

- **F8 closed.** A fresh Astro build copied the public `server/wrangler.json` and write-profile successfully staged both the approved pages and the download. The full write-profile suite passed 67/67, including the real-output shape regressions and the EmDash rerun invariant. [Astro stage](implementation/check-rereview-b-round3-runtime-boundaries-1795966923668-2553832.log) [Write-profile suite](implementation/check-lane-write-profile-after-u11-1795966567245-2519404.log)
- The real never-slash noindex offer now passes both gates and records `robots: "noindex"`. Inserting the offer in its sitemap produced `SITEMAP_NOINDEX_LISTED:/spring-sale`. The first always-slash probe used a rebuild of the root-routes fixture and stopped in fit over its source bindings. The targeted confirmatory probe used the working legacy always-slash build with the existing offer fixture and exercised the runtime and gates. [Never-slash workerd](implementation/check-rereview-b-round3-runtime-boundaries-1795966923668-2553832.log)
- The configured cheap check is green. Full updated crawl and sitemap-gate suites passed 11/11 and 15/15. The fresh final-head static parity suite passed 4/4, including the previous canonical-free storefront case. Both repair workers are represented in the kept runs. Review used local scratch projects. The convert route and quick reference still describe the relevant contracts. No AREA.md changed. [Cheap](implementation/check-cheap-1795966776024-2536162.log) [Crawl](implementation/check-lane-crawl-after-u12-1795966743889-2525050.log) [Sitemap gates](implementation/check-lane-gate-after-u12-1795966567948-2524636.log) [Final static parity](implementation/check-rereview-b-round3-static-parity-final-1795966972610-2554768.log)

### Repair Test-Change trailers

The three trailers in `9de1864750` cite the new cases. File paths are relative to `.claude/skills/`.

| Path | Judgment |
| --- | --- |
| `dev-build-emdash/test/write-profile.test.ts` | F8's download matches the actual Astro build and preserves prior rerun cases. [Red](implementation/check-repro-f8r2-red-1795965678375-2482669.log) |
| `dev-build-emdash/test/gates/sitemap-emdash.test.ts` | F10's two gate fixtures correctly distinguish noindex omitted from noindex listed when the crawler has recorded robots. [Red](implementation/check-repro-f10-gate-red-1795965678566-2482937.log) |
| `dev-build-emdash/test/crawl-compare.test.ts` | The inventory case catches missing robots on a direct 200 and preserves the output-directory invariant. F10 records the missing always-slash boundary. [Red](implementation/check-repro-f10-crawl-red-1795965704286-2483775.log) |

## 2026-11-29 check.repair round 4

Reviewed head `9de1864750ecc7c8ce56c921bd485e74711f1e96`. F10 repeated because its tests supplied HTML directly on the bare URL. The implementation records robots only on the first 2xx response, while the production always-slash worker serves a 307 for the bare URL and the robots tag on the slashed page.

Checked all crawl fetch call sites. Mapped pages use `capturePage`, which already follows redirects. Only the inventory loop combines manual fetching with robots extraction. Redirect sources, assets, collection sitemaps and the unknown-path probe use manual fetching to record their direct response and have separate contracts. The real reviewed-head probe isolates the failing inventory route: bare 307, slashed 200 with noindex, correct omission rejected, incorrect listing accepted. The never-slash control passes both gates and rejects listing the noindex offer. [Always-slash reproduction](implementation/check-rereview-b-round3-always-noindex-offer-1795966999183-2560430.log) [Never-slash control](implementation/check-rereview-b-round3-runtime-boundaries-1795966923668-2553832.log)

### Handed to A

- F10. Capture the robots evidence from the final HTML URL selected by the carried slash policy, preserving the page-entry-map route identity, the page-map snapshot boundary and the direct-response contracts of the other probes. Pair the code change with the actual always-slash conversion and editor-noindexed offer proof. It must show that correct omission passes both gates and incorrect listing fails with `SITEMAP_NOINDEX_LISTED`. The existing inventory test supplies a bare 200 and the gate tests supply a prepopulated robots value, so neither unchanged proof covers the failing 307-to-HTML path.

## 2026-11-29 check.review round 4

Verdict **ready**.

Base `ce5386cbb1bf6a007a0e7366b0c20a74df1d7409`. Reviewed `9de1864750ecc7c8ce56c921bd485e74711f1e96..898e261f9a5f0c90b40a78152b4044f73a5147f4`. The base stayed fixed.

- **F10 closed.** The inventory row keeps the bare offer's 307 and Location. Robots evidence comes from the final HTML through a bounded same-origin redirect walk. The real Astro-to-workerd test verifies that the offer stays outside the parity directory, both gates accept the sitemap omission, and listing it fails with `SITEMAP_NOINDEX_LISTED`. The test failed before the repair on the missing robots field. Direct-200 inventory, ordinary offers and the other manual probes remain covered by the full production crawl suite, which passed 12/12. [Red reproduction](implementation/check-repro-f10r2-red2-1795967521236-2583388.log) [Production crawl suite](implementation/check-lane-crawl-after-u13-1795968748191-2618299.log)
- On the final head, static parity passed 4/4, including always-slash conversion and the canonical-free retained storefront. The configured cheap check passed at `67bd97e6c9`, with the identical tree at the trailer-only final head. One repair worker is recorded in the kept run. The B review used the local test runner. [Static parity](implementation/check-rereview-b-round4-static-parity-final-1795968925619-2653034.log) [Cheap](implementation/check-cheap-1795968789097-2631987.log) [Worker](implementation/check-w4u13-final-html-robots-1795968236518-2586505.log)
- The two `Test-Change` trailers at `898e261f9a` match the repair. `dev-build-emdash/test/crawl-compare.test.ts` adds the real F10 scenario and retains the direct-200 and ordinary-offer cases. `dev-build-emdash/test/fixture-root-routes/.page-bindings.json` replaces vestigial bindings with the shipped fixture's route and source bindings so the Astro rebuild can exercise the scenario.
- The convert route and quick reference continue to match the crawler and gate contracts. No AREA.md changed. No blocking findings or nits remain.

## 2026-11-29 check.repair on red merge exit

Merge run `3d5ddbd7-be5a-469f-9783-e231a1a2eae5`, rejected head `898e261f9a5f0c90b40a78152b4044f73a5147f4`, receipt base `ce5386cbb1bf6a007a0e7366b0c20a74df1d7409`. The exit record carries the reason, run and top. The full merge suite and its named rerun both recorded the stage-6 CSP spine failure. [Full merge log](implementation/check-verify-1795969407642-2663184.log) [Named rerun](implementation/check-verify-1795969412479-2663184.log)

**F11, leaf-caused, repaired by B in `eb70443fa4`.** Stage 6 bundles the real kit worker from the leaf. D1 added its mandatory static-build import, but this scratch worker copied only the earlier fixture inputs. Bun aborted the test before the redirect or CSP assertions ran. The repair adds the existing never-slash kit profile to the same copy list. The worker, assertions, runner and test cases are identical. Searched the canonical worker pattern's other consumers; the CSP materialization test only reads its source and the converter already writes the profile.

- Before the repair, `bun run test:csp-spine` on the rejected head returned 1 with 19 passes and one failure, `Could not resolve: "./emdash/static-build.json"`. [Focused red](implementation/check-repair-b-csp-spine-red-1795969454423-3097762.log)
- With the corrected fixture, a deliberate stale-policy break changed only the temporary worker's generated policy header to `default-src 'none'`. The bundle succeeded, and the existing actual redirect CSP equality assertion failed with that received header. The same twenty tests ran. The temporary change was restored before commit. [Deliberate break](implementation/check-repair-b-csp-spine-stale-policy-break-1795969489268-3104884.log)
- On `eb70443fa4`, the focused command passed all 20 cases. The stage-6 case now reaches its original 301, Location and CSP checks and the 200 passthrough check. [Focused green](implementation/check-repair-b-csp-spine-green-1795969510127-3108195.log)
- The first configured leaf verification (run `82c89bb4-83a0-4df9-a107-6914f92b77ee`) exited 137 when the satellite fixture runner hit its 75-second limit. The standalone satellite lane passed on the same head. The full leaf verification retry (run `3c3099ff-7634-40f8-a413-baa9de49c53e`) was green at `eb70443fa4`, with the satellite lane finishing in 44.51s and both setup and cheap returning zero. [First verification](implementation/check-cheap-1795969586777-3108374.log) [Satellite retry](implementation/check-repair-b-satellite-fixture-retry-1795969657950-3146736.log) [Green leaf verification](implementation/check-cheap-1795969717845-3164880.log)
