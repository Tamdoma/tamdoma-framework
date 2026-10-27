# Slot B review: renderer-package-cutover

Date: 2026-10-26
Phase: check.review, initial blind review
Base: `831ce1a570a56ac844e07291bb58f47f82dc0720`
Reviewed head: `e7ee2be67f98762bf20c7ddca992fbf505066788`
Verdict: **fix**

Read the brief, design, plan including implementation notes, report, reference index, affected renderer documentation, shared contract, source diff and tests. No peer review was read. No product files were edited or committed.

## Fixes

### F1: The save check never renders the package's pages

Location: `.claude/skills/_shared/scripts/check-site-design.ts:47-54`; `site-package-render.ts:86-101`.

Criterion 8 explicitly requires the save check to call the same 1.12.0 render function as the build. The CLI calls only `validateSitePackage` and `checkPackageRender`. The build has additional design failures in `chromeParts`, `logoDimensions` and actual binding expansion.

Proof: copy the committed site-1 package into the real chain seed, retain its chrome contents but remove its html/body wrapper, then run the real save CLI and `renderSitePackage`. The save exits 0 silently. The build rejects `SITE_PACKAGE_RENDER: chrome.html has no <body> element`. This is a design-only difference. The synthetic variant demonstrates the outcome criterion 8 expressly requires, rather than supplying evidence of a production incident.

Consequence: the producer can save a package as valid that the build cannot render. Sharing a subset of checks does not establish save/build parity. The plan's criterion-8 mapping narrowed the locked brief to shared rule calls and must be corrected along with the implementation and proof.

Evidence: `check review-b-save-build-parity: 0 implementation/check-review-b-save-build-parity-1793053235035-3350397.log` (read with `akrogon log`).

### F2: Criterion 2 is unproven by the fabricated audit inputs, and the committed fixture fails a real browser font load

Location: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts:142-175, 849-873`; `site-design-chain.test.ts:90-137`; committed site-package font/CSS fixtures.

The newly registered real render stage calls `writeToolEvidence`, which invents Lighthouse scores 96/98/97/96 and contrast records, then supplies those files as recorded audit output. These are generated stand-ins, not measurements or recordings of the current fixture build. The current T5 also excludes variety-review and asserts that acceptance remains null. It does not observe design-phase closure. The report's “None” under unverified criteria is therefore unsupported.

Actual source: the committed hand-written fixture packages consumed by `chain-per-site-site-design`, then the frozen 1.12.0 audited build. I ran those real stages and opened their unmodified built site-1 in Chromium. Every chain stage reported pass, while Chromium logged `Failed to decode downloaded font` and `OTS parsing error: invalid sfntVersion: 1937012066`. Both body and h1 computed to Times New Roman. Explicit loading of Inter rejected. The committed woff2 contains the text “stub woff2 bytes for fixture package”, and its stylesheet does not apply the package family.

Consequence: the green result cannot establish the Lighthouse floor or real package-font behavior. Criterion 2 requires the full unpaid real path, including the existing audit and design phase close, for both fixture sites. Use the existing real audit/capture/phase-close surfaces and valid fixture assets, preserve their results, and correct the proof mapping. No paid model run is needed or authorized. I did not infer a Lighthouse score from the browser font failure.

Evidence: `check review-b-built-fixture: 0 implementation/check-review-b-built-fixture-1793053304628-3354689.log` (read back), `implementation/review-b-built-fixture.trace.zip`, and `implementation/review-b-built-fixture.png`. Existing Lighthouse selection is traced in `audit-core.ts:1371-1374`: a supplied output file bypasses `runLighthouse`. The local Lighthouse/exiftool executables were not found, so no real Lighthouse run is claimed.

### F3: A new site can still render through a pooled version

Location: `.claude/skills/dev-render-satellite/scripts/render-sites.ts:613-630` and `resolveRendererVersion`.

Actual source: the supported `renderer_upgrade` input, which overrides the default version even without a prior build record. The pre-pass only refuses a low version when a package exists. A package-less fresh site with a low pin enters the frozen pooled path.

Proof: `buildFixtureSites(ctx, repo, ["site-1"])` generated upstream artifacts with neither build record nor dist. Calling `renderSites(network, ["site-1"], {dev_source:true, renderer_upgrade:{to_version:"1.11.3",site_ids:["site-1"]}})` succeeded and wrote `dist/index.html` using 1.11.3. Before: `{"buildRecord":false,"dist":false}`. After: `{"buildRecord":false,"dist":true}`.

Consequence: new work can bypass package rendering, contrary to criterion 6 and B-frozen's “already-built sites only” restriction. Refuse this case before rendering while preserving the existing built-site frozen rebuild path.

Evidence: `check review-b-new-pooled: 0 implementation/check-review-b-new-pooled-1793053276237-3352968.log` (read back).

### F4: A built contact form can retain an action

Location: `.claude/skills/_shared/libraries/site-design.ts:481-495` (`checkContactForm`) and `site-package-render.ts:338-383`.

Criterion 4 and B-contact require a form with no action. The validator checks field names and form count but never action, and the renderer preserves the attribute.

Proof: add `action="/submit"` to the committed fixture's existing contact form. The real save CLI exits 0. The real package renderer emits `<form action="/submit"><input name="name"><input name="email"><textarea name="message"></textarea></form>`. This variant directly tests criterion 4's named outcome.

Consequence: a successful package build can ship a submission target despite the actionless-form contract. Enforce that contract at the shared boundary and prove the built result. This does not request connecting any endpoint.

Evidence: the F1 parity log also records this save and emitted form.

### F5: The pooled-test deletion batch removes checks for behavior still in use

Location: commit `fc5cb681d`, particularly deleted `test/site-dist-frontmatter.test.ts`, `test/photo-gate.test.ts` and `test/variant-assignment.test.ts`.

Actual sources still present: current package builds call `loadSiteInputs/collectSources/parseFrontmatter`; an operator's `photo-gate --reply keep` still reaches `PHOTO_BODY_CHANGED`; built pooled sites still pass through the host's `ensureNetworkAssignments`.

The batch cites B-package as though these behaviors were removed. They were not. Examples deleted include malformed/typed frontmatter refusals and quoted scalar decoding, the photo-gate keep refusal preserving all photos.json bytes after a body edit, and protected assignment-holder conflict behavior. The remaining renderer tests contain no matches for `PHOTO_BODY_CHANGED`, `PHOTO_PLACEMENT_STALE`, `CONTENT_FRONTMATTER` or `VARIANT_PROFILE_SPREAD_EXHAUSTED`. The cited favicon/operator-photo e2e suites do not establish duplicates for these cases.

Consequence: retained package and frozen-rebuild behavior loses its existing regression checks without a brief outcome or real source contradicting those expectations. This violates the review's test-change rule and the plan's implementation note that pooled unit tests for surviving modules stay. Restore/adapt still-applicable cases at the actual boundary. Keep deletions whose expected pooled rendering or no-form behavior truly became obsolete. Do not add unrelated coverage.

Evidence: `check review-b-deleted-coverage: 0 implementation/check-review-b-deleted-coverage-1793053164212-3345235.log` (read back), plus `check review-b-coverage-trace: 0 implementation/check-review-b-coverage-trace-1793053171127-3345909.log`.

### F6: The injected quick reference directs agents to deleted regeneration scripts

Location: `.claude/skills/dev-render-satellite/kit/quickref.md:11`, selected by `SKILL.md:44-45`.

Actual source: a normal dev-render-satellite invocation injects this kit. Its Profiles bullet still tells the agent to regenerate fonts and header measurements with `scripts/write-fonts.ts` and `scripts/measure-header-offsets.ts` after chrome changes. Both scripts and the live profile/header data were deleted. The appended package bullet leaves these instructions active.

Consequence today: following the renderer's supplied instructions reaches missing programs and asks for pooled regeneration that B-package retired. Correct the current renderer docs and bound any kept legacy description to frozen rebuilds. The same skill's Output/Validation/Homepage Design sections still present pooled artifacts and one-preload behavior as current.

Evidence: `check review-b-doc-paths: 0 implementation/check-review-b-doc-paths-1793053372916-3358304.log` (read back): both regeneration paths and the root profiles/header measurements are MISSING. This is a live dead-pointer trace, not a wording preference. Hits the plan's quickref docs checklist and the retired current-path contract.

## Verification and evidence limits

- Current head: package rendering, frozen bundle contents/render and save-check tests passed, 11 tests. `check review-b-current-package: 0 implementation/check-review-b-current-package-1793053184839-3346859.log`.
- Current head: native menu behavior at phone width and JS-off toggle passed, 2 tests. `check review-b-current-menu: 0 implementation/check-review-b-current-menu-1793053184752-3346860.log`.
- Both logs were read back. These passing tests do not catch F1-F4.
- Read the kept cheap-check log `implementation/check-cheap-1793052962728-3325205.log`, produced by `akrogon verify` at `ed0f7a1041ec7c17b40690d2f14a103e6c188599`. It is green. `git diff --name-only ed0f7a1041ec7c17b40690d2f14a103e6c188599 HEAD` is empty: the two later commits add trailers only. No full check suite was rerun.
- Read the kept all-version expectations log `implementation/check-expectations-verify2-1793047084441-491668.log`: every frozen version including 1.12.0 and source reproduction passed at that run. It predates later fixture/source edits and is not treated as current proof for changed inputs.
- Planned commands remain present except explicitly retired pooled/color coverage. T1/T3/T4/T8 were refreshed above. Existing green T5 evidence still has F2's measurement/closure gap. The report does not provide a proof-command equivalence record that authorizes narrowing C2 or C8.
- Initial probe invocation through run-check stdin failed to launch Bun; rerunning with `bun -e` produced the kept successful parity probe above. That launch failure is not a product test result. The empty stdin-based AREA listings were replaced by the actual listing below.
- No failed configured check was found. No known-red exemption or inconsistent retry is claimed.
- Dependency-using proofs followed the printed setup under the install flock: `check review-b-setup: 0 implementation/check-review-b-setup-1793053170954-3345849.log`.
- All probe fixture roots were deleted in finally blocks. The browser/server closed. Only the screenshot and Playwright trace are retained as review evidence.

## Documentation and AREA inspection

Changed behavior docs were opened, including dev-render-satellite SKILL.md/quickref, the shared package rules and fixture spine docs. The one changed AREA.md's explicit repository paths were enumerated in a single command from the repository root. They exist. The contextual `dev-render-satellite/scripts/site-package-render.ts` and shared `scripts/check-site-design.ts` references also exist. Evidence: `check review-b-area-listing: 0 implementation/check-review-b-area-listing-1793053235197-3350524.log` (read back) and the F6 listing. No AREA dead-pointer finding. No learnings/LESSONS.md removal occurs in this diff.

## Test-Change trailer judgments

The path rule was read from installed akrogon's `src/test-files.ts`: test/fixture directory segments and test/spec filename patterns qualify.

- The new package expectation/repair fixtures need no old-expectation source. D12/D13 explain their addition, but F2 rejects using stub font bytes as real browser proof.
- B-spine/criterion-10 stage table additions and B-package removal of seed chrome files follow the brief. New-test harness corrections in 396f618c9/2a841847c and field-location/null corrections in 04d74ee90/72c667f27 match the actual APIs/data. The latter null assertion is valid for the render-only stage but cannot replace design closure (F2).
- Semantic carrier additions and the distinct site-2 mark follow the cited carrier contract and actual shared-mark halt. The logo change's justification is fixture distinction, not a demonstrated logo uniqueness gate.
- Pooled target filters in 70335df66/ed0f7a104 correctly select frozen versions carrying modules.json. This preserves frozen-only tests. Re-recording network-plan expectations is justified by its removed chrome-plan outputs and current producer result.
- B-package/B-contact justify deleting obsolete pooled DOM/layout/no-form assertions and the obsolete 1.7.99 source-freeze case. They do not justify the retained-behavior deletions in F5. The 1.12.0 package behavior still needs the named criteria proven.
- F1/F2 identify weakened criterion proofs, independently of trailer presence. F3 identifies a real path that the fixture's replacement synthetic build pins do not cover.

Complete trailer inventory in base..HEAD follows, grouped by commit. Evidence: `check review-b-trailers: 0 implementation/check-review-b-trailers-1793053397445-3358849.log` (read back).

```text
af364720253f2e4816f4b20f20dbbdf20fede094

55008ae9ff6a20bd081a1ed0165c829932212acc
Test-Change: .claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts criterion 10 (brief.md) — expected step table gains chain-per-site-site-render; red at base since the step is unregistered
Test-Change: .claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts criterion 10 (brief.md) — design lane gains chain-per-site-site-render; red at base since the step is unregistered
Test-Change: .claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts criteria 2 + 10 (brief.md) — new case asserts the render stage produces audited package dists; red at base since the stage does not exist

396f618c9b42ac0f70b030ad1bacda6a8779b153
Test-Change: .claude/skills/dev-render-satellite/test/site-package-render.test.ts plan.md Implementation notes (2026-10-26) — proof surface corrected from renderSiteDist to renderSites dev_source; added cases unchanged in intent

3fc97ff44e12a80d38cf1fb8482f7bb5ed6506e0

2a841847c2d6b5298c761f097297d582a37044e8
Test-Change: .claude/skills/dev-render-satellite/test/site-package-render.test.ts author bug fixes — REPO depth, chain ctx shape, escaped-title expectation (real render output shows &amp;); no criterion intent changed
Test-Change: .claude/skills/dev-render-satellite/test/package-menu.test.ts author bug fixes — serveStatic(await, null), launchTestBrowser(chromium) per phone-chrome.test.ts usage; no criterion intent changed

630b5e6efdc5c784aee1d098697db06dea253482

fc5cb681d30f14d1e3f815544169168340b86adb
Test-Change: .claude/skills/arch-plan-satellite-network/test/chrome-plan.test.ts deleted; its target chrome-plan.ts is retired by the 1.12.0 site-design package (B-package)
Test-Change: .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts drops the chrome-plan.json expectation and deliverables 16->14; chrome allocation moved into the design package (B-package)
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json re-recorded; chrome-plan.json left the file set and link-plan anchor hashes shifted (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/chrome-copy-e2e-run.ts deleted; chrome copy path retired by the package renderer (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts deleted; chrome copy path retired by the package renderer (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/contact-page-e2e.fixtures.ts deleted; pooled contact renderer retired, package contact form is covered by site-package-render.test.ts (B-contact)
Test-Change: .claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts deleted; pooled contact renderer retired, package contact form is covered by site-package-render.test.ts (B-contact)
Test-Change: .claude/skills/dev-render-satellite/test/design-profiles-evidence.ts deleted; profile/font pool retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/design-profiles.test.ts deleted; profile/font pool retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/design-render-e2e.test.ts deleted; pooled homepage-design render retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/design-render.test.ts deleted; pooled homepage-design render retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/hero-photo.test.ts deleted; pooled hero emission retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/package-pool-size.test.ts deleted; pool size bound dies with the pool (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/page-structure-render.test.ts deleted; pooled page renderer retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/phone-chrome.test.ts deleted; phone chrome emission retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/photo-emission.test.ts deleted; pooled photo emission retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts deleted; covered pooled gate assertions retired; e2e coverage stays in favicon/operator-photos e2e (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/profile-assignment.test.ts deleted; assignment draws now come from the package (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/profile-repair.test.ts deleted; profile repair path retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/render-page.test.ts deleted; pooled page renderers retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/renderer-release-1-11-2.test.ts deleted; release-specific pooled assertions retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/rubric-scrim-agreement.test.ts deleted; scrim agreement was pooled-renderer bound (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/scheme-foreground.test.ts deleted; scheme foreground assertions were pooled-renderer bound (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts deleted; pooled site-dist link tests retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts deleted; pooled site-dist frontmatter tests retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/site-dist-photos.test.ts deleted; pooled site-dist photo tests retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts deleted; pooled nav e2e retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts deleted; pooled nav e2e retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/variant-assignment.test.ts deleted; pooled assignment module path retired; ensureNetworkAssignments keeps frozen-bundle callers (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/variant-geometry.test.ts deleted; pooled geometry asserts retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/viewport-fit.test.ts deleted; pooled viewport-fit asserts retired (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts re-derives CURRENT_RENDERER from the newest frozen bundle; skill-root modules.json is gone and seeded sites pin to it (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts re-derives the upgrade target from the newest frozen bundle; skill-root modules.json is gone (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts pins seeded sites to the newest frozen bundle via build records and rides unbuilt/dev-source legs on upgrade intents; package-less seeds must never resolve 1.12.0 (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/record-expectations.ts drops verifySourceDrift and repoints old-pin/removed-module mutations to the surviving frozen table; there is no live pooled source to drift against (B-package)
Test-Change: package.json drops deleted files from skills:typecheck and removes test:renderer-colour with its check-colour-allowlist target (B-package)

cfb7dd1c91fdbb3fe25456cbd3911a6c7947b615

cdee0d638e346b551bd7e02f08ce2cae1962a91f

04d74ee902fbf08bf5c9bd45c49c11c037364d66
Test-Change: .claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts author bug — acceptance is null on a fresh package (fixture + parseSitePackage contract), not {written_at}; asserted .toBeNull() instead

e6d424b54c060d823ee47e6c8f02c7cabc764727
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/chrome.html contract requirement (units/site-design.md:34 semantic-carrier rule) — fixture added bg-surface-base+text-role-body on body so the audited contrast gate can pass
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/chrome.html contract requirement (units/site-design.md:34 semantic-carrier rule) — same fixture carrier fix

32188c3bc83f8806336de5cbd4742983f9c357d4
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/mark.svg real halt output (FAVICON_MARK_SHARED site-2:site-1:pkg-216b51389210d0ef) — distinct mark geometry per site as the contract intends
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/logo.svg real halt output (same collision class for the logo box) — distinct logo geometry per site

72c667f27eea2a05de305558447abbf61292e2d3
Test-Change: .claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts author bug — audit_status is not a build-record field; assert overall_status on deploy-readiness.json where runPerSite writes it

69e4493d31913da3de919efb6d41497685c6fb17
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts spine step-table + executor changes for plan D13 stage registration and package-era variety-review
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/phases/chain-negative.ts skip-reason removal — dists render through chain-per-site-site-render (criterion 7/brief-5)
Test-Change: homepage-chain seed chrome-plan.json/chrome.json deletions — criterion 7: package renderer reads neither file (brief-5)

b04b4cc9f1bcd7cb6adbf29cd95bb988def6900a

70335df66233ee31eae5065e6813e5cbb672cb64
Test-Change: .claude/skills/dev-render-satellite/test/freeze-renderer.test.ts deleted; its only case freezes 1.7.99 which requires a skill-root modules.json that no longer exists — sub-1.12.0 freeze mechanics are dead source (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/persona-bounds.test.ts retargets to the newest pooled bundle (modules.json marker); RENDERER_VERSION is 1.12.0 which renders no pooled-era fixture (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts CURRENT_RENDERER filters renderers/ dirs on modules.json presence; the 1.12.0 package bundle must never be the pooled "current" (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/favicon-e2e.test.ts upgrade target filters on modules.json presence for the same reason (B-package)
Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts frozenCurrentVersion filters on modules.json presence; the fixture assignment file must name a pooled renderer (B-package)
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts writes each published binding once inside <main>; render rules count {{{body}}} exactly once and require <main> per template (B-package)

ed0f7a1041ec7c17b40690d2f14a103e6c188599
Test-Change: .claude/skills/arch-plan-satellite-network/test/fixtures/plumbing-plan-baseline.json re-recorded against the merged tree per its documented capture procedure (stage snapshot, seed eligibility, runPlan, sha256 each artifact) — both sides' hashes were individually stale (B-package)
Test-Change: .claude/skills/test-audit-satellite-network/test/verify-rendered-review.test.ts enumerates module ids only from renderers/ dirs carrying modules.json; the 1.12.0 package bundle has no module table (B-package)

1c6ed17c47371292785cca387e519192192538ef
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/README.md stage table updated for the new chain-per-site-site-render step (B-spine)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/03-ia/chrome-plan.json deleted; criterion 7 — no chrome-plan.json may exist in the site (pooled input retired)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/chrome.json deleted; criterion 7 — no chrome.json may exist in the site (pooled input retired)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/03-ia/chrome-plan.json deleted; criterion 7 — same (pooled input retired)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2/04-content/chrome.json deleted; criterion 7 — same (pooled input retired)

e7ee2be67f98762bf20c7ddca992fbf505066788
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.12.0.json new package-mode expectation set recorded for the frozen 1.12.0 bundle (D12)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/HAND-WRITTEN.md committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/chrome.html committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/fonts/OFL.txt committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/fonts/roboto-latin-400-normal.woff2 committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/logo.svg committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/manifest.json committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/mark.svg committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/site.css committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/about.html committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/comparison.html committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/contact.html committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/home.html committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/provider_review.html committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/thank_you.html committed hand-written repair package for the variety-review accept leg (D13)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/topn_list.html committed hand-written repair package for the variety-review accept leg (D13)
```

## Nits and operator actions

No deferred Nits. No operator-only action was identified. No paid model launch or external live mutation was performed.

## Requested transition

`akrogon phase renderer-package-cutover check.repair --slot B --verdict fix`

## 2026-10-26 check.repair (slot B)

Start head: `e7ee2be67f98762bf20c7ddca992fbf505066788`.
Repaired head: `83fe84084cb0b482a228dda102d855227ee0025a`.
Read both initial reviews. In this entry, `A-F1` names review-A's carrier finding; `F1`–`F6` retain this review's original codes. This is the first repair round.

### Repairs completed

- **F3 product repair:** `6eacc5677ac8bfb8826da97f9441eec0e90adbd3` commits the single reproduction test, shown red before product changes. `84f700b84d9e11372a9e0e7175bbd04e27952fa3` rejects a pooled upgrade pin when no build record exists in `resolveRendererVersion`. Both build and photo-gate callers use this boundary. Existing built-site pins remain valid. Added one dated implementation note to the plan for the missing recordless case required by C6/B-frozen. Targeted reproduction passes. Existing planned T2 still has three conflicting expectations, handed to A below.
- **F4:** `295831cad178874d2695c9da0c5c4fe546c4a66a` commits the single reproduction test showing the real save CLI accepts a contact form with an action. `427f637b5ab8ebc1c5f083a982dd0885e6cfb8a8` rejects any action attribute through the shared contact-form rule, publishes that same rule in both producer instruction blocks, and re-freezes this leaf's unreleased 1.12.0 bundle. The action check covers an empty action too because it checks attribute presence. Source and frozen builds both import the shared validator. No endpoint was connected. Original planned contact/render and freeze proofs pass.
- **F6:** `83fe84084cb0b482a228dda102d855227ee0025a` removes the deleted regeneration-script instructions and updates the injected quickref plus renderer SKILL.md to describe package inputs, per-face preloads, package favicon records and frozen pooled rebuilds. Before evidence contains the write-fonts/measure-header-offsets instructions; after evidence describes their retirement and the existing package check command. No documentation wording test was added.

Each finding has separate commits. The F3 and F4 reproduction commits carry Test-Change trailers naming the realistic source. No other tests were authored or changed by B. The original 1.12.0 expectations were preserved. The re-freeze also incorporates the already-present source rule-facts and body-heading helper code from the reviewed tree; no unrelated source was edited.

### Repair evidence

All paths below are relative to this leaf and every cited log was read back with `akrogon log`.

| Item | Kept check line | Result |
|---|---|---|
| F3 before | `check repair-b-f3-red: 1 implementation/check-repair-b-f3-red-1793053621206-3376155.log` | Expected refusal, promise resolved. |
| F3 after | `check repair-b-f3-green: 0 implementation/check-repair-b-f3-green-1793053632977-3376790.log` | 1 pass, no dist written. |
| F4 before | `check repair-b-f4-red: 1 implementation/check-repair-b-f4-red-1793053646397-3377851.log` | Save CLI returned 0 rather than 1. |
| F4 after | `check repair-b-f4-green: 0 implementation/check-repair-b-f4-green-1793053663412-3380727.log` | 4 pass, including action rejection. |
| Rule agreement | `check repair-b-rule-agreement: 0 implementation/check-repair-b-rule-agreement-1793053663606-3380900.log` | Both published rule blocks agree with shared source. |
| Re-freeze | `check repair-b-refreeze: 0 implementation/check-repair-b-refreeze-1793053690974-3383210.log` | 1.12.0 built through freeze-renderer.ts, 5 closure files. |
| F6 before | `check repair-b-f6-before: 0 implementation/check-repair-b-f6-before-1793053726482-3385975.log` | Retired regeneration instructions still present. |
| F6 after | `check repair-b-f6-after: 0 implementation/check-repair-b-f6-after-1793053794066-3388105.log` | Current package/frozen behavior documented; diff whitespace check clean. |

### Planned proof reruns

Reran the planned commands whose shared contract/render inputs changed, including unknown dependencies. Their test files, aside from F4's single added reproduction, were not changed by B.

| Proof | Kept check line | Result |
|---|---|---|
| T1 | `check site-package-render: 0 implementation/check-site-package-render-1793053705426-3384446.log` | 6 pass. |
| T2 | `check run-render-sites: 1 implementation/check-run-render-sites-1793053669019-3377683.log` | 15 pass, 3 fail on obsolete fresh-pooled expectations. |
| T3 | `check package-menu: 0 implementation/check-package-menu-1793053826485-3409910.log` | 2 pass. |
| T4 | `check check-site-design: 0 implementation/check-check-site-design-1793053705057-3384448.log` | 4 pass; C8's remaining gap is not claimed fixed. |
| T5 | `check chain-render: 0 implementation/check-chain-render-1793053795433-3388368.log` | 4 pass; F2's synthetic-audit/closure limitation remains. |
| T6 | `check spine: 0 implementation/check-spine-1793053826123-3409908.log` | 9 pass. |
| T7 | `check verify-review: 0 implementation/check-verify-review-1793053794558-3388367.log` | 34 pass. |
| T8 | `check package-freeze: 0 implementation/check-package-freeze-1793053705083-3384447.log` | 2 pass. |
| Expectations | `check expectations: 1 implementation/check-expectations-1793053812857-3388369.log` | All pooled versions pass. 1.12.0 fixture snapshot and source comparison fail against a stale snapshot. |
| Configured checks | `verify cheap: 0 implementation/check-cheap-1793053843655-3409909.log` | `akrogon verify` green at 83fe84084cb0b482a228dda102d855227ee0025a. |

The T2 failures are `--dev-source renders dist without record, ledger or audit writes`, `stale unbuilt assignment recovers through gate and build`, and the unbuilt leg of `missing target module`. Their helper deliberately deletes a build record or starts recordless and selects pooled 1.11.3, so the new refusal correctly breaks those old expectations. The already-built frozen render, deterministic rebuild, audited render, upgrade and pinned-version cases pass. No known-red exemption is claimed.

The 1.12.0 snapshot mismatch predates B's repairs. I rendered the same current site-1 fixture through the exact bundle from the reviewed head and the repaired bundle in temporary directories. Both produced dist hash `9fe48e54ce4433e3e954503f108c8068fc427d3a1efe40d43a5748a52a3c6683`; the committed expectation is `4a1b4af1b919f6bd4e465ae9ac357e30a179729f0f8897b89b20a49728c4315e`. Evidence: `check repair-b-expectation-baseline: 0 implementation/check-repair-b-expectation-baseline-1793053881559-3416680.log` (read back). This has a plausible cause in the leaf's changed fixture inputs, so the unrelated-red retry/known-red rule does not apply. B did not re-record or hand-edit any expectation.

The setup and all local probes completed. Temporary freeze backups and comparison roots were removed on success/failure. Worktree is clean, no merge checks ran, no paid model or live external mutation ran, and no operator-only action is open. No deferred Nit requires a lesson entry.

### Handed to A

- **F1:** needed C8 proof correction. The plan substitutes a shared rule call for the locked requirement to render through the same 1.12.0 function. Correct that mapping and the existing T4 fixtures/cases, which currently contain only sitemap plus package, then implement and prove actual save/build parity. B leaves the plan's proof text unchanged.
- **A-F1:** same C8 root as F1. The existing save CLI/T4 does not render final markup, so enforcing the audit's actual semantic-carrier boundary requires the same render/proof correction. Include the carrier-less package case through the existing renderer and static carrier checker, rather than another partial carrier heuristic.
- **F2:** needed C2 proof correction and corrections to existing fixture expectations. Existing `runPerSite/runLighthouse`, `captureSite`, and phase-close tooling must observe both real fixture builds, first-screen preloads and design closure. Replace the stub font assets/CSS and fabricated audit inputs as required by those proofs. T5's current green run does not establish C2. Also resolve/re-record the inherited 1.12.0 snapshot against the valid final fixture inputs with before/after provenance. Existing machinery is present; no new runner or paid launch is requested.
- **F3 remaining test work:** correction of existing T2 expectations/helper setup, which B cannot perform. Preserve the passing built-pooled cases, use a real package for fresh-site source rendering or explicitly expect the named new-site refusal, and rerun the exact planned T2 command. Product fix and its red/green reproduction are committed.
- **F5:** correction/restoration of the existing regression-test batch. Preserve still-valid frontmatter, photo keep/stale, and protected pooled-holder cases, adapt fixtures to the correct package versus already-built boundary, and retain only deletions justified by obsolete behavior. B's repair scope permits only the reproduction test for each proven product bug, not rewriting this expectation batch.

F4 and F6 are repaired. F3's product fix is implemented, with its conflicting planned-test expectations still open above. C2 and C8 remain unproven. These open handoffs require `check.fix`, not merge.

Requested transition: `akrogon phase renderer-package-cutover check.fix --slot B`.

## 2026-10-27 check.review re-check after check.fix round 1

Verdict: **fix**.
Current base: `f7ff97cb6240716e63bf967c9acd2317ec7ad535`.
Reviewed head: `f5c8ca6894448a5cc4cc7adee98ace3c6836c80d`.
Previous initial review: base `831ce1a570a56ac844e07291bb58f47f82dc0720`, head `e7ee2be67f98762bf20c7ddca992fbf505066788`.
Previous B repair head: `83fe84084cb0b482a228dda102d855227ee0025a`.
A's report hands off `df543e0f3906a5fd7f4364a8fbb2f43a17ff798a`; the two later commits add trailers only, with no tree difference.

### Scope and refresh check

Computed both range-diffs myself:

```text
git range-diff 831ce1a57..e7ee2be67 f7ff97cb6..df543e0f3
git range-diff 831ce1a57..83fe84084 f7ff97cb6..HEAD
```

All 19 original commits and all five B repair commits map unchanged. No conflict resolutions were introduced. Reviewed A's five added repair commits plus its two empty trailer commits, using `e33f11eef94d75b2c44510c09bcecf9f7a70f962..HEAD` for the repair tree diff. Main's lens-connector/handoff changes were excluded.

Evidence: `check recheck-b-history: 0 implementation/check-recheck-b-history-1793055819791-3651574.log` and `check recheck-b-product-diff: 0 implementation/check-recheck-b-product-diff-1793055828908-3652428.log` (range-diff read back). Read the refreshed brief, design, plan, implementation report, references and affected package-rule documents. No product file was changed or committed in this review.

### F1 / A-F1 remain open: empty save-time bodies miss design failures in real pages

The original body-less-chrome and carrier-less-chrome cases now fail the save check correctly. The new pass shares `renderPackagePage` with the build and invokes the audit's static carrier checker. However, `checkPackagePagesRender` sets every sitemap source's `bodyMarkdown` to `""` at `site-package-render.ts:811` and omits the client link at line 791. It checks a different rendered page from the actual build.

Criterion 8 requires a saved package to survive the build for design reasons. I exercised that exact outcome using the real chain seed and its existing about-page content. The only package change was:

```html
<main>{{page.title}}<section class="text-red-500">{{{body}}}</section>{{site.name}}</main>
```

The real save CLI exits 0 silently. The actual audited build then fails `NETWORK_BUILD_FAILED` on the about route `awards-and-recognition`, with the audit's own static carrier findings: `explicit text color utilities must use the closed text-role vocabulary`. The actual content includes the heading “Why this site exists”; the save-time empty section has no text to check. The static audit runs before it reads any recorded contrast data, so this refusal is a real check result independent of F2's synthetic measurements.

Source/criterion: this is the model-authored template wrapping the existing site's real content, and directly reproduces criterion 8's named save-pass/build-fail outcome. The class is a design error accepted at the boundary the repair claims to enforce. No production incident is needed for this expressly required scenario.

Consequence: the repair still approves designs that the built pages reject. Use the actual page/render inputs at the save boundary and prove their parity, rather than relying on empty binding expansions. The added tests catch the original two examples but not this remaining failure of the same contract.

Evidence: `check recheck-b-body-parity: 0 implementation/check-recheck-b-body-parity-1793056018311-3668665.log`, read back. Exit 0 means the diagnostic successfully observed both the save acceptance and the audited refusal. The first diagnostic also observed this mismatch but then attempted to read a readiness file the refused audit had not written; its `ENOENT` is diagnostic plumbing, not an additional product defect. The corrected diagnostic above completed and removed its root.

The plan's appended C8 correction retains the T4 command and adds the render pass, so no planned cases were filtered. Its coverage remains insufficient for the locked C8 outcome demonstrated here. This continues F1/A-F1, not a new unrelated finding.

### F2 remains open: real fonts were supplied, but the real audit/closure proof is still absent

The replacement woff2 files are genuine, their manifest hashes are updated, and 1.12.0 expectations now reproduce. That part of F2 is fixed.

The repair did not change `run-fixture-network.ts`, `site-design-chain.test.ts` or the package stylesheet. The chain still writes fixed Lighthouse scores `96/98/97/96` and synthetic contrast measurements in `writeToolEvidence`, then supplies them via `audit_evidence_dir` at lines 855–867. T5 still excludes variety-review and asserts null acceptance. A's cited chain-negative log proves the planted-pair negative review, not a real Lighthouse run or design phase close. No new kept evidence establishes the two real fixture audits and their subsequent phase closure.

I also opened the repaired, unmodified fixture build in Chromium with a trace. All chain stages reported pass. `document.fonts.load("16px Inter")` now returns one loaded face, confirming the binary repair. Both the body's and h1's computed font family remain Times New Roman. The unchanged package CSS only sets color and never applies the declared font. Thus replacing the bytes did not complete the originally reported browser-font behavior.

Source/criterion: the committed site-1 fixture consumed by the real render stage, and criterion 2's full unpaid real path. Consequence: its green chain result still cannot establish the Lighthouse floor, actual design typography or design closure. Run and preserve the existing real audit/capture/phase-close paths for both final fixture sites. No paid model launch or new proof machinery is requested. No Lighthouse score is inferred from the font measurement.

Evidence: `check recheck-b-font: 0 implementation/check-recheck-b-font-1793056018790-3668664.log`, read back; retained `implementation/recheck-b-font.trace.zip` and `implementation/recheck-b-font.png`. `check recheck-b-final-scope: 0 implementation/check-recheck-b-final-scope-1793056117482-3672528.log` records the active evidence injection, and `check recheck-b-test-summary: 0 implementation/check-recheck-b-test-summary-1793056161810-3674312.log` confirms the chain runner, T5 and package CSS have no repair diff. F2 is the same outstanding finding, not a new blocker.

### Findings resolved

- **F3:** pooled new-site refusal remains intact. A corrected the stale-recovery/dev-source fixture setup to retain real built-site pins and removed only obsolete recordless-pooled module-drop expectations. The recorded T2 run passes all 18 cases, and the new pooled-refusal reproduction also passes in A's kept renderer run.
- **F4:** the shared contact action refusal and its reproduction remain unchanged through the refresh and repair. A's kept save-check run passes the actionless-form case and action rejection.
- **F5:** eight still-applicable regression files are restored. Compared their adaptations with the original deletion parent. They retain frontmatter failures, body-byte/metadata behavior, photo keep/stale checks, client-link behavior, pooled assignment/protected-holder checks and profile repair. Changes to removed pooled output/bootstrap assertions are supported by B-package. Ran all eight restored files explicitly on the current head: **111 pass, 0 fail**. This supplies current evidence beyond the report's cited general renderer log, which itself contains 80 tests rather than the restored files.
- **F6:** B's corrected injected docs map unchanged through the rebase. No repair changed those docs or revived their deleted-script instructions.

### Verification and evidence

All cited logs were read using `akrogon log`.

- `check recheck-b-restored-tests: 0 implementation/check-recheck-b-restored-tests-1793056001499-3666834.log`: current head, 111 tests across all eight restored files, 7.17 seconds.
- A's `implementation/check-repair-f1-save-render-1793054688589-3482911.log`: 19 tests pass, including the new body-less/carrier-less cases and existing package-render cases. F1 above shows its coverage limit.
- A's `implementation/check-repair-f2-expectations-1793054766951-3505624.log`: all versions, including 1.12.0 and source reproduction, pass with real font bytes.
- A's `implementation/check-repair-f2-chain-stages-1793054770437-3510312.log`: 4 tests pass. The code and log do not establish F2's real audit/phase-close outcome.
- A's `implementation/check-repair-f2-chain-negative-1793054691839-3483518.log`: planted-pair negative review passes.
- A's `implementation/check-repair-dev-render-1793055152641-3550468.log`: 80 tests pass, including T2 and the pooled-refusal reproduction. Restored tests are separately proven by the 111-test run above.
- Configured checks: `akrogon verify` reused green receipt `c67eee22-397d-41a9-8adf-975142032a6a`, tree `6ddac5780f3735c9fec7548ad0973a15fa2fce43`. Read the kept cheap log `implementation/check-cheap-1793055769089-3640027.log`. The two post-report commits are empty, so the tree is current. No merge suite was run.
- Dependency proofs followed `check recheck-b-setup: 0 implementation/check-recheck-b-setup-1793055879656-3657650.log`.
- The new package-rule documentation was read and matches the published rule additions, but its render/carrier promise still has F1's functional gap. No AREA.md changes occur in this repair, and no lesson removal occurs.
- No unrelated-red retry or known-red exemption is claimed. Both open findings are directly traced to the leaf's repair/proof behavior. No paid call, external live mutation or operator-only action occurred. Temporary roots were removed and the browser/server closed. Only the named browser artifacts remain as evidence.

### Repair Test-Change judgments and inventory

Read the installed `src/test-files.ts` path rule again. The initial and B-repair trailers map unchanged through range-diff and remain inventoried earlier in this review. New repair trailers follow below.

- 8027c954b's added save cases and schema-minimal sitemap/chrome fixture changes follow F1/A-F1. They retain earlier tests and add cases, but the resulting proof is still incomplete as shown above.
- 5c81e617d's font binaries, manifest hashes and new expectation hashes follow the real decode failure from F2. The kept all-version reproduction supports those output changes. This corrects binary validity and stale snapshots, not the missing real audit or typography application.
- 0d406c545's old-test corrections follow criterion 6 and the demonstrated pooled-pin bypass. Built pooled coverage stays active.
- 7e34eae02's restoration and package/frozen adaptations follow F5. df543e0f3's root-cache reset makes those restored tests independent of previously cached fixture roots without changing product behavior. The current 111-test result confirms their execution.
- 57e269887/f5c8ca689 add citations only, covering the manifest hash changes associated with the real font replacements.

```text
8027c954b46101796636f967951fcb9b74c0f4eb
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts review-B F1 + review-A F1 — new cases prove the shared save/build boundary: carrier-less package and body-less chrome both exit 1 through the real render pass
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts review-B F1 — the real render pass needs a schema-minimal sitemap (site_type + page fields) and a <body>-carrying chrome with semantic carriers on it (review-A F1)

5c81e617d69d84e4994e81b0df92178f3a725e16
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/fonts/inter-latin-400-normal.woff2 review-B F2 — real woff2 replaces the stub; sha256 updated in manifest.json
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/fonts/roboto-latin-400-normal.woff2 review-B F2 — real woff2 replaces the stub; sha256 updated in manifest.json
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/fonts/roboto-latin-400-normal.woff2 review-B F2 — real woff2 replaces the stub; sha256 updated in manifest.json
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.12.0.json review-B F2 — re-recorded against real-font dists (the one writer is freeze's --record leg)

0d406c54596c4dc53b84e0e286018edc3ed34393
Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts review-B F3 — dev_source/stale-recover/module-drop legs deleted their pin record, a state B's recordless pooled refusal now refuses; corrected to keep the built pin and resolve through the pooled upgrade intent
Test-Change: .claude/skills/dev-render-satellite/test/run-render-sites.test.ts review-B F3 — dev-source asserts the seeded build record persists unchanged (resolveRendererVersion reads it); module-drop runs the built leg, the unbuilt legs modeled a dead contract

7e34eae02f55d2c8514887875e707285d2c8e60f
Test-Change: .claude/skills/dev-render-satellite/test/variant-assignment.test.ts restored from fc5cb681d^; pooled-only assertions dropped (render-case map, skill-root VARIANT_MODULES table), the rest pinned to the newest frozen pooled bundle 1.11.3 (review-B F5, B-package scope)
Test-Change: .claude/skills/dev-render-satellite/test/site-dist-frontmatter.test.ts restored from fc5cb681d^; renderSiteDist calls pass rendererVersion 1.12.0 and sites carry the committed site-1 package; lede/bundle-parity assertions replaced with package-lane collectSources + head assertions (review-B F5, B-package scope)
Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts restored from fc5cb681d^; seeded fixture sites pin to frozen 1.11.3 via schema-valid build records, releasable-seed legs ride renderer_upgrade, F4 synthesizes a site-design package for site-1 (review-B F5, B-package scope)
Test-Change: .claude/skills/dev-render-satellite/test/site-dist-photos.test.ts restored from fc5cb681d^; emission + halt coverage adapted to the package lane via the committed site-1 package, bootstrap-stamp and variant-assignment-reuse blocks dropped as pooled-only, prepare-mode pinned to frozen 1.11.3 (review-B F5, B-package scope)
Test-Change: .claude/skills/dev-render-satellite/test/site-dist-client-link.test.ts restored from fc5cb681d^; footer client_link assertions kept against a package chrome carrying the {{{client_link}}} binding, chrome-plan.json halt block dropped (review-B F5, B-package scope)
Test-Change: .claude/skills/dev-render-satellite/test/profile-assignment.test.ts restored from fc5cb681d^; pool lane pinned to the newest frozen bundle with profiles.json (1.11.3) since the source modules.json is gone (review-B F5, B-package scope)
Test-Change: .claude/skills/dev-render-satellite/test/profile-repair.test.ts restored from fc5cb681d^; build-record fixture gains the design input_hash, resolveVariantAssignment passes rendererVersion (review-B F5, B-package scope)
Test-Change: .claude/skills/dev-render-satellite/test/render-page.test.ts restored from fc5cb681d^; only the markdown-body block (markdownBodyToHtml/assertNoRawHtml, still consumed by site-package-render) kept; renderPage/render404 page-context assertions dropped as pooled-only (review-B F5, B-package scope)

df543e0f3906a5fd7f4364a8fbb2f43a17ff798a
Test-Change: .claude/skills/dev-render-satellite/test/profile-repair.test.ts review-B F5 restore-order fix — resetRepoRootCache() before setRepoRootOverride so the override binds instead of a sibling file's cached fixture root

57e2698877094184932bdab2408489b5c7573553
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/manifest.json review-B F2 — font sha256 re-recorded against the real woff2 binary
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/manifest.json review-B F2 — font sha256 re-recorded against the real woff2 binary

f5c8ca6894448a5cc4cc7adee98ace3c6836c80d
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/manifest.json review-B F2 — font sha256 re-recorded against the real woff2 binary
```

Inventory evidence: `check recheck-b-trailers: 0 implementation/check-recheck-b-trailers-1793056117600-3672611.log` (read back).

No new Fix outside the repair scope and no deferred Nit. **F1/A-F1 and F2 still block.**

Requested transition: `akrogon phase renderer-package-cutover check.repair --slot B --verdict fix`.

## 2026-10-27 check.repair round 2 (slot B)

Start head: `f5c8ca6894448a5cc4cc7adee98ace3c6836c80d`.
Repaired head: `3cc45868c3ad7e8a0fb8a2393cc0c7476c15556e`.
Read the latest re-check's two open findings, F1/A-F1 and F2. F3–F6 remain resolved.

### F1/A-F1 product repair

The earlier repair missed this because it rendered a synthetic source per sitemap route with an empty body, empty schema, sitemap title, synthetic business name and no client link. Its added tests exercised static chrome/template text, so they never exposed the wrapper around the existing about-page body.

Searched the product TypeScript under `.claude/skills` for every `checkPackagePagesRender` caller and the synthetic `bodyMarkdown: ""` / `clientLinkHtml: ""` assignments, excluding generated bundles. There was one implementation and one caller, the save CLI. Both empty assignments were in that implementation. The repair removes the synthetic source map and delegates to the build's existing `loadSiteInputs` and `collectSources`. The save emitter now receives the actual body/frontmatter title/description/schema, persona name, sitemap/nav/items and planned client link. No fallback, second parser, or new render mode was added. The CLI's duplicate sitemap projection and unused type imports were removed.

Added one dated line to the plan's implementation notes naming this step and its existing authority: brief C8 and design B-package.3. No other plan text or design decision changed.

Commits:

- `79959ef763af68ff705822a2d15113fe05beb091`: the single reproduction test, committed after showing it red on the start head. It copies the real site-1 seed and package, wraps the about body's binding in `text-red-500`, and requires the real save CLI to refuse with `SITE_PACKAGE_CARRIER` naming the actual route.
- `3cc45868c3ad7e8a0fb8a2393cc0c7476c15556e`: product fix in the CLI and shared renderer module. No existing test expectation or fixture was edited by B.

Before/after evidence, both read back with `akrogon log`:

- `check repair2-b-f1-red: 1 implementation/check-repair2-b-f1-red-1793056409537-3688526.log`: expected exit 1, got 0.
- `check repair2-b-f1-green: 0 implementation/check-repair2-b-f1-green-1793056426142-3689167.log`: 1 pass, 3 assertions. The save check now rejects the design on the real about-page content.

The search was repeated after the fix: only the implementation and CLI caller remain; neither synthetic empty assignment remains. Evidence: `check repair2-b-final-state: 0 implementation/check-repair2-b-final-state-1793056555832-3715391.log` (read back).

The planned chain proof, which B did not write, passes against the repaired loader and the full seeded content. The package-render proof also passes. This fixes the repeated product defect, while the old incomplete T4/published-binding test setups need A's correction below.

No frozen bundle was edited: this changes the host save pass, and the all-version proof confirms current build output still reproduces the existing frozen 1.12.0 bytes.

### Current verification

Reran all planned criterion commands whose renderer input graph changed or whose dependency was uncertain. Every cited log was read back.

| Proof | Kept check line | Result |
|---|---|---|
| T1 | `check site-package-render: 0 implementation/check-site-package-render-1793056508308-3707020.log` | 6 pass. |
| T2 | `check run-render-sites: 0 implementation/check-run-render-sites-1793056524304-3707018.log` | 18 pass. |
| T3 | `check package-menu: 0 implementation/check-package-menu-1793056528366-3713296.log` | 2 pass. |
| T4 | `check check-site-design: 1 implementation/check-check-site-design-1793056466722-3690230.log` | 3 pass, 3 fail: its stageSite copies sitemap plus package, omitting required persona/schema/content inputs. |
| T5 | `check chain-render: 0 implementation/check-chain-render-1793056467656-3690229.log` | 4 pass with actual seeded content, including the save stage. F2's real measurement/closure gap remains. |
| T6 | `check spine: 0 implementation/check-spine-1793056527995-3713295.log` | 9 pass. |
| T7 | `check verify-review: 0 implementation/check-verify-review-1793056528071-3713298.log` | 34 pass. |
| T8 | `check package-freeze: 0 implementation/check-package-freeze-1793056528071-3713297.log` | 2 pass. |
| Expectations | `check expectations: 0 implementation/check-expectations-1793056526316-3707019.log` | Every frozen version and current source reproduction pass. |
| Published bindings | `check repair2-b-design-instructions: 1 implementation/check-repair2-b-design-instructions-1793056466583-3690228.log` | 6 pass, 1 fail: synthetic sitemap/package setup omits persona/schema/content. |
| Configured checks | `verify cheap: 0 implementation/check-cheap-1793056571337-3715286.log` | `akrogon verify` green on committed head 3cc45868c3ad7e8a0fb8a2393cc0c7476c15556e. |

The two red test files have a direct cause in this repair: their “valid site” setups depended on the empty-input save behavior C8 rejects. No unrelated-red retry or known-red exemption applies. They remain blocking until A updates their fixtures and reruns them. Their assertions were not disabled, filtered or weakened.

Setup ran under the printed install flock: `check repair2-b-setup: 0 implementation/check-repair2-b-setup-1793056380182-3687063.log`. The new reproduction removes its temporary root in finally. Worktree is clean. No merge check, paid call or external live mutation ran. No operator-only action is open and no deferred Nit requires a lesson entry.

### Handed to A

- **F1/A-F1 test remainder:** correction of existing test fixture expectations. T4's `check-site-design.test.ts::stageSite` must supply the full seed inputs rather than only `03-ia` plus package, and `design-instructions.test.ts`'s published-binding cases must supply matching persona/schema/content or use the proper narrower boundary for their assertion. Preserve the body-less/carrier-less negative cases and the existing binding assertions. Existing tools are the save CLI, shared build loader and committed chain seed. Rerun the exact T4 and published-binding commands above. The product repair and its fail-before/pass-after reproduction are committed.
- **F2:** correction of the C2 proof and existing fixture expectations. The existing real `runPerSite/runLighthouse`, capture and phase-close tools must replace fabricated Lighthouse/contrast evidence in the final proof, apply the declared fonts in the committed package CSS, and record both real fixture audits plus subsequent design closure. The stylesheet/snapshot corrections and missing real proof cases belong to A under the expectation/proof-correction exceptions. T5's green result remains evidence of wiring, not a claimed real Lighthouse or phase-close pass. No new machinery, paid launch or operator grant is needed for these local unpaid cases.

Requested transition: `akrogon phase renderer-package-cutover check.fix --slot B`.





## 2026-10-27 check.review, B re-check after round 2

Base: `f7ff97cb6240716e63bf967c9acd2317ec7ad535`. Prior review: `f5c8ca6894448a5cc4cc7adee98ace3c6836c80d`. B's already-recorded repair ended at `3cc45868c3ad7e8a0fb8a2393cc0c7476c15556e`. Reviewed A's subsequent repair `3cc45868c..ab877fb3e3d2453f3dafae4ee0fcaf533984fe48`. No refresh this round, so no range-diff needed. Worktree clean. No code changes or commits during review.

### F1 resolved

The two existing test fixtures now copy the complete seeded site inputs. Their negative cases remain. The retained current run proves all 14 save-check/content-reproduction/published-binding cases pass: `check repair2-f1-tests: 0 implementation/check-repair2-f1-tests-1793058432511-3890461.log`, read back. B's real-body reproduction now passes against the actual loader/emitter repair. F3–F6 remain resolved and untouched.

### F2 remains open only for the actual design-phase close

The fabricated Lighthouse/contrast inputs are removed from the chain audited render. It now calls the live audit without `audit_evidence_dir`; the fixture CSS applies Inter/Roboto, and the accessibility corrections are present. Current T5 passes both real fixture audits, and the separate full-spine accept proof passes. Those parts of F2 are resolved.

The report equates `manifest.acceptance` written by `verifyRenderedReview` with design closure. These are different operations. `execChainVarietyReview` rebuilds, replays reviews, calls verify, checks acceptance hashes and returns. It never invokes the checked design-phase close. Its retained full-spine log contains only “ACCEPT-LEG PASS: full design spine including variety-review”. T5 still excludes variety-review and expects null acceptance.

The existing actual close is `advanceChecked(..., 'network-homepage-design', '--manifest', ..., 'network-build')`, calling `advance-phase.ts`. That boundary checks admitted dispatch records and unit output coverage, then advances phase state. The real recorder calls it separately from review acceptance. The site-design unit contract requires manifest.json and every declared package file as individual outputs. Neither acceptance hashes nor a successful audit exercises that coverage/phase transition.

Criterion 2 explicitly requires both audited fixture sites and the subsequent design-phase close. Design B-cost also requires the real phase close with hand-written packages. The consequence is still a missing required outcome, not an inferred product failure. This is the same F2 closure gap recorded in the initial review and both repair handoffs, not a new blocker.

Required remaining proof: use the existing checked phase-close surface with both current hand-written package units and their declared file outputs. Keep the actual command, result and observed next phase. No paid launch or new production feature is requested. Correct the report's design-closure claim to match the evidence.

Trace, all read back:
- `check recheck2-b-close-contract: 0 implementation/check-recheck2-b-close-contract-1793058781073-3911883.log` — chain return path, T5 scope and explicit criterion/design text.
- `check recheck2-b-close-surface: 0 implementation/check-recheck2-b-close-surface-1793058804853-3912740.log` — actual checked-close helper and recorder calls.
- `check recheck2-b-close-exact: 0 implementation/check-recheck2-b-close-exact-1793058864163-3916481.log` — admitted-record/output-coverage contract and no design-close call in the chain.
- `check recheck2-b-doc-proof: 0 implementation/check-recheck2-b-doc-proof-1793058819693-3913153.log` — current producer's declared-file output contract.

### Verification

Reused and read current evidence:
- `check repair2-chain-stages: 0 implementation/check-repair2-chain-stages-1793058637538-3896497.log` — 13 pass, including the two real audited builds.
- `check repair2-accept-leg: 0 implementation/check-repair2-accept-leg-1793058358224-3850548.log` — full spine acceptance, with the closure limitation above.
- A's configured `akrogon verify` on exact head `ab877fb3e`: green, `implementation/check-cheap-1793058451509-3890794.log`, read back. No configured check rerun was needed on this unchanged head.

After the configured install lock/setup, B refreshed the proofs affected by final package inputs:
- `check site-package-render: 0 implementation/check-site-package-render-1793058864504-3916480.log` — planned T1, 6 pass including exact first-screen preload coverage and contact output.
- `check package-menu: 0 implementation/check-package-menu-1793058864613-3916482.log` — planned T3, 2 browser cases pass.
- `check recheck2-b-expectations: 0 implementation/check-recheck2-b-expectations-1793058869084-3914351.log` — all frozen versions and current-source reproduction pass.

These logs were read back. Setup: `check recheck2-b-setup: 0 implementation/check-recheck2-b-setup-1793058846695-3914235.log`. No dependency changes.

B first combined T1/T3 into an unplanned convenience command: `check recheck2-b-package: 1 implementation/check-recheck2-b-package-1793058851260-3914352.log`, read back. T1's existing cleanup deletes the active cwd before Playwright loads, causing uv_cwd ENOENT. The test/helper has no repair diff. The two exact planned commands above pass separately. The combined command is not claimed as passing evidence or a known-red exemption, and this unchanged prior behavior is outside the repair diff.

### Repair trailers and scope

`ab877fb3e`'s existing-test changes cite F1's full-input fixture requirement or F2's real audit/font findings. They preserve negative assertions, remove fabricated audit inputs and correct fixtures/snapshot hashes. The current all-version reproduction validates the snapshot. The timeout increase permits live audits without removing an assertion. B's earlier round-2 trailers remain recorded above.

No AREA.md changed. Reviewed current site-design instructions and fixture-chain docs against the repaired behavior. No additional documented contract change is requested. No new blocking finding, deferred Nit, paid operation or operator action. Browser/server fixtures cleaned up by their existing finally paths.

New repair's Test-Change inventory:

```text
Test-Change: .claude/skills/_shared/scripts/check-site-design.test.ts review-B F1 test remainder — stageSite copies the full seeded site root; the save check now renders real page inputs via loadSiteInputs
Test-Change: .claude/skills/design-satellite-homepage/test/design-instructions.test.ts review-B F1 test remainder — published-binding cases stage the whole seed site since the save check loads real inputs
Test-Change: .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts review-B F2 — no staged lighthouse/contrast evidence; real tools run in the audited pass, PATH gains node_modules/.bin, the caller's version pin is restored by finally
Test-Change: .claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts review-B F2 — real lighthouse runs need a real timeout
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/about.html review-B F2 real lighthouse — {{page.title}} before {{{body}}} so the emitted h1 precedes body h2s
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/blog_post.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/contact.html review-B F2 real lighthouse — h1 ordering fix + labeled form fields
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/home.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/service.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/service_city.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/templates/thank_you.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/chrome.html review-B F2 real lighthouse — html lang="en" for html-has-lang
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-1/site.css review-B F2 — font-family applies the declared Inter body face + menu touch targets >=24px
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/about.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/comparison.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/contact.html review-B F2 real lighthouse — h1 ordering fix + labeled form fields
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/home.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/provider_review.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/thank_you.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/templates/topn_list.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/chrome.html review-B F2 real lighthouse — html lang="en"
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2/site.css review-B F2 — font-family applies declared Roboto + menu touch targets
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/about.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/comparison.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/contact.html review-B F2 real lighthouse — h1 ordering fix + labeled form fields
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/home.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/provider_review.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/thank_you.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/templates/topn_list.html review-B F2 real lighthouse — h1 ordering fix
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/chrome.html review-B F2 real lighthouse — html lang="en"
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/site-packages/site-2-repair/site.css review-B F2 — font-family applies declared Roboto + menu touch targets
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.12.0.json review-B F2 — re-recorded against corrected fixture packages
```

Verdict: **fix**. F2 requires only the missing real design-phase-close proof and report correction.

Requested transition: `akrogon phase renderer-package-cutover check.repair --slot B --verdict fix`.

## 2026-10-27 check.repair round 3, slot B

Head unchanged: `ab877fb3e3d2453f3dafae4ee0fcaf533984fe48`, base `f7ff97cb6240716e63bf967c9acd2317ec7ad535`. Read the latest re-check: only F2 remains open. F1 and F3–F6 stay resolved.

F2 now lacks a proof case and its matching report correction. The earlier rounds proved font validity, actual typography and real audits, then observed review acceptance. They did not observe the separate checked design-phase transition. No product failure is inferred from that missing observation.

Existing machinery is present: `advanceChecked` in `run-satellite-live-replay.ts` invokes the real `advance-phase.ts`; the recorder already uses it for `network-homepage-design -> network-build`. Existing temp-project/hook-state helpers support isolated phase fixtures. This is not a missing-runner or prerequisite-leaf stop. Evidence, read back: `check repair3-b-routing: 0 implementation/check-repair3-b-routing-1793059024852-3923386.log`, `check repair3-b-existing-helpers: 0 implementation/check-repair3-b-existing-helpers-1793059032383-3923654.log`, and `check repair3-b-close-pattern: 0 implementation/check-repair3-b-close-pattern-1793059048646-3924240.log`.

### Handed to A

- **F2 / criterion 2:** missing-case and proof-correction exceptions in check-issue. Add the case using the existing checked phase-close invocation and temp-project/hook-state helpers, covering both current audited fixture packages with `manifest.json` as unit path and every declared package file as an output. Preserve the existing audit/acceptance cases, observe the actual transition from `network-homepage-design` to `network-build`, and keep its command/result/state evidence. Correct the plan/report mapping that equates acceptance with phase closure, recording the proof correction and deliberate-break evidence under plan.synthesis. No paid model call, new machinery or locked decision change is requested.

No B-editable product repair remains, so no code, tests, plan text or commits changed in this pass. Reused the exact-head green configured receipt and current T1/T3/T5/expectation evidence recorded in the preceding re-check. No check rerun is justified by unchanged inputs. No operator action, new live operation or fixture was created.

Requested transition: `akrogon phase renderer-package-cutover check.fix --slot B`.

## 2026-10-27 check.review, B re-check after round 3

Base: `f7ff97cb6240716e63bf967c9acd2317ec7ad535`. Prior reviewed head: `ab877fb3e3d2453f3dafae4ee0fcaf533984fe48`. Reviewed head: `612874b861c25fa9982df88afe054e37f33b314e`. No refresh this round. Repair scope is one new proof file, `chain-design-close.test.ts`, plus the authoritative plan/report correction. Worktree clean. No code edits or commits by B.

### F2 resolved

The new case stages both current committed fixture packages, names each package's `manifest.json` as the unit path, declares the package files individually in worker logs and uses real `evaluateAttempt` outcomes. It invokes the actual `advance-phase.ts --from network-homepage-design --manifest …`, then asserts both the transition to `network-build` and the saved workspace phase/index. This exercises the checked close separately from review acceptance.

The plan/report now distinguish these gates. The old audited-render and acceptance cases and their inputs are unchanged. This supplements the prior command with the missing case rather than replacing or narrowing its cases. The report's prior acceptance-equals-closure claim is explicitly corrected in round 3. No new runner, paid launch or production behavior was added.

A's current proof was read back: `check repair3-design-close: 0 implementation/check-repair3-design-close-1793059453562-3950231.log`, 1 pass and 3 assertions.

B also verified a deliberate break in a disposable copy of the current case, preserving its assertions and real CLI: remove site-2's declared stylesheet after outcome evaluation and before close. The real close refuses with incomplete manifest coverage for site-2, and the case turns red. `check recheck3-b-close-break: 1 implementation/check-recheck3-b-close-break-1793059690764-3967007.log`, read back. This is the intentional negative probe, not a failed required check. The scratch tree was removed and absence was checked.

### Verification and earlier findings

- `check recheck3-b-close-neighbors: 0 implementation/check-recheck3-b-close-neighbors-1793059584369-3959262.log`, read back: 10 pass across the new close case and existing spine/phase cases.
- `check recheck3-b-network-suite: 0 implementation/check-recheck3-b-network-suite-1793059780761-3959805.log`, read back: 146 pass across 28 files, including both real fixture audits and the checked close. This also confirms the new case runs with the existing consumer suite.
- A's configured `akrogon verify` receipt on exact head `612874b86` is green: `implementation/check-cheap-1793059474696-3950373.log`, read back and head confirmed.
- All other planned proof inputs are unchanged, so earlier green evidence remains valid. No `merge_checks` ran.

F1 and F3–F6 remain resolved. All review findings are closed. No new Fix, deferred Nit, reusable Nit lesson or operator action remains.

### Trailers and documented behavior

`612874b86` adds a new criterion-2 case without changing existing tests or expectations. Its F2 source and purpose match the handoff:

```text
Test-Change: .claude/workspaces/seo/satellite-network/test/chain-design-close.test.ts review-B F2 — new case observing the real checked phase close on the audited fixture packages
```

The earlier trailer inventories remain recorded above. No AREA.md changed. Read the actual checked-close contract and current site-design output instructions. No documented product behavior changed. The plan/report now describe the two separate observed gates correctly.

Verdict: **ready**.

Requested transition: `akrogon phase renderer-package-cutover merge --slot B --verdict ready`.

## 2026-10-27 merge, red attempt 3798c976-49e7-474c-ad4c-23e04bdb7eb2

Applied top and tested head: `612874b861c25fa9982df88afe054e37f33b314e`. Rebase target / batch built_on: `f7ff97cb6240716e63bf967c9acd2317ec7ad535`. The command already applied this top. B did not fetch, rebase, edit code, commit or push. Worktree clean.

The command's rejected verify run is `52382dbb-936e-4d9c-b10a-7ee9d8abaf3b`, invoked through:

```sh
akrogon verify --attempt 3798c976-49e7-474c-ad4c-23e04bdb7eb2
```

Its failing merge-check log was read with `akrogon log`: `implementation/check-verify-1793060792011-3977207.log`. The log ends with `framework:verify:core` and `framework:verify` exiting 1. It reports the following four failing task roots. Each has a direct cause in the leaf, so no unchanged full-suite retry or known-red exemption is claimed.

### F7: new frozen renderer is not registered for the configured Bun

The merge runner verifies the project-pinned Bun revision `620b50f6abea3413a30235c5885bfe8cbffd592d`, Bun 1.4.3-canary.1. The new `renderers/1.12.0/runtimes.json` names only 1.4.4. The real audited chain build therefore refuses before audits:

```text
STEP_FAIL chain-per-site-site-render: renderer 1.12.0 has no expectations on Bun 1.4.3 (tested: 1.4.4)
code: RENDERER_RUNTIME_UNTESTED
```

This is leaf-caused runtime/proof registration, not an unrelated environment flake. Earlier raw-Bun 1.4.4 green proofs do not establish compatibility with the configured runner. Correct the proof/runtime recording under the project pin without inventing a tested runtime or weakening the refusal.

### F8: copied hook-test fixtures omit a newly reachable dependency

`hooks:selftest` reports 41 failing cases, grouped under the copied-fixture import failure in batch-scripts/step-commit:

```text
Cannot find module '../../test-audit-satellite-network/scripts/contrast-core'
.../.claude/skills/_shared/libraries/site-design.ts
```

The contrast-core import itself predates this leaf. The newly reachable edge is this leaf's `build-record.ts -> site-design.ts` import, through `unit-outcomes -> satellite-review-records -> build-record`. The hook fixtures copy _shared and dev-render-satellite but omit the audit dependency. Preserve these existing regression cases while correcting their dependency closure. This is not attributed merely to an unchanged contrast import.

### F9: audit fixture runner still creates the retired homepage-design format

The unchanged `writeHomepageDesignManifest` helper in `test-audit-satellite-network/test/run-fixtures.ts` writes `05-design-system/homepage-design/manifest.json`. This leaf switches prep/verify's designed-site predicate to `hasSitePackage`. Fifteen variety cases therefore lose their designed-site behavior. Representative failures are `unit_ids site-1,site-2` without homepage-variety, missing peer capture manifests, missing repair requests and `acceptance missing`. Preserve their intended regression behavior while staging packages through the current contract.

### F10: content E2E imports the removed renderer function

The configured isolated content suite cannot collect `readable-outbound-links-e2e.test.ts`:

```text
SyntaxError: Export named 'renderPage' not found in module '.../dev-render-satellite/scripts/render-page.ts'.
```

This leaf deleted that export. The still-configured existing content E2E imports and calls it. Its real rendered-link proof must use the supported render boundary while preserving its assertions.

### Exact failing task commands and narrow reproduction boundaries

The merge command's `framework:verify` entry expands to `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core`.

The logged failing task scripts, exactly as configured:
- **F7:** `bun test ./.claude/workspaces/seo/satellite-network/test/`
- **F8:** `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --timeout=30000 --isolate --parallel=8 --timings=.claude/hooks/selftest-timings.json --path-ignore-patterns=.claude/hooks/tests/backlink-audit-spine.test.ts ./.claude/hooks/tests`
- **F9:** `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts && bun test ./.claude/skills/test-audit-satellite-network/test/` (first command fails, so the second does not run).
- **F10:** `bun test --isolate ./.claude/skills/write-satellite-content/test/`

A must reproduce on run-check with the project-pinned `./node_modules/.bin/bun`, preserving the relevant runner flags. The narrow boundaries are F7's `site-design-chain.test.ts`, F8's `batch-scripts.test.ts` and `step-commit.test.ts`, F9's existing `run-fixtures.ts --only` substring selector (e.g. `--only 'variety-prep'`, followed by the other failed verify cases), and F10's `readable-outbound-links-e2e.test.ts`. These are proposed reproductions, not claimed green runs. A must not rerun the whole merge suite in check.fix.

### Handed to A

F7 requires a proof/runtime-recording correction. F8–F10 require corrections to existing test fixtures or consumers, beyond the merge seat's mechanical repairs. B corrects no test expectation or proof command at merge. No B mechanical repair was attempted. Record the rejected run's command/output/base/head and each narrow rerun's command/arguments/base/head/result in `implementation/report.md`, retaining source-grounded trailers for any changed old tests.

Causal and command evidence was read back: `check merge-b-hook-root: 0 implementation/check-merge-b-hook-root-1793060941995-40186.log`, `check merge-b-audit-fixture: 0 implementation/check-merge-b-audit-fixture-1793060911444-37555.log`, `check merge-b-failure-causes: 0 implementation/check-merge-b-failure-causes-1793060867253-34544.log`, and `check merge-b-repro-commands: 0 implementation/check-merge-b-repro-commands-1793060911224-37458.log`.

The prior scoped criterion proofs remain recorded, but this merge receipt is red and blocks landing. No operator action, live mutation, paid run, or broadcast occurred.

Requested transition: `akrogon phase renderer-package-cutover check.fix --slot B --attempt 3798c976-49e7-474c-ad4c-23e04bdb7eb2`.

## 2026-10-27 check.review, B re-check after merge repair round 4

Base: `f7ff97cb6240716e63bf967c9acd2317ec7ad535`. Rejected/reviewed head: `612874b861c25fa9982df88afe054e37f33b314e`. Reviewed repaired head: `d35a86234381eaca41a8bbe22c11feb406f525a3`. No branch refresh: only `612874b86..d35a86234` is repair. Six changed files, no product renderer change. Worktree clean. No B code edits or commits.

### F7–F9 resolved

- **F7:** 1.12.0 now registers Bun 1.4.3 after actual reproduction. B reran the planned all-version expectation command with `./node_modules/.bin/bun`: `check recheck4-b-expectations: 0 implementation/check-recheck4-b-expectations-1793062050937-145310.log`, read back. Every frozen version and current source reproduce. A's `check repair4-chain-bunpin: 0 implementation/check-repair4-chain-bunpin-1793061774083-94568.log`, read back, proves all four chain cases on Bun 1.4.3, including the real audited fixture renders. The runtime refusal was preserved.
- **F8:** the three scratch-tree copy lists gain only the newly reachable contrast-core file. Assertions are unchanged. B repeated the narrow hook command through the checkout guard with the configured timeout/isolation/parallel/timing/ignore flags and project-pinned Bun on PATH: `check recheck4-b-hooks-pinned: 0 implementation/check-recheck4-b-hooks-pinned-1793062095372-152293.log`, read back, 66 pass.
- **F9:** the review fixtures now stage the current manifest format and declared files, hash site packages, and apply package typography expectations to every captured page. The slot-less failure input matches a package site's empty module table and preserves failed-review/acceptance assertions. B repeated both failing task stages with project-pinned Bun on PATH: `check recheck4-b-audit-pinned: 0 implementation/check-recheck4-b-audit-pinned-1793062158072-152294.log`, read back, 224 PASS / 0 FAIL, and `check recheck4-b-audit-tests-pinned: 0 implementation/check-recheck4-b-audit-tests-pinned-1793062134009-161167.log`, read back, 78 pass.

A's hook/audit/content logs show Bun 1.4.4. The fresh pinned runs above establish F7–F9 under the rejected merge's runtime instead of assuming those raw-Bun results were equivalent. Setup was run under the configured install lock first.

### F10 remains open: the replacement bypasses the actual page renderer

The missing export/collection error is removed. However, `renderAssembled` now constructs the document inside the test: a hand-written head, canonical and JSON-LD call, then `<body><main>` plus `bodyWithPhotos`. It never calls a supported page-render entry point. The positive link and LocalBusiness URL assertions inspect this test-created document.

The realistic source is the existing configured `test:satellite-content` integration, specifically `readable-outbound-links-e2e.test.ts`. Its original closed brief, `issues/closed/client-link-footprint/readable-outbound-links/brief.md` criterion 8, explicitly requires “validation and render for real on one review site and one informational site.” Criterion 7 checks rendered visible text and unchanged JSON-LD. The test previously invoked the actual page emitter after real assembly/validation.

The current renderer's document head and body/template/chrome integration live in `site-package-render.ts`. Calling some of its lower-level primitives and assembling a substitute document in the test does not exercise that consumer. For example, these assertions no longer observe whether the page emitter includes the assembled body or schema in its output. The report's claim that the helper composes the same document is not proof of the product's rendered output.

Consequence today: the previously required real-render leg has been replaced with a test implementation while retaining its E2E claim. The green content suite cannot establish that integration. This is a regression in the repair's proof boundary, not an inferred current product-rendering bug or a new unrelated coverage request. It fails the review rule against mocking the unit under test and the requirement to preserve real regression proofs.

Use an existing supported real renderer boundary, such as `renderSitePackage` / `renderSiteDist`, over the assembled fixture content and a hand-written package. Keep all existing link, rank-list, visible-text and JSON-LD assertions and the negative cases. Do not hand-build the page document as their observed output. No new machinery or paid call is needed.

Evidence, read back:
- `check recheck4-b-diff: 0 implementation/check-recheck4-b-diff-1793061936931-142443.log` — the exact replacement and unchanged assertions.
- `check recheck4-b-outbound-brief: 0 implementation/check-recheck4-b-outbound-brief-1793061987064-143929.log` — original real-render criterion, current renderer integration and current assertions.
- A's `check repair4-content-e2e: 0 implementation/check-repair4-content-e2e-1793061619353-93313.log` — 436 green cases, with the above limitation.

### Verification, report and trailers

The rejected merge's attempt, command, failing output and base/head remain recorded in the preceding merge entry and kept verify log. A's round-4 report links that rejection and identifies the old/new heads and base. With the F10 correction, carry the exact narrow command/arguments, runtime, base/head and result into the report, including the old/new proof boundary and preservation evidence.

A's configured `akrogon verify` on exact head `d35a86234` is green: `implementation/check-cheap-1793061880799-118229.log`, read back with the head confirmed. B ran no `merge_checks`. Earlier F1–F6 proofs are unchanged and remain resolved. No unrelated-red retry or known-red exemption is claimed.

New repair trailers:
```text
Test-Change: .claude/hooks/tests/batch-scripts.test.ts merge F8 — fixture tree gains test-audit-satellite-network/scripts/contrast-core.ts; site-design.ts reaches it via the new build-record edge
Test-Change: .claude/hooks/tests/step-commit.test.ts merge F8 — same dependency-closure fix
Test-Change: .claude/hooks/tests/handoff-fit.test.ts merge F8 — same dependency-closure fix
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts merge F9 — designed sites stage a site-design package (v2 manifest + declared files); readers and hash checks move to sitePackageHash
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts merge F10 — render page html from the surviving render-page.ts primitives after renderPage removal
```

The first four trailers are supported by the merge failure and current contracts. F10's removed API justifies adapting its caller, but does not justify replacing the real-render outcome with a substitute page builder. No AREA.md or index changed. Read the surviving test's owning brief and current runtime documentation. No product behavior changed. No deferred Nit, paid operation or operator-only action remains.

Verdict: **fix**, F10 only.

Requested transition: `akrogon phase renderer-package-cutover check.repair --slot B --verdict fix`.

## 2026-10-27 check.repair round 5, slot B

Head unchanged: `d35a86234381eaca41a8bbe22c11feb406f525a3`, base `f7ff97cb6240716e63bf967c9acd2317ec7ad535`. Read the latest B re-check: F10 is the only open Fix. F1–F9 stay resolved.

F10 is a correction to the existing regression proof and its fixtures, not a demonstrated product-rendering bug. The earlier repair removed the stale import but replaced the real consumer with a test-written document. Reusing body/head primitives did not preserve the required real page-render step.

Existing machinery is sufficient: public `renderSitePackage` loads real site inputs, validates the package and returns rendered pages; `renderSiteDist` delegates to that same package path. The existing test already runs assembly and validation and owns temp fixture setup. No new runner, dispatcher, paid launch or prerequisite leaf is needed. Current source and owning brief were checked in `check repair5-b-existing-renderer: 0 implementation/check-repair5-b-existing-renderer-1793062390277-181298.log`, read back.

### Handed to A

- **F10:** proof-case/fixture correction exception. Correct `readable-outbound-links-e2e.test.ts` to stage a valid hand-written package and observe the existing supported renderer's actual returned or written HTML for both assembled sites. Replace the test-built document in `renderAssembled`. Preserve all existing link, rank-list, visible-text, LocalBusiness URL and negative-case assertions, as required by the original readable-outbound-links criteria 7–8. Keep the old/new proof-boundary explanation and exact command/arguments, pinned runtime, base/head and result in the implementation report. Use the existing isolated Bun test command on this file with project-pinned Bun and project bin directory on PATH. Run the configured `akrogon verify` after committing the correction. No whole merge-suite run is requested during check.fix.

No B-editable product repair remains. No code, tests, plan text or commits changed in this pass. Reused the exact-head green cheap receipt and the pinned F7–F9 proof results in the preceding re-check. Unchanged inputs do not justify rerunning them. No operator action, live operation or fixture was created.

Requested transition: `akrogon phase renderer-package-cutover check.fix --slot B`.

## 2026-10-27 check.review, B re-check after round 5

Base: `f7ff97cb6240716e63bf967c9acd2317ec7ad535`. Prior reviewed head: `d35a86234381eaca41a8bbe22c11feb406f525a3`. Reviewed head: `3dece174fa3f451804a9ee16a31ea3101b378172`. No refresh this round. The repair changes only `readable-outbound-links-e2e.test.ts`. Worktree clean. No B code edits or commits.

### F10 resolved

`renderAssembled` now calls the supported real `renderSitePackage` boundary on assembled site inputs and returns its emitted page HTML. This is the same consumer `renderSiteDist` delegates to. The substitute document builder is gone. Fixture additions supply the loader's required schema, route bodies, contact/thank-you routes and a valid hand-written package with the two required extra templates.

All original link, rank-list, visible-text, LocalBusiness URL and negative assertions remain. Selecting the last ordered list adapts the rank-list observation to real chrome's preceding breadcrumb list while retaining the three-item and link-position assertions. The original readable-outbound-links criteria 7–8 now observe the real rendered documents for both sites.

A's current isolated content run was read back: `check repair5-content-e2e: 0 implementation/check-repair5-content-e2e-1793062627416-191248.log`, Bun 1.4.3, 436 pass including the ten E2E cases. A's exact-head configured `akrogon verify` receipt is green: `implementation/check-cheap-1793062653978-193723.log`, read back with head `3dece174f` confirmed.

B refreshed the narrow proof with project-pinned Bun and project bin directory on PATH:
```sh
./node_modules/.bin/bun test --isolate ./.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts
```
`check recheck5-b-content: 0 implementation/check-recheck5-b-content-1793062833867-221227.log`, read back: 10 pass, 77 assertions. The command wrapper records the exact arguments, runtime and head and retains the test's output before managed temp cleanup.

Retained artifact: `implementation/recheck5-b-outbound-render.txt` (18,063 bytes), containing both emitted HTML documents and the real assembly/verify output. Inspected both documents, canonical links, package menu/logo, JSON-LD and outbound link content. The disposable fixture trees remain under managed cleanup. The artifact is retained separately from those fixtures.

### Scope, provenance and trailers

The old/new proof-boundary correction and its reason are recorded in A's round-5 report. Existing cases and expectations were preserved, and the current isolated run exercises the same positive and named-refusal scenarios through the supported renderer. The rejected merge's command/output/base/head remain in the earlier merge entry and linked log. No product repair requiring a new red-before result is claimed.

```text
Test-Change: .claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts review-B F10 — render through the real renderSitePackage boundary on a staged package instead of a test-composed document
```

This trailer matches F10 and the owning brief's real-render requirement. Read the owning brief and renderer delegation contract. No AREA.md or index changed. No documented product behavior changed.

F1–F9 remain resolved with unchanged proof inputs. All findings are closed. No new Fix, deferred Nit, reusable Nit lesson or operator action remains. No paid call or `merge_checks` ran.

Verdict: **ready**.

Requested transition: `akrogon phase renderer-package-cutover merge --slot B --verdict ready`.
