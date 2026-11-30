# Implementation report: fleet-app-root

Delegated run (`implement: subagents`), wave 1 = U1+U2+U3 in parallel worker worktrees, wave 2 = U4. No paid operations, no grants used.

Refresh record: at implement start the leaf test commit was rebased `d568b9e2e0` → `51cdfabfa5` (test commit replayed as `3932c39de5`). At implement end, rebased `51cdfabfa5` → `141061cc2e` (all five commits replayed clean, no conflicts). Final base: `141061cc2e0209c6e3736220cd2e8ef2651976f1`. Final head: `15f2de3af6` (lane wiring on top of `fac607fb10`).

## Waves and worker evidence

**Wave 1** (worker worktrees at `3932c39de5`, detached; briefs `implementation/brief-1.md` .. `brief-3.md`):

- U1 (runner signature + script call sites, worker `far-u1`): returned commit `7aec1b9af1`, cherry-picked as `f6b9e86401` (replayed `fac607fb10`-chain). Evidence: `check u1-wrangler-pin: 1 implementation/check-u1-wrangler-pin-1795888988484-3230564.log` — exactly the staged split: 13 pass (all pin cases, wiring, deliberate-break, the five non-health-site script-boundary cases green), 3 staged reds (health-site boundary + both token cases, U4-owned). A verified the diff: `Pick<SiteContext, "account" | "appRoot">` signature, `projectRoot = site.appRoot`, `--repo` deleted, restore-drill `deployRunner` passes `{ account, appRoot: worktree }`, setup.md/SKILL.md rows updated, health-site untouched.
- U2 (check 6 + health.md, worker `far-u2`): returned `428fad90a6`, cherry-picked as `02224282aa`. Evidence: `check u2-worker-errors: 0 implementation/check-u2-worker-errors-1795889003387-3235453.log` (all 7 worker-errors cases pass), `check u2-fleet-inputs: 1 implementation/check-u2-fleet-inputs-1795889006799-3237937.log` (staged split: health pass, backup/schedule-install/register red). A verified: one-line filter change, health.md type flip + check-6 line + token provenance sentence.
- U3 (doc declarations, worker `far-u3`): returned `4d0d37ce99`, cherry-picked as `9d419edcb5`. Evidence: `check u3-fleet-inputs: 1 implementation/check-u3-fleet-inputs-1795888909955-3197521.log` (staged split: backup/schedule-install/register pass, health red). A verified: exactly four one-word flips, `backup_run_record` output untouched.

After pick 3: `check wave1-pick3-tests-1795889058750-3249723.log` — all four fleet-file-input cases pass on the lane. Per-pick changed-test runs: `check-wave1-pick1-tests-*.log` (staged reds as expected), `check-wave1-pick2-tests-*.log` (staged red as expected). All wave-1 worker worktrees removed.

**Wave 2** (worker worktree `fleet-app-root-u4` at `9d419edcb5`; brief `implementation/brief-4.md`):

- U4 (secret-env reader move + health-site token read, worker `far-u4`): returned `9d60a9b4e3`, cherry-picked as `6ae46d38a6` (replayed `fac607fb10`). Evidence, all exit 0: `check u4-wrangler-pin: 0 implementation/check-u4-wrangler-pin-1795889579380-3716773.log` (16/16), `check u4-register: 0 implementation/check-u4-register-1795889585713-3729690.log` (18/18), `check u4-secret-env: 0 implementation/check-u4-secret-env-1795889591448-3734125.log`, `check u4-secret-env-index: 0 implementation/check-u4-secret-env-index-1795889594102-3736473.log`. A verified: the file-read `registerSecret` removals are exactly the two redundant ones, the fresh-claim registration (line 775) is kept, the reader in secret-env registers only non-empty values, health-site throws `SecretHalt` with the absolute `.env` path and takes `createFleetRunner(site, false)`. Worker worktree removed.

No mismatches, no test edits by workers, no repair rounds, no inconsistent or retried checks.

## Changed files and reasons (full leaf diff, 25 files)

Lane wiring (commit `15f2de3af6`): `package.json` — `test:emdash-fleet` joins `framework:verify:rest-d`; required by the verify-aliases gate, recorded in plan.md `## Implementation notes`.

Test surface (planner commit `3932c39de5`, carried unchanged through the rebase; `Test-Change` trailers on that commit):
- `test/wrangler-pin.test.ts` — six script-boundary cwd cases + two token cases + pin-case signature adaptation.
- `test/fleet-file-inputs.test.ts` (new) — handoff-schema admission cases.
- `test/health-checks.test.ts` — worker-errors allowlist cases with the P4 status names.
- `test/helpers/app-root-fixture.ts`, `test/helpers/cf-fetch-shim.ts` (new) — subfolder fixture + fetch shim.
- `test/live-probe.ts` — call-site adaptation only.

Product surface:
- `scripts/libraries/fleet-runner.ts` — the pick signature; appRoot is the only project root (D1).
- `scripts/{backup-site,run-register,run-restore-drill,run-setup,run-watch-install,run-alert-test,write-heartbeat,write-health-heartbeat}.ts` — call-site adaptations; run-setup drops `--repo` (D1, D2).
- `scripts/health-site.ts` — token from `<appRoot>/.env` only, `SecretHalt` naming the path (D4); call-site adaptation (D1).
- `scripts/libraries/health-checks.ts` — check-6 allowlist one line (D5).
- `_shared/libraries/secret-env/index.ts` — `readEnvFileValue` moved in with redaction registration (D3).
- `dev-build-emdash/scripts/launch-core.ts` — local reader deleted, import swap, two redundant registrations removed (D3).
- `subroutines/phases/{setup,health,backup,schedule-install,register}.md`, `admin-emdash-fleet/SKILL.md` — doc truth (D9).

## Done-criterion proofs (all on the final rebased head)

- Criterion 1: `check c1-wrangler-app-root: 0 implementation/check-c1-wrangler-app-root-1795889684131-3755127.log` — `akrogon run-check --name c1-wrangler-app-root -- bun test ./.claude/skills/admin-emdash-fleet/test/wrangler-pin.test.ts`, exit 0, 16/16.
- Criterion 2: `check c2-token-env-file: 0 implementation/check-c2-token-env-file-1795889684777-3755863.log` — same file with `-t "token"`, exit 0.
- Criterion 3: `check c3-fleet-file-inputs: 0 implementation/check-c3-fleet-file-inputs-1795889685020-3756168.log` — exit 0, 4/4.
- Criterion 4: `check c4-worker-errors-statuses: 0 implementation/check-c4-worker-errors-statuses-1795889685307-3756270.log` — exit 0, all worker-errors cases.

## Checks

`akrogon verify` on the committed head: first run red on `verify-aliases > framework:verify closure` with `unwired: [fleet-file-inputs.test.ts]` — a failure the leaf's own new-file diff causes, repaired by wiring `test:emdash-fleet` into `framework:verify:rest-d` (commit `15f2de3af6`, suite verified green whole at 310 pass beforehand: `check emdash-fleet-suite: 0 implementation/check-emdash-fleet-suite-1795889844270-3805406.log`). Second run green on committed head `15f2de3af6`: `check cheap: 0 implementation/check-cheap-1795889908844-3817354.log` (receipt in `issues/verify-runs.jsonl`, run `5c42393c` red superseded). Wall time ~26 s for the red run, ~3.5 min for the green run.

## Docs

Every doc the plan named is updated in the wave commits (setup.md, health.md, backup.md, schedule-install.md, register.md, SKILL.md). Drift check: `add-offer-check.md`'s `EMDASH_TOKEN` line documents `resolveSecret` behavior for scripts still using it — unaffected. No AREA.md change needed (the secret-env line is ownership-level and unchanged). Grep confirms zero remaining free-root callers of `createFleetRunner`.

## Known limitations and unverified criteria

- `test:emdash-fleet` joins `framework:verify:rest-d` in this leaf (commit `15f2de3af6`); before this leaf the alias existed unwired. The criterion proofs remain the leaf's own regression surface.
- `live-probe.ts` is a live-only script outside verify lanes; its adaptation is type-covered by `skills:typecheck` in the cheap lane.
- No unverified done-criteria: all four proofs are green on the final head.

## Wall time

Worker turns: U1 ~2 min, U2 ~3 min, U3 ~1.5 min, U4 ~11 min. All proof commands seconds. `akrogon verify` wall time recorded with its result above.

## check.fix round 1 — F1 (handed from B's check.repair)

Input: one `Handed to A` item — F1, the check-6 pass observation reporting a mixed success/clientDisconnected hour as "all success" (review-B's P4 replay). Refresh after the handoff: base unchanged (`141061cc2e` still the merge-base; no rebase).

- Reproduction test (A-written, red-first, commit `fbe0ac08f9`): one case in the worker-errors describe asserting the mixed-status observation names both statuses — red on the head before the fix with `expect ... toContain("clientDisconnected")` failing against "89090 requests in the last hour, all success": `check checkfix-red-f1: 1 implementation/check-checkfix-red-f1-1795890388106-3929224.log`. `Test-Change` trailer cites review-B F1's realistic source (P4's real seven-day mix).
- Product repair (delegated, worker `far-u5`, brief `implementation/brief-5.md`, cherry-picked as `610c0d8574`): `checkWorkerErrors` counts success and clientDisconnected separately; zero disconnected keeps the original pass line byte-identical, nonzero reports `89017 success, 73 clientDisconnected requests in the last hour`; health.md's check-6 line gains the pass-observation clause. Worker evidence: `check u5-red-before: 1 implementation/check-u5-red-before-1795890507483-3949767.log` (reproduction red pre-fix), `check u5-worker-errors: 0 implementation/check-u5-worker-errors-1795890524477-3951500.log`, `check u5-health-suite: 0 implementation/check-u5-health-suite-1795890526550-3951777.log` (43/43). A verified the diff: minimal, fail path untouched, accurate zero/nonzero edges. Worker worktree removed.
- Full health-checks suite on the lane after the pick: `check checkfix-suite: 0 implementation/check-checkfix-suite-1795890567804-3959728.log`.

End-of-round proof on `610c0d8574` — `health-checks.ts` changed since the criterion proofs' green runs, so all four reran per the implement-end rerun rule:

- `check c1-wrangler-app-root: 0 implementation/check-c1-wrangler-app-root-1795890578083-3963028.log`
- `check c2-token-env-file: 0 implementation/check-c2-token-env-file-1795890578735-3963850.log`
- `check c3-fleet-file-inputs: 0 implementation/check-c3-fleet-file-inputs-1795890579010-3964123.log`
- `check c4-worker-errors-statuses: 0 implementation/check-c4-worker-errors-statuses-1795890579293-3964271.log` (now 8 worker-errors cases)
- `akrogon verify` green on committed head `610c0d8574`: receipt in `issues/verify-runs.jsonl` (`cheap` exit 0). Wall time ~3.5 min.

Before commits: reviewed head `15f2de3af6`; after commits: reproduction `fbe0ac08f9`, repair `610c0d8574`. Prior reviewed base/head `141061cc2e`/`15f2de3af6`; handed-off base/head `141061cc2e`/`610c0d8574` (no rebase inside this round; identical base).
