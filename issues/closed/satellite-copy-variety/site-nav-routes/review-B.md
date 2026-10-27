# Review B: site-nav-routes

Date: 2026-10-27. Phase: `check.review`. Verdict: **fix**.

Base: `3dece174fa3f451804a9ee16a31ea3101b378172`.
Reviewed head: `5e98a76df7f30d65b49f3e5d197b1367c23c6e45`.
Initial blind review. No peer review was read or requested. Code was not changed or committed.

## Fixes

### F1: Re-freezing 1.12.0 removed the repository's supported Bun runtime

Location: `.claude/skills/dev-render-satellite/renderers/1.12.0/runtimes.json:2`.

The diff removes `1.4.3` from the runtime list and leaves only `1.4.4`. The actual repository-installed Bun reports `1.4.3`, revision `620b50f6abea3413a30235c5885bfe8cbffd592d`. This is the runtime that the successful cheap check uses, and `.claude/hooks/scripts/verify-bun-pin.ts` requires that installed revision. Package-script execution uses the repository's installed Bun.

Real source and trace: run the planned C1 fixture test with that installed runtime. `executeSteps` reaches `chain-per-site-site-render`, then `renderSites` -> `renderSiteRecorded` -> `versionDirFor`. The latter reads the changed runtime list and throws `RENDERER_RUNTIME_UNTESTED`. The existing C1 test fails before the audited frozen render can finish. This blocks the brief's criterion 1 on the repository runtime and breaks ordinary 1.12.0 builds under that supported runtime. The same runtime was allowed by the base's runtime list.

Reproduction:

```sh
akrogon run-check --name review-b-c1-pinned -- ./node_modules/.bin/bun test ./.claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts
```

Evidence, read back with `akrogon log`:

- `check review-b-c1-pinned: 1 implementation/check-review-b-c1-pinned-1793067385310-674505.log` — real C1 test, 0 pass / 1 fail: `STEP_FAIL chain-per-site-site-render: renderer 1.12.0 has no expectations on Bun 1.4.3 (tested: 1.4.4)`.
- `check review-b-pinned-runtime: 1 implementation/check-review-b-pinned-runtime-1793067307812-670364.log` — the smaller `versionDirFor("1.12.0", "site-1")` boundary prints the installed runtime/revision and reproduces the same refusal.
- `check review-b-runtime-schema: 0 implementation/check-review-b-runtime-schema-1793067275811-649700.log` — base-to-head runtime-list deletion and the runtime gate's callers.
- `check review-b-pin-source: 0 implementation/check-review-b-pin-source-1793067288896-652079.log` — repository pin verifier, package-script entry points and installed Bun link.

Repair: verify the revised frozen 1.12.0 output on the repository's pinned Bun and restore its verified runtime registration using the existing expectations-verification mechanism. Keep the runtime guard. Re-run C1 on the pinned runtime and the planned checks. Merely adding an unverified runtime string is insufficient.

No unrelated-red retry or known-red comparison applies: the refusal directly follows the runtime-list deletion in this diff.

## Verification and criterion coverage

All cited implementation logs below were read through `akrogon log`. These are retained proofs, not newly claimed runs.

| Criterion | Evidence and judgment |
| --- | --- |
| C1, ordered selection on every page | `check site-nav-routes-e2e-u2: 0 implementation/check-site-nav-routes-e2e-u2-1793066726632-592142.log`, 1 pass / 64 assertions on Bun 1.4.4. The test executes the real design chain and checks every HTML page for both committed selections, including the omitted-About and included-Contact cases. Its earlier red proof is `check site-nav-routes-e2e2: 1 implementation/check-site-nav-routes-e2e2-1793066184640-553603.log`, showing actual fallback menu differences. F1 overrides acceptance because this same test fails on pinned Bun. |
| C2, route refusals and accepted selections | `check chrome-gate-u1c: 0 implementation/check-chrome-gate-u1c-1793066486379-587593.log`, 15 pass. Covers sitemap membership, noindex, duplication, missing selection, valid subset and version resolution. `check verify-network-u1: 0 implementation/check-verify-network-u1-1793066491554-588153.log`, 69 pass, covers the real writer-verify selection rule and repair attribution. Both call the same routes-mode parser used by the renderer. The committed C1 selection also passes the schema and parser in B's `check review-b-schema-real-seed: 0 implementation/check-review-b-schema-real-seed-1793067307660-670365.log`. |
| C3, omitted-root reachability | The `verify-network-u1` log contains the unlinked-root refusal and linked-home control. The implementation checks home-page body links and names each omitted root in its chrome repair item. |
| C4, pinned legacy behavior | The `chrome-gate-u1c` log covers old-shape acceptance, missing-root rejection and refusal of `nav_routes` below 1.12.0. `check render-frozen-nav-u2: 0 implementation/check-render-frozen-nav-u2-1793066741638-603380.log`, 1 pass / 4 assertions, renders the unchanged 1.11.3 bundle and checks section-root/About routes and labels. |
| C5, nav-order-only freshness | `check build-record-nav-order: 0 implementation/check-build-record-nav-order-1793065872855-544394.log`, 12 pass, includes the order-only stale-input case. This proof remains current: its test and hashing implementation were not changed afterward. |

`check site-package-render-u2: 0 implementation/check-site-package-render-u2-1793066742086-603490.log` records 6 passing package-render tests. `check freeze-1.12.0: 0 implementation/check-freeze-1.12.0-1793066575583-591862.log` records the bundle/expectation regeneration on Bun 1.4.4.

Required checks: the report records `akrogon verify` passing at `e82ad91d63cf21508f8a929a85c5bd0d2229ba21`, with `check cheap: 0 implementation/check-cheap-1793067093297-621160.log`. That log was read and includes the successful pinned-Bun check. The subsequent reviewed-head commit changes only commit metadata. No configured check or runner was skipped, filtered or disabled by this diff. The full check set was not rerun during review because its existing evidence is current and F1 is independently reproduced.

The plan names the same test-file commands the report records. Product/test/fixture history was checked against the retained runs. The gate fixture corrections in `ee9d78af9` precede `chrome-gate-u1c`; the C1 fixtures and helper changes precede the successful C1 run. The later verify annotation is type-only and the final trailer commit changes no files. No proof-command correction is claimed in the report.

## Documentation and scope

Opened `docs/reference-index.md`, the skills area entry, both affected skills, the prep/shared chrome/repair instructions and the fixture-network README. The documented behavior change is the ordered sitemap selection at 1.12.0+, with the old roots contract below it and writer-only omitted-root reachability. The documented renderer fallback agrees with the implemented absent-file preview path. No `AREA.md` is changed or deleted, so the changed-area pointer listing rule has no applicable file. No lesson-list edits appear in the diff.

The parser, gate, writer verify, package renderer and frozen bundle were traced together. Freshness reuses the existing chrome hash. Generated bundle changes follow the source changes. No additional product defect is established by this review.

## Test-Change judgments

The literal trailers in the reviewed range are listed below. Judgments:

- `e610403d2` and `8ddfc5f3`: accepted against brief C1-C5 and plan D9-D10. New criterion tests add outcomes. Existing fixture emitters and replay placements gain the required selection. The old missing-root gate assertion remains covered by the new pinned-root case. Keeping `chrome.json` in package fixtures follows the new renderer input contract. The home link and manifest hash implement the omitted-root fixture's stated reachability. These changes do not delete a past-regression guarantee.
- `ee9d78af9`: accepted. The full build-record fixture supplies the schema-required fields to exercise actual version resolution, and the noindex sitemap entry supplies the required `display_title`. Neither correction changes an expected product outcome.
- `5e98a76d`: accepted against brief C1 and plan D5. Its trailer attributes the earlier re-recorded 1.12.0 hashes to the new nav behavior. This final commit changes no files. The original broad fixture trailer is supplemented by exact per-file trailers in `8ddfc5f3`, including every pre-existing changed path matched by `src/test-files.ts`.

No Nits or operator-only actions are held. Verdict: **fix**, for F1.

## Literal Test-Change trailers

### e610403d2ecffda79cdde86649ea7d7374c33368 plan: site-nav-routes test surface — nav_routes fixtures, gate/verify cases, chain e2e, frozen-pin render case

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts new — criterion 1: every dist page of both chain seed sites emits the committed chrome.json nav_routes order and labels through the audited design chain
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/{site-1,site-2}/04-content/chrome.json new — hand-written selections (site-1 omits About linked from home, site-2 covers all roots + About + Contact); site-1 home gains the awards link and the manifest body_sha256 is restamped
Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts — writeChrome emits nav_routes; new cases cover route-outside-sitemap, noindex, duplicate, missing nav_routes, subset selection, pinned-contract legs and the upgrade-intent resolution
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts — writeChrome derives nav_routes from label keys; new variants cover nav_routes refusals and the omitted-root-vs-home-link case pair
Test-Change: .claude/skills/dev-render-satellite/test/render-frozen-nav.test.ts new — criterion 4 render half: 1.11.3 emits sectionRoots+About labeled by nav_labels
Test-Change: .claude/skills/_shared/libraries/build-record.test.ts — criterion 5: nav_routes-order-only chrome.json change reports stale
Test-Change: fixture chrome emitters (fixture-ctx canChrome, expected-work, content-batch-negative, readable-outbound-links, one-client-link runner, client-voice-spine injection) gain nav_routes; chrome.json stops being deleted from package sites
```

### 8ddfc5f35a0bc2cecc7f2aa4c0bd241174f2d42d plan: site-nav-routes test surface — per-file citations

```text
Test-Change: .claude/hooks/tests/client-voice-spine.test.ts plan — injects nav_routes into placed recorded chrome.json (label-key order) so the real chrome gate accepts replayed recordings
Test-Change: .claude/skills/_shared/libraries/build-record.test.ts plan C5 — nav_routes-order-only chrome.json change reports stale
Test-Change: .claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts plan — canned chrome emits nav_routes matching its label keys
Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.ts plan — canChrome emits nav_routes matching label keys for unbuilt fixture sites
Test-Change: .claude/skills/dev-render-satellite/test/record-expectations.ts plan — chrome.json stays on package sites; the renderer now reads it
Test-Change: .claude/skills/dev-render-satellite/test/render-frozen-nav.test.ts plan C4 — new: 1.11.3 emits sectionRoots+About labeled by nav_labels
Test-Change: .claude/skills/dev-render-satellite/test/site-package-render.test.ts plan — chrome.json stays on package sites; the renderer now reads it
Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts plan C2/C4 — writeChrome emits nav_routes; new selection, refusal, pinned and upgrade-resolution cases
Test-Change: .claude/skills/write-satellite-content/test/content-batch-negative.test.ts plan — canned chrome emits nav_routes: []
Test-Change: .claude/skills/write-satellite-content/test/expected-work.test.ts plan — canned chrome emits nav_routes matching roots
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts plan — canned chrome emits nav_routes matching label keys
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts plan C2/C3 — writeChrome derives nav_routes; new nav_routes refusal variants and the omitted-root home-link pair
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/bodies/home.body.md plan — awards link for the omitted-root reachability leg
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/chrome.json plan C1 — committed nav_routes selection fixture
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/pages/home.md plan — awards link for the omitted-root reachability leg
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/weave-manifest.json plan — home body_sha256 restamped for the awards link
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/chrome.json plan C1 — committed nav_routes selection fixture
Test-Change: .claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts plan C1 — new: every dist page emits the chrome.json nav_routes selection
```

### ee9d78af938bb71b8633885beadfd2d583e70ca6 feat(site-nav-routes): nav_routes selection contract in chrome.json + version-gated checks

```text
Test-Change: .claude/skills/write-satellite-content/test/chrome-gate.test.ts — writeBuildRecord now writes a schema-valid record (parseBuildRecord validates every field), noindex sitemap page gains display_title
```

### 5e98a76df7f30d65b49f3e5d197b1367c23c6e45 chore(site-nav-routes): trailer for re-recorded 1.12.0 expectations

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.12.0.json — re-recorded by freeze-renderer.ts after the render bundle gained nav_routes support
```

## 2026-10-27 check.repair

F1 repaired. Prior reviewed head: `5e98a76df7f30d65b49f3e5d197b1367c23c6e45`. Repaired head: `3703327f979575c22eeb11865fd4dadd7e88ec2e`.

The available review file contains F1 only. `review-A.md` is absent from the authoritative leaf folder; lifecycle history records A's initial verdict as `nits`, with no additional Fix artifact present.

### Repair and commits

- `1040187ab83b9c4c94273acc4a6031fec408bd9b`: one reproduction test, `render-pinned-runtime.test.ts`. It launches the repository-installed Bun against the real `versionDirFor` boundary, independent of the parent test runner's Bun. It failed before the repair with the same `RENDERER_RUNTIME_UNTESTED` as the original C1 failure.
- `3703327f979575c22eeb11865fd4dadd7e88ec2e`: restores Bun 1.4.3 registration in `renderers/1.12.0/runtimes.json`. The existing `record-expectations.ts` verifier generated this change only after reproducing the frozen output on that runtime. Existing expectations, the frozen bundle and runtime guard are unchanged. No other renderer metadata changed.

The repair uses the existing verification/registration mechanism. No new fallback, production code path, test expectation correction or proof-command correction was needed. No documented product behavior changed during repair.

### Evidence

Each cited log was read back with `akrogon log`.

| Observation | Kept result |
| --- | --- |
| Reproduction test before repair | `check repair-b-runtime-red: 1 implementation/check-repair-b-runtime-red-1793067810479-686504.log` — 0 pass / 1 fail, renderer 1.12.0 refuses pinned Bun 1.4.3. |
| Existing frozen-output verifier on pinned Bun | `check repair-b-verify-runtime: 0 implementation/check-repair-b-verify-runtime-1793067838745-686936.log` — `./node_modules/.bin/bun .claude/skills/dev-render-satellite/test/record-expectations.ts`; every frozen-version expectation, current-source comparison and both existing scenarios pass. The verifier adds only the missing 1.12.0 runtime registration. |
| Reproduction test after repair | `check repair-b-runtime-green: 0 implementation/check-repair-b-runtime-green-1793067846457-689871.log` — 1 pass / 1 assertion. Same test and command as the red run. |
| Planned C1 proof on pinned Bun | `check repair-b-c1-pinned: 0 implementation/check-repair-b-c1-pinned-1793068002825-690338.log` — `./node_modules/.bin/bun test ./.claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts`; 1 pass / 64 assertions, 147 seconds. Every dist page on both sites carries the chosen routes and labels through `executeSteps` and the real audited frozen render. This is the unchanged planned test written before B's repair, using the same pinned executable and arguments as the review's red C1 run. |
| Required checks on committed head | `akrogon verify`: `verify cheap: 0 implementation/check-cheap-1793068048001-702821.log`; `verify leaf 3703327f979575c22eeb11865fd4dadd7e88ec2e: green`. |

C1 was rerun because its renderer runtime metadata changed. The earlier green C2-C5 proofs remain applicable: the parser, prep gate, writer verify, 1.11.3 frozen renderer, freshness hashing and their tests/helpers/fixtures/config/lockfile are unchanged by this repair. The new reproduction test is not an input to those proofs. No paid model launch or external mutation was performed. Both existing proof runners remove their temporary fixture roots on exit.

The new reproduction commit's literal trailer is:

```text
Test-Change: .claude/skills/dev-render-satellite/test/render-pinned-runtime.test.ts review-B F1: the planned executeSteps render fails on the repository-installed Bun after 1.12.0 loses its runtime registration
```

No open Fixes, handoffs or operator actions remain. B holds no reusable Nits. Repair is ready for merge.

