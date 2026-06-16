# Seeded Issue

## User Intent Snapshot

The operator deploys landing-page packages through the Cloudflare Workers lane and expects deployment success to be judged against the URLs the package actually serves. Landing pages are campaign destinations: each page has its own URL (`/internal-medicine-expert-witness/`, `/expert-medical-witness-services/`, …) and ad/email/social traffic lands directly on those URLs. There is deliberately **no homepage** — a 404 at the bare site root is a permissible, expected outcome for a landing-page package, not a failure. The operator wants the deploy lane's liveness gate to treat a root 404 as acceptable and to verify the real, served routes instead of assuming an index exists at `/`.

## Observed Symptom

The deploy lane's liveness gates assume the site serves HTTP 200 at the bare root `/`, and that assumption is wired inconsistently across the two outward-facing actions:

- **Bring-up** probes `config.worker.workers_dev_url` (`deploy-core.ts:308`). The field is configurable, so the root can be sidestepped only by repointing it at a real route — an unobvious workaround that conflates "the workers.dev base URL" with "a liveness probe path."
- **Go-live** probes `` `https://${config.worker.canonical_host}/` `` (`deploy-core.ts:379`) — the bare canonical-host root, **hardcoded**, with no config field to override it.

For a landing-page package with no index route, `/` legitimately 404s. Bring-up then fails its gate (worked around by repointing `workers_dev_url`); go-live cannot be worked around at all. Worse, the go-live probe runs *after* the domain attach, the `wrangler` redeploy that declares the custom-domain route, and the workers.dev disable (`deploy-core.ts:359-377`). A failed probe therefore leaves the **cutover applied but the run reporting failure** — the gate cannot prevent a bad cutover, only mislabel a healthy one.

## Expected Behavior

The liveness contract treats a root 404 as permissible for index-less packages and verifies the routes the package actually serves. Both bring-up and go-live resolve their liveness target from a single configurable mechanism (a probe path / list of canonical served routes), defaulting to `/` but overridable per project, so a landing-page package declares "verify these routes" instead of being forced to either fabricate a root index or accept a false-negative gate. Liveness for an irreversible cutover is evaluated such that a verified-served route passes even when `/` returns 404, and the production-mutation steps are not reported as failed when the site is in fact serving its declared routes.

## Violated Intent

A deployment health gate must measure the thing the deployment is actually expected to serve. Hardcoding the probe to `/` encodes a homepage-centric assumption that contradicts the framework's own landing-page model, where pages are standalone campaign URLs and a root homepage is intentionally absent. The gate then fails healthy deployments and — because the go-live probe runs after the mutations — converts a successful production cutover into a reported failure, defeating the gate's purpose while still applying the change.

## Why This Is Systemic

The assumption lives in the shared deploy primitive (`deploy-core.ts`), not in any one workspace's config, so every project routed through `phases/bring-up` and `phases/go-live` inherits it. It is reinforced by an internal asymmetry: bring-up's probe target is a config field while go-live's is a hardcoded literal — the same lane judges liveness two different ways. And it directly conflicts with the `advertising-landing-page` blueprint, whose normal output is an index-less package of named campaign routes. The mismatch is not an edge case; it is the common shape for the blueprint that most often drives this lane.

## Broken Systemic Contract

The deploy lane's liveness contract assumes `GET / == 200` as the universal definition of "live," but the project model it serves defines liveness per-route, with no guaranteed root document. Bring-up half-exposes this (configurable field, misnamed for the purpose); go-live fully hardcodes it and orders the check after the external mutations. There is no project-level surface to declare "the served routes are X; the root may 404," so the operator must either inject a root index (an app change the blueprint does not call for) or accept a gate that reports failure on success.

## Scope Of The Problem

- The bring-up liveness call (`deploy-core.ts:308`) and its reliance on `workers_dev_url` as a dual-purpose base-URL / probe-target field.
- The go-live liveness call (`deploy-core.ts:379`) hardcoding `` `https://${canonical_host}/` ``, with no override.
- The ordering of the go-live liveness probe after `connectors/custom-domain-attach`, the `config_declared` `wrangler` redeploy, and the workers.dev disable (`deploy-core.ts:359-377`) — failure leaves the cutover applied.
- The `project-deploy` config schema, which has no field to declare permissible root-404 / a set of canonical served routes for liveness.

Out of scope: per-workspace remediation for the landing-pages run that exposed this (handled locally by repointing `workers_dev_url` and orchestrator-verifying real routes); the build-trigger UUID recovery gap (separate seed); DNS/TLS custom-domain readiness classification (separate seed: `issues/open/custom-domain-readiness.md`); rollback semantics for partially-applied cutovers beyond surfacing the served-route verdict.

## Recommended Direction

1. Add a project-config liveness surface: an optional `worker.liveness_routes` (list of paths to probe, all expected 200) and/or `worker.root_404_permitted` flag, defaulting to probing `/` so existing projects are unchanged. Landing-page packages set `liveness_routes` to their campaign routes and mark the root 404 as permitted.
2. Unify bring-up and go-live on one liveness evaluator that consumes that surface, so the lane judges liveness identically in both actions instead of one configurable field plus one hardcoded literal.
3. Treat a root 404 as success when `root_404_permitted` is set (or when `liveness_routes` is provided and all listed routes return 200), and record per-route evidence in the deploy evidence artifact.
4. Reconsider go-live ordering so the served-route verdict is evaluated without reporting a healthy cutover as failed — e.g. a pre-cutover reachability check on the workers.dev routes, with the post-cutover HTTP probe scoped to the declared `liveness_routes` on the canonical host. DNS/TLS readiness classification is a separate custom-domain readiness concern, not the core scope of this root-route seed.
5. Document that, for the `advertising-landing-page` blueprint, an index-less package with a 404 root is a supported, default-permissible shape — landing pages are standalone campaign URLs.

## Acceptance Criteria

- A landing-page package whose root returns 404 but whose campaign routes return 200 passes both bring-up and go-live liveness without repointing a base-URL field or adding a root index.
- Bring-up and go-live resolve their liveness target from the same configurable surface; neither hardcodes `/`.
- A go-live run whose canonical-host routes serve 200 reports success even when `/` is 404, and does not report a healthy, fully-applied cutover as failed.
- Projects that do not set the new fields behave exactly as today (probe `/`), so the change is backward compatible.
- Per-route liveness evidence is captured in the deploy evidence artifact.
- The blueprint/operator docs state that a 404 root is permissible by default for landing-page packages and why.

## Constraints And Exclusions

- Do not force a root index onto landing-page packages; the absence of a homepage is intentional and must remain valid.
- Preserve backward compatibility: absent the new fields, the lane still probes `/` and requires 200.
- This seed covers the route-target liveness contract only; build-trigger UUID persistence/idempotency, prep→consume schema drift, and DNS/TLS custom-domain readiness classification are separate seeds.
- Cutover rollback mechanics beyond reporting the served-route verdict are out of scope.

## Sanitized Evidence Summary

- The bring-up pipeline probes a configurable `workers_dev_url`; the go-live pipeline probes a hardcoded canonical-host root and runs that probe after the domain attach, the config-declared redeploy, and the workers.dev disable.
- A landing-page package built through the blueprint serves named campaign routes with HTTP 200 and returns 404 at the bare root by design; the root 404 was an expected outcome, yet it tripped the bring-up gate and would trip the go-live gate.
- Repointing `workers_dev_url` at a real route was required to pass bring-up — evidence the field is being overloaded as a probe path the schema does not model.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

## Doc/Code Tensions

- The landing-page blueprint expects required routes to exist and be validated, but `deploy-core.ts` hardcodes go-live liveness to the canonical-host root instead of declared served routes.
- `project-deploy.schema.json` has no route-level liveness surface, so the only configurable bring-up workaround is overloading `workers_dev_url` with a serving route.
- The corrected certificate analysis belongs to `issues/open/custom-domain-readiness.md`; this seed should stay focused on route-target liveness so the two issues do not duplicate one another.

## Field Findings (landing-pages Phase 22, 2026-06-15)

- Bring-up established the Worker, wired Workers Builds, ran the first build to success, then halted at `validation/workers-dev-liveness` because it probed the bare root `/` (404). All five named routes returned HTTP 200; the deployment was healthy. Resolved locally by repointing `workers_dev_url` to `/internal-medicine-expert-witness/` and orchestrator-verifying the real routes.
- Go-live was found to hardcode the canonical-host root probe with no override, and to run it after the cutover mutations — so the same index-less design would report a healthy production cutover as failed. The operator confirmed the design intent: **landing pages have their own URLs, so a 404 on the package root is permissible.**
- **A single root probe conflates distinct failure modes — and that ambiguity caused a real misdiagnosis.** At go-live the hardcoded root probe failed, and it was initially dismissed as "the expected root-404." Follow-up analysis corrected the certificate diagnosis: Cloudflare edge served a valid certificate when reached, while the reproducible failing path used a stale local/default resolver answer to `hostedc40.carrierzone.com`, where TLS failed. A root-only fetch did not record the resolver path, SNI certificate details, or route-level HTTP result, so the operator could not tell "404 by design" apart from "request never reached Cloudflare" or "Cloudflare edge certificate unavailable." This strengthens Recommended Direction #3/#4 for this seed: liveness must verify a declared **served route over the normal public path**, while the DNS/TLS classification itself is tracked in `issues/open/custom-domain-readiness.md`.
- **Edge-pinned verification is diagnostic only, not final liveness.** During this run, `curl --resolve` proved that the Worker and Cloudflare certificate path worked when DNS was forced to a Cloudflare edge IP. It also bypassed the normal resolver path a browser uses, so it could not prove production readiness. Liveness verification (in the skill and in any orchestrator cross-check) must exercise normal public DNS for final success, and the separate custom-domain readiness seed must record resolver-specific DNS and TLS evidence before classifying certificate failures.
