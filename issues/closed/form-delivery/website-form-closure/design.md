# Design: website-form-closure

## Binding decisions, verbatim

Source: issues/chart/form-delivery/forks/website-proof.md (Taken, A's picks under full autopilot 2026-11-12), corrected by the operator's 2026-11-12 answers (forks/signposts.md "Operator answers") and by issues/chart/form-delivery/slots/website-proof-final-shape-4.md, website-proof-final-shape-5.md, website-proof-final-shape-6.md and website-proof-final-shape-7.md after the consultants' focused checks.

### Transport

Static POST, with the Botpoison SDK as sole submitter, as today. No AJAX branch. Merged decision `issues/closed/formspark-static-lead/ajax-mode-retirement` stands. Rejected: a kept AJAX branch with its own CSP contribution (a schema branch and a doubled matrix for every CSP and validation change).

### The check

One headless Chromium run over a built `dist`, served with its `_headers`, launched through `_shared/libraries/browser-owner/index.mjs` `launchTestBrowser` (as `deploy-core` already does). It visits every built page once. On every in-scope form it fills fields by input `type` and `required` and submits. Verdict: it fails when a submit does not produce exactly one POST to that form's own `action`, when a form carrying `data-botpoison-public-key` posts without a `_botpoison` field (the SDK did not run, so Formspark drops the lead), when a form could not be filled and submitted, or when a navigation or submit wait times out; each is a finding with its own reason. Every `securitypolicyviolation` is listed in the report, and those on a failing form's page are attached to that finding as its cause; a violation alone never fails the run. Reason (proof K9): Stopsol's local dist has `img-src` violations for `data:` URIs on 30 of 33 pages while its form delivers, so failing on any violation would block a working site (signpost 6a); #587 still fails, because the blocked challenge stops the POST. In scope: forms with an absolute `https` `action` and method POST. Out of scope, named in the report: GET forms, forms with a file input. Violations are collected through a binding installed before the first navigation: a CSP-blocked request never reaches the request interceptor, and a submit navigates away, so in-page state read afterwards is lost (proof K1). The policy comes from `dist/_headers` through `_shared/libraries/csp/effective-policy.ts` `readHeaderPolicies`, never a copied literal. A dist with no `_headers` runs with no policy and the report says so. The shared `_shared/libraries/static-http.mjs` `serveStatic` is not changed; other gates use it. Rejected: failing on any violation (K9); teaching `write-policy.ts` about every transport; a targeted route that refuses form edits.

### Botpoison replies

The run serves a committed recording of `@botpoison/browser@1.2.0` (source `https://unpkg.com/@botpoison/browser@1.2.0/dist/index.js`, capture date and `curl` command in the file) for any `unpkg.com/@botpoison/browser*` request, answers `https://api.botpoison.com/challenge` with a reply built to the SDK's own validator (`payload.nonce` and `payload.modulus` strings, `modulus` base64 because the SDK decodes it with `atob`, `payload.squarings` a small number, `algo` absent or `sundial`) and `/session` with 200. Any other external request is aborted and listed. Reason: no Botpoison key exists for a recorded challenge, and the property under test is the CSP and the single POST, not Botpoison acceptance. A consultant run of the real SDK 1.2.0 with such a reply (squarings 5) showed no violation, one `/challenge`, one `/session` and one POST carrying `_botpoison`. The framework stub `_shared/subroutines/validation/fixtures/formspark/botpoison-stub.mjs` is not used: it contacts no `api.botpoison.com` URL, so it never exercises `connect-src` (proof K5).

### No live submit

The run never submits live. Provider-side acceptance (spam filter, allowed domains, Botpoison secret pairing) is outside its claim, and its report says so.

### Attachment: deploy routes

- `dev-cf-workers-deploy/scripts/deploy-core.ts` runs the check only on calls that mutate; dry-run and unconfirmed calls are unchanged, so `planned_cutover_not_confirmed` and skipped evidence stay as today.
  - `runBringUp`: after the join and `runEmdashBringUp` returns, before `assertWranglerVersion`, when not dry run.
  - `runReviewDeploy` (no join or EmDash branch): after `readProjectConfig`, before `resolveTransportRemote` and the `deploy.yaml` and wrangler-config writes, when not dry run.
  - `runGoLive`: after the join return and after the unconfirmed or dry-run return, before the upload and media kit checks and `turnReviewModeOff`; skipped on runtime `emdash` by a runtime test at the call.
- The dist is `path.join(project_root, assetsDirectoryFor(config.worker))`, the directory wrangler uploads. A missing or empty dist halts `FORM_DELIVERY_DIST_MISSING` with the remedy "run the canonical build"; findings halt `FORM_DELIVERY_FAILED` with them in the halt details.
- Seam: a `verifyFormDelivery` member on `BringUpDependencies`, `ReviewDeployDependencies` and `GoLiveDependencies`, defaulting to the real run.
- `.build-published.json` is not used: Stopsol's copied `build-origin.cjs` predates b3b7bc3891 (2026-10-07) and writes no published record, so requiring it would block a working consumer.
- Reason: every website build reaches a client or production only through these three routes before go-live, and the client-review fix loop ends in `review-deploy`.
- Limit: Workers Builds rebuilds remotely from the commit; the check tests the local dist of that source. A stale local dist is the same gap go-live's `readPublishedCspHeader` already has.
- Rejected: a `dev-build-astro` registry gate (`apply-change` dispatchers carry no `project_path`, so it fails `GATE_INPUT_UNBOUND`, and `${dist_root}` needs an in-dispatch build, which blocks foundation repairs and EmDash stored-value fixes); a deploy-prep attachment (`review-deploy` never runs prep); a `targeted/apply-site-annotations` attachment (redundant with `review-deploy`); moving `csp-freshness` into the registry.

### Attachment: post-go-live changes

`test-verify/subroutines/verify/remediation-coverage.md` INTEGRITY CHECK runs the CLI over the dist right after its existing `npm run build`, and findings FAIL the verification on a static runtime; the EmDash branch is unchanged. The subroutine runs only in `website/technical-seo-fix` `verify-applied-fixes`, so scope is website by construction and the reading is post-build. No compile runs there: a form a targeted edit adds has no `forms.yaml` writer, so the failure names the page, form and cause, and the remedy (see Producer) is the operator's. Rejected: a closing step in `targeted/apply-change` (it reads a pre-change dist, so an edit adding the first form skips it; it has no website scope; its compile inputs and form declaration have no source). Limit: post-go-live rebuilds through `dev-build-astro` routes shipped by a manual push outside a blueprint are unchecked (chart Off route).

### Scope

`deploy-core` runs the check only when the workspace named in `project_config_path` (`.spec/workspaces/<workspace>/infrastructure/deploy.yaml`) is `website` and runtime is `static`. Landing-pages deploys are untouched by that guard, join-offer deploys by the `runJoin*` returns in `runBringUp` and `runGoLive` (`runReviewDeploy` has no join branch, so the guard is its only scope); the CLI carries no scope logic. `remediation-coverage` is website-only by its single caller. Extending to landing pages is a pending N4 late item. EmDash is skipped: EmDash projects have no forms and `dev-build-emdash` `convert` refuses declared forms. Residual: a hand-written undeclared form in an EmDash project.

### Producer: compile before the build that ships

`phases/build-verify` runs the `phases/setup.md` "Pre-build CSP policy" compile (referenced, not copied) immediately before `astro build`, only when `csp-policy.json` exists in the project (a compiler-owned site) and the handoff carries `forms_path`; `--forms` is passed when the file at `forms_path` exists. Inputs: handoff-carried `forms_path` (new optional key, the manifest at `/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`), `analytics_config_path` (exists) and `font_delivery_path` (new optional key, same meaning as on `phases/font-setup`); the three keys travel together in every handoff that carries `forms_path`. Each of `--forms`, `--analytics` and `--font-delivery` is passed only when its file exists (`write-policy.ts` exits 1 on a flag naming a missing file, and a site without a font note is normal). `font_delivery_path` points at `/.spec/workspaces/[workspace]/deliverables/design/components/[project]/_font-delivery.json`, beside `_component-map.json` (`design-create-components/kit/contracts.md` "_font-delivery.json"). No `--embed` is passed: embed notes have no writer or defined location in the skills. No narrowing: the compile keeps the previous `csp-policy.json`, `public/_headers` and, when it exists, `src/emdash/csp-policy.json` (the worker's imported policy, written by setup's EmDash second run), and when the new Content-Security-Policy header drops any source the previous header granted under a directive it restores all of them, reports the dropped directive and source pairs and continues the build with the previous policy. The comparison is on effective permissions, not producers: `compileCsp` renders only directive and source, so a grant recorded under an old producer such as `live-headers` and recompiled under `botpoison` is the same permission (consultant B, check 7 F11, a run of `toPolicyFile` showing identical headers). Reason: clinique-la-roya's policy carries a `live-headers` producer the current compiler does not emit, so a stop would block every redirect rebuild there with no remedy (D P1); a form the previous policy blocks is still caught by the form check. On a first build nothing can drop, because the new phase's inputs are a superset of the setup compile's. An intentional removal (a deleted form or embed) therefore does not narrow the policy through this compile; it is reported, and narrowing goes through the `phases/setup.md` compile. `local-business-website`, `national-brand-website`, `ecommerce-website` and `global/_template` add one phase `development-build-verify` (route `build-verify`) right after `development-forms-declaration`, carrying the three keys, and `extensions/redirect-continuity/extension.yaml` `redirect-rebuild` carries them too, so its freshness check and compile see the same inputs after go-live. `post-build-gate` on that route then runs `csp-freshness` with `forms.yaml` present.

- Reason: today `forms.yaml` is written after the only build and nothing recompiles before `bring-up` (render-verify, seo-validation and prep follow; prep never writes `_headers`), so a new site with a Botpoison form ships without the grants. `write-policy.ts` already compiles the Botpoison and Formspark grants from `forms.yaml` (proof K10).
- Callers: route `page-assembly-finalize` runs `phases/build-verify` before `forms.yaml` exists and carries no `forms_path`; `redirect-rebuild` compiles with the full inputs and the drop stop; a hand-written `_headers` site has no `csp-policy.json` and is never rewritten (signpost 6a).
- The `phases/setup.md` compile stays; it serves the builds before forms exist.
- Remedy on a form failure: on a compiler-owned site, declare the form and rebuild through route `build-verify` with `forms_path`; on a hand-written site, grant the origins in `public/_headers`.
- Rejected: passing embed notes by discovery (no location exists); an unguarded compile (rewrites a live site's `_headers` to baseline on `redirect-rebuild`, and a hand-written file anywhere); merging forms-declaration into route `page-assembly-finalize` (contradicts `issues/closed/forms-declaration-route/forms-declaration-route/design.md`, one root per handoff). `landing-pages/advertising-landing-page` is unchanged (N4).

### Provenance, encoding, baseline

- The form-integration Step 4 provenance check is not part of this leaf: both website consumers lack `form_key` and a receipt (proof K3), so it would fail their next rebuild, which signpost 6a forbids. The gap (a changed form id on the same CSP origin) is under the chart's Off route.
- `no-raw-formdata` and the `csp-freshness` check are unchanged; it runs on the new `build-verify` phase through the existing `post-build-gate`.
- No baseline `form-action 'self'`: CSP `form-action` does not fall back to `default-src`, and with a declaration the check catches a form the compiled policy blocks.

### Signposts carried (forks/signposts.md Taken)

3a one simpler part over duplicates; 4a producer before check, a new block attaches to the changed artifact; 5a real behavior recorded, no live submit here; 6a fix forward: fixes reach built sites by rebuild, so a new block must not fail a working consumer site on its next rebuild.

### Exclusions

- `validation/form-integration.md`, `targeted/apply-change`, the landing-pages form validation, the landing-pages blueprint and every landing-pages deploy are unchanged.
- Satellite forms are out of scope (operator 2026-11-12, Q1a O2).
- The Botpoison loader version on consumer pages stays unpinned (chart Off route).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: the check is the product, so the leaf builds it. Its proofs are own tests at the real boundary: the check run as a CLI over small fixture dists with hand-written `_headers`, in headless Chromium through the repo's existing `playwright` dependency (1.63.0), trace on, no video. Criterion 1 is a red-first reproduction of #587. Each failure reason in criterion 2 is a consequential negative. The SDK reply is a committed recording re-captured, never hand-patched. The deploy attachment (criteria 4 and 5) is proven through the new `verifyFormDelivery` seam and `deploy-core.ts`'s existing dependency injection with real handoff and config files and recording fakes, showing no external dependency is called on a halt; one case per route runs the real check over a fixture dist. Criteria 6 and 7 are text-level: their limit is that no model run proves an agent follows the prose. No live outside call, no model run, no grant.

## Leaf architecture

Owned surfaces:
- New `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts`: exported run function and CLI `bun .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts <dist_root>`. Exit 0 pass, 1 findings, 2 usage. Each finding names page route, form (index and `action`), reason and attached violations. Its tests and the committed Botpoison SDK recording beside it.
- `package.json`: a test script for the library's tests, added to `framework:verify:core` beside `test:cf-workers-deploy`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`: the seam, the three calls and the halts; `test/deploy-core.test.ts` (existing calls inject a passing fake, new cases prove the halts and skips).
- `FORM_DELIVERY_FAILED` and `FORM_DELIVERY_DIST_MISSING` added where halt codes are enumerated: `scripts/libraries/halt-codes.ts` `HALT_CODES`, `data/deploy-error.schema.json`, `kit/quickref.md`, `SKILL.md`, and `subroutines/phases/{bring-up,review-deploy,go-live}.md` where they list codes.
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md`: the post-build run.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`: the guarded compile and its two optional inputs.
- `.claude/extensions/redirect-continuity/extension.yaml`: the three keys on `redirect-rebuild`.
- `.claude/skills/dev-build-astro/kit/ownership-record.md`: the `phases/build-verify` row gains `development-build-verify`.
- `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md` and `.claude/workspaces/global/blueprints/_template.md`: the `development-build-verify` phase and its handoff table.

Consumers of changed state:
- `dev-cf-workers-setup/scripts/setup-core.ts` smoke bring-up: enters the check when its config sits under the website workspace and the call is not dry run. `dev-build-emdash/scripts/launch-core.ts` and `end-offer.ts` call the three routes on EmDash and join paths, which skip; verify both. `workflow/scripts/run-formspark-build-wiring-proof.ts` (drives `development-forms-declaration` by name, asserts nothing after it): verify, no edit.
- Blueprint validators (`skills:scan`, `contracts:verify` in `framework:verify:cheap`) read phase lists and handoff tables; `post-build-gate` on route `build-verify` reads the contribution inputs from the new phase's handoff.
- Open for the plan: how the check's local server attaches each route's header from `readHeaderPolicies` (its own server or fulfilling local requests); timeout values.
