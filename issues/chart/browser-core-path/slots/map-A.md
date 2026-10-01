# Map A: seeds #110-#115 (main 1d690f22e, 2026-10-01)

## #110 browser-core global path
- True: `browser-policy.ts:603-624` allows only `<repoRoot>/.claude/browser-core/scripts/browser-core.mjs`. `node ~/.claude/skills/browser-core/...` is `raw-browser-core` (fixtures `classifier-cases.json:226-231`). `node $B` is unrelated, by accepted design D11 (`issues/closed/browser-core-runtime/policy-segments/plan.md:17`), and the connector's own ENTRY pin relies on it (`connectors/browser-automation.md:100,107`).
- False: repo SKILL.md says checkout-only, no install (`.claude/browser-core/SKILL.md:8,123`). The seed quotes the stale global copy `~/.claude/skills/browser-core/SKILL.md` (July/Sept 8). Installers were deleted in e054e3017.
- Lock L1: `issues/closed/browser-core-runtime/in-repo-adapter/design.md:6-7,22` operator "4a": in-repo adapter, "Foreclosed: global copy with capability verification", "no copies to ~/.claude/skills or ~/.codex/skills". Prior report #13 had the same ask.
- Root mechanism: the stale global `browser-core` skill is still installed and is the only registered skill named browser-core (Skill tool allowed, `browser-policy.ts:680`). Its text tells agents to run the blocked path.
- Forks: (1) uphold L1 or reverse it (the seed's Expected reverses it). (2) If upheld, how stale global copies are retired and how agents find the repo adapter (block message naming the exact allowed command, a repo-level skill). (3) Whether `$VAR`/`bun <path>` spellings stay unchecked (D11).
- Pitfalls: allowing the global path brings back version drift and old personal-profile scanning (L4 `dedicated-profile/design.md:9-10`). Hook edits regenerate checksums.json.

## #111 Formspark uploads via R2
- True: `runtime: static` cannot carry a Worker. `wranglerConfigFromProject` (`deploy-core.ts:623-636`) and the shared `renderWorkersStaticAssetsConfig` (`_shared/libraries/cf-workers-deploy/index.ts:94-113`) emit no main or bindings. Prep and go-live overwrite hand edits silently (`deploy-core.ts:1857,3038`). Review wrapper forwards all to ASSETS (`kit/lens-review-worker.mjs:29-56`).
- Stale: "only allowed main is Lens" is false. Merged `runtime: emdash` renders main plus R2 (`emdash-profile.ts:35,93-118`). Wrangler pin is 4.143.1, not 4.54.0.
- New conflict: Formspark rule `named-inputs` (required) forbids the unnamed file picker (`formspark/INDEX.md:36-41`). page-assembly step 6 never passes `field_mapping` (`page-assembly.md:200`), so the seed's trigger has no producer.
- F7 is real and separate: CSP script-src never gets unpkg (`security-hints.md:35-134`) and `_headers` ships it enforced (`deploy-core.ts:1232-1281`). Every static site with analytics headers and Botpoison blocks the Botpoison SDK. Shipped-site defect.
- Locks: emdash deploy 1a "static is the default and is unchanged", "Foreclosed: separate EmDash deploy skill" (`issues/open/emdash-cms/emdash-runtime/emdash-deploy-profile/design.md:7`). Formspark one submission owner, AJAX retired (`formspark-submission-owner/design.md:5-6`, `ajax-mode-retirement/design.md:5`). forms.yaml single writer.
- Forks: (1) deploy shape: new runtime value or app-worker block vs extending the shared renderer. (2) review composition (wrapper hands /api/* to app or app wraps wrapper, `assertReviewConfig` needs run_worker_first true). (3) declaration: form-level `file_upload` in forms-config (version bump) and where the file field is declared. (4) abuse controls (bot check on upload, rate limit, lifecycle). (5) EmDash sites in scope or not.
- F7 forks: allow unpkg plus Botpoison API host when botpoison is declared, or self-host the SDK. Ordering problem: analytics security-hints runs before forms exist.
- External operations needing proof before handoff: real R2 bucket, Workers deploy with main plus bindings, real Formspark submission, Botpoison API host.

## #112 GA4 begin_checkout
- The framework has no Shopify storefront or checkout code. The analytics skill maps `begin_checkout` generically (`goal-event-mapping.md:38`) and says Shopify uses `analytics.subscribe()` "in theme.liquid" (`:246`, `docs/analytics-tracking.md:455-470`), which is wrong (that API runs in the custom pixel sandbox). The Face Med Store pixel-only section was model-written.
- `ecommerce_platform` has no headless value (`kit/goals-schema.yaml:155-160`).
- Locks: MPA only (`astro-mpa-default/astro-mpa-generation/design.md:6`), so a storefront push must hold the redirect. GTM changes go through the container import serializer (`offer-analytics-join/design.md:26-27`). Referrer conditions were foreclosed for the lead trigger (`thank-you-lead-trigger/design.md:6`), which collides with the seed's workaround. Ecommerce belongs to a later akrogon shop addon (`issues/chart/emdash-cms/CHART.md:38`).
- Forks: (1) framework fix now vs the future shop addon. (2) who sends begin_checkout (storefront click, pixel, both) and dedupe key. (3) redirect wait cap.
- Evidence gap: one Realtime run per case, full-week check due 2026-10-08.

## #114 Headless Shopify indexing and Merchant Center
- No `theme-redirect.liquid`, headless guide, merchant feed route or Merchant Center text exists in the framework, in history either. All in consumer see-beyond. Astro side already handles noindex/canonical (`pattern-layout-template.astro:54,78-79`).
- Fork: (1) create a headless Shopify kit or guide in the framework now vs the shop addon (same as #112 fork 1). Then snippet content (noindex only), feed image policy, Merchant Center guide scope.
- #112 and #114 share one destination question: does headless Shopify live in the framework or the shop addon.

## #113 deploy-core gate-wiring hangs
- Real robustness bug. `captureSite` (`dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:574-608`) launches Chromium with no launch timeout, waits `Promise.all(pending)` on `res.body()` with no bound (`:534`), closes the browser in finally with no bound (`:605`), has no crash handler. Each test launches 2 browsers under a 300 s budget (`deploy-core.test.ts:6751-6765`). Leaked browsers and unawaited `server.close()` (`:134`) load the next tests.
- Destination: a crash fails fast with the browser error, and a loaded full run finishes without timeouts.
- Forks: none material. Bounds and crash handling are the fix. Pitfall: raising timeouts or retries hides crashes.
- Independent of #115. It only matters to #115 if `test:cf-workers-deploy` stays in a blocking gate.

## #115 framework:verify gate revamp
- Stale: all 9 red areas have fix commits (c5ff8786e, 653e3c604). `framework:verify` exited 0 at the emdash-conversion merge. Test file count is 283 `*.test.ts`, not 101 (hooks 129, satellite about 75).
- Still true: `framework:verify:core` is a 72-step `&&` chain (`package.json:94`). `checks` = parity, contracts, test, test_changed, selftest. `test_changed` does no path selection. No `merge_checks` (e9b0104bd parked framework:verify "until #115 designs the gate"). No CI runs tests (`.github/workflows/release-branch.yml` only publishes). 4 open briefs name `framework:verify` in criteria (emdash-kit, emdash-launch, emdash-conversion, emdash-content-fixes).
- Still open product defect: satellite `sites` has no cap while the planner halts at 6 contact pairs (`satellite-network-config.schema.json:865-868`, `network-plan.ts:705`). The fix shrank the test instead.
- Locks: Biome lint whole-repo, "Foreclosed: changed-files-only gating" (`legacy-scripts-retirement/root-linter/design.md:9`). Akrogon test bar 1a/2a/3a (akrogon `issues/chart/realistic-fix-bar/forks/test-bar.md:39-43`). Failed checks and named criteria always block (akrogon `fix-bar.md:32`). Live-session tests stay out of core (`batch-lane-trace/design.md:31`).
- Seed's charting requirement: research current testing methodology with sources before planning (test impact analysis, run-all runners, post-merge main checks).
- Forks: (1) gate composition checks vs merge_checks vs advisory. (2) leaf criteria stop naming framework:verify. (3) area selection by changed paths (reconcile with lint lock). (4) run-all-and-report runner. (5) post-merge or nightly main run, where it runs (no CI today, needs Chromium). (6) audit of 72 steps and 283 files: keep, merge, advisory, delete. (7) fixture durability (derive indices from source). (8) satellite sites cap defect: separate leaf.
- This is the largest item and has a research requirement. It is its own chart.

## Proposed split (by destination and speed)
- C1 browser-core-path (#110): one fork, uphold or reverse L1. Fast.
- C2 deploy-capture-hang (#113): no material fork. Direct item, hands off fast.
- C3 botpoison-csp (#111 F7): shipped-site defect, one or two forks. Fast. Split out of #111 because it affects every live Botpoison site now.
- C4 form-uploads (#111 rest): several forks, needs real Cloudflare and Formspark probes. Slow.
- C5 headless-shopify (#112, #114): one shared first fork (framework vs shop addon) can close or defer both. Fast to answer.
- C6 test-gate (#115, plus satellite sites cap as a leaf): research-heavy, slow.
- Dependencies: none real. C6 consumes C2 only if deploy tests stay in a blocking gate.
- Note: splitting F7 out of #111 means #111's identity has one completion owner. F7 would need its own GitHub issue or stay inside C4's owner. Prefer: C3 as a leaf under #111's owner issue, parallel to the upload leaves.
