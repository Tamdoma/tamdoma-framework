# Design: review-deploy-route

## Binding decisions, verbatim
Source chart: issues/chart/workers-deploy-run (CHART.md, INTAKE.md source #183). Each Taken section that binds this leaf follows verbatim.

Exclusions for this leaf: checking route names written in blueprint prose (`dispatches:`, `prose-route-undeclared`), a generic route/variant validator rule and deleting the `SKILL.md` entry-less fallback belong to the shared-contracts step-checks chart. No other skill's `default` route changes.

### Fork: review-deploy-route (issues/chart/workers-deploy-run/forks/review-deploy-route.md)

#### Taken
Operator 2026-10-15: "1a | 2a |"; Q2 re-asked after correction, operator 2026-10-16: "2c"

Q1, 1a: declare the route and state it in both review dispatches. Reason: the procedure, runner and inputs already exist and only the route key is missing; the override matches the Lens `route: pull`/`resolve` idiom beside it. Binding:
- `review-deploy: [phases/review-deploy]` added to `dev-cf-workers-deploy/SKILL.md` routes (`:160-170`). `deployment-bringup` keeps phase route `bring-up`.
- Both site-client-review dispatches (`local-business-website.md:1203` first pass, `:1205` fix loop) state `route: review-deploy`, `inputs.deploy_action: review_deploy` and `affected_files` (`[]` on first pass, the repaired source paths in the fix loop).
- Regression test in `validate-handoff-schema.test.ts` beside `phase-route-unknown` (`:4141`), reading the live SKILL.md routes: the site-client-review handoff with `affected_files: []` resolves to entries exactly `[phases/review-deploy]`; a deleted or misspelled route fails `phase-route-unknown`.
- Foreclosed: empty `review-deploy: []`, reusing `bring-up` or `default`, a new blueprint phase, deriving the route from `deploy_action`.

Q2 reopened 2026-10-15, before recording: the 2a answer rested on A's statement that the shared step-checks work plans the route/action check. It does not. shared-contracts step-checks Taken 4a says "`deploy_action` pinning stays with workers-deploy-run review-deploy-route" ([step-checks](../../shared-contracts/forks/step-checks.md)). Step-checks 3a does cover route names in blueprint prose (`dispatches:` plus `prose-route-undeclared`), and 4a deletes this skill's `SKILL.md:211` fallback. New option found: pin each phase doc's `deploy_action` values to its own action, so the existing enum check (`validate-handoff-schema.ts:972-976`) refuses a mismatch (C's step-checks note, `shared-contracts/slots/step-checks-C.md:58`). Cost under inspection: the `default` route flattens prep, bring-up and go-live inputs (`validate-handoff-schema.ts:1319-1339`), so pinned enums make every `default` request invalid; `default` has no blueprint caller but two tests use it (`validate-handoff-schema.test.ts:2813-2816,2829-2836`).

Q2, 2c: each phase procedure accepts only its own `deploy_action`, so the existing admission enum check refuses a route/action mismatch. Reason: code refuses the mismatch before any script runs, with no agent-remembered rule, and `default` has no real caller. Binding:
- `deploy_action` values narrowed to one: `prep/emit-deploy-config.md` `[prep]`, `phases/bring-up.md` `[bring_up]`, `phases/go-live.md` `[go_live]`; `phases/review-deploy.md` gains required `deploy_action` enum `[review_deploy]`. `variants.when` blocks stay unchanged. The skill-level `deploy_action` enum in `SKILL.md:17-20` stays all four (B).
- The `default` route is deleted from `SKILL.md` routes. Only this skill's fixture in the canonical direct-handoff loop (`validate-handoff-schema.test.ts:2813-2816`) and the Cloudflare prep test (`:2829-2836`) move to `route: prep`, with `Test-Change:` trailers; other skills keep `default`.
- Done-criterion test at the admission boundary: each of the four routes passes with its own action; `route: bring-up` with `deploy_action: review_deploy` fails with the enum error. It must stay green when step-checks 1a replaces the manifest merge (B).
- Join and EmDash modes are unchanged: they branch after the action check, under the same actions (`deploy-core.ts:2604-2624`) (B,C).
- Foreclosed: 2a skip, 2b startup sentence, a generic validator route/variant rule (C W5, step-checks surface).

#### Finding that completes the 2c fixture list (A, 2026-10-16)
- A check 2026-10-16 while drafting the leaf: two more test helpers send this skill `route: 'default'`: `deployHandoff` (`go_live`, `validate-handoff-schema.test.ts:1943-1965`, used at :2366) and `prepDeployHandoff` (`prep`, :1967-1976, used at :2372-2389). Deleting `default` makes them fail `phase-route-unknown` (`validate-handoff-schema.ts:1546-1548`), so they move to `route: go-live` and `route: prep` under the same 2c rule. The 2c binding's "only" list was incomplete, not a different decision.

### Fork: systemic structure (issues/chart/shared-contracts/forks/systemic-structure.md), item 4 only
4. 4a: check everything that exists outside the route before any real change, then each step's output before the next step consumes it. Binding: values created inside the route are checked only once they exist; diagnostic and note writes are not real changes. Foreclosed: 4b check all at step 1.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf:
- No live call, account or credential. Every proof runs at the admission boundary: `validateHandoffSchema` in `.claude/hooks/tests/validate-handoff-schema.test.ts`, which already holds the `phase-route-unknown` cases.
- The tests read the live SKILL.md routes and phase-doc front matter through the validator. They keep no copied route or enum list.
- #183 is a proven bug: the criterion 1 test is shown failing on the base revision (route missing) before it passes.
- The action pinning is new behaviour: one deliberate break (widening `bring-up.md`'s enum back to four values) turns the criterion 2 mismatch case red.
- Each moved fixture is a changed expectation with a real source (the 2c deletion of `default`), committed with a `Test-Change:` trailer naming the file and that source.

## Leaf architecture
Owned surfaces:
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` front matter `routes:` (today `default`, `prep`, `bring-up`, `go-live`): add `review-deploy: [phases/review-deploy]`, delete `default`. The skill-level `deploy_action` enum in the same front matter stays four values.
- Front matter `deploy_action` of `subroutines/prep/emit-deploy-config.md`, `subroutines/phases/bring-up.md`, `subroutines/phases/go-live.md` (each lists all four values today) narrowed to their own value. `subroutines/phases/review-deploy.md` declares no `deploy_action` today and gains it as a required enum `[review_deploy]` in the same shape the other three use. `variants.when` blocks stay as they are.
- `.claude/workspaces/website/blueprints/local-business-website.md`, the two site-client-review dispatch instructions (first pass and fix loop, near the end of that phase). The `deployment-bringup` phase keeps `route: bring-up`.
- `.claude/hooks/tests/validate-handoff-schema.test.ts`: new cases beside the existing `phase-route-unknown` case for undeclared routes, and fixture moves for this skill only: `deployHandoff` (`go_live`) to `route: 'go-live'`, `prepDeployHandoff` (`prep`) to `route: 'prep'`, this skill's entry in the canonical direct-handoff loop (which spreads `route: 'default'` onto every skill's fixture) and the Cloudflare prep config test to `route: 'prep'`. Other skills in that loop keep `default`.

Consumers of the changed state:
- `validateRouteContracts` (`.claude/hooks/validation/validate-handoff-schema.ts`) resolves the route and emits `phase-route-unknown` for a name not in the skill's routes. After the change any `route: default` for this skill is refused. The 2026-10-15 grep found no blueprint, recording or workflow-script caller. Open for the plan: repeat that grep over `.claude/` at the leaf's base and list any caller found.
- `validateEnumInput` (same file) checks enum inputs. The 2c decision relies on the resolved route entry's narrower `deploy_action` enum being the one admission checks, not the skill-level four-value enum (B, review-deploy-route-q2-B.md). Open for the plan: confirm how the skill-level and entry-level input declarations merge before writing the criterion 2 cases. If the merge keeps the wider enum, the mismatch is not refused, and the pass stops under the locked-decision rule rather than adding a new validator rule.
- The deploy runners (`scripts/deploy-core.ts`, each `run*` entry) already require their own action and halt `INVALID_HANDOFF` before any change. Unchanged. Join and EmDash modes branch after that action check and are unchanged.
- The blueprint dispatch text is read by the agent running site-client-review. No code parses it today. The shared-contracts step-checks chart adds that check later.
