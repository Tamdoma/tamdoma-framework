# Implementation brief: republish-route

## 1. Goal

One admin command returns a live site to `built` for rebuild/redeploy, recorded as a republish. Implements plan.md D1–D9. Dependency `state-authority` is merged; the shared table, `writeSiteState`, and the `domain_ready` deploy gate exist.

## 2. Acceptance criteria

1. `SITE_STATE_TRANSITIONS.live` includes `built`; `canForceResetSiteState('live')` stays false.
2. `ledger.schema.json` `event_type` enum lists `republish`; deploy `libraries/ledger.ts` `appendPhaseLog` accepts and persists `event_type`.
3. `admin-satellite-republish` skill + `scripts/republish.ts`: `<network-id> <site-id> --confirm`; refuses non-live sites and missing confirm; flips via `writeSiteState`; appends `phase: 'republish', event_type: 'republish'` entry.
4. force-reset allowlist drops `per-site-domain-purchase` and `per-site-deploy`; guards unchanged.
5. Teardown deployer defaults to `dev-cf-pages-deploy/scripts/deploy-core.ts`; env var becomes optional fixture seam; fixture proves invocation.
6. Runbook commands table, `admin-satellite-help`, and `docs/reference-index.md` count updated; `context-loading-coverage.md` regenerated.
7. Tests: republish on live succeeds and logs the event; non-live halts; rebuilt+redeployed site returns to `live`.

## 3. Read-first

- `issues/open/satellite-ledger-contract/republish-route/plan.md` (registered checkout) — binding decisions D1–D9, interfaces, checklist.
- `.claude/skills/admin-satellite-resume/` — sibling skill + script pattern to copy.
- `.claude/hooks/tests/{site-state,force-reset}.test.ts`, `harness/temp-project-root.ts` — test harness.
- `.claude/skills/dev-cf-pages-deploy/test/_helpers/site-fixture.ts` — schema-complete ledger shape.
- This skill folder's `ponytail.md`.

## 4. Units

- `brief-1.md`: state edge, schema enum, ledger passthrough, republish skill + script, republish/site-state tests (plan items 1–4, test file).
- `brief-2.md`: force-reset allowlist, teardown deployer wiring + connector doc + fixture case, docs (runbook, help, index count, coverage regen) (plan items 5–8, 10).

## 5. Do-not

- No `deploy_mode: update`; no ledger hand-edit route; no `pbn-*` aliases; no `link-removal-only`/`restore-link` implementation in `deploy-core.ts` (open limitation, flagged for review); no changes to other teardown connectors' env requirements; no `handed_off` flag clearing. Mismatch → return evidence to B, don't change scope.

## 6. Commands

`AKROGON_BASE=3f9dc807d0169a5d8935e3ebb640a45f71e66833` + `bun run hooks:parity && bun run contracts:verify` (workers); B runs the full suite after.

## 7. Done-when

All criteria verified, targeted tests green, `test_changed` green, report filled per unit.

## Report

Changed files and reasons: `lib/site-state.ts` (live→built edge), `ledger.schema.json` (republish enum), deploy `libraries/ledger.ts` (event_type passthrough), new `admin-satellite-republish/` (SKILL.md + scripts/republish.ts), `force-reset.ts` (allowlist −2 deploy-lane phases), `teardown-core.ts` (defaultDeployerEntryPoint → run-per-site.ts, env demoted to optional seam), `run-fixtures.ts` (default-entrypoint proof), `deploy-link-removed.md`, `runbook.md`, `admin-satellite-help/SKILL.md`, `docs/reference-index.md` (70→71), `context-loading-coverage.md` (regenerated), `republish.test.ts` + `site-state.test.ts`/`force-reset.test.ts` edits, `cf-workers-delete-mock.ts` restored byte-identical from `worktree-client-link-scope` (pre-existing suite breakage: HEAD's run-fixtures.ts referenced a mock never committed to main).
Tests run: `bun test ./.claude/hooks/tests/republish.test.ts ./.claude/hooks/tests/site-state.test.ts` 14/14; `force-reset.test.ts` 4/4; teardown `run-fixtures.ts` 26/26; `hooks:selftest` 1343/1343; `hooks:parity` 13/13; `contracts:verify` ok (pre-existing backlink warnings); `hooks:typecheck` clean.
Known limitations: `deploy-core.ts` lacks `link-removal-only`/`restore-link` modes — real stage-1/abort-restore halts INVALID_HANDOFF until the deploy skill grows them (plan open limitation). `hooks:verify-libraries` exits 1 on a pre-existing `write-content` failure that reproduces on baseline; the coverage file regenerated correctly.
Unverified criteria: none.

Deviation recorded: default deployer entrypoint is `run-per-site.ts`, not `deploy-core.ts` — the latter is a library with no CLI dispatch (exits 0 silently). Worker evidence verified; plan.md D6 corrected.

## Repair round 1 (check.fix)

Findings repaired: A-F1 status nav (`render-network-header.ts` `operatorCommands` += `/satellite-republish`), A-F2 intent vocabulary (`operator_intent_record.intent_id` enum += `republish`; README vocabulary row added), B-F1 index count corrected to 79.
Before/after commits: `e76645a78` → `58a6d07c`.
Tests run: `republish.test.ts` 5/5; `hooks:selftest` 1343/1343; `hooks:parity` 13/13; `contracts:verify` ok; `hooks:typecheck` clean; `skills:scan` COMPLIANT.
Known limitations: unchanged — `deploy-core.ts` link-removal modes remain the open limitation; blueprint test enumerations left per Nit N1.
Unverified criteria: none.
