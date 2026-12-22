# Intake: ia-route-parse

## Scope

Every route the IA site tree lists is a known route for composition Gates 12/13. One destination: the framework repo.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1088
- Operator: door message 2026-12-18 (switch-on)

## Source: Tamdoma/tamdoma-framework#1088

# composition route checks omit IA routes written in backticks

Source: Tamdoma/tamdoma-framework#1088
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1088

Origin repo: Tamdoma/apartments-zora

Unverified intake.

## Observation

Composition Gates 12/13 report `unresolved-ref /privatnost/` for the availability form's `obrazac#link-1` and the apartment template's `consentHref`. The IA lists `/privatnost/` in backticks followed by an em dash in its site tree, but the route is not resolved. The same findings appear before and after the composition change in the 2026-12-17 `dabe42e1` log.

## Location

`design-create-compositions` candidate-binding route validation; IA route inventory in `.spec/workspaces/website/deliverables/architecture/ia/ia.md`; consumer evidence in `.spec/workspaces/website/logs/design/design-create-compositions/2026-12-17-dabe42e1-add2-40a5-a3c4-efe162f9af70.md`.

## Reproduction

Place a route such as `/privatnost/` in the IA site tree as a backticked path followed by an em dash, then run composition Gates 12/13 with that IA file. The IA route does not resolve; the log records `unresolved-ref /privatnost/` on `obrazac#link-1` and `consentHref` (apartment template members), both before and after the targeted change. Passing `-` as the IA argument produces the same finding.

## Expected behavior

Routes listed in the IA site tree are included in the known-route set for link validation even when formatted as backticked route text followed by an em dash.

## Urgency

Gate 12/13 reports unresolved links to a route present in the IA, leaving the known routes unavailable for link validation and producing repeat findings on the availability and apartment pages. Workaround: Not provided.

## Suspected cause

Supported hypothesis: `iaRoutes` extracts IA routes with the pattern `/(...)/` only when the path is followed by `|` or `)`. The IA's site-tree route is formatted as a backticked `/privatnost/` followed by an em dash, so it is omitted from the known-route set and the link check reports it unresolved.

Whose view: reporter and agent.
Files read: consumer run log `.spec/workspaces/website/logs/design/design-create-compositions/2026-12-17-dabe42e1-add2-40a5-a3c4-efe162f9af70.md`; consumer IA `.spec/workspaces/website/deliverables/architecture/ia/ia.md`; installed consumer copies `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` (`iaRoutes`) and `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` (Gate 12 input contract), not the destination source.
Not inspected or would disprove: upstream framework source/current route parser and whether another supported IA format or route source supplies `/privatnost/` to these checks; evidence that the route is included in the actual known-route set would disprove the current scope.
Related reports: none found. Searched Tamdoma/tamdoma-framework, states all: author `@me`, created >= 2026-12-15, limit 50; keywords `IA backticks routes`, limit 8. No open covering report found.

## Source: operator door message 2026-12-18 (switch-on)

Pull the latest issues and chart them. Full autopilot mode. slot b: pi gpt 6.3 astra high effort. When done with each chart, run akrogon next

## Agent findings

- Shared opening map: issues/chart/shared-promotion-path/slots/merged/map.md, points M10-M16 and its rebuttal section.
- Cause (origin/main e7a086156c): `iaRoutes` in `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js:283-289` takes only slash-terminated paths followed by `|` or `)`, anywhere in the file. The IA contract writes routes slash-free by default and only as `## Page Hierarchy` rows (`.claude/skills/arch-create-ia/kit/contracts.md:216-224`), so default-policy rows are missed and Notes links are taken. Byte copies: `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js:227-234` and `.claude/hooks/tests/composition-spine.test.ts:219-235`. The contract parser `parseIaRows` exists in `.claude/skills/arch-create-ia/scripts/ia-tree.ts`.
- The reported line, a backticked `/privatnost/` followed by an em dash, is not a contract row; whether the consumer's tree also holds a `/privatnost` row is unknown (consumer repo not on this machine).
- Chart check at entry, 2026-12-18T22:40Z: never started (no own map; the shared map covers it). Nothing outside `issues/` landed since e7a086156c. No other open chart or leaf covers this goal.
