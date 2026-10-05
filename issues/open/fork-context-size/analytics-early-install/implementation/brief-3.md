# Brief 3 — blueprint wiring + hook tests (unit C)

## 1. Goal

Wire the new analytics install into the three website blueprints, fix the stale parent-account text, and extend the hook tests to pin the new routes and the markup/gate contract. Plan decisions D7, D9 + test coverage for criteria 1-7. Lands after units A and B — both are committed on your worktree's HEAD.

## 2. Numbered acceptance criteria

1. In `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md`, `development-component-build` gains `inputs:` entry `analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml` (same convention as `seo-validation`'s existing line); `development-page-assembly-prep` gains an `inputs:` block with the same key; `analytics-apply-execute` gains the same key added to its `inputs:` (keeping `mode: apply`).
2. The stale sentence "with `gtm.parent_account_id` and `ga4.parent_account_id`" at `local-business-website.md` (~:1446), `national-brand-website.md` (~:1435) and `ecommerce-website.md` (~:1377) is rewritten to name the operator's keys `gtm.container_public_id`, `ga4.measurement_id`, plus `analytics_apply.decision: declined` (preflight records it from that key — check-credentials.md Step 4). Phase order unchanged everywhere.
3. `.claude/hooks/tests/inject-context.test.ts`: the existing `page-assembly-prep` route test expects the new list `[phases/plugin-dependency-setup, phases/layouts, analytics/consent-lifecycle, analytics/gtm, analytics/ga4-direct, analytics/apply-config, phases/pre-page-gate, prep/compute-batch-assignments]`; add a parallel test for `arch-create-analytics-config` `execute` asserting `[apply/execute-api-sequence, apply/declined-import]` (a `runBlueprintRoute`-style helper already exists; reuse it or add the skill's equivalent).
4. `.claude/hooks/tests/analytics-config-contracts.test.ts`: extend `assertApplyDefaultWiring` (or a sibling helper) to assert on each website blueprint: `development-component-build` inputs include `analytics_config_path`, `analytics-apply-execute` still `inputs.mode: apply` and `route: execute`; resolve the execute route and assert it includes `apply/declined-import` and forbids `api/resolve-target`, `api/fetch-docs`, `output/write-deliverables`; assert `apply/declined-import` subroutine file exists and its text invokes `_shared/mapping/goal-to-gtm`, reads `analytics-apply-branch.json`, and contains the exclusion sentences (no decision rerun, no fetch-docs, no outputs.json). Assert `verify-analytics-apply.js` requires `gtm-container-import.json` on declined+gtm (text or behavior assertion — a literal check on `verify-gtm-import.js` reference is enough), and assert each blueprint's stale `gtm.parent_account_id` sentence in that handoff section is gone and the operator-key wording is present.
5. `.claude/hooks/tests/validate-handoff-schema.test.ts`: the manifest-entry lists (~:4392 area) update to match the landed frontmatter — the four analytics docs now require `analytics_config_path` (and add `offer_slug` optional where the list records it). Run `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` to see what the live assertions expect; adjust entries to the real frontmatter, not guessed values.
6. `.claude/docs/analytics-tracking.md`: the integrations-YAML example (~:834-839, the `parent_account_id` block) gains the operator-supplied keys (`gtm.container_public_id`, `ga4.measurement_id`, `analytics_apply.decision: declined`) while keeping the greenfield shape documented; the "declined GTM import" setup path already names `ga4.measurement_id` — reconcile wording if contradictory. Minimal edit, no section rewrite.
7. Regenerate `.claude/hooks/tests/context-loading-coverage.md` via `bun run hooks:verify-libraries` (script regenerates it; keep its diff) — the new `apply/declined-import` target row must appear under arch-create-analytics-config.

## 3. Read-first

- `.claude/workspaces/website/blueprints/local-business-website.md` (phase YAML ~:100-220, handoff text ~:1395-1450) and the equivalent regions of the other two website blueprints
- `.claude/skills/dev-build-astro/SKILL.md` routes (~:282) — the landed page-assembly-prep list
- `.claude/skills/arch-create-analytics-config/SKILL.md` routes (:171-181) and `subroutines/apply/declined-import.md` — landed
- `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` (`analytics_apply?.decision` :224, nested keys :118-120)
- `.claude/hooks/tests/inject-context.test.ts` (`runBlueprintRoute` :545-560, existing route tests :560-600)
- `.claude/hooks/tests/analytics-config-contracts.test.ts` (`resolveRouteEntries`, `assertApplyDefaultWiring` :80-180)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` (:4380-4400 manifest-entry list)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (only these): the three website blueprint files, `.claude/docs/analytics-tracking.md`, the three named hook test files, `.claude/hooks/tests/context-loading-coverage.md` (regenerated).

Interfaces (landed, verify against the worktree): `page-assembly-prep` route = 8 entries listed in criterion 3; `execute` route = `[apply/execute-api-sequence, apply/declined-import]`; `apply/declined-import.md` exists; `verify-analytics-apply.js` declined branch reads `analytics-config.yaml` and spawnSyncs `verify-gtm-import.js`; the four dev-build-astro analytics docs require `analytics_config_path` + optional `offer_slug`.

Prerequisites: units A and B (landed). Shared test resource: none.

## 5. Do-not

- Do not touch `.claude/skills/**` source files, `verification-gates.json`, or scripts — landed units own them. Exception: a test expectation that contradicts landed frontmatter gets fixed to match it, and you report that explicitly.
- Do not touch `landing-pages/blueprints/advertising-landing-page.md` — offer-bound runs end analytics entries not-applicable by design.
- Do not add inputs to `analytics-apply-preflight`, do not move phases, do not add host-check or preview-traffic text.
- Do not assert landing blueprint changes; assert website blueprints only.
- Return a mismatch with evidence rather than widening scope; the exception is a revised brief from me authorizing it.

## 6. Ordered steps

1. Blueprint phase YAML edits: three files, three input additions each (criteria 1).
2. Stale-text rewrite: three files (criterion 2).
3. `inject-context.test.ts`: update `page-assembly-prep` expectation; add execute-route test (criterion 3).
4. `analytics-config-contracts.test.ts`: wire assertions (criterion 4).
5. `validate-handoff-schema.test.ts`: manifest entries (criterion 5) — run the file to confirm.
6. `analytics-tracking.md` example block (criterion 6).
7. `bun run hooks:verify-libraries` to regenerate coverage (criterion 7).
8. Run the changed-tests command plus `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/analytics-config-contracts.test.ts`; commit one commit.

Advisory size: ~7 files, under 40 turns.

## 7. Commands

```
AKROGON_BASE=e3b3d39b425db79e46ac39ae9f2be6ec26b20e12 bun run hooks:parity && bun run contracts:verify
```

(run inside your worktree; deps already installed)

## 8. Done-when

All criteria observable in the diff; the commands above and the two named hook test files exit 0; one commit on detached HEAD. Commits touching existing files matched by the hooks test-files path rule need `Test-Change: <exact path> <reason>` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
