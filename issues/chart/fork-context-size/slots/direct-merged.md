# Merged: Direct-mode route (Q20)

Sources: direct-A.md, direct-B.md, direct-C.md. 2026-10-04, HEAD 89714d0ae. No rebuttal round: all three recommend the same option.

## Findings

- M1 (A,B,C) Before the slim contract (2026-09-12) Direct handoffs named work in `subroutines`. That field is now blocked. `route` replaces it and is optional, so omission selects `default`.
- M2 (A,C) After 2026-09-12: 11 Direct handoffs, 4 named a route, 7 did not. Two D&R analytics repairs (2026-09-18, "Targeted change to the dr-maintenance analytics deliverable") got `default` = the five-step plan (81,573 chars on the consumer copy) instead of `targeted` (50,369). (C) Both workers ignored the plan and read `targeted/apply-change.md` from disk themselves. One never saw the route text because it was persisted (#122). Right outcome by worker judgement, wrong delivered text.
- M3 (B,C) Older narrow dev-build-astro Direct repairs ("Fix 3 rendering bugs", "Run `bun run build`") would each get the 207K whole build today. (B) The inspected older logs ran narrow work under the old field, so no historical run is proven to have loaded today's default.
- M4 (B,C) Docs disagree: `invoke-contract.md:50` "Route selection is not a handoff field", `handoff-schema.md:72` optional override, `skill-shape-contract.md:101,111` Direct falls back to default, `delegation.md:31` says describe the change in `objective` and trust `targeted` without setting `route`, `mini-blueprint-plan.md:21,100` route optional, phases without it resolve `default`.
- M5 (B,C) Fallback code: `inject-context.ts:107`, `subroutine-registry.ts:160`, `validate-log-route.ts:176`. The resolver passes `overlay.route` (`handoff-resolver.ts:495-503`) and never picks one.
- M6 (B,C) Callers relying on fallback: `hooks/tests/inject-context.test.ts:87-108`, `run-effort-guard-live.ts:109-124`. `run-batch-lane-trace.ts` already sets `prep`. Satellite live replay is blueprint mode (5a).
- M7 (C) 39 of 43 routed skills describe no route in the body. Route names carry no purpose. Analytics `default` and `plan` are the same list.

## Q20

(A,B,C) Require `route` on every handoff without `blueprint` whose skill is a non-batch handoff skill with a `routes:` map. `route: default` allowed. Refused before launch with a message listing the routes. Same check in the injector so a direct print cannot keep the old behaviour (B). Fallback removed from all three files (C). Direct detected by "no `blueprint`", not by `mode`, because real handoffs carry `task`, `full`, `prep` or no mode (C). Mini-blueprint plan validation requires `route` for such phases so the refusal is not one step late (C). Docs in M4 get one consistent rule (B,C). Old handoffs on disk are not migrated, a re-dispatch writes a new one (B,C).

## Extra

- (C) Route purpose: the refusal should help pick a narrow route. A recommends listing each route with its subroutine names in the refusal, derived from `routes:`, no new field. C's alternative: a one-line purpose per route (new field in 43 skills).
- (C) Analytics `default` equals `plan`: duplicate route, recorded for skill-model-rewrite.
- (A,B,C) No missing fork for omission. (B) If a real Direct task has no fitting route, that missing route is its own question.
