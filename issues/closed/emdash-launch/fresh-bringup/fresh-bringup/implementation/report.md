# fresh-bringup — implementation report

## Scope

Plan `plan.md` (D1–D7) implemented through three delegated units:
U1 wiring+sensors in deploy-core, U2 post-import liveness+smoke in launch-core,
U3 live proof script and doc lines. A applied the test-side corrections and
two fixes surfaced by the live run.

## Base and head

- Base: `ea05f1d58` (post-refresh AKROGON_BASE; refresh replayed 6 leaf commits cleanly)
- Head: `33be7e31b` (8 commits on `fresh-bringup`, clean tree)

## Commits

- `17ef293ba` criterion tests (red): wiring, readiness redirect, post-import liveness, orders stub
- `c36478bdf` Test-Change citation commit
- `60b32b3a0` U1: deploy-core wiring + hardened sensors (worker `639aa60cd`, cherry-picked)
- `2ff8b4967` U2: launch-core post-import liveness + config_sync_smoke (worker `31d0ecbcad`, cherry-picked)
- `228a01d27` U3: live proof script + SKILL.md lines (worker `a72188e61`, cherry-picked)
- `20168e59a` test correction: launch-sequence expectations for launch-level liveness + resolving bring-up (Test-Change trailer)
- `bb98b7a53` fix: bounded retry on cold transport errors in `assertEmdashSetupReachable`
- `33be7e31b` live script corrections: spec-layout inputs, quoted compat date, redirect-free seed, local fill recording entry ids (Test-Change trailer)

## Changed files

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — D1 wiring, D2 liveness sensor, D4 readiness fetch+redirect, D5 exports, retry fix
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — D3 post-import liveness + smoke, `LaunchDeps.checkLiveness`, `LaunchJson.liveness`, `fetch: fetchImpl` to bring-up
- `.claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts` — live proof script + corrections
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — criterion tests + injected fetch helpers
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — criterion tests + corrected expectations
- `.claude/skills/dev-build-emdash/SKILL.md`, `.claude/skills/dev-cf-workers-deploy/SKILL.md` — doc lines

## Worker returns

- U1 (`fresh-bringup-u1`): clean return. Deviation: `auditEmdashTriggers` reduced to preview-delete without the production-uuid parameter (nothing consumed it). Known limitation then: `go_live.config_sync_smoke` halts emdash go-live — closed by U2.
- U2 (`fresh-bringup-u2`): clean return. Two test-side mismatches returned (launchJson keys missing `liveness`; d1 c6 test expects INVALID_CONFIG bring-up halt) — A fixed as test corrections in `20168e59a`.
- U3 (`fresh-bringup-u3`): clean return; script not run by worker per brief.

## Proof results

| Criterion | Proof | Commit | Result |
|---|---|---|---|
| c1–c3 wiring/readiness | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "fresh bring-up"` | head | 3/3 pass — `check impl-c1-c3-deploy-core: 0` |
| c2–c4 launch | `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` | head | 37/37 pass — `check impl-c2-c4-launch: 0` |
| c5–c6 live | `bun --env-file=<framework>/.env .claude/skills/dev-build-emdash/test/live/fresh-bringup-live.ts` | `33be7e31b` | exit 0, 10/10 assertions — `check fresh-bringup-live-6: 0` |
| repo checks | `akrogon verify` + `bun run framework:verify:cheap` | `33be7e31b`-era | green — `verify cheap: 0`, `check final-cheap: 0` |

Live run evidence: `implementation/live-report.json`, `implementation/live-launch.json`,
scratch at `.temp/fresh-bringup-ruFwed/` (kept per scratch-root policy; all CF/GitHub resources deleted with absence reads).

Live assertions all true: `package.conversion-receipt` (38 written paths), `deploy.builds-ids-persisted` (repo_connection `f8bddaec`, trigger `10a47464`), `builds.trigger-listed` (1), `deploy.emdash-resources-persisted`, `d1.only-allocated-database` (no strays), `d1.location-enam` (running_in_region ENAM), `launch.claim`, `launch.import-verified`, `launch.liveness` (200), `launch.gate-closed`, `go_live.config-sync-smoke`.

Cleanup grant exercised: trigger DELETE + list 0, terminal build `success` observed, connection DELETE + second DELETE 404/12022, gate closed (1 app deleted), worker/d1/kv/r2/repo DELETE each with absence reads — `cleanup` array all `done`.

## Live-run iterations and what they fixed

- run 1: registry source not under worktree `.spec` — copied `.spec/shared/infrastructure/deploy-accounts.yaml` into the worktree (gitignored consumer state).
- run 2: `INVALID_CONFIG` — prep derives the registry four levels up from the deploy config; script moved inputs to `spec/workspaces/website/infrastructure` + `spec/shared/infrastructure`.
- run 3: wrangler rejected `compatibility_date` as ISO datetime — `Bun.YAML.stringify` wrote the date bare and js-yaml re-read it as `Date`; script now writes deploy.yaml as a quoted literal template.
- run 4: `TARGET_NOT_EMPTY` — kit seed ships a redirect applied by setup before import; scratch copy's seed drops `redirects`.
- run 5: `ENTRY_ID_MISSING` — committed `entry-ids.json` holds placeholders a real consumer fill replaces; script now does a local `dev-bypass` fill on localId `emdash-src` and records the persisted ids before export.
- product fix: single fetch window timed out on a cold worker — `assertEmdashSetupReachable` retries transport errors up to 3×15s (commit `bb98b7a53`).

## Wall time

- Wave units: ~1h each (delegated)
- Live script passes: ~90s–7min each; final pass 7m39s
- `akrogon verify` + final cheap suite: ~7min

## Known limitations

- `checkLiveness` import-path fetches inside `runSiteImport` don't send `redirect: "manual"` — unchanged pre-existing surface, not part of this leaf's order.
- The kit fixture's seeded `worker-redirects` table is retained (file-like/off-site only); the import guard passes because seed redirects were removed, not worker-level ones.
- No unverified done-criteria.
