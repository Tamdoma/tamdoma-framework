# Repair brief R1 — emission-content assertions (unit D)

## 1. Goal

Review-B F2: the named outcomes of criteria 1, 2 and 6 have no test that fails when they break. A deliberate-break probe (removed offer/container guards from the four analytics docs, changed apply-config's read from `integrations.gtm.container_public_id` to `integrations.gtm.parent_account_id`, removed component-build's markup rule) left `inject-context.test.ts`, `analytics-config-contracts.test.ts` and `validate-handoff-schema.test.ts` all green (324 pass). Add the smallest mechanical check that goes red on each of those three breaks: assert on the *content* the injector emits per subroutine, not just section titles.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/inject-context.test.ts` gains the ability to assert subroutine section content, not only titles. Extend `runBlueprintRoute` (or add a sibling helper, e.g. `runBlueprintRouteSections`) to return each emitted `## Subroutine: <name>` section's full text. Keep the existing list assertions working.
2. One new test asserts the emitted `analytics/*` sections on `dev-build-astro` `page-assembly-prep` each carry their functional contract tokens:
   - all four: an `offer_slug` end-as-not-applicable guard (match on `offer_slug` + a "not applicable"/"ends" notion — pick tokens that exist in the current text and would disappear if the guard sentence were deleted);
   - `analytics/gtm`: `container.type` guard naming `gtm`; `analytics/ga4-direct`: same naming `ga4-direct`;
   - `analytics/consent-lifecycle`: it reads `analytics_config_path` for `privacy.consent`;
   - `analytics/apply-config`: `gtm.container_public_id`, `ga4.measurement_id`, `MISSING_ANALYTICS_ID`, and `/.spec/shared/business/integrations/google-analytics.yaml`. Assert it has no dispatch step that invokes `analytics/gtm` or `analytics/ga4-direct` (assert `Invoke: analytics/gtm` absent or equivalent — use a token the removed dispatch actually used; check the old text via `git show e3b3d39b4:.../apply-config.md` if unsure).
3. One new test asserts the emitted `phases/component-build` section (route `component-build`, same skill) carries the markup rule: `analytics_config_path`, `tracking.custom_events`/`cta_click`, `data-track-cta`, `data-cta-location`, and the "emit nothing when absent" conditional.
4. Deliberate-break proof: in a scratch copy (e.g. `git worktree add --detach` + `bun install --frozen-lockfile`, or a sibling `cp -a` with a symlinked `node_modules`), apply the three probe edits — delete the offer/container guard sentences from the four analytics docs, replace `gtm.container_public_id` with `gtm.parent_account_id` inside apply-config's resolution block, and delete the markup-rule paragraph in `component-build.md`. Run `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts` there and capture the failing test names; the new tests must fail, the pre-existing route-list tests may stay green. Remove the scratch worktree afterwards. Record the failing names + how many assertions broke in your section-8 report.
5. Green run of the same file in your own worktree.

## 3. Read-first

- `.claude/hooks/tests/inject-context.test.ts` (`runBlueprintRoute` ~:545, section extraction helper `sectionTitles`, the page-assembly-prep/execute tests)
- `.claude/skills/dev-build-astro/subroutines/analytics/{apply-config,consent-lifecycle,gtm,ga4-direct}.md` (landed guards)
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` (~:67)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/fork-context-size/analytics-early-install/review-B.md` (F2)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and interfaces

Owned paths: `.claude/hooks/tests/inject-context.test.ts` only.

Interfaces: `runBlueprintRoute(phase, skill)` signature exists at reviewed head; injector emits `## Subroutine: <name>` markdown sections. The four analytics docs and component-build rule already landed — assert against the live text, don't request prose rewrites.

## 5. Do-not

- Do not touch `.claude/skills/**` or any other test file. If emitted text lacks a contract token you need (a real gap, not a wording preference), return a mismatch; do not widen by editing the skill docs.
- Do not assert exact sentences; assert tokens that encode the functional contract (names of inputs, error codes, config keys, selectors).
- Do not add scenarios beyond criteria 1/2/6 (no gate/serializer assertions — those live elsewhere).
- Return a mismatch with evidence rather than widening scope; the exception is a revised brief from me authorizing it.

## 6. Ordered steps

1. Extend the section-return helper + write the two tests.
2. Green run in your worktree.
3. Scratch-worktree deliberate-break run (all three breaks applied at once is fine — record which assertions fired).
4. Commit one commit. This commit changes an existing file matched by the test path rule; end the message with `Test-Change: .claude/hooks/tests/inject-context.test.ts <reason>`.

## 7. Commands

```
bun test --isolate ./.claude/hooks/tests/inject-context.test.ts
AKROGON_BASE=e3b3d39b425db79e46ac39ae9f2be6ec26b20e12 bun run hooks:parity && bun run contracts:verify
```

(deps already installed in your worktree)

## 8. Done-when

New tests green here, red on the probe edits, one commit on detached HEAD.

Changed files and reasons: <paths and why>
Tests run: <commands, results, deliberate-break evidence>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
