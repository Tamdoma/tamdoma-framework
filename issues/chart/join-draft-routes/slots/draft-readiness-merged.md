# Draft readiness: merged A and B

Inputs: A findings (forks/draft-readiness.md), B blind round (draft-readiness-B.md). Tags: (A), (B), (A,B).

## Q1 stage declaration
- (A,B) 1a: optional `join_stage: "draft"` on join bring_up, valid only with `offer_slug` and `worker.runtime: emdash`. Absent keeps today's 200 checks for every existing caller, go-live and end-offer included. 1b rejected: runtime cannot tell draft from published, and inference would relax published EmDash joins.
- (B) Update both the handoff schema (data/deploy-handoff.schema.json:106-120) and contracts.ts:281-289. Invalid phase, runtime or missing offer rejects before any live call.
- (B) The stage is intent, not proof. B adds an authenticated entry read that confirms the entry is an unpublished draft, rejecting a published entry labeled draft.
- (A) Disagree on the entry read: it needs EMDASH_TOKEN in deploy-core. A published entry labeled draft makes the joining routes answer 200, and 2a's exact-404 check already rejects that with no token.

## Q2 what bring-up observes
- (A,B) Running offers, setup and liveness stay 200. The existing optional-route policy is kept, and joining draft routes are not made optional (B3). Probes use `redirect: "manual"`. Transport errors keep URL and error context with no broad catch and no new timer (B: today's checker swallows them, deploy-core.ts:1478-1486). Head and deployment checks stay.
- (A,B) A 404 does not prove the route code is deployed: the kit returns 404 for a missing entry binding as well as a hidden entry (pattern-emdash-offer-route.astro:35-56).
- (B) 2b recommended: add a signed preview GET of each joining route (200, `private, no-store`), with the full preview compare and served checks still blocking later. 2a alone lets a missing route or binding pass bring-up.
- (A) 2a recommended: exact anonymous 404 checks the draft is not public. Rendering is proven by add-offer's preview compare, which runs next and blocks before publish (add-offer.ts:995-1004). A missing route or binding is caught there, before anything is public. 2b repeats that check one step earlier and moves EMDASH_TOKEN, the entry id and preview-token handling into deploy-core, which today holds only Cloudflare and GitHub identities.
- (A,B) 2c gives no evidence on the joining routes at bring-up.

## Probe (A,B)
Before handoff, on a live EmDash hub with the leaf's identity: anonymous `redirect: "manual"` GET of a deployed draft route and of a never-deployed path. If 2b or the B entry read is taken: authenticated entry GET, `POST .../preview-url`, signed GET, wrong-token control. Record status, location, cache-control, versions and cleanup. No live call has run yet.

## Rebuttal (B, draft-readiness-rebuttal-B.md)
- B1: exact 404 does not confirm the bound entry is a draft, since a missing binding also gives 404. Without the entry read, the check is anonymous visibility only.
- B2: B still recommends 2b. If 2a is taken, record that joining-route deployment and rendering stay unproven until preview compare. B does not agree to that weaker guarantee.
- B3: optional-route wording corrected above.
