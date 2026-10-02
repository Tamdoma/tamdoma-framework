# Draft readiness

## Question
Q1. How does the join bring-up caller declare that the joining offer is a draft, and how is that declaration checked?
- 1a. New optional handoff input on bring_up, e.g. `join_stage: "draft"`, accepted only when `offer_slug` is set and the project config says `worker.runtime: emdash`. Absent means published, so every existing caller (static joins, end-offer, go-live) is unchanged.
- 1b. Infer the stage: runtime emdash means the joining offer is a draft. No new input.

Q2. What must bring-up observe on the joining offer's routes in the draft stage?
- 2a. Anonymous GET with `redirect: "manual"` answers exactly 404 on every joining route. Running offers, setup and liveness routes stay 200. Rendering is proven later by add-offer's preview compare, publication by its served checks.
- 2b. 2a plus a signed preview fetch of each joining route inside bring-up (200, `private, no-store`). Proves the route code renders before bring-up passes.
- 2c. Skip the joining routes in bring-up and record them as deferred to preview compare. Running offers stay 200.

### Carries
- Locks: no clock, watchdog or elapsed trigger. Failed checks always block. No broad catch, no fallback. Leaves never touch `issues/`. Every external operation a brief names needs a recorded real probe with the leaf's identity. Credentials are listed in briefs.
- B4 (map-rebuttal-B.md): `offer_slug` cannot establish draft vs published. Specify the stage input in the new contract, adapt the consumer at its check.fix, keep published-route checks for existing callers including end-offer, and probe the chosen draft or preview flow before handoff. An anonymous draft 404 alone does not prove a deployed route.
- Related: ../emdash-prep-compare (#121), off route here.

## Findings
- (A) Bring-up today: polls for a deployment created after prep_at, checks the production head equals the candidate sha twice, then fetches every route on `canonical_host` with default fetch (redirects followed), 5 tries 15 s apart, and halts CUSTOM_DOMAIN_HTTP_FAILED on any failure (deploy-core.ts:1470-1500, 1709-1768). Required set = joining offer routes + other offers' routes + liveness routes (joinRoutesFor, :1442-1453). Go-live uses the same set on custom_domains (:1771-1810).
- (A) The kit offer route returns 404 when the entry id is missing from entry-ids.json or the entry is not visible anonymously (pattern-emdash-offer-route.astro:36-57). So a 404 means "route code ran and found no public entry", or "route code not deployed and something else answered 404".
- (A) The observed 404s in U7 run 2 were fetched with redirects followed. A missing EmDash route fell through to a 302 to `/404` (emdash-offer-join design.md:157), and following it may also end in 404. So the run does not show whether the joining routes were served by the new route code. 2a's `redirect: "manual"` is meant to separate those cases. Unprobed.
- (A) The consumer's order (worktree add-offer.ts): `routes` makes one commit with route files and entry-ids.json, then join prep, push, bring-up, then `publish` runs preview compare (signed `_preview`, requires `private, no-store`, compares with the approved static capture, PREVIEW_MISMATCH), publish, served checks. So rendering and publication are already proven after bring-up, in the consumer.
- (A) 2b moves EMDASH_TOKEN (admin scope) and the entry id into deploy-core, which today holds only Cloudflare and GitHub identities. It duplicates the consumer's preview step.
- (A) Recommendation: 1a + 2a, if the probe shows a deployed draft route and a never-deployed route answer differently under `redirect: "manual"`. If they answer the same, 2a proves nothing beyond 2c, and the choice is between 2b and 2c.

### Probe required before handoff
On a live EmDash hub with the leaf's identity: anonymous GET with `redirect: "manual"` of (i) a deployed draft offer route, (ii) a never-deployed path, (iii) the same draft route with its signed `_preview`. Record status, location and cache-control. Needs a hub (old ones deleted, emdash-offer-join report.md:163-165) and EMDASH_TOKEN for (iii). Earlier attempt was denied at the permission prompt.

## Taken
Operator 2026-10-02: "01a | 02a | ok"

- Q1 1a: optional `join_stage: "draft"` on join bring_up, valid only with `offer_slug` and `worker.runtime: emdash`. Absent keeps today's checks for every caller. No authenticated entry read (B's extra declined), so the check is anonymous visibility only (B1). Foreclosed: 1b runtime inference.
- Q2 2a: every joining route answers exactly 404 to an anonymous `redirect: "manual"` GET. Running offers, setup and liveness stay 200. Existing optional-route policy kept. Joining-route deployment and rendering stay unproven until add-offer's preview compare, which blocks before publish (B2, recorded at B's request). Foreclosed: 2b signed preview in bring-up, 2c skip.
- Q3 ok: live probe approved. Remaining scope: anonymous `redirect: "manual"` GET of a deployed draft route and of a never-deployed path on a live EmDash hub. No token needed.
