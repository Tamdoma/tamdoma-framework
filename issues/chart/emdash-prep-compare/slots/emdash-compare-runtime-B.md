Recommend **1a** for #121. Refuse an incomplete comparison now. This fixes false assurance, but today's EmDash joins will stop at prep. It does not supply a working EmDash comparison runtime.

Evidence paths: `U` = `.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts`; `D` = `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `C` = `issues/worktrees/emdash-offer-join/.claude/skills/dev-build-emdash/scripts/add-offer.ts`.

### Q1. How should prep obtain rendered output for both commits?

Prep builds both SHAs, then captures their static dist directories (`D:1605-1622`). Discovery accepts only HTML files (`U:139-154`). Routes absent from both captures enter `notBuilt`, but `pass` depends only on diffs (`U:713-755`). That directly explains the reported false pass.

Research: operator · `INTAKE.md:19-33`, read 2026-10-02 · the scope permits comparison or refusal, and this defect is not a mechanical blocker of the consumer's criteria · recommend refusal without claiming it unblocks the workflow.

Research: better-than-training · inspected code above, 2026-10-02 · static capture never runs the EmDash server bundle · changing route discovery alone cannot fix this.

Research: better-than-training · Cloudflare [Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/), [Builds branch control](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/) and [workflow comparison](https://developers.cloudflare.com/workers/previews/compare-workflows/), updated 2026-09-22, read 2026-10-02 · uploading a version does not isolate production resources; modern branch Previews are a different mechanism, and existing Builds installations need an explicit switch · 1b needs correction before handoff. A search for a Cloudflare engineering write-up on branch isolation found no stronger practitioner account.

- **1a (recommended): Refuse.** On EmDash, halt with a named error listing required running routes that were not compared. Check route identities on both sides, excluding declared joining routes. One successfully compared route must not hide another missing route. Do not use a route-count threshold.
- **1b: Cloudflare runtime.** Revise this to an isolated Preview with separate content bindings and an exact candidate deployment URL. Do not equate non-production Builds with `versions upload`. A live-domain baseline also needs proof that it serves the claimed live SHA. More provider operations and state handling are required.
- **1c: Local runtime.** Run both commits against separate copies of the same hub snapshot. This avoids candidate execution against production storage, but requires proven D1/R2 initialization, settings and media parity. Prefer this over production-bound version URLs if enabling joins is required now.
- **1d: Reject.** The consumer compares existing offers around schema/media/draft changes (`C:612-621`), then again after publishing (`C:999-1004`, `C:947-961`). Neither is a comparison of candidate code before deployment. Its initial check also does not require prep coverage (`C:145-151`). These checks cannot replace the prep guarantee.

Pitfalls: for 1b, [Preview resource isolation](https://developers.cloudflare.com/workers/previews/resources/) requires separate D1/R2 resources, and [service bindings](https://developers.cloudflare.com/workers/previews/configuration/) can still call production Workers. Preview aliases move; use the [deployment-specific URL](https://developers.cloudflare.com/workers/previews/get-started/). For either runtime option, `captureSite` records requested paths even for error pages (`U:532-533`, `U:593-605`). Require successful responses, not just map keys, including when computing optional-route emission. Preview-origin differences must not be erased with blanket HTML normalization. Existing code explicitly lacks deployment-to-SHA correlation (`D:1390`).

Leaf proof: reproduce the current false pass, then prove a named refusal for all-missing and partly-missing protected routes, with route-level failure evidence and no successful prep/done output (`D:1627-1654`). Preserve declared additions, genuine static comparisons and ordinary diff failures. No broad catch, fallback, elapsed trigger or `issues/` edits.

Live probes needed: for 1a, repeat the affected prep using the leaf's declared identity and confirm the named refusal, missing-route evidence and absence of successful prep output. Record commands, inputs, credential names without values, versions and cleanup of build worktrees. If 1b/1c is chosen instead, additionally prove snapshot transfer, unchanged-baseline equality, detection of a deliberate existing-offer regression, commit identity, storage isolation and cleanup. Every external operation named in the brief needs its own recorded real probe before handoff. None were run in this round.

Challenge check: 1a intentionally stops EmDash joins. If the operator requires successful joins as this issue's outcome, choose and prove a runtime option instead. #120 remains independent.

Reply `1a`, `1b`, `1c` or a free-text alternative.
