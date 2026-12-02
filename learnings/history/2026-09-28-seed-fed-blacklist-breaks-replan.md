# A seed-fed reservation blacklist cannot be widened on redraw

Date: 2026-09-28. Leaf: editorial-identity (framework).

## Case

The plan required the network planner to pre-scan every read-only peer's editorial identity id into the generator's `identity_blacklist` before drawing affected sites, so a 1.1.0 peer ordered after an affected site still reserves its id. Implementing that literally made the landed `network-plan` test `a deployed cycle re-emits a recorded planned_slug` halt `PLAN_DRIFT` on `site-1/01-persona/persona.json`.

## Evidence

`generate-persona.ts` computes `identitySeed = sha256(niche|geography|site_type|seed|canonicalIdentityBlacklist)` and picks an index over the blacklist-filtered pool. Any blacklist change alters both the seed and the eligible set, so the pick changes. An affected site ordered before a 1.1.0 peer originally drew under a blacklist that lacked the peer's id; the pre-scan redraw sees it, picks differently, and the drift guard (byte-identical staged persona vs snapshot) halts. The persona-cell blacklist never hits this because peers contribute in config order, reproducing each site's original draw-state.

## Learning

When a deterministic draw feeds its exclusion set into the pick seed and a snapshot/drift guard requires byte-identical reproduction, enforce widened reservation post-draw, not in the seed input: draw under the original (config-order) blacklist, then retry once with the widened set appended on collision. After the append no reserved collision remains possible, replans reproduce exactly, and reruns stay deterministic.

Applied 2026-12-01 by .claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:1369-1378: kept sites reuse recorded persona bytes and fresh sites draw under the original blacklist with one widened retry on collision
