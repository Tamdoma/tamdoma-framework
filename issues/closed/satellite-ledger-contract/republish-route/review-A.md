# Review A: republish-route

Base: 3f9dc807d0169a5d8935e3ebb640a45f71e66833
Reviewed head: e76645a78 (feat(republish-route): operator-gated live->built republish, deployer wiring, force-reset allowlist reconciliation)
Debate: off (`debate: "no"`) — no positions/rebuttal artifacts, expected.

## Verification evidence

- `bun test ./.claude/hooks/tests/republish.test.ts ./.claude/hooks/tests/site-state.test.ts ./.claude/hooks/tests/force-reset.test.ts` — 18/18 pass.
- `bun .claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts` — 26/26 pass, including the new default-entrypoint proof (CONNECTOR_FAILED, entrypoint ends `dev-cf-pages-deploy/scripts/run-per-site.ts`, ledger at `stage_1_running`).
- `bun run hooks:parity` — 13/13. `bun run contracts:verify` — ok (pre-existing backlink warnings).
- `bun run hooks:typecheck` — clean. `bun run hooks:selftest` — 1343/1343.
- `bun run skills:scan` — `admin-satellite-republish: COMPLIANT`; `getSkillByName` resolves both `admin-satellite-republish` and alias `satellite-republish`.
- `bun run hooks:verify-libraries` — exits 1 on `write-content -> finalize/sync-manifest`; reproduced identically on base worktree `state-authority` (3f9dc807d), so pre-existing per the verify-preexisting-failure-on-base lesson. Coverage file regenerated correctly (new `no_libraries` row present; `dev-build-astro` 28→29 drift is the scanner picking up the pre-existing `shared-data-prepass` route).
- AREA.md check: no AREA.md in the diff; `.claude/skills/AREA.md` lists no per-skill entries — nothing missing.
- `cf-workers-delete-mock.ts` restoration: confirmed absent at base while base `run-fixtures.ts:140` already referenced it — pre-existing suite breakage, restoration justified; suite green with it.

## Confirmed correct

- D1 edge, D3 enum, D2 passthrough (conditional spread keeps stored entries clean), D5 allowlist + new PHASE_UNKNOWN case, D6 wiring matches the corrected plan (run-per-site.ts, env demoted to optional seam), D8 tests cover all five cases incl. schema validation via ajv and the deploy-side `event_type` round-trip.
- `republish.ts` matches satellite-ledger conventions (HALT codes, explicit live check before `writeSiteState` self-write no-op, `require.main` CLI, MISSING_INPUT/MISSING_CONFIRM).

## Findings

### Fix

- **F1 — STATUS.html operator-command nav omits the new command.** `.claude/skills/cast-satellite-status-report/scripts/render-network-header.ts:7-18` hardcodes all ten operator commands under `aria-label="Operator commands"`; `/satellite-republish` is absent, so the regenerated status page hides the new route while runbook and help list it. Same stale-enumeration defect class the plan fixed in `docs/reference-index.md` (sibling-doc-claim lesson). Repair: add `/satellite-republish` to `operatorCommands`.
- **F2 — `intent_id: republish` is outside the declared intent vocabulary.** The new SKILL.md declares `intent_id: republish`, but `.claude/workspaces/seo/satellite-network/README.md` "Operator Intent Vocabulary" (the contract downstream leaves reference) has no `republish` row, and `ledger.schema.json` `operator_intent_record.intent_id.enum` lacks it — any `operator_intents` record carrying this intent fails schema validation. Broken contract introduced by the leaf. Repair: add `republish` to the enum and a README vocabulary row.

### Nits

- **N1 — Blueprint test enumerations stale.** `test-satellite-network-blueprint.ts` `satelliteSkillNames`/`satelliteAliases` omit the new skill/alias; the `admin-satellite-skills` and `discoverability` checks stay green but no longer cover the full command set. Coverage gap only.
- **N2 — reference-index count still false.** Diff bumps 70→71 per plan, but the worktree holds 77 skill dirs (80 minus `_shared`, `_principles`, `_template`); the count was already wrong at base. Plan-mandated increment preserved pre-existing drift.

## Verdict

`fix` — F1 and F2 are concrete contract defects on live surfaces; both repairs are small and in-scope for check.fix.

## Re-check after check.fix (round 1)

Repair diff reviewed: e76645a78..58a6d07c8 — four files, minimal.

- F1 resolved: `/satellite-republish` added to `operatorCommands` in runbook/help ordering position.
- F2 resolved: `republish` added to `operator_intent_record.intent_id.enum`; README vocabulary row accurate (live→built, site scope, operator confirms).
- N2 resolved: skill count corrected to 79 — verified against `find .claude/skills -name SKILL.md` minus `_shared`/`_principles`/`_template`.
- N1 left as Nit (coverage gap, not blocking).

Re-verification: `hooks:parity` 13/13, `contracts:verify` ok, `hooks:typecheck` clean, status-report fixtures 32/32. No defects introduced by the repair.

Verdict: `ready`.

## Merge evidence

Rebased onto origin/main f57bf5963 (clean, no conflicts). Post-rebase checks: `hooks:parity` 13/13, `contracts:verify` ok, `test_changed` (AKROGON_BASE=f57bf5963) parity+contracts green, `hooks:selftest` 1346/1346, targeted republish/site-state/force-reset 20/20, teardown run-fixtures 26/26. Pushed `dce6db27b` fast-forward to origin/main.
