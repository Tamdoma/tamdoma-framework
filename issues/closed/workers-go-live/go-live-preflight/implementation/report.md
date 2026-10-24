# Implementation report: go-live-preflight

Leaf: `go-live-preflight` (repo framework). Mode: `implement: subagents`, Wave 1 ran U1 (code) and U2 (docs) in parallel worker worktrees; commits cherry-picked onto the lane.

## Base and head

- Refresh at pass start: prior base `ff9c9a8ea` → new base `fe67110ec` (`origin/main`); prior head `4d6b4060e` → rebased head `547d6ee86` (test commit replayed clean).
- Committed head: `81632898a`.
- Branch commits over `fe67110ec`:
  - `547d6ee86` test: pin go-live preflight gates before the ordering change (planning pass, `Test-Change:` trailer present)
  - `bf137664e` fix(deploy): gate go-live on local preflight checks and persist the live commit (U1, cherry-picked from worker `122fb3566`)
  - `073144f47` docs: go-live smoke and CSP gates run at validation/preflight in every mode (U2, cherry-picked from worker `d484884a4`)
  - `81632898a` fix(deploy): keep the emdash policy halt narrowing tsc-strict (A repair after `skills:typecheck` red)

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — D1–D7: `assertConfigSyncSmokeSettled` unconditional at preflight; new `readExpectedGoLiveCspHeader` (emdash `git show HEAD:./src/emdash/csp-policy.json` via spawnSync, `GO_LIVE_CSP_IDENTITY_MISSING` at `validation/preflight` with `path`/`remedy` context); `readPublishedCspHeader` phase → `validation/preflight`; EmDash `d1_database_id`/`session_kv_id`/`production_trigger_uuid` and the static `config_declared` wrangler-version pair moved before client creation; `attachEmdashGoLiveConfig` returns `{ siteUrl, commitSha, buildUuid }` with an in-attach catch filling `context.commit_sha`; `readBackEmdashSiteUrl` carries `{ commit_sha, build_uuid }`; `persistLiveCommit` runs right after `assertReadyCustomDomain`; final write sets only `go_live.completed_at`; `deployedContext` + catch fill for post-attach halts.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `kit/quickref.md`, `subroutines/phases/go-live.md` — doc claims updated to every-mode preflight gating and the emdash committed-policy CSP source (U2).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — planning-pass test commit: 24 `go-live preflight gates` cases + harness seeds (smoke helper, committed emdash policy via `commitFixtureProject`, wrangler shim `--version`, `.build-published.json` dropped from the emdash fixture).

## Commands run and results

| Command | Commit | Result | Receipt |
|---|---|---|---|
| `bun test ./.claude/.../deploy-core.test.ts -t "go-live preflight gates"` (red check) | `547d6ee86`-era base | 23 fail / 1 pass (intended red) | `check-preflight-gates-red2-1792603204103-3654378.log` |
| worker U1: same filter | `122fb3566` | 24/24 pass | `check-preflight-gates-1792603825888-3859846.log` |
| worker U1: `-t "go_live\|emdash go-live"` | `122fb3566` | 73/73 pass | `check-go-live-sweep-1792603829743-3860357.log` |
| `bun test ... -t "go-live preflight gates"` | `073144f47` | 24/24 pass | `check-preflight-gates-final-1792603927356-3863632.log` |
| `bun test ./.claude/.../deploy-core.test.ts` (whole file) | `073144f47` | 409/409 pass (~81s) | `check-deploy-core-full-1792604020680-3864177.log` |
| `akrogon verify` (checks.cheap) | `073144f47` | RED — `skills:typecheck` TS2322 `string \| null` at deploy-core.ts:3719 | `check-cheap-1792604054875-3872240.log` |
| `bun test ... -t "go-live preflight gates"` | `81632898a` | 24/24 pass | `check-preflight-gates-head-1792604111756-3886384.log` |
| `akrogon verify` (checks.cheap) | `81632898a` | green | `check-cheap-1792604140926-3887328.log` |

The TS2322 repair replaced the `if … halt` tail of `readExpectedGoLiveCspHeader` with a ternary whose `never` arm yields `string` — same behavior, strict-narrowing safe. Each `akrogon verify` ran the cheap stage end-to-end (single-digit minutes; receipts above).

## Criterion mapping

1. Smoke in every mode → `go_live halts CONFIG_SYNC_SMOKE_REQUIRED at preflight …` (3 mode rows) — green.
2. EmDash committed policy + persistence → `emdash go_live binds the committed worker CSP policy …` (clean + dirty tree) — green.
3. Identity missing at preflight → `GO_LIVE_CSP_IDENTITY_MISSING at preflight` (9 mode×defect cases) — green.
4. Moved declared checks → `declared-id halts before any external call` (3×3) + `wrangler version halt` (3) — green.
5. Live commit after readiness, `completed_at` preserved → `…keeps completed_at on late halts` (prior + first) — green.
6. Failure records name commit/build → `…inside attach names the deployed commit and build` + `static … names the going-live commit and no build` — green.

## Worker returns

- U1 (sa-1): commit `122fb3566`, all targeted tests green, no limitations. Worktree removed.
- U2 (sa-2): commit `d484884a4`, 3 files, grep evidence shows no stale claims. Worktree removed.

## Known limitations

- Preserved open limitation from the plan: B's dissent — a live disposable remote-built EmDash Worker proving the committed policy reaches public responses — is unproven; this leaf proves ordering, source selection and persistence with fakes only.
- No slow/live run; wall-time commands were the two `akrogon verify` runs and the whole-file test run, receipts above.

## Unverified criteria

None — all six done-criteria proven green at the committed head.

## 2026-10-21 check.repair B

Prior reviewed head `81632898a2142b27de9725e3a0d78e1e8911cf28`; repaired head `a8275db3b31f7c499720f6e85abddedd23ee96a6`. No branch refresh. F1's recovery command was corrected in `c10db5bb8`. F2's real-connector HTTP-403 regression was committed red in `c5614f4ef`, then fixed green in `a8275db3b` by enriching all site-URL read-back halts with the deployed context. Each Fix has separate commits. Evidence and exact receipts are in `review-B.md` under the dated check.repair entry. No test expectations changed, and no items require A or the operator.

Final verification on committed head `a8275db3b31f7c499720f6e85abddedd23ee96a6`:

- Planned whole-file proof (authored before B's repair), `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: 410 pass, 0 fail, 2511 assertions, 82.05s. All six criteria and the new regression pass after the latest code/test edits. Receipt: `check repair-B-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-repair-B-full-1792604530893-3942945.log`.
- `akrogon verify`: green for that committed head. Receipt: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-go-live/go-live-preflight/implementation/check-cheap-1792604479395-3943132.log`.
- Both logs read back with `akrogon log`. Locked setup ran before dependency-using proofs. No `merge_checks` were run during repair. No incomplete runs remain. F1 and F2 are resolved, with no handoff or operator blocker. Ready for merge verification.
