# Review B: rendered-reachability

Date: 2026-10-29. Phase: check.review. Verdict: **fix**.

Base: `0d3236aebd5dafbff4207fab69ed8dc8fc863b91`.
Reviewed head: `a414ffe63473c43b5848f9337e43017a4dfd3255`.
The worktree was clean. This is the initial review of the whole diff, without reading or contacting the peer review. No product files or tests were changed or committed.

## Fixes

### F1: Resolve relative anchors before discarding the source URL spelling

Location: `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts:176` and `:185-191`.

The evaluator normalizes both HTML-map keys and queued destinations before using the queued route as the URL-resolution base. That changes `/guides/` into `/guides`, so `href="contact"` resolves to `/contact` instead of `/guides/contact`. The same problem occurs when an anchor reaches `/guides/index.html`. Route identity normalization must not change the URL against which a page's relative anchors resolve.

Source and consequence: rendered section navigation can link to `/water-heater-services/`, whose page contains a relative `iron-horse` anchor. The resulting browser destination is `/water-heater-services/iron-horse`, but the shared evaluator resolves `/iron-horse` and falsely refuses the reachable child. Both save-check and audit callers use this evaluator. This directly violates brief criterion 3's relative-link outcome and the design's requirement to resolve against each source route before normalizing targets.

The criterion explicitly permits a pure test over HTML maps. This input fails on the reviewed head:

```ts
const sitemap = { pages: [
  { slug: 'home', url_path: '/' },
  { slug: 'guides', url_path: '/guides/' },
  { slug: 'contact', url_path: '/guides/contact' },
] };
const htmlByRoute = new Map([
  ['/', '<a href="/guides/">Guides</a>'],
  ['/guides/', '<a href="contact">Contact</a>'],
  ['/guides/contact', '<p>Contact</p>'],
]);
const actual = evaluateSiteReachability({
  baseUrl: 'https://site-1.fixture.test', sitemap, htmlByRoute,
});
assert.deepEqual(actual.unreached, []);
```

Observed: `actual.unreached` is `["/guides/contact"]`. Evidence, read back with `akrogon log`:

`check review-b-relative-proof: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-review-b-relative-proof-1793273636837-3890067.log`

Supplementary adapter trace: a scratch copy of the committed site-1 dist, with its sitemap reconstructed from its HTML inventory and the section-relative anchor above, reaches the real `runNamedCheck('check-reachability', ...)` adapter and reports `/water-heater-services/iron-horse` as unreached. The reconstructed sitemap also omitted the thank-you page's noindex metadata, so that additional route in the output is a staging limitation, not another finding. The pure criterion proof above isolates F1. Scratch data was removed in `finally`.

`check review-b-relative-dist-proof: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-review-b-relative-dist-proof-1793273860780-4061609.log`

Repair: preserve the source URL needed for relative resolution independently of normalized route identities. Add a reproduction for a non-root source reached with a trailing slash or terminal `index.html`. Keep the existing same-origin, noindex/404 and isolated-pair behavior.

### F2: The new advertised subroutine has no procedure file

Location: `.claude/skills/test-audit-satellite-network/SKILL.md:62`.

The new catalog entry advertises `validation/check-reachability`, but `.claude/skills/test-audit-satellite-network/subroutines/validation/check-reachability.md` does not exist. The TypeScript CLI wrapper exists, but it is not the procedure file the catalog ID names.

Source and consequence: a worker following this SKILL.md catalog to perform the newly advertised validation cannot load its procedure. The live `.claude/workflow/skill-shape-contract.md` makes catalog IDs normative paths to `subroutines/<partition>/<name>.md`, and uses this catalog as the local-planning candidate set. This breaks that present navigation contract and the plan D2/doc-checklist addition. The default per-site runner still calls the check, so this is a catalog execution defect rather than a missing audit call.

Live path listing and contract evidence, read back with `akrogon log`:

`check review-b-doc-target-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-review-b-doc-target-contract-1793273787429-4032705.log`

The narrow shape scan also reports `test-audit-satellite-network: INFO surjection: Catalog id missing on disk: validation/check-reachability`. Its exit is 0 because this category is report-only here. The finding is grounded in the missing procedure and live contract, not a claimed failing check.

`check review-b-shape-scan: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-review-b-shape-scan-1793273696827-3948037.log`

Repair: supply the advertised procedure for the existing `scripts/check-reachability.ts` entry point, with its inputs, output and `UNREACHED_PAGE` halt.

## Nits

### F3: The content-writer guide does not name the replacement rule

`write-satellite-content/subroutines/shared/chrome-copy-instruction.md` correctly loses both obsolete statements, but gains no replacement sentence. The locked design asks for one sentence naming rendered reachability in that guide as well as in the designer's unit. The latter is present, including the shared and repair rule blocks.

Concern: `phases/prep.md` and `targeted/repair-chrome.md` still direct content writers to this guide, which now describes menu selection without explaining the later reachability requirement. Deferred because the save check and real per-site audit enforce final reachability, and no criterion requires content verify to reject this state. A traced workflow that misses or cannot repair that final obligation would promote this to a Fix. No test or new issue is requested for this Nit.

## Verification and plan review

- C1: read `check-c1-unreached-route-1793268557840-325099.log` (base expected exit 1, received 0) and `check-c1-save-check-final-1793273134929-3582357.log` (2/2 pass). The latter runs the real save CLI and the footer-link positive case.
- C2/C3: read `check-c2-c3-audit-final-1793273135412-3582501.log` (all six planned cases pass) and `check-c3-violation-anyinbound-foreign-1793268724113-486302.log` (deliberate any-inbound/foreign-origin violations go red). The existing spelling test puts its relative anchor on home, so it does not catch F1's loss of a non-root resolution base.
- C4: read `check-c4-nav-omission-allowed-1793268732466-489758.log` (red) and `check-c4-verify-network-final-1793273138358-3583282.log` (1/1 pass). The changed expectation and deletion of the former linked-omission arm are justified by brief criterion 4. Chrome parse-invalid cases remain.
- Read the report's `check-final-audit-suite-1793272183967-2858344.log` (213 fixture cases and 81 unit tests), `check-final-content-tests-1793272221858-2931464.log` (470/470), `check-design-instructions-rerun-1793272285780-2955070.log` (94/94), and `check-u4-render-sites-1793271710804-2425738.log` (196/196).
- Read `check-capture-refresh-2-1793273109119-3287741.log` and `check-fixture-network-rebased-1793273126974-3571848.log`. Capture ran all three rebased states live, and the replay consumer passed. Nav/body fixture changes explain the site-1 recorded contrast changes. The manifest records renderer 1.13.1. No frozen renderer expectation was altered.
- Read the configured receipt's `check-cheap-1793273159983-3583824.log`, green after the final source changes. Reviewed head `a414ffe634` adds only trailers to an empty commit after `edc93e52e6`, so source/test evidence remains current. No planned test or runner was skipped, removed or disabled in the diff. The criterion commands are the planned commands. No full check set or merge check was rerun in this review.
- The report's D8 adjustment uses home-body coverage instead of expanding old pooled-renderer chrome labels. That keeps the required rendered graph outcome without changing renderer output code. D6 committed nav additions, generated fixture coverage and the photo-lane follow-up stay within fixture conformance.
- Docs reviewed include the unchanged per-site procedure, link-payload procedure, skills AREA/index and skill-shape contract, plus every changed guide. No AREA.md is changed or deleted, so no changed-area path inventory is required. No lesson line is removed. `learnings/LESSONS.md` was not review input.

All implementation logs above are under this leaf's `implementation/` and were read with `akrogon log`. Existing green evidence is retained rather than rerun without a specific concern. F1's focused red is caused by this leaf's new evaluator, so the unrelated-red retry/base-comparison rule does not apply.

Review harness attempts `review-b-relative-source` (Bun stdin module resolution) and `review-b-relative-audit`/`review-b-relative-audit-staged` (committed dist fixture has no source sitemap) did not exercise the claimed behavior and are not product evidence. They were replaced by the successful-to-execute focused proof and inventory-staged adapter trace. Each attempt printed its retained check line. All scratch copies were removed, and no review helper was left in the worktree.

## Operator actions

None. No grant-covered external operation or paid launch was performed.

## Test-Change review

The appendix lists every `Test-Change:` line in `0d3236aebd5dafbff4207fab69ed8dc8fc863b91..HEAD`, including duplicates. Each was judged against its source using the path rule in akrogon's `src/test-files.ts`.

The verify-network expectation change cites criterion 4 and is justified. The run-fixtures additions implement criteria 2-3, and subsequent fixture nav changes satisfy D5 without deleting assertions. The fixture-ctx/photo-lane citations correspond to D8's required conformance. Every site-1..4 dist citation corresponds to D6 and adds navigation without changing content assertions. Seed home/chrome citations support C1's isolated contact case and D7's real chain save check. The three evidence citations correspond to actual capture output and the rebase's renderer/input changes. The late full-path citations repair earlier abbreviated/absent citations, and do not change test bytes. No unsupported old expectation change was found.


## Test-Change appendix

### a414ffe634

```text
Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.ts appendSitePagesCoverage links every sitemap route from the home page body so generated fixtures pass the new reachability save check (design rule D8)
Test-Change: .claude/skills/dev-render-satellite/test/render-fixture-run.ts coverage re-run after the photo lane's mutations so generated dists stay reachable (design rule D8)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/manifest.json recaptured chain evidence keys (leaf's bound-input edits, then rebase onto menu-photo-release moved all state keys)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v1/site-1/contrast.json chain-evidence:capture output — recorded audit bytes for the leaf's bound-input edits (design rule D7)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/audit-evidence/v2/site-1/contrast.json chain-evidence:capture output — recorded audit bytes for the leaf's bound-input edits (design rule D7)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/chrome.json seed gains site-page links / expanded nav_routes so the chain's real save check passes under the new reachability rule (design rule D7)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/pages/home.md seed gains site-page links / expanded nav_routes so the chain's real save check passes under the new reachability rule (design rule D7)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/404.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/appliance-installation/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/awards-and-recognition/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/contact/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/contact/thank-you/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/plumbing-installation-services/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/plumbing-installation-services/poets-square/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/roto-rooter-jingle-turns-67/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/water-heater-services/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/water-heater-services/iron-horse/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-1/07-build/dist/why-you-should-consider-plumbing-as-a-career/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/404.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/contact/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/contact/thank-you/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/drain-specialists/catalina-pipe-services/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/drain-specialists/cottonwood-plumbing-drain/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/drain-specialists/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/acoustic-vs-infrared-leak-detection/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/copper-state-rooter/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/leak-detection-services/old-pueblo-drain-co/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/licensed-bonded-and-insured/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/tank-water-heater-sizing/desert-line-plumbing/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/tank-water-heater-sizing/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/tank-water-heater-sizing/mission-district-plumbing/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/water-heater-installers/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/water-heater-installers/saguaro-mechanical/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/water-heater-installers/sonoran-flow-works/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/07-build/dist/water-heater-installers/standard-vs-high-efficiency-heaters/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/404.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/contact/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/contact/thank-you/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/choosing-a-safer-drain-cleaner/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/cleaning-the-pop-up-stopper/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/decoding-gurgle-sounds/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/reading-a-main-cleanout-cap/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/drain-and-sewer-care-hub/removing-hair-from-a-shower-trap/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/our-story/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/bleeding-the-radiant-loop/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/calibrating-a-heater-thermostat/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/draining-scale-fast/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/testing-high-limit-switch/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-3/07-build/dist/water-heater-upkeep-hub/testing-the-pressure-relief-valve/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/404.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/bosque-farms/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/contact/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/contact/thank-you/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/corrales/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/how-do-i-prevent-a-smelly-kitchen-sink/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/how-to-prevent-my-kitchen-sink-from-getting-clogged/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/what-can-go-into-the-garbage-disposal/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/what-to-do-if-kitchen-sink-is-leaking-from-the-faucet-base/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/kitchen-plumbing/why-is-there-water-under-my-kitchen-sink/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/licenses-certifications-and-insurance/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-can-i-avoid-clogs-in-my-garbage-disposal/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-can-i-extend-the-lifespan-of-my-water-heater/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-can-i-prevent-foul-odors-from-my-drains/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-can-i-prevent-plumbing-leaks/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-do-i-shut-off-the-water-supply-to-my-house/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/how-to-maintain-my-plumbing-system-to-prevent-issues/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/should-i-turn-off-the-water-for-vacations/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/what-are-some-tips-to-conserve-water-at-home/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/what-are-the-signs-of-a-hidden-water-leak/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/whats-the-best-way-to-thaw-frozen-pipes/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/maintenance-and-prevention/whats-the-importance-of-water-pressure-maintenance/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/torrance-county/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/how-often-should-i-flush-my-tankless-water-heater/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/what-is-the-anode-rod-in-a-water-heater/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/why-do-i-not-have-hot-water/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-4/07-build/dist/water-heaters/why-is-my-water-heater-making-strange-noises/index.html nav coverage for every indexable sitemap route so committed fixture dists pass the new reachability save check (design rule D6)
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts reachability audit cases added at criterion-test commit df48efad51, unchanged since; prior citation consumed by the plan.synthesis-to-implement move
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts reachability audit cases added at criterion-test commit df48efad51, unchanged since; prior citation consumed by the plan.synthesis-to-implement move
```

### 30a1f525a7

```text
Test-Change: run-fixtures.ts — added siteNav plus nav coverage on generated and bespoke dist writes; no existing expectation changed
```

### c8bf9fcbf5

```text
Test-Change: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts added check-reachability audit cases, rewriteDistPages/reachabilityPage helpers and evaluateSiteReachability unit cases for brief criteria 2-3; no existing expectation changed
```

### df48efad51

```text
Test-Change: .claude/skills/write-satellite-content/test/verify-network.test.ts 'nav_routes omission' case now asserts zero chrome repairs for the unlinked omission; the section-root rule it asserted is deleted by this leaf's brief criterion 4
```

## 2026-10-29 check.repair — completed

Starting head: `a414ffe63473c43b5848f9337e43017a4dfd3255`.
Repaired head: `13a4c43896fb939f779e38d2a57e09edfd7cd33d`.
Disposition: all available Fixes repaired, F3 also resolved, no handoff or operator action remains. Only `review-B.md` existed at this dispatch.

- **F1 repaired:** reproduction commit `3d932842ad`, product fix `1294505d69`. The new single case exercises both trailing-slash and terminal-index source spellings after the slashless spelling has already been reached, including a query and fragment. It fails before the fix. Traversal now retains each reached pathname for URL resolution and normalizes only HTML lookup and final route membership. The two real adapters still use the same sole evaluator. No existing expectation was changed.
- **F2 repaired:** `3dabe5b905` supplies the advertised procedure. Before: the review's live listing reported `check-reachability.md MISSING` and the scan reported one missing catalog ID. After: the file exists and the scan reports `compliant=94 ... shape_findings=0`.
- **F3 resolved:** `13a4c43896` adds the design-required replacement sentence to the content-writer guide: “The site-package save check and satellite audit enforce reachability on rendered links, while `nav_routes` selects the header menu.” Before, the guide contained no replacement sentence. A dated note under the plan's Implementation notes records this previously omitted design step. The locked design was not edited.

### Repair evidence

Each cited log below was read back with `akrogon log`.

`check repair-b-f1-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-repair-b-f1-red-1793274113406-65619.log`

`check repair-b-f1-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-repair-b-f1-green-1793274124521-69807.log`

Both run `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'nested relative links'`. Red reports `/guides/ unreached: ["/guides/contact"]`, green passes the reproduction. The subsequent planned proof below runs after the final source change and includes the reproduction.

`check repair-b-f2-after: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-repair-b-f2-after-1793274145124-81968.log`

This runs the path-presence check and `bun run skills:scan`. The final configured verification repeats the scanner on the committed head.

### Planned proofs on the repaired head

- C1: `bun test ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts`, 2/2 pass. This planned proof was written by A and was not modified by B.
  `check repair-b-c1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-repair-b-c1-1793274191327-92028.log`
- C2/C3: `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only reachability`, all six original cases and the reproduction pass. The original audit refusal/linked-positive case and original graph cases are unchanged.
  `check repair-b-c2-c3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-repair-b-c2-c3-1793274191495-92030.log`
- C4: `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t 'nav_routes omission the home body does not link'`, 1/1 pass.
  `check repair-b-c4: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-repair-b-c4-1793274191554-92029.log`

`akrogon verify` returned `verify leaf 13a4c43896fb939f779e38d2a57e09edfd7cd33d: green`. Its configured cheap log is `implementation/check-cheap-1793274223807-102233.log`, read back in this pass. It includes current typechecks, zero skill-shape findings and a passing satellite fixture-network replay. No merge checks ran.

Recorded stage inputs and rendered output are unchanged by this repair. The evaluator is run from current source, as the design requires, and the configured replay tests that current consumer. Existing capture evidence is retained. No proof-command correction, expectation correction, new external action or paid run was needed.

The final repair diff contains only the evaluator, its reproduction case, the missing procedure and the required writer sentence. The worktree is clean. The reproduction commit has a full-path `Test-Change:` trailer citing F1 and criterion 3. No temporary helpers remain, no unresolved reusable Nit remains, and no lesson write is needed.

### Handed to A

None.

## 2026-10-29 merge — rejected top, handed to A

Attempt: `727b01cf-bf50-4fa5-b387-64d79d10601f`.
Rebase target: `7ecb37d31dc9091b175d1c8fc637f200e677d0df`.
Prior reviewed/repaired head: `13a4c43896fb939f779e38d2a57e09edfd7cd33d`.
Rejected rebased top and tested HEAD: `97cd1e559f76cfd18db395164071b3a1e6e5792b`.
Land-run ID: `9c1897a4-1ad3-4fe0-9bf6-48f7d9ea37fa`.
The command had already applied the rebase. The worktree is clean. B did not fetch, rebase, commit, change expectations or push in this merge pass.

### F4 — frozen renderer output no longer reproduces

Failing command, as invoked by the configured merge verification:

`akrogon verify --attempt 727b01cf-bf50-4fa5-b387-64d79d10601f`

Its framework command is `bun run framework:verify`, which runs `bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core`. The failing child command is:

`bun .claude/skills/dev-render-satellite/test/record-expectations.ts`

The run reports multiple frozen-version mismatches, including:

```text
[FAIL] expectations 1.0.0 reproduce on Bun 1.4.3: expectation mismatch 1.0.0 site-1
[FAIL] current source reproduces frozen 1.13.1: source output drifted from frozen 1.13.1 for site-1 (bump RENDERER_VERSION)
```

Source and causal trace: `record-expectations.ts` builds pooled fixture seeds through `buildFixtureSites` (`:989,994`), which calls `reconcileSiteContent`. This leaf makes that helper unconditionally append the home-body coverage list (`fixture-ctx.ts:462`), changing the input rendered by every frozen bundle. The leaf also changes the homepage-chain seed bodies/chrome consumed by package-mode expectations. The design explicitly requires existing frozen expectations and current-source output to remain reproducible. This is a reachable failure of the real merge verification, not a speculative case.

A must separate the audit fixture's new reachability coverage from the fixed inputs used to reproduce frozen output. Do not re-record the expected hashes or bump the renderer to hide a fixture-input change. The frozen-output constraint remains locked.

### F5 — injected photo-gate fixture page is unreachable

The other failing child command, exactly as configured, is:

`bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/`

Its failing unit is:

```text
(fail) package-era gates > criterion 4: a package site's ignored legacy design builds while pooled halts survive
RenderNetworkHalt: site site-1 audit: {
  "routes_checked": 13,
  "site_id": "site-1",
  "unreached": ["/thank-you-extra"]
}
code: NETWORK_BUILD_FAILED
```

Source and causal trace: `photo-gate.test.ts:255` injects `/thank-you-extra` after the common fixture build, without a `noindex` exemption or a rendered link. The package-era criterion-4 case calls the real `renderSites` at `:1792`, which now runs this leaf's reachability audit and refuses it. The extra page is excluded from photo eligibility by its kind, but that does not exempt an indexable page from reachability. Keep the photo-gate assertions and repair the fixture's link coverage. The existing `appendSitePagesCoverage` helper is available.

Narrow reproduction for A, retaining the original runner flags:

`bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/photo-gate.test.ts -t "criterion 4: a package site's ignored legacy design builds while pooled halts survive"`

Use the same pinned Bun environment as the rejected merge run (reported Bun 1.4.3). Reproduce F4 with the exact record-expectations command above. These are reproducing commands, not replacements for the required merge verification.

### Evidence and disposition

The original land run's kept log was read with `akrogon log`:

`implementation/check-verify-1793275270501-843491.log`

It records the real failing test name, the unreached route, the individual frozen/source mismatch scenarios, and exit 1 from `framework:verify:core` and `framework:verify`. Both failures have direct causes in this leaf's fixture and audit changes, so no unrelated-red retry or known-red comparison is warranted.

Causal inspection was retained as:

`check merge-b-causal-trace: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-merge-b-causal-trace-1793275385578-1125248.log`

The red requires fixture-input changes that preserve the locked frozen outputs and existing test expectations. It is handed to A under the merge skill's red-run ending. No mechanical repair or merge-verification rerun was attempted in B's pass. No external fixture, paid action, operator-only item or broadcast is involved.

### Handed to A

- F4: restore frozen-output reproducibility while keeping rendered audit fixtures reachable, without changing frozen expectations or the locked renderer-output exclusion.
- F5: link the photo-gate fixture's injected indexable page without changing its photo-eligibility assertions.

## 2026-10-29 check.review re-check — ready

Base: `7ecb37d31dc9091b175d1c8fc637f200e677d0df`.
Repair reviewed: `97cd1e559f76cfd18db395164071b3a1e6e5792b..f7fd13bd5936c6e4961568fac57fff936c418831`.
Verdict: **ready**. No new Fix, Nit or operator action. No code or test edits were made by B.

The report records no branch refresh, and the repair is exactly commit `f7fd13bd5936c6e4961568fac57fff936c418831` on the rejected merge top. No main commits were reviewed as repair. F1-F3 remain resolved and unchanged.

- **F4 cleared.** Frozen reproduction opts out of live reachability coverage, while audit-facing fixture builds retain it. Scenario clones receive coverage before their real renders/audits. The two package input pins are byte-identical to their paths in base `7ecb37d31d`, confirmed independently by B. No frozen renderer, expected hash, renderer version or product renderer changed. The real record-expectations runner still checks every frozen version, current-source drift and both existing scenarios.
- **F5 cleared.** The injected thank-you row now has the same `noindex: true` state as both real homepage-chain thank-you rows. B checked those actual sitemap rows. This is a sourced fixture correction, not an exemption added to the product rule. Existing photo-eligibility assertions remain unchanged. The full file still runs its cross-test injection and the previously failing real build/audit.
- **Verification accepted.** The report and prior merge entry together identify the rejected command, output, base/head, reproduction commands and green reruns. The focused F5 filter passed on the rejected head because it omitted the earlier injecting test. A therefore reproduced the real failure with the entire file. That change preserves the failing unit and necessary preceding mutation rather than replacing the tested outcome. The full-file red reports 26 pass/1 fail with `/thank-you-extra`; its green reports all 27 pass. F4's red and green run the complete expectation runner. Every green is later than the latest change to its runner/helper/fixture.

### Evidence read with akrogon log

- `check fixa-f4-repro: 1 implementation/check-fixa-f4-repro-1793275995116-1324191.log` — frozen versions and current-source output mismatch on the rejected head.
- `check fixa-f4-green: 0 implementation/check-fixa-f4-green-1793276111703-1341789.log` — all frozen versions, current-source 1.13.1 and both scenarios pass.
- `check fixa-f5-repro: 0 implementation/check-fixa-f5-repro-1793275998999-1326831.log` — the isolated filter passes, explaining why full-file context is necessary.
- `check fixa-f5-file-repro: 1 implementation/check-fixa-f5-file-repro-1793276015905-1327125.log` — the real previously rejected unit fails after the earlier injection.
- `check fixa-f5-green: 0 implementation/check-fixa-f5-green-1793276122266-1376810.log` — 27/27 full-file tests pass.
- `implementation/check-cheap-1793276176139-1385990.log` — configured verification on committed head `f7fd13bd59` is green, including the real fixture-network replay.
- `check recheck-b-input-provenance: 0 implementation/check-recheck-b-input-provenance-1793276326276-1411231.log` — both pins match the base, both real thank-you rows are noindex, and the repaired source-file timestamps precede the green proof runs.

All paths above are under this leaf. No proof was replaced by a helper-only check. Existing C1-C4 proof inputs are unchanged by this repair: the save-check test reads the live chain seed directly, the audit cases use their own factory, and content verify uses its own fixture. Those prior greens remain valid. No additional full suite or merge check was run during this re-check.

The affected runner's header and fixture-spine README were reviewed. No documented product behavior changed, and no AREA.md is changed or deleted. No lesson line is removed. No unresolved reusable Nit remains.

### Repair Test-Change trailers

All five trailers in the repair commit were checked against the actual diff. F4 justifies separating recorded inputs from live coverage, and the new pin files match the recorded base inputs rather than new expected output. F5's fixture metadata correction is supported by the real sitemap rows. No old assertion was removed, weakened or replaced.


```text
Test-Change: .claude/skills/dev-render-satellite/test/fixture-ctx.ts coverage moved out of reconcileSiteContent into opt-out coverSiteLinkGraph on buildFixtureSites, restoring frozen-expectation inputs (merge F4)
Test-Change: .claude/skills/dev-render-satellite/test/record-expectations.ts repro seeds opt out of coverage, scenario clones re-cover, seedPackageSites restores pinned recorded inputs (merge F4)
Test-Change: .claude/skills/dev-render-satellite/test/photo-gate.test.ts injected thank-you-extra carries noindex like real thank_you rows so the post-build injected page is not a required reachable route (merge F5)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/seed-pins/site-1/04-content/chrome.json recorded package-mode input restored over the covered chain seed (merge F4)
Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/seed-pins/site-1/04-content/pages/home.md recorded package-mode input restored over the covered chain seed (merge F4)
```

## 2026-10-29 merge attempt 4bcce633 — unrelated red, retry

Top/head: `f7fd13bd5936c6e4961568fac57fff936c418831`.
Base: `7ecb37d31dc9091b175d1c8fc637f200e677d0df`.
Land run `f480f191-3076-4076-be50-518cca50b52a` failed in `bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`:

```text
[FAIL] fixture scroll-reveal: expected pass, failures: native:scenario:hero/bar-fill
native:scenario:hero/bar-fill — opacity end: expected 1, got 0.25
```

The original retained merge log `implementation/check-verify-1793276673604-1428800.log` was read with `akrogon log`. Other parity failures are deliberately broken fixtures; the scroll-reveal expected-pass case causes this command's exit 1. The remote-image failure-looking output belongs to its control test, which completes successfully, and is not another failing command.

The leaf changes no `dev-build-astro` file, parity fixture, parity command or runner. Its only package-script edit adds the reachability test to the homepage-design suite. The worktree is clean on the recorded top. There is no plausible cause in this diff for the parity failure.

As required by merge Shared endings, B launched exactly one unchanged-head retry: `akrogon verify --attempt 4bcce633-26df-487d-851c-94b9ad9d4d9d`, run `56c58413-3ea7-4bdb-ae57-c080739f9537`. The result is recorded below when complete. No code, expectation or test edit is part of this retry.

### Retry and base comparison — merge remains blocked (F6)

The unchanged-head retry `56c58413-3ea7-4bdb-ae57-c080739f9537` completed red:

`akrogon verify --attempt 4bcce633-26df-487d-851c-94b9ad9d4d9d`

Retained log, read with `akrogon log`:
`implementation/check-verify-1793277014414-1651622.log`.

The original scroll-reveal case passed this time, but the same parity command failed another expected-pass case:

```text
[FAIL] forced-fallback:scenario:faq/open — opacity end: expected 1, got 0
[FAIL] fixture interaction-triggered: expected pass, failures: forced-fallback:scenario:faq/open
test:variant-parity | Exited with code 1
```

B then ran the required comparison on the unchanged top:

`akrogon verify --attempt 4bcce633-26df-487d-851c-94b9ad9d4d9d --known-red`

Comparison run `a085bffb-102b-4fcd-80ff-cf32ad68f6c0` exited 1. It reused the completed green base verification `2fc8ff6e-e458-45d4-82f8-8913021a8a9b` for base `7ecb37d31dc9091b175d1c8fc637f200e677d0df` and printed:

```text
verify merge 7ecb37d31dc9091b175d1c8fc637f200e677d0df: green
verify known-red f7fd13bd5936c6e4961568fac57fff936c418831: fail
```

Base log read with `akrogon log`:
`/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-content-output/part-label-headings/implementation/check-verify-1793275010055-609307.log`.

The base runner completed its full core stage with exit 0 and explicitly passed both `fixture interaction-triggered` and `fixture scroll-reveal`. The compared head logs are complete and show genuine expected-pass fixture failures, not only expected negative-fixture diagnostics. This is not an agreed base red. No seed-issue report was filed under the known-red rule.

**F6: required merge verification is still red.** Rebase target remains `7ecb37d31dc9091b175d1c8fc637f200e677d0df`; rejected head remains `f7fd13bd5936c6e4961568fac57fff936c418831`. The leaf has no changes in the parity implementation or fixtures, so no product cause is attributed to this leaf. Nevertheless the required check has not passed and the base evidence cannot waive it. This is a verification blocker rather than a newly proven reachability defect.

The failing configured verification runs `bun run framework:verify`; the exact failing child is:

`bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`

That command is A's narrow reproducer. Preserve all existing cases and assertions. Any proof-command correction must follow the plan.synthesis equivalence rule and retain the same observed outcomes. Do not rerun the whole merge suite in check.fix. The rejected merge environment used pinned Bun 1.4.3.

B made no code change, commit, fetch, rebase or push. The worktree is clean. No green merge receipt exists for this attempt, so no merged gate or broadcast ran. F4/F5 remain resolved.

### Handed to A for this attempt

- F6: reproduce and resolve the parity command's expected-pass failure, or supply a permitted equivalent proof-command correction with its required evidence. Record the rejected base/head and red/green results for B's re-check.

## 2026-10-29 check.review re-check 2 — ready, unchanged head

Base: `7ecb37d31dc9091b175d1c8fc637f200e677d0df`.
Prior rejected and current reviewed head: `f7fd13bd5936c6e4961568fac57fff936c418831`.
Verdict: **ready for a new merge verification**. The repair diff is empty, the worktree is clean, and no refresh occurred. There are no new commits or Test-Change trailers to review. F1-F5 remain resolved.

The report's second check.fix entry records the rejected base/head, both animation failures, the failing comparison and the exact narrow rerun command:

`bun .claude/skills/dev-build-astro/scripts/verify-variant-parity.ts --self-test`

A's unchanged-head run passed the full self-test, including `fixture interaction-triggered`, `fixture scroll-reveal`, the negative-fixture checks, the bare-import browser check and the failure-output check:

`check fixa-f6-repro: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-fixa-f6-repro-1793277262185-1977035.log`

B read that retained log with `akrogon log`. The prior red evidence remains `implementation/check-verify-1793276673604-1428800.log` and `implementation/check-verify-1793277014414-1651622.log`, already read and recorded in the preceding merge entry. The same parity command therefore has inconsistent observed results on the unchanged code. The root cause of the animation timing difference has not been established. No expectation, case, runner argument or proof command was changed, and no product repair is claimed.

F6's handoff is satisfied by the recorded narrow rerun under the unrelated-red retry rule. That pass does **not** replace the failed merge receipt or establish that the next parallel merge run will pass. The next merge attempt must run its configured full verification and obtain its own green receipt. No known-base-red waiver or seed-issue filing is justified.

The configured leaf receipt at this exact head remains green (`implementation/check-cheap-1793276176139-1385990.log`, read back), and C1-C4 evidence remains current because no code, test, fixture, config or lockfile changed. B inspected the unchanged parity command's documented checks and scope, then independently confirmed the empty diff and clean status:

`check recheck-b-f6-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-package-seams/rendered-reachability/implementation/check-recheck-b-f6-final-1793277368779-2106322.log`

No documented behavior changed. No AREA.md, lesson line, test assertion or recording changed. No new Fix, reusable Nit, operator action or live operation arose in this empty repair diff. B made no code edits, commits or test reruns during this re-check.

## 2026-10-29 solo merge rebase

Attempt: `57991c3b-e6c3-4fe2-9bd6-9521e1598892`.
Prior reviewed base: `7ecb37d31dc9091b175d1c8fc637f200e677d0df`.
Prior reviewed head: `f7fd13bd5936c6e4961568fac57fff936c418831`.
Fetched target: `origin/main` at `ce138ba63478e5b7c7b2ef732d08e257042187dc`.
Resolved head: `80d3383bb9eb240101a01873853fe05abbf05493`.

The clean branch was rebased onto the fetched target. One conflict in `chrome-copy-instruction.md` was resolved by preserving upstream's distinct label/prose comparison rules and deleting only this leaf's obsolete section-root home-link requirement. The later replacement rendered-reachability sentence is retained. No test expectation was changed.

B computed and read:
`git range-diff --no-color 7ecb37d31dc9091b175d1c8fc637f200e677d0df..f7fd13bd5936c6e4961568fac57fff936c418831 ce138ba63478e5b7c7b2ef732d08e257042187dc..80d3383bb9eb240101a01873853fe05abbf05493`.

`check merge-solo-range-diff: 0 implementation/check-merge-solo-range-diff-1793278275486-2651043.log`

The range comparison has 14 equivalent commits and only the documented conflict adaptation in the section-root deletion commit. The worktree is clean. The installed retired-lesson helper reported `none`:

`check merge-solo-retired-lessons: 0 implementation/check-merge-solo-retired-lessons-1793278275209-2650961.log`

This rebase record was written before starting verification. Full merge verification follows on the resolved head under the same attempt.

### Solo merge verification — green

`akrogon verify --attempt 57991c3b-e6c3-4fe2-9bd6-9521e1598892` completed successfully on resolved head `80d3383bb9eb240101a01873853fe05abbf05493` (run `ff8e26c1-5c6c-4590-b926-2075ecd476d9`).

`verify verify: 0 implementation/check-verify-1793278545036-2653200.log`

B read the retained log with `akrogon log`. Both configured stages passed: cheap exit 0 and core exit 0. The full run explicitly passed the previously inconsistent interaction-triggered and scroll-reveal parity fixtures, current-source reproduction of frozen renderer 1.13.1, and all renderer tests. This closes F6 for the tested top using the required full merge receipt, not the earlier narrow run. No advisory command is configured.

`akrogon phase rendered-reachability merged --slot B --check --attempt 57991c3b-e6c3-4fe2-9bd6-9521e1598892` returned `ok`, accepting the receipt, ancestry and Test-Change trailers. The completion context includes the briefs of rendered-reachability, menu-photo-release and package-era-gates under satellite-package-seams, all read by this seat. The tested head is ready for the command-owned fast-forward landing.
