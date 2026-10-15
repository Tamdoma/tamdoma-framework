# Slot B: review-composition blind notes

Read 2026-10-15, main `28d1f011c`. No peer returns or this fork's Findings read. No deploy or submission performed. Earlier Taken choices, including rate limits without a quota service, remain binding.

## Q1 — Composition

**Pick, reason and cost.** Use a small composed kit review entry. It dispatches the reserved upload/download paths to the shared upload handler before calling the unchanged Lens wrapper for everything else. The production entry calls that same handler on those paths and ASSETS otherwise. Review retains `run_worker_first: true`; production retains the exact upload/download path patterns. This keeps application behavior independent of review and leaves the plain-site wrapper untouched. Cost: two tiny entry modules and an explicit capability-aware main-path proof.

Match the owned path before checking its HTTP method: a wrong-method upload request belongs to the handler's 405 response, not to Lens or static fallback. Return upload/download errors directly as well as successes. Never transform an upload response just because its Content-Type happens to be HTML. Dispatch by path without reading or cloning the body, and forward request, env and execution context to the selected handler. Unrelated API paths must fall through, not be swallowed by a blanket /api/* match.

**Rejected options.** O1: teach the Lens wrapper about uploads. This couples a temporary review concern to production functionality and changes the kit source used by plain sites. O2: inject a custom ASSETS object into Lens to impersonate the upload router. That hides routing behind a binding and risks rewriting application responses. O3: runtime plugin discovery or a review flag inside a single universal handler. Neither is needed for the two fixed entry shapes. A later video capability can share explicit dispatch without designing its implementation here.

**Evidence.** Operator tier: deploy-shape Taken selects upload-first dispatch, unchanged plain sites and persistent production functionality. Better-than-training, repository, inspected 2026-10-15: `kit/lens-review-worker.mjs:29-55` under `.claude/skills/dev-cf-workers-deploy` fetches ASSETS and transforms HTML. `scripts/deploy-core.ts:651-690` sets main to the wrapper and asserts that exact path, ASSETS and Worker-first true. These assertions need a selected verified entry, not removal. Primary docs, checked the same day: [static asset routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) supports Worker-first path patterns. Other requests remain asset-first and may still reach the Worker on a miss, so production needs ASSETS fallthrough.

**Pitfalls and removal.** R1: upload errors fall into Lens or static 404s. Test owned paths with valid, malformed, wrong-method, expired and throttled requests. R2: review removal also removes storage protection. Compare R2 and ratelimits bindings before and after review-off, changing only entry/routing and Lens behavior. R3: a review-success test masks production failure. Deploy the production entry and prove a newly issued production upload link, plus no Lens injection. Review uploads remain disposable per Taken.

**Question not asked.** Q3: how is an existing site-owned path collision reported? Reject it before rendering configuration rather than silently overriding the site's route. EmDash and hub support remain with emdash-scope.

## Q2 — Consumer files and proof

**Pick, reason and cost.** Copy a fixed, complete kit module set into the consumer repository, outside the served dist except for the browser assets. Use relative static imports. The installer, verifier and exact-file commit list must share one owned-file inventory. Check every module against its canonical source, not only main. Keep site-specific bucket and rate-limit namespace values in rendered configuration rather than templating code. Cost: a few small copied modules and deliberate kit upgrades, consistent with the existing Lens contract.

Proposed consumer files, with names illustrative but ownership fixed:

- `upload-review-worker.mjs`: imports the upload handler and `lens-review-worker.mjs`.
- `upload-worker.mjs`: production entry, imports the upload handler, never Lens.
- `upload-handler.mjs`: shared path matching, upload/download behavior and binding use.
- `public/upload-policy.mjs`: the one installed constants module, safe for browser delivery. The handler imports this same file; it contains no secrets.
- `public/upload-client.mjs`: browser upload wiring importing upload-policy. Its build output is included in the ordinary artifact proof.
- Existing `lens-review-worker.mjs` and `review-csp-contract.ts`: unchanged canonical sources, still copied and checked. The CSP contract's authority remains `integrations/lens/review-csp-contract.ts`.

All imports must resolve in a fresh checkout rooted at the configured Workers Builds directory. Both entries and their shared modules are installed and committed before the first build, even if only review is initially enabled. Turning review off changes the selected main, not which source files happen to exist locally. Inert Lens files may remain in the repo, but the production import graph must exclude them.

**Rejected options.** O4: imports pointing back into framework .claude paths. A consumer Builds checkout need not contain the framework. O5: check only the entry bytes. Its imported handler can drift while that check remains green. O6: rely on affected_files from the handoff to discover generated dependencies. The deploy owner knows its files and must stage them explicitly. O7: hand-edit consumers and silently overwrite their drift during review deploy. Preserve the current fail-on-drift behavior outside explicit installation/update.

**Evidence.** Better-than-training, repository, inspected 2026-10-15: `deploy-core.ts:430-458` inventories/copies/checks the wrapper and CSP contract only. `:2115-2138` stages those owned files and declared affected_files and verifies the remote commit. `:2160-2172` verifies the wrapper before rendering review. `:2778-2789` currently commits only Wrangler config for review-off. `:2854` emits a hardcoded absence proof. `scripts/libraries/contracts.ts:558-595` and `data/deploy-log.schema.json:7-27` encode those evidence shapes.

Primary sources, checked 2026-10-15: [Wrangler bundling](https://developers.cloudflare.com/workers/wrangler/bundling/) follows module imports and supports deploy dry-run output inspection. [Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) builds and deploys from the connected repository. These support a checked-in self-contained module set; neither proves that a missing local dependency will appear remotely. Practitioner search found Cloudflare's own implementation guidance, not an independent case stronger than the supplied local prototype for this exact composition.

**Pitfalls and removal.** R4: a shared module is omitted from the commit. One owned-file inventory drives copy, verification and commit, and a fresh-clone bundle test proves completeness. R5: proof claims no main when application code remains. Preserve the exact old static proof for plain sites and add a distinct upload-entry proof containing the selected entry, R2/ASSETS/rate bindings and routing. R6: removal was already marked off, so a shortcut skips verification. Validate the selected production capability at go-live even when `turnReviewModeOff` returns early (`:2863`). R7: config and source belong to different revisions. Record their identity with the exact remote commit and successful build, then run served probes.

**Question not asked.** Q4: who performs an intentional kit upgrade for existing upload consumers? Use the established prep/update owner, with no automatic drift acceptance during review-deploy.

## File changes and halt/proof inventory

All paths below are under `.claude/skills/dev-cf-workers-deploy` unless qualified. New module names are proposed. This list includes direct implementation interfaces, not unrelated cleanup.

A1 — Add `kit/upload-review-worker.mjs`, `kit/upload-worker.mjs`, `kit/upload-handler.mjs`, `kit/upload-policy.mjs`, `kit/upload-client.mjs`. Copy the last two to consumer public/. Keep `kit/lens-review-worker.mjs`, its CSP contract and `integrations/lens/review-csp-contract.ts` unchanged.

A2 — Change `scripts/deploy-core.ts`: installation/byte checks and exact-file inventory, prep at `:1905`, all three renderers at `:626-660`, `assertReviewConfig`, review selection/commit/evidence, review-off render/commit/proof, and domain-attach config at `:3170-3174`. `review.wrapper_path` should continue to identify Lens. Derive the actual review main from the capability, and record it separately in evidence rather than silently changing that field's meaning.

A3 — Change `scripts/libraries/contracts.ts`, `data/project-deploy.schema.json` for the already selected worker.uploads member, and `data/deploy-log.schema.json` for selected-entry/module proof and upload-aware review-off evidence. Extend the local renderer types in deploy-core. No new handoff input is needed. Keep `_shared/libraries/cf-workers-deploy/index.ts` unchanged.

A4 — Update `SKILL.md`, `subroutines/prep/emit-deploy-config.md`, `subroutines/phases/bring-up.md`, `subroutines/phases/review-deploy.md` and `subroutines/phases/go-live.md` where they describe owned files or absence proof. Add composition/bundle cases to `test/deploy-core.test.ts` and update `test/review-evidence-types.ts` and `test/review-csp-cases.ts`. Add a focused new `test/upload-composition.test.ts` for dispatch and both import graphs. Shared upload-form wiring belongs to declaration, not a second writer here.

A5 — Keep `REVIEW_WRAPPER_MISMATCH` for Lens/CSP drift. Add a named `UPLOAD_KIT_MISMATCH` for missing/drifted upload modules, with `scripts/libraries/halt-codes.ts` updated. `INVALID_CONFIG` must reject wrong selected main, missing/wrong bindings and routing. `REVIEW_MODE_ACTIVE` must reject Lens still active or the wrong production entry, while permitting the proven upload capability. Preserve `REVIEW_WIDGET_PROBE_FAILED`, `REVIEW_CSP_REFUSED`, `BUILD_POLL_FAILED`, `BUILDS_TRIGGER_FAILED` and exact remote-commit proof. Extend success proof with upload behavior; do not weaken existing failures to make the new entry pass.

Pending operation proof: a fresh consumer repository build of both entries through Workers Builds, review HTML injected exactly once, upload/download responses untouched, rate limiting observed, then review-off and domain attachment retaining upload behavior and removing Lens. No operation proof ran in this exchange. The storage-abuse Taken text says Wrangler 4.54.0, but current `data/wrangler-version.txt` is 4.143.1; use the repository pin, not the stale number.
