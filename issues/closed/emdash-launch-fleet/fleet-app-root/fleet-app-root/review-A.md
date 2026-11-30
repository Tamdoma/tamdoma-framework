# Review A: fleet-app-root

Base: `141061cc2e0209c6e3736220cd2e8ef2651976f1` (AKROGON_BASE). Reviewed head: `15f2de3af6` (six leaf commits). Blind initial review — no contact with B, B's review unread.

## Verification evidence

- `akrogon verify` receipt on the reviewed head: `issues/verify-runs.jsonl` run on sha `15f2de3af6`, `cheap` exit 0 (`implementation/check-cheap-1795889908844-3817354.log`).
- All four criterion proofs exit 0 on the rebased head: `check-c1-wrangler-app-root-1795889684131-3755127.log` (16/16), `check-c2-token-env-file-1795889684777-3755863.log`, `check-c3-fleet-file-inputs-1795889685020-3756168.log` (4/4), `check-c4-worker-errors-statuses-1795889685307-3756270.log`.
- Independent spot-reruns on the reviewed head (concern: the wiring commit `15f2de3af6` landed after the criterion-proof runs): `check ra-c1-spot: 0 implementation/check-ra-c1-spot-1795890245187-3895040.log`, `check ra-c3-spot: 0 implementation/check-ra-c3-spot-1795890245415-3896108.log`. The wiring commit touches `package.json` only, which is not a test input of either proof, so the earlier green runs stand; the spot-reruns confirm.
- The first verify failure (`verify-aliases` unwired file) was leaf-caused and repaired inside the leaf by wiring `test:emdash-fleet` into `framework:verify:rest-d` — the suite first shown green whole at 310 pass (`check-emdash-fleet-suite-1795889844270-3805406.log`). The repair is recorded in `plan.md ## Implementation notes` per the rule. No red with no cause in the leaf's diff was met, so no retry/known-red judgment applied.

## Diff judgment against plan, brief, design

The product diff is exactly the planned surface, verified file by file:

- `createFleetRunner` takes `Pick<SiteContext, "account" | "appRoot">` with `projectRoot = site.appRoot` (D1); all eight production call sites pass the context object or the restore-drill's `{ account, appRoot: worktree }`; a grep over scripts and tests confirms zero remaining free-root callers.
- run-setup drops `--repo` and uses `process.cwd()` (D2); parseArgs no longer declares `repo`.
- `readEnvFileValue` moved into `secret-env` verbatim plus non-empty registration (D3); launch-core's local copy deleted, the two redundant file-read `registerSecret` calls removed, the fresh-claim registration at line 775 verified kept (it covers a token that never passes through a file read).
- health-site reads the token only from `<appRoot>/.env` and throws `SecretHalt` naming variable plus absolute path (D4); no process-env read exists in the fixed code.
- Check 6 filter is the one-line allowlist change (D5); missing/undefined status still fails because it matches neither name.
- Four one-word `type: string` flips plus setup/health/SKILL.md doc updates (D9); register's `backup_run_record` output correctly stays `type: path`.
- No test mocks the unit under test: `deps.io.graphql` overrides sit at the declared transport seam, the fetch shim replaces the network boundary inside spawned real scripts, and wrangler answers come from the recorded 4.143.1 world.

## Docs review

Started from the changed behavior and opened the pages. setup.md now says the client repo is the working directory and drops the `repo_root` input — truthful. health.md's token sentence names `<appRoot>/.env` with the never-from-process-environment rule — truthful against the shipped code. The check-6 line matches the filter verbatim. SKILL.md's setup row matches the new CLI. One doc line defect found, below.

## Findings

**Nits:**

- N1: `admin-emdash-fleet/SKILL.md` line 84 — "Run `restore-drill`, `register`, `watch-install` and `alert-test` with the client repo as the working directory" — omits `setup`, whose `--repo` deletion makes it cwd-dependent for the first time (the other four were always cwd-dependent). Reproduction: an operator following the inventory line as the complete list runs setup from the framework repo; `siteContext` then either resolves the wrong repo or halts `INVALID_CONFIG` naming the missing workspace. Deferred because the failure is loud and self-correcting (the halt names the problem), setup.md — the canonical page the dispatch table points at — states the working directory correctly, and the row command itself is right. Promotes to a Fix if any route's resolution can silently succeed against the wrong repo, or if the same class of omission appears in a second doc page.
- N2: the alert-test boundary case's 20-second kill deadline is generous; a jammed child costs at most 20 seconds of suite time. Deferred because the recorded path fills in ~200 ms in every observed run and the deadline only fires on breakage. Promotes if a red run ever shows the deadline actually being paid.
- N3: `readEnvFileValue` gained no direct unit coverage in the secret-env self-check scripts (`validators:verify-secret-env`); it is covered end-to-end through the criterion-2 script-boundary cases. Deferred because the boundary coverage exercises every branch that matters (found, missing file, missing key) through real consumers. Promotes if the reader ever grows behavior the boundary cannot reach.

**Fixes:** none.

No AREA.md files in the diff (listing obligations inapplicable). No doc path in the changed pages fails to exist (checked: setup.md, health.md, SKILL.md, secret-env/index.ts all present). No `issues/` files on the branch. No paid operations or grants — worker delegation used the standard `subagent` hc template; the leaf declared no grants and `akrogon status` shows no `Missing:` lines.

## Verdict

`nits` — implementation matches plan, brief and design exactly; all four criterion proofs and the cheap lane green on the reviewed head; the three findings are deferred concerns with named promotion evidence, no defect with a concrete consequence today.
