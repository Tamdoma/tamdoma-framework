# Review A: liveness-settle

Base: `7e08439ca36c5556af144e1f16444f9591fad6b6`
Reviewed head: `b9f3209f5` (`liveness-settle: DNS settle before probe, configurable attempts, shared checkLiveness`)
Debate: off (`debate: "no"`), no positions/rebuttal artifacts expected.

## Verification evidence

- `bun test ./.claude/skills/dev-cf-pages-deploy/test/` — 51 pass, 1 skip (real-Cloudflare smoke), 0 fail.
- `bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — ok (warnings are pre-existing malformed `outputs_written` in unrelated skills).
- `bun run test:migrate-deploy-workers:typecheck` — script exits 127 (`tsc` not on PATH; no `node_modules` in this worktree, environmental). Equivalent `bunx tsc` with the same flags/files: clean, exit 0.
- `grep -rn liveness_check_required` — zero hits in live code/config/examples/fixture. Remaining hits are gitignored `.temp/` test artifacts and historical `issues/chart/` decision docs (see N3).
- `grep -rn checkPitchLiveness` — zero hits.
- `mock.module("node:dns/promises")` safety: `lookup` is the only `node:dns/promises` import in the module graph.
- AREA.md files in diff: none.

## Criteria

1. Settle inside `checkLiveness` after `deployWorker`, `lookup(domain, {all:true})` polled before first `fetch`, `LIVENESS_SETTLE_TIMEOUT` on deadline — confirmed in `liveness/index.ts` and both call sites in `deploy-core.ts`. Skip/dry-run short-circuit before settle.
2. `liveness_check_attempts` (integer, min 1, default 60) and `liveness_settle_timeout_sec` (integer, min 0, default 1800) in `contracts.ts` and the JSON schema — confirmed.
3. `liveness_check_required` removed from contracts, schema, both examples, fixture — confirmed.
4. One `checkLiveness` serves satellite and pitch; `checkPitchLiveness` and the duplicate `titleFromHtml` deleted — confirmed. Pitch call omits `skipLiveness`/`dryRun`, matching `PitchDeploymentRun` which has neither field.
5. `LIVENESS_SETTLE_TIMEOUT` added to `HALT_CODES`; `deploy-error.schema.json` enum regenerated (diff adds only the new code); e2e asserts `deploy_error.json` `error_code` and ledger `phase_log` error — confirmed.
6. Tests cover settle success (3 lookups, 1 fetch), settle timeout (0 fetches), configured attempts (exactly 2 fetches), both lanes through the shared loop — confirmed, all green.

## Findings

- N1 (Nit): `wrangler-runner.ts` narrows `assertWranglerVersion`'s spawn env to `{ PATH }`. Unplanned, but harmless — `wrangler --version` needs no credentials and the change matches the runner's explicit-env pattern. Not a defect.
- N2 (Nit): `site-fixture.ts` adds `chmod 0o755` on the wrangler shim. Unplanned, but required for the shim to spawn at all — verified `Bun.spawn` throws `EACCES` on a 0644 script. Latent test-infra fix, not a defect.
- N3 (Nit): `liveness_check_required` still appears in `issues/chart/` decision documents. Those are historical records; the criterion targets live surface, which is clean. Not a defect.

## Verdict

`nits` — all six acceptance criteria met, blocking checks pass, no Fix findings.

## Merge evidence

- Lesson recorded: `learnings/history/2026-09-13-fixture-shim-exec-bit.md` + LESSONS.md line (N2 reusable).
- Rebased onto `origin/main` `2de8cd4c5` (clean, no conflicts); post-rebase head `ac00aeb87`.
- Post-rebase checks: `bun run hooks:parity` 13/13 pass; `bun run contracts:verify` ok (pre-existing warnings only); `test_changed` (parity + contracts) pass; `bun run hooks:selftest` 1322 pass, 0 fail; `bun test ./.claude/skills/dev-cf-pages-deploy/test/` 51 pass, 1 skip, 0 fail.
- Push: `git push origin HEAD:main` fast-forward `2de8cd4c5..ac00aeb87`.
