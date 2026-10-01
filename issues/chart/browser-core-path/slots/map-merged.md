# Merged map: seeds #110-#115 (main 1d690f22e, 2026-10-01)

Sources: map-A.md, map-B.md. No seed has an existing owner in leaf sources or chart intakes (A,B).

## #110 browser-core global path
- F1 (A,B): the global path is blocked and only `<repoRoot>/.claude/browser-core/scripts/browser-core.mjs` is allowed (`browser-policy.ts:603-624`). `node $B` is unclassified (A: accepted limitation D11, `issues/closed/browser-core-runtime/policy-segments/plan.md:17`, and the connector's ENTRY pin relies on it).
- F2 (A,B): the seed's Expected reverses lock L1 (`issues/closed/browser-core-runtime/in-repo-adapter/design.md:6-7,22`: "Foreclosed: global copy with capability verification").
- F3 (A): the seed quotes the stale global `~/.claude/skills/browser-core/SKILL.md`. The repo SKILL.md says checkout-only (`.claude/browser-core/SKILL.md:8,123`). The stale global skill is still installed and is the only registered skill named browser-core, so agents follow it into the block. Prior report #13 asked the same.
- Forks: O110.1 (A,B) uphold L1 and fix discovery and diagnostics, or reverse L1 with one canonical global source and an update owner. O110.2 (A,B) treatment of unresolved shell indirection. Do not promise full shell enforcement (B).
- Destination (B): the sanctioned adapter works through the hook and connector without shell tricks, and the hook names the allowed command.

## #111 Formspark uploads via R2
- F4 (A,B): `runtime: static` cannot carry a Worker. Prep and go-live regenerate static config (`deploy-core.ts:1852-1857,3034-3038`). The seed's "only allowed main is Lens" is stale because merged `runtime: emdash` renders main plus R2 (`emdash-profile.ts:35,93-118`, lock `emdash-deploy-profile/design.md:7`).
- F5 (A,B): the unnamed file picker conflicts with Formspark rule `named-inputs` (`formspark/INDEX.md:36-41`). forms.yaml has no upload field (`forms-config.md:33-46,76`).
- F6 (A,B): Botpoison CSP gap is real for static sites with enforced analytics headers (`security-hints.md` never adds unpkg, `_headers` written enforced at `deploy-core.ts:1232-1281`). It can ship independently and first. Botpoison API host still needs measurement.
- F7 (A): page-assembly never passes `field_mapping` (`page-assembly.md:200`), so the seed's trigger has no producer on local-business-website. Wrangler pin is 4.143.1, not 4.54.0.
- F8 (B): satellite contact forms send nowhere by lock (`publisher-identity-contact/contact-page/design.md:8`) and must not gain uploads.
- Forks: O111.1 (A,B) deploy shape: upload handler in the site Worker through an explicit deploy capability, or a separate upload Worker. O111.2 (A,B) review composition with Lens (A: `assertReviewConfig` needs run_worker_first true). O111.3 (A,B) declaration and build attach point. O111.4 (A,B) storage access, retention, abuse controls (B: public bearer links vs expiring private links). O111.5 (A,B) Botpoison CSP: CDN allowlist vs self-host. O111.6 (A) EmDash sites in or out.
- Operation proofs needed before handoff (A,B): real R2 bucket, Workers deploy with main plus bindings, real Formspark submission, Botpoison API origin.

## #112 GA4 begin_checkout
- F9 (A,B): the framework has no Shopify storefront or checkout code. The Face Med Store section was model-written from generic hints (`write-deliverables.md:104-118`, `goal-event-mapping.md:242-268`).
- F10 (A): the hint says `analytics.subscribe()` "in theme.liquid" (`goal-event-mapping.md:246`, `docs/analytics-tracking.md:455-470`), which is wrong because that API runs in the custom pixel sandbox. `ecommerce_platform` has no headless value (`goals-schema.yaml:155-160`).
- F11 (B): the weekly `begin_checkout >= purchase` inequality is not a sound contract. Evidence is one Realtime run per case, full-week check due 2026-10-08.
- Locks (A,B): GTM import serializer (`gtm-import-boundary/design.md:7`, `offer-analytics-join/design.md:27`). A: MPA only, so a storefront push must hold the redirect (`astro-mpa-generation/design.md:6`). A: referrer conditions were foreclosed for the lead trigger (`thank-you-lead-trigger/design.md:6`), which collides with the seed's workaround. B: keep fail-closed consent (`us-jurisdiction-default/design.md:5`).
- Forks: O112.1 (A,B) who sends begin_checkout (storefront, pixel, both) and the dedupe key. O112.2 (B) evidence and acceptance: per-event reproduction, and whether existing consumers get migration guidance.

## #113 deploy-core capture hangs
- F12 (A,B): unbounded waits in `captureSite` (`unchanged-output.ts:534` response bodies, `:605` browser close), server started outside cleanup (B `:584`), no crash handler (A), two browsers per test under 300 s (`deploy-core.test.ts:6751-6765`).
- F13 (B): the root cause is not reproduced. Trace stages before choosing a remedy. Raising timeouts or retries hides crashes (A,B).
- Forks: O113.1 (B) how many gate-wiring cases need a real browser, keeping the loaded-asset guarantee (`offer-join-deploy/design.md:9,93`). O113.2 (B) browser per capture vs shared browser with isolated contexts, after tracing. A rated these not material. A now accepts O113.1 as material because it changes coverage.
- Independent of #115 (A,B).

## #114 headless Shopify indexing and Merchant Center
- F14 (A,B): none of the named artifacts exist in the framework or its history. They are consumer artifacts (see-beyond). Ecommerce is deferred to a later addon by operator lock (`issues/chart/emdash-cms/CHART.md:38`).
- Forks: O114.1 (A,B) delivery owner: consumer fix, a bounded framework headless-Shopify guide or template, or the later ecommerce addon. O114.2 (B) storefront exclusion via noindex vs canonical, with theme-scope proof for checkout pages. O114.3 (A,B) feed image handling and Merchant guide scope, account policy items stay guidance.
- (B) #112 and #114 share Shopify context but no dependency. A withdraws its proposal to chart them together.

## #115 framework:verify gate revamp
- F15 (A,B): 72-step `&&` chain (`package.json:94`), checks are parity, contracts and selftest, no merge_checks (e9b0104bd), 283 `*.test.ts` not 101. No CI runs tests (A).
- F16 (A): all 9 red areas have fix commits (c5ff8786e, 653e3c604). F17 (B): in this checkout lint stops on nested worktree Biome config, and typecheck and renderer-colour fail on missing `markdown-it`, so a dependency-clean baseline is needed before classifying failures.
- F18 (A,B): the satellite size defect is still open. A: `sites` has no cap while the planner halts at 6 contact pairs. B: config allows package sizes 5, 10 and 15 (`satellite-network-config.schema.json:67`) against 6 pairs (`satellite-vocabulary.ts:36,66`), and no-replacement allocation is locked (`contact-page/design.md:8`).
- Locks (A,B): Biome whole-repo, "Foreclosed: changed-files-only gating" (`root-linter/design.md:9`). A: akrogon test bar 1a/2a/3a and "failed checks and named criteria always block". 4 open emdash briefs name `framework:verify`.
- Forks: O115.1 (A,B) outcome inventory and keep/advisory/delete rule. O115.2 (A,B) blocking gate composition and budget. O115.3 (A,B) changed-area selection: explicit ownership vs impact analysis. O115.4 (A,B) run-all reporting, post-merge or nightly main run, who acts on red. O115.5 (A,B) correcting existing leaf criteria through the lifecycle owner. B: `issues/config.yaml` changes are an operator step on main, not a leaf.
- Seed requirement (A,B): research testing methodology with sources before planning.

## Split (A,B)
One chart per seed, each its own completion owner. No real dependencies between charts.
| Chart | Seed | Speed |
|---|---|---|
| browser-core-path | #110 | Fast. One decision round. |
| capture-hang | #113 | Fast. Trace, then bounded repair. |
| headless-shopify-search | #114 | Fast first question (who owns it). May close as consumer or addon work. |
| checkout-event-owner | #112 | Medium. Needs measurement. |
| form-uploads | #111 | Slow. CSP leaf ships first, uploads need real Cloudflare and Formspark proofs. |
| verify-gate | #115 | Slow. Research and audit first. |
