# Implementation report: page-keys-give-office (slot A, phase implement)

Mode: `implement: inline` per `akrogon config`. No new kept test, step or file.

Base: `8e582250a540c336253273186290714da0cc1a01` (`AKROGON_BASE`, also current `origin/main` after fetch; refresh moved nothing, no rebase).
Head: `30dbbc127517534b82cbb40514ecdb61dd33d6fe` on branch `page-keys-give-office`. Worktree clean at handoff.

## Changed files

- `.claude/skills/arch-create-ia/scripts/ia-plan.ts`: new exported `officeOf(entry, entries)` and `OfficeEntry` type. Order: own `office`; first office of the `gbp_landing_page` entry holding `city/<city>` for a `city/<city>/<service>` page key; own `offices[0]`; parent walk. Missing parent entry yields no office.
- `.claude/skills/arch-create-wireframe/scripts/plan-units.ts`: local `officeOf` replaced by the shared lookup.
- `.claude/skills/test-audit-live-site/scripts/plan-audit.ts`: `officeByRoute` map replaced by the shared lookup; `PlanRoute` gains `page_role`, `pages`, `office`.
- `.claude/skills/test-audit-live-site/test/evidence-run.ts`: copied lookup updated to the same order (kept as a copy so the expected result stays independent); `Test-Change:` trailer on the commit.
- `.claude/skills/write-content/scripts/carry-wireframe-briefs.ts`: `siblingParent` rewritten (town flag gone): geo_area unchanged; geo_service/city_service full page is the entry holding `service/<services[0]>`, else the single city_service entry listing that service in `services[]` (gap decision G1); own full page gets no mark; no full page stops `SIBLING_PARENT_MISSING` naming the route. Header comment states the new rule.
- `.claude/skills/arch-create-wireframe/kit/contracts.md`: office rule states the new order (criterion 5).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md`: `sibling_place` sentence states the new rule (criterion 5).

## Criterion proofs (all on head `30dbbc1275` unless noted)

1. Recorded run `bun <leaf>/recorded-run.ts` via run-check `criteria-final`: PASS c1a (one-city parentless offices unchanged, 12 pages), c1b (several-city own-city offices, 36 pages, wrong-city parent), c1c (audit plan own-city offices, 36 pages). Log: `check criteria-final: 0 implementation/check-criteria-final-1796928320178-656550.log`.
2. Same recorded run: PASS c2 carry runs; city_service `/ants` and `/bed-bugs` carry no `sibling_place`; geo_service `/ants/buffalo-ny` -> `{parent_route: /ants}`, `/bed-bugs/buffalo-ny` -> `{parent_route: /bed-bugs}`. Same log as criterion 1.
3. Kept test `bun test ./.claude/hooks/tests/ia-spine.test.ts -t wfu-c4`: 4 pass 0 fail; the third case (two city_service entries list `ants`, no `service/ants` holder) stops the carry naming the Alden route. Log: `check wfu-c4-final: 0 implementation/check-wfu-c4-final-1796928320668-656498.log`.
4. Same wfu-c4 run: first case (marks unchanged on a plan that worked before: geo_area parent, Alden and geo_service town pages to `/ants`, no mark on `/ants`, `/`, landing) and fourth case (re-carry drops stale mark) pass. Offices on prior plans: criterion 1a intact-vs-stripped equality in the recorded run, same log as criterion 1.
5. Reading evidence: contracts.md office rule, carry-wireframe-briefs.ts header, and extract-unit-specs.md `sibling_place` sentence each state the new order (see Changed files; read in the diff at review).

## Commands run

- `akrogon run-check --name criteria-final -- bun <leaf>/recorded-run.ts`: exit 0, RECORDED-RUN PASS (all c1/c2 lines PASS).
- `akrogon run-check --name wfu-c4-final -- bun test ./.claude/hooks/tests/ia-spine.test.ts -t wfu-c4`: exit 0, 4 pass 0 fail.
- `akrogon run-check --name audit-tests-final -- bun test plan-audit/evidence-pack/evidence-pages/evidence-records`: exit 0, 25 pass 0 fail. Log: `check-audit-tests-final-1796928324919-671254.log`.
- `akrogon run-check --name skills-typecheck-final -- bunx tsc --noEmit -p tsconfig.skills.json`: exit 0. Log: `check-skills-typecheck-final-1796928330517-673323.log`.
- `akrogon verify` on head `30dbbc1275`: green (setup 0, cheap 0; receipt `verify leaf 30dbbc127517534b82cbb40514ecdb61dd33d6fe: green`).

No command was sized minutes, hours or unknown; no wall-time records needed beyond the kept logs.

## Known limitations

None for the criteria. One behaviour note: a parent route absent from the plan now yields no office in plan-units instead of the old `route is not in the page plan` refusal; the page-plan checker already requires a landing parent in the plan, and no kept test pinned the refusal.
