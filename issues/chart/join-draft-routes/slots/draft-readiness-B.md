# Draft readiness: B

Recommend **1a + 2b**. Declare draft intent explicitly, then prove that the deployed joining routes can render the private draft before bring-up passes. Keep content comparison and publication in add-offer.

References to `add-offer.ts` and `lib/emdash-api.ts` below are in the supplied `issues/worktrees/emdash-offer-join/.claude/skills/dev-build-emdash/scripts/` consumer.

## 1. How does the caller declare and verify draft intent?

`deploy-core.ts:1442-1456` currently puts joining and running routes under the same required-200 rule. Runtime cannot identify content state: the consumer creates drafts (`lib/emdash-api.ts:211-215`) and also handles published entries (`add-offer.ts:867-880`).

Research: operator, intake `:19-25` and carried B4; primary [EmDash lifecycle](https://docs.emdashcms.com/reference/content-lifecycle/), read 2026-10-02. Published entries can have unpublished changes while remaining public. This rules out inference from runtime or the existence of a draft revision.

- **1a, recommended:** optional `join_stage: "draft"`, valid only for join `bring_up`, with `offer_slug` and `worker.runtime: emdash`. Absence keeps existing behavior. Bind the joining collection/entry ID to the generated route binding and verify through the authenticated entry read that it is an unpublished draft.
- **1b:** infer draft from EmDash runtime. Reject this: it would relax checks for published EmDash joins and end-offer.

Pitfalls: update both the handoff schema (`data/deploy-handoff.schema.json:106-120`) and TypeScript contract (`scripts/libraries/contracts.ts:281-289`). Adapt the consumer's bring-up handoff at its repair, without editing the framework's `issues/` worktree copy. A caller-supplied stage is intent, not proof of CMS state.

Leaf proof: invalid phase/runtime/missing offer rejects before live operations. An omitted stage preserves static and published checks, including go-live/end-offer. A published entry mislabeled draft rejects.

## 2. What should bring-up observe on draft routes?

The kit returns 404 both when the entry binding is absent and when no entry is returned (`pattern-emdash-offer-route.astro:35-56`). Therefore anonymous 404 cannot establish route readiness. The consumer already requests one signed token and uses it across the offer's variants (`add-offer.ts:800-831`), then compares before publishing (`:995-1004`).

Research: primary [EmDash preview](https://docs.emdashcms.com/guides/preview/) and [configuration](https://docs.emdashcms.com/reference/configuration/), read 2026-10-02. Middleware validates an entry-specific token; matching requests can render drafts and preview responses are private and non-stored. This supplies a positive rendering check without publishing. These docs still need confirmation on the hub's installed version.

- **2a:** exact anonymous 404, with running/setup/liveness routes still 200. Checks privacy, but missing route code or a missing binding can pass.
- **2b, recommended:** 2a plus signed preview GET of every joining route: 200 and `Cache-Control: private, no-store`. Use the verified joining entry's token. Keep the later full preview comparison and served checks blocking.
- **2c:** defer joining routes entirely. It supplies no joining-route readiness evidence at bring-up.

Pitfalls: use manual redirects for draft/preview probes so a redirect to a generic page cannot pass. Do not make draft routes optional: emitted optional routes become required again (`deploy-core.ts:1458-1466`). The checker currently swallows transport errors (`:1478-1486`); the new path must preserve URL/error context without a broad catch, fallback or new timer. Persist stage, expected/observed statuses and preview result, never the full preview token.

Leaf proof: missing route/binding, wrong-entry token, public 200 during draft, preview failure and broken running routes all block. Verify actual draft content is rendered, not merely a generic 200 page. Preserve deployment/head checks (`deploy-core.ts:1717-1738`) and their recorded correlation limit (`:1390`).

## Required live probe and challenge check

Before handoff, use the leaf's actual hub identity on an approved disposable draft: authenticated entry GET and `POST /_emdash/api/content/{collection}/{id}/preview-url`, then anonymous and signed manual-redirect GETs across its base/variant routes. Record draft identity, rendered content, headers, negative missing-route/wrong-token controls, running-route health, versions, permissions and checked cleanup. The consumer uses `EMDASH_TOKEN` (`add-offer.ts:602-603`); the contract must name the deploy caller's credential holder too.

2b adds authentication work, but 404-only evidence cannot distinguish the reported draft from an absent route. It does not replace approved-content comparison or solve deployment-to-commit correlation. No live hub calls were run in this round. The required probe remains outstanding.
