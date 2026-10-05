# C9 row record: analytics-route-alias (proposer evidence record)

Row C9: `default` and `plan` routes of `.claude/skills/arch-create-analytics-config/SKILL.md` list identical subroutines. Classify true (conflicting meaning) or look-alike (alias). Proposer: brief-1 worker. No code edited.

## Route lists, verbatim

`.claude/skills/arch-create-analytics-config/SKILL.md`, lines 160-171:

```yaml
160  default:
161    - prep/analyze-requirements
162    - decisions/container-type
163    - api/fetch-docs
164    - planning/generate-desired-state
165    - output/write-deliverables
166  plan:
167    - prep/analyze-requirements
168    - decisions/container-type
169    - api/fetch-docs
170    - planning/generate-desired-state
171    - output/write-deliverables
```

Both lists are byte-identical: five entries, same ids, same order.

## Proposed verdict

**look-alike.** Reasoning: identical lists cannot state conflicting steps, so no contradiction exists to fix. `plan` is the dispatch key every blueprint uses for the plan-mode phase, matching `inputs.mode` enum `[plan, apply]` default `plan` (SKILL.md inputs block). `default` is convention-paired text (the e4c2ee9ef authoring required a `default` key on all 41 routed skills) with no discovered caller. Dispatch evidence shows no missing step in either list.

## Evidence

- E1 (lists identical): SKILL.md:160-171, quoted above.
- E2 (no implicit fallback): `.claude/hooks/infrastructure/subroutine-registry.ts:155-166` `resolveRouteEntries` does exact-key lookup (`skill?.routes?.[route] ?? []`); a null route returns empty entries, not the `default` list. `.claude/skills/_shared/scripts/inject-context.ts:9-11` comments: "Route resolution: argv override -> handoff.route -> blueprint phase route ... No implicit default route." `.claude/skills/_shared/scripts/context-build.ts:143-152,199` fails hard on a phase with no declared route and on a route name absent from the `routes:` map; `default` is never substituted.
- E3 (dispatch): every `analytics-config` blueprint phase dispatches `route: plan`:
  - `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:94-98` (name analytics-config, skill arch-create-analytics-config, route: plan)
  - `.claude/workspaces/website/blueprints/ecommerce-website.md:122-126` (route: plan)
  - `.claude/workspaces/website/blueprints/local-business-website.md:124-128` (route: plan)
  - `.claude/workspaces/website/blueprints/national-brand-website.md:122-126` (route: plan)
- E4 (route: default never targets this skill): `grep -rn 'route: default' .claude/workspaces/` hits 13 blueprint phases plus `_template.md:13`. Every live hit names another skill: `design-create-design-system`, `test-audit-design-impeccable` (advertising-landing-page.md:40,44,84; ecommerce-website.md:60,64,104; national-brand-website.md:60,64,104; local-business-website.md:62,66,106), `arch-create-ia` (local-business-website.md:22), `arch-create-wireframe` (ecommerce:24, local-business:26, national-brand:24), `design-create-components` (local-business:102), `arch-discover-providers` (satellite-network-v2.md:19), `dev-render-satellite` (satellite-network-v2.md:48), `dev-cf-pages-deploy` (satellite-network-v2.md:76). Zero hits for `arch-create-analytics-config`.
- E5 (test absence): `.claude/hooks/tests/analytics-config-contracts.test.ts` asserts `execute`, `preflight`, `offer-import-preflight`, `offer-import`, `offer-import-verify` route values and entry contents, and that the `analytics-config` phase stays plan-only (no `inputs.mode: apply`). No assertion reads the `analytics-config` phase's `route` value or the `default`/`plan` route entries. `default` is not required absent either (dead-text retention, plan D4 / K4 round 5).
- E6 (origin): `git show e4c2ee9ef` ("feat(skill-lane): inject-context script, routes frontmatter...", Sat Sep 12 2026) created both lists identical: `default` and `plan` each `[prep/analyze-requirements, decisions/container-type, planning/generate-desired-state, output/write-deliverables]`; commit message: "routes: map authored on all 41 skills with subroutines/; default required, named routes mined from blueprint phase subroutines: lists". `git show 486eeeb36` (docs-lookup-points) later added `api/fetch-docs` to both lists in the same position, keeping them identical.
- E7 (blueprint history): `git show 8803fbefb` ("blueprint-phase-split: route model...", Sun Sep 13 2026) replaced the analytics-config phase's inline `subroutines:` list with `route: plan` (local-business-website.md diff shown; same change in the other blueprints). Blueprints dispatched `plan` by name from the route model's introduction.
- E8 (lookup sites): no other dispatch path for this skill found: no `handoff.route` or argv override literals in repo handoffs, no `route: default` reference inside `.claude/skills/arch-create-analytics-config/` (SKILL.md:235's "whole-skill default route" is prose for local-planning when the resolved route has no entries, not the `default` key).

## K11 dead-text note

`default` proves unreachable: reachable only via an explicit `route: default` (E2), and no blueprint phase, handoff literal, or test names it for this skill (E3, E4, E5, E8). Whether it is an intended alias or dead convention text cannot be distinguished from call sites; identical lists make the question moot for behavior. Per dead-text retention (plan D4, K4 round 5) `default` is kept, not deleted: no test requires it absent.

## Second-agent verdict

**accept — look-alike (alias).** Second agent: brief-2 worker, worktree `analytics-route-alias-u2`. Each cite re-read against the leaf HEAD checkout, not the record's quotes.

- E1 verified by diff: `sed -n '160,165p'` vs `166,171p` of SKILL.md (list bodies) are byte-identical; `cat -A` shows same five ids, same order.
- E2 verified: `resolveRouteEntries` (subroutine-registry.ts:155-166) returns `skill?.routes?.[route] ?? []` with no `default` substitution; inject-context.ts:9-11 states "No implicit default route"; context-build.ts `resolveRouteName` fails when a routed skill's phase declares no route and when the route name is absent from `routes:`.
- E3 verified: all four `analytics-config` phases (advertising-landing-page.md:94-98, ecommerce-website.md:122-126, local-business-website.md:124-128, national-brand-website.md:122-126) dispatch `route: plan`.
- E4 verified: every `route: default` phase in `.claude/workspaces/` names another skill (checked each hit's `skill:` line); zero target `arch-create-analytics-config`. `_template.md:13` is a placeholder.
- E5 verified: analytics-config-contracts.test.ts asserts `execute`, `preflight`, `offer-import*` route values/entries and plan-only `analytics-config`; nothing reads `default` or `plan` route entries.
- E6 verified: `git show e4c2ee9ef` created `default` and `plan` identical (4 entries each; "default required" on all 41 routed skills); `git show 486eeeb36` added `api/fetch-docs` to both in the same position.
- E7 verified: `git show 8803fbefb` replaced the `analytics-config` phase's inline `subroutines:` with `route: plan` in all four blueprints at the route model's introduction.
- E8 verified: SKILL.md:235 "whole-skill default route" is local-planning prose for an empty resolved route, not dispatch; no `route: default` inside the skill folder; no handoff JSON, test file, or doc dispatches this skill on `default`.
- Missed-caller hunt: negative. Repo-wide `route: default` hits are other skills' blueprint phases, fixture skills (validate-handoff-schema.test.ts:4097), `design-create-design-system` (shared-promotion.test.ts:178), `dev-build-astro` (inject-context.test.ts), and closed-issue docs. None reach this skill.

No typed rejection applies (no broken reader, same case confirmed, evidence does not split). `default` is unreachable at dispatch and identical to `plan` in content, so classifying it an alias is correct; retention per dead-text rule (K4 round 5) stands.
