# Rebuttal, slot B: edge-redirects

Disagreements only. Code read at the working tree on 2026-11-24, paths under `.claude/skills/`. Cloudflare pages read 2026-11-24. Tier is better-than-training (inspected code or primary doc) unless a point says otherwise. No Cloudflare API call, no `.env` read, no other slot's notes opened.

## D1. Q1: the dismissal of C's `_redirects` Worker is wrong, and the error is mine

The merged file answers C's missed option with "B and A: domain-level redirects in `_redirects` are unsupported". My blind note E6 said "no file-only answer exists". That sentence is true for the site Worker, which serves both hosts. It is false for a Worker attached to `www` only. I withdraw it and change my Q1 shape to C's option.

Evidence, https://developers.cloudflare.com/workers/static-assets/redirects/ :

- The destination is "A file path or external link." Example on the page: `/blog/* https://blog.my.domain/:splat`.
- The unsupported "Domain-level redirects" row has a hostname in the source: `workers.example.com/* workers.example.com/blog/:splat 301`. C's rule has a path source, `/*`.
- "Redirects are always followed, regardless of whether or not an asset matches the incoming request."
- "302 is used as the default status code." The rule must say `301`.
- `_redirects` "will not itself be served as a static asset".
- https://developers.cloudflare.com/workers/static-assets/routing/static-site-generation/ : "Requests are only billable if a Worker script is invoked." This Worker has no script.

Why it beats the script Worker all three slots picked:

- B1. It is the operation production already runs. `renderWorkersStaticAssetsConfig` with `customDomains: [host]` and `wrangler deploy`, unchanged. Only the host and the asset folder differ. The script Worker adds a `main` bundle, which is a new upload shape and needs a second config renderer.
- B2. No code of ours runs at the edge. Nothing to bundle and no invocation limit.
- B3. The pitch path already sends a subdomain host through the same renderer (`dev-cf-pages-deploy/scripts/deploy-core.ts:796-797`, `subroutines/phases/per-pitch.md:54` "Domain or subdomain host").

Not stated in the docs, so each needs an observation:

- U1. A bare `/*` source. The page shows `/blog/*` only.
- U2. Whether the incoming query string is kept. Not stated on the Workers or the Pages redirects page.
- U3. An assets folder that holds only `_redirects`. No minimum file count is stated on the limits page.

Probe before handoff that needs no token and no zone: `wrangler dev` on a folder holding only that `_redirects` file, then local requests for a path and a path with a query. Wrangler is not installed in this repository (`node_modules/.bin/wrangler` is absent), so I did not run it. If U3 fails, one placeholder file beside `_redirects` removes it, because redirects win over assets.

## D2. Path check: C is right, and my line in the merged file no longer holds

The merged file says "B says the fixed script's unit test proves path and query, live check stays at two requests". With D1 there is no script to unit-test. Path keeping becomes platform behaviour, and only a live request can show it (U1).

Keep two requests, not three. Request `https://www.<domain>/<one emitted non-root path>` and require Location to be that path on the https apex. It proves the redirect and the splat in one call. `emittedPageUrls` in `validation/url-smoke/index.ts` already lists the paths.

## D3. Q4, A's cut of the www mechanism: the reason is half right, and the result does not hold together

Half right: there is no recorded custom-domain deploy in this repository. I confirm A's reading on that point.

- `dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/p1-deploy-first/meta.json:26`: "custom domains are outside the capture grant, so workers_dev true and routes [] here".

Imprecise: the evidence line "No recorded wrangler deploy ... in the repo". Recorded `wrangler deploy` answers do exist (same folder, nine cases, captured 2026-10-16). What is missing is one with a custom domain.

Wrong step: that gap is not specific to `www`. By the same test, the apex custom-domain deploy in every satellite deploy brief is unrecorded too. What observes it is production: #855 itself reports five everis sites answering on their own domains (operator intake, unverified). Under D1 the `www` deploy is that same operation with another host. If the Take rule cuts it, the rule also cuts the deploy brief that already ships.

Does not hold together: A's Q4 cut plus A's Q3 pick. Q3 (a) halts a first deploy when `https://www.<domain>/` does not redirect. With the `www` setter cut, `www` never resolves on a new network, so every first deploy halts. Then one of two things follows. Either the check is cut too and #855 delivers nothing, or the operator hand-makes `www` per site, which is option (b) "park for an operator" moved from charting into every walk.

The rule I gave covers both halves: a halting check ships only with its setter.

## D4. Q4, C's variant: keeping the http check halting with the PATCH cut

Wrong for the same reason as D3. Every first deploy of every new site halts until someone flips a dashboard setting on that zone. Ten sites means ten manual steps before the walk can finish. That is a per-item operator stop standing in for a setter, on a route the operator asked to run on autopilot. The remediation text makes the stop polite. It does not make it rare.

Cut the http half of the check together with the PATCH. Leave #855 open for http by name.

## D5. Q3 placement: A's and C's versions both run on old networks, and the cost is thirty minutes per site

C wires the check "at the same sites as `checkUrlSmoke`". Those sites include live redeploys.

- `dev-cf-pages-deploy/scripts/deploy-core.ts:453` in `maybeHashIdenticalUpdate`, which requires `current_state === "live"` (`:439`).
- `:492` in `finishActivatedDeploy`, reached from the live versions path at `:589-595`.

So C's placement halts redeploys of networks that never got the setter. That is the pitfall the merged file already lists from B and A, and it breaks signpost 8a.

A records on live redeploys instead of halting. The record is expensive and nobody reads it.

- `subroutines/validation/liveness/index.ts:113`: `liveness_settle_timeout_sec ?? 1800`. `resolveLivenessAddresses` polls every 5 s until that deadline when a host has no DNS record.
- Old networks have no `www` record (#855). A recorded check that reuses the settle step waits 30 minutes per site on every redeploy. Avoiding that needs a second, single-shot mode of the same check.
- A report nobody must read is Q3 (b), which all three slots rejected.

Run the check only where the setter ran: the first-deploy path (`:606-609`) and its crash and skipped-liveness follow-ups, keyed on the `prior_state` already stored in the pending record.

## D6. Q1: recording `cf_www_worker_name` in `deploy_log.json` (C), and "teardown must read both names"

Wrong direction. The name is derivable from the site Worker's name, so storing it is a second copy (signpost 1a).

- A stored name only helps sites deployed after the change. Teardown still needs the derivation, or a branch, for every site without the field.
- The deploy log is one file per site and each deploy rewrites it (`dev-cf-pages-deploy/scripts/deploy-core.ts:407-408`, `:497`). A redeploy never touches `www`, so every redeploy must copy the field forward from the prior log or the name is lost.
- `admin-satellite-network-decommission/scripts/teardown-core.ts` already derives the site Worker's name (`workerNameForSite`), and `workerScriptDeleteOutcome` in `_shared/libraries/cf-workers-deploy/index.ts` already accepts a Worker that is absent.

One shared function for the name, and a delete attempt for every site, covers new and old sites with no field and no branch.

## D7. Evidence upgrade for Q2

The merged file cites me for "`versions upload` never attaches routes" from the docs. A recorded reply in the repository says it too, which is a stronger tier.

- `dev-cf-pages-deploy/data/recordings/wrangler-4.54.0/p1-versions-upload/stdout.txt:22`: "Changes to triggers (routes, custom domains, cron schedules, etc) must be applied with the command wrangler triggers deploy" (captured 2026-10-16).

## Where this leaves my position

- Q1: C's `_redirects` Worker on `www`, name derived, probe U1 to U3 before handoff.
- Q3: two requests, the `www` one on a non-root path, first deploy only.
- Q4: keep the `www` Worker and its check. Cut the PATCH and the http check together.
