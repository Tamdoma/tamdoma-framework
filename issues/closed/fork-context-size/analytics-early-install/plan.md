# Plan: analytics-early-install

Debate off (`debate: "no"` in state.yaml); synthesized directly from brief.md and design.md.

## Decisions

- **D1 — Flat analytics entries in `page-assembly-prep`.** `.claude/skills/dev-build-astro/SKILL.md` `routes.page-assembly-prep` becomes `phases/plugin-dependency-setup`, `phases/layouts`, `analytics/consent-lifecycle`, `analytics/gtm`, `analytics/ga4-direct`, `analytics/apply-config`, `phases/pre-page-gate`, `prep/compute-batch-assignments`. Four entries right after `layouts` (criterion 1, design 27a). `apply-config` runs last so its Step 6 verifies installation after consent and the applicable provider ran (criterion 2). The `analytics:` route becomes the same four-entry list so it stays runnable. Design dependency confirmed: component-build-split's 9a order is live at this worktree's HEAD.
- **D2 — Written guards, no nested dispatch.** Each of the four `subroutines/analytics/*.md` docs opens with a written guard (mirroring `phases/layouts.md:44` and `prep/offer-reservation.md:63`): `offer_slug` bound → end entry, log "not applicable" (criterion 1, bound offer). `analytics/gtm` and `analytics/ga4-direct` then guard on `container.type` (from `analytics_config_path`): wrong provider → end entry, log not applicable (criterion 2). `analytics/apply-config` drops Step 5 (dispatch to provider/consent subroutines); it validates the config, resolves the ID, writes the sink, and verifies.
- **D3 — `apply-config` reads the integrations file, not `outputs.json`.** Its Step 2 strict ladder (`apply-config.md:127-157`) is replaced by: read `/.spec/shared/business/integrations/google-analytics.yaml`; per `container.type`, require `gtm.container_public_id` (`gtm_container_id` sink key) or `ga4.measurement_id` (`ga4_measurement_id` sink key); missing/empty key halts naming the file and the key for the configured container type only (J10, C J6/J7 — nested names, not the flat branch-artifact names). Greenfield is unreachable from website blueprints (40a), so the `outputs.json`-first ladder and AskUserQuestion fallback are removed. Sink still gets `spa_mode: false` (Step 4 logic kept). Config validation moves inside `apply-config` (its Step 1 unchanged); consent/providers each also parse `analytics_config_path` for their guards, so it becomes a required input on all four docs plus optional `offer_slug`.
- **D4 — Declined-GTM import check folds into `analytics-apply-output`.** `scripts/verify-analytics-apply.js` reads `analytics-config.yaml` (`js-yaml`) on `decision: "declined"`: `container.type === "gtm"` requires `gtm-container-import.json` and runs `verify-gtm-import.js` via `spawnSync`; `ga4-direct` passes as today; missing config fails with a `GTM_IMPORT_CONFIG_MISSING`-style code (criterion 4). The redundant `gtm-container-import` gate entry is removed from `verification-gates.json`: `verify-analytics-apply.js` is the single gate on `analytics-apply-execute` for website blueprints, and landing's `offer-import` decision passes unchanged. No blueprint gate-row changes needed (rows name gate `analytics-apply-output` + script `verify-analytics-apply.js`).
- **D5 — `execute` route = `[apply/execute-api-sequence, apply/declined-import]`.** `apply/execute-api-sequence` no-ops on `api_mode: "disabled"` (existing Skip Conditions). New `subroutines/apply/declined-import.md`: reads `decision`, `existing_targets.gtm_container_public_id`, `existing_targets.ga4_measurement_id` from `{deliverable_dir}/analytics-apply-branch.json` (flat keys, `check-credentials.md:272-274`); reads goals, `container.type`, and Clarity (`analytics.clarity.enabled`, fallback `clarity.enabled`, + `project_id`) from `analytics_config_path`; ends not applicable on non-declined or `ga4-direct`; rebuilds `gtm-desired-state.json` by reading and executing `_shared/subroutines/mapping/goal-to-gtm.md` inline (same "Invoke subroutine: _shared/..." pointer convention as `generate-desired-state.md:49`), plus generate-desired-state Steps 3-5 (trigger refs, tag-ref validation, `import_requirements` = `{applicable: true, clarity_enabled, clarity_project_id, public_id}`); then runs the serializer exactly as `output/write-deliverables.md` Step 4 prescribes (`serialize-gtm-import.js --desired-state --output`), propagating `MISSING_IMPORT_INPUT`; appends a no-API-call note to `api-log.md`. No rerun of decision subroutines or credential election, no fetch-docs, no rewrite of plan files, no `outputs.json` (criterion 3, J1-J5).
- **D6 — Injection mapping for `apply/declined-import`.** `arch-create-analytics-config` SKILL.md: `execute:` route gains `apply/declined-import`; `context_loading.targets.subroutines["apply/declined-import"]` = `{ libraries: [libraries/goal-event-mapping.md] }` (mirrors `planning/generate-desired-state`); subroutine catalog row added. `hooks:verify-libraries` regenerates `context-loading-coverage.md`.
- **D7 — Blueprint inputs.** Three website blueprints: `development-component-build` gains `analytics_config_path` input (the standard `/.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml` line); `development-page-assembly-prep` gains it explicitly; `analytics-apply-execute` gains it (handoff input for D5). Landing blueprint is not edited: offer-bound runs end the analytics entries not-applicable (D2) and its execute phases run offer-import routes.
- **D8 — component-build event markup rule.** `subroutines/phases/component-build.md` gains optional input `analytics_config_path` and one rule: when `analytics_config_path` resolves and its `tracking.custom_events` carries the `cta_click` selector, mark CTA elements with `data-track-cta` and `data-cta-location="<location>"` (criterion 6). Single rule, no new event surface.
- **D9 — Blueprint text fix beyond :1445.** `local-business-website.md:1446` plus the identical stale claims at `national-brand-website.md:1435` and `ecommerce-website.md:1377` ("with `gtm.parent_account_id` and `ga4.parent_account_id`") are rewritten to name the operator's keys `gtm.container_public_id`, `ga4.measurement_id` and `analytics_apply.decision: declined` (sibling-doc-claim lesson; same sentence, three files).
- **D10 — Own-test mirrors the step's transform.** Criterion 5's test is `.claude/skills/arch-create-analytics-config/test/declined-import.test.ts` (bun:test, run-fixtures.ts precedent): for fixture goals/config it regenerates `gtm-desired-state.json` through the same documented procedure `declined-import` executes (goal subset mirrored, like the consent-jurisdiction suite mirrors `analyze-requirements`), then runs the real `serialize-gtm-import.js` and `verify-gtm-import.js`. Asserts: valid export envelope, branch-supplied GTM/G- IDs inside descriptor and GA4 tag, zero `__PENDING` substrings, missing `ga4_measurement_id` → non-zero exit naming `MISSING_IMPORT_INPUT` with no output file, enabled-Clarity variant keeps tag + populated Constant. Full goal-catalog coverage stays with the prose mapper (open limitation below).
- **D11 — Gate fixtures.** `scripts/fixtures/analytics-apply/`: new `declined-gtm-import-pass` (branch declined + config gtm + desired-state + serializer output copied from `gtm-import/structural-pass`) and `declined-gtm-missing-import-fail` (same minus import file); `declined-pass` gains an `analytics-config.yaml` with `container.type: ga4-direct`. Self-test case list updated.

## Read-first paths

- `issues/chart/fork-context-size/forks/leftover-owners.md` (binding answers incl. final-shape check)
- `.claude/skills/dev-build-astro/SKILL.md` (routes map ~line 282, context targets ~188, catalog ~335)
- `.claude/skills/dev-build-astro/subroutines/analytics/{apply-config,consent-lifecycle,gtm,ga4-direct}.md`
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` (offer guard pattern :63, inputs frontmatter)
- `.claude/skills/dev-build-astro/subroutines/phases/layouts.md` (offer guard :44)
- `.claude/skills/dev-build-astro/subroutines/prep/offer-reservation.md` (`slug` guard :63)
- `.claude/skills/arch-create-analytics-config/SKILL.md` (routes :171, context targets ~49, dispatch text ~330-345)
- `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` (integrations keys :118-120, branch artifact :260-279, Step 4 decision :205-249)
- `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` (Step 1 goal-to-gtm invoke :49, Steps 3-5 :76-146)
- `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md`
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md` (Steps 3-4 :68-93, Step 8)
- `.claude/skills/arch-create-analytics-config/scripts/{serialize-gtm-import,verify-gtm-import,verify-analytics-apply}.js` and `scripts/fixtures/{gtm-import,analytics-apply}/`
- `.claude/workspaces/website/blueprints/{local-business,national-brand,ecommerce}-website.md` (phase YAML + handoff text)
- `.claude/hooks/tests/{inject-context,analytics-config-contracts,validate-handoff-schema}.test.ts`, `.claude/hooks/tests/scan-context-loading.ts`
- `.claude/skills/_shared/common-boilerplate.md:88` (guard sentence delivered by component-build-split)
- `learnings/LESSONS.md` — sibling-doc-claim and kit-doc-drift lessons applied via D9 and the doc checklist

## Needed interfaces

- `/.spec/shared/business/integrations/google-analytics.yaml` — nested `gtm.container_public_id`, `ga4.measurement_id`, `analytics_apply.decision` (read-only; written by the operator).
- `{deliverable_dir}/analytics-apply-branch.json` — `analytics-apply-branch-v1`, flat `existing_targets.*` IDs (`check-credentials.md:263-277`).
- `analytics-config.yaml` — `container.type`, `goals[]`, `analytics.clarity`/`clarity` + `project_id` (config-schema.yaml).
- `serialize-gtm-import.js --desired-state <p> --output <p>` — emits export envelope; `MISSING_IMPORT_INPUT` on missing required values.
- `verify-gtm-import.js --deliverable-dir <d>` — spawnSync'd by verify-analytics-apply.js on declined+gtm.
- Guard convention: entry ends itself via written guard and logs the result (`common-boilerplate.md:88`).

## Units and waves

### Wave 1 (parallel, disjoint owned paths)

**Unit A — dev-build-astro.** Owns `.claude/skills/dev-build-astro/SKILL.md`, `subroutines/analytics/*`, `subroutines/phases/component-build.md`, and its kit docs (`kit/contracts.md`, `kit/quickref.md`, `kit/README.md` rows that describe these surfaces). Changes: D1 route list (+ `analytics:` route), D2 guards, D3 apply-config rewrite (ladder → integrations file, halt names file+key, no dispatch step, verify last), D8 markup rule. Criteria: 1, 2, 6.

**Unit B — arch-create-analytics-config.** Owns `.claude/skills/arch-create-analytics-config/**` (SKILL.md, new `subroutines/apply/declined-import.md`, `verification-gates.json`, `scripts/verify-analytics-apply.js`, `scripts/fixtures/analytics-apply/*`, `test/declined-import.test.ts`, `test/fixtures/declined-import/*`, `kit/contracts.md` rows if they drift). Changes: D4, D5, D6, D10, D11. Criteria: 3, 4, 5.

### Wave 2 (after A+B land)

**Unit C — blueprints and hook tests.** Owns `.claude/workspaces/website/blueprints/*.md`, `.claude/docs/analytics-tracking.md`, `.claude/hooks/tests/{inject-context,analytics-config-contracts,validate-handoff-schema}.test.ts`, `.claude/hooks/tests/context-loading-coverage.md` (regenerated by `bun run hooks:verify-libraries`). Changes: D7 inputs, D9 text, injector assertions for the new page-assembly-prep and execute route lists, contracts assertions for the new subroutine and analytics_config_path manifest additions. Depends on A+B (tests assert the new routes/files). Criterion 7 plus test coverage of 1-6.

## Done-criteria → verification

| Criterion | Proof command | Catches | Size | Rerun when |
|---|---|---|---|---|
| 1 route order + guards + integrations sink + offer n/a | `bun test --isolate ./.claude/hooks/tests/inject-context.test.ts` (route list) + contracts assertions on guard/halt text | route drift, missing guard | seconds | edits to dev-build-astro SKILL.md or analytics docs |
| 2 provider guards, no nested invocation, apply-config verifies last | same injector test + text assertions in `analytics-config-contracts.test.ts` | dispatch section returns, verify moves | seconds | edits to the four analytics docs |
| 3 execute route + declined step contents | injector test asserting `[apply/execute-api-sequence, apply/declined-import]` + text assertions (branch/config reads, goal-to-gtm invoke, serializer, no outputs.json/fetch-docs/decision rerun) | route regression, overreach | seconds | edits to arch SKILL.md/declined-import.md |
| 4 gate requires + verifies import on declined GTM | `bun run test:analytics-apply-gate` (`verify-analytics-apply.js --self-test`, new fixtures D11) | declined pass-through w/o file | seconds | edits to verify-analytics-apply.js/fixtures |
| 5 regen + serializer own-test | `bun test ./.claude/skills/arch-create-analytics-config/test/declined-import.test.ts` (+ `bun run test:gtm-import-gate` regression) | envelope/ID/placeholder/missing-ID/Clarity defects | seconds | edits to declined-import.md, serializer, mapping |
| 6 component-build markup rule | contracts assertion (`data-track-cta`, `data-cta-location`, `analytics_config_path`) | rule dropped | seconds | edits to component-build.md |
| 7 phase order + operator-ID text | `bun test --isolate ./.claude/hooks/tests/analytics-config-contracts.test.ts` (`assertApplyDefaultWiring` order checks + text assertions on all three blueprints) | phase moves, stale parent-account text | seconds | blueprint edits |
| Cross-cutting | `bun run hooks:parity` + `bun run contracts:verify` (leaf `checks.test`) + `bun run hooks:verify-libraries` + `bun run skills:typecheck` | parity/contract/coverage/type drift | minutes | any change |

Docs affected (one line each): `dev-build-astro/SKILL.md` route+catalog rows; four `analytics/*` docs guards and `apply-config` process; `component-build.md` rule+input; `arch-create-analytics-config/SKILL.md` route, catalog, context target; new `apply/declined-import.md`; `arch-create-analytics-config/kit/contracts.md` confirmed accurate or updated for the declined execute deliverable; `docs/analytics-tracking.md` integrations example gains the operator container_public_id/measurement_id shape (greenfield note retained); regenerated `context-loading-coverage.md`; `dev-build-astro` kit docs updated if input tables drift.

## Open limitations

- With `GOOGLE_OAUTH_*` set, `check-credentials` elects apply itself (`check-credentials.md:217-220`) and the run calls Google on the hand-made container; leaf holds only while those variables are absent (C J8). Not changed here.
- D10's test mirrors the `goal-to-gtm` transform for a fixture goal subset because the mapper is prose-executed; drift between mirror and mapper is a residual risk the fixture refresh rule (regenerate the recorded desired state when mapping docs change) is meant to catch.
- `offer-import` keep-as-is: landing's three offer-import routes untouched; `verify-gtm-import.js` keeps its `offer-import` inapplicable branch.

## Notes for review (design vs brief)

- Criterion 4 names gate `analytics-apply-output`; a second `gtm-container-import` gate already ran `verify-gtm-import.js` on the same phase. D4 folds the check into `analytics-apply-output` and removes the duplicate gate entry rather than stacking two gates on one file.
- `inputs: []` retained in readiness.yaml: the operator's IDs are a run-time prerequisite of each consumer project enforced by the page-assembly-prep halt, not a need for implementing this leaf (held A vs B F1).
