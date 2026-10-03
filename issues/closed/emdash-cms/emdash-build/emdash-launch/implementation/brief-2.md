# Brief U2: launch preflight, pin check, L4 recorded-halt cases

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-u2` (all paths below are relative to it).

## 1. Goal

Implement the pre-OAuth check and the post-conversion pin check in a new `launch-core.ts` skeleton that U4 extends with the gated launch. Plan D4 (skeleton + preflight section), D6; criterion C3 except the `runLaunch` short-circuit case (owned by U4).

## 2. Numbered acceptance criteria

1. `runLaunchPreflight({projectRoot, registryPath, deployConfigPath, evidenceDir})` halts with `LAUNCH_PREFLIGHT_FAILED` naming the variable (never the value) when any of the registry `emdash` keys (`email_sender_domain_env`, `admin_email_env`, `footer_label_env`) is missing or its env value is empty; halts naming the missing file when `public/images/brand/` lacks the logo or favicon; halts pointing to the L10 join extension when `launch.json` records a verified import, while a rerun passes once `worker.runtime: emdash` is written.
2. It passes a reviewed static project (no `emdash` / `@emdash-cms/cloudflare` packages), calls no Cloudflare API, and reads no `EMDASH_OAUTH_GITHUB_*` value (proven by a passing run with those vars set to sentinel garbage plus a fetch spy observing zero calls).
3. On a complete fixture it writes `worker.runtime: emdash` into deploy.yaml, sets `review.mode: off` when a `review` block exists and leaves an absent block absent, writes `preflight.json` to the evidence dir, prints the workers.dev OAuth callback `https://<worker>.<subdomain>.workers.dev/_emdash/api/auth/oauth/github/callback` and the verified-email note.
4. `assertEmdashPin(projectRoot)` passes any exact equal `emdash` + `@emdash-cms/cloudflare` pair (older pairs included) and halts `EMDASH_PIN_INVALID` on a range or unequal pair.
5. The test file proves L4's `runEmdashPreflight(client, account, projectRoot)` unchanged with a stubbed client: an empty secret env halts, and a sender not listed as enabled halts.
6. `bun test ./.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` is green with one case per bullet above; errors use a local `CodedError` copied from `scripts/import.ts` (no shared halt-code changes).

## 3. Read-first list

- This brief (contract; D4/D6 copied into sections 2 and 4).
- `.claude/skills/dev-build-emdash/scripts/import.ts` (CodedError pattern to copy), `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (registry `emdash` keys, `ProjectDeployConfig.worker.runtime`, `review.mode`), `.claude/skills/dev-cf-workers-deploy/scripts/libraries/emdash-profile.ts` (`resolveEmdashAccount`, `runEmdashPreflight` call order: plans, permissions, sender, secrets, wrangler pin).
- `.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts:103` (`captureHalt` pattern to copy), `.claude/skills/dev-build-emdash/test/fixture/inputs/deploy-registry.json` + `deploy.yaml` (fixture shapes), `.claude/skills/_shared/libraries/secret-env/index.ts` (`readSecret`).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/dev-build-emdash/scripts/launch-core.ts` (new: `CodedError`, `runLaunchPreflight`, `assertEmdashPin`, plus a clearly-marked `// U4: gated launch section` placeholder comment block at the end), `.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` (new).
Lands first: none. Consumed outputs: none. Shared test resources: none (fixture dirs are per-test `mkdtemp` copies; never touch the committed fixture).

Binding signatures:
- `runLaunchPreflight(input: {projectRoot: string; registryPath: string; deployConfigPath: string; evidenceDir: string}): Promise<{callbackUrl: string; evidencePath: string; deployConfigPath: string}>`. Validates registry + deploy config exactly once before use. Registry account is resolved by the deploy config `account_label`. Brand files: `<projectRoot>/public/images/brand/` must contain a logo and a favicon (any filenames matching `logo.*` / `favicon.*`; halt names the missing role and dir). Import guard: if `<evidenceDir>/launch.json` exists and parses with `import.verification === "verified"`, halt unless the deploy config already has `worker.runtime === "emdash"` (the rerun pass). Workers.dev names come from the deploy config (`worker.name`) and registry (`workers_dev_subdomain`).
- `assertEmdashPin(projectRoot: string): {emdash: string; cloudflare: string}` reads `<projectRoot>/package.json` dependencies.
- L4 stub for AC 5: a plain object implementing only the client methods `runEmdashPreflight` calls before its halt points (`accountSubscriptions`, `listWorkerScripts`, `listD1Databases`, `listR2Buckets`, `listKvNamespaces`, `listAccessApps`, `listAccessServiceTokens`, sender-zone + `listEmailSendingSubdomains`); empty-secret case halts `EMDASH_SECRET_ENV_MISSING`, unlisted-sender case halts `EMDASH_SENDER_DOMAIN_INVALID` (both are existing L4 codes; assert code + that the message carries no value).

## 5. Do-not, reasons and exceptions

- Do not implement `runLaunch`, `recoverGateClose`, or any gate/bringup/import logic (U4 owns them; this unit's file ends at the placeholder). No exception.
- Do not read `EMDASH_OAUTH_GITHUB_*`, call `fetch`, or touch the network in preflight (the check runs before OAuth exists). No exception.
- Do not print env values; errors and output carry names only. No exception.
- Do not edit the shared halt-code union or any L4/L5 file (local `CodedError` only). No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from A authorizing the change.
- Reasons restated: same-file launch logic would collide with U4's cherry-pick; network/OAuth reads would break the pre-OAuth contract; shared halt edits cross leaf ownership. Exceptions restated: only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Write the `launch-core.ts` skeleton with `CodedError`, `runLaunchPreflight`, `assertEmdashPin`, placeholder (AC 1-4).
2. Write `launch-preflight.test.ts` with one case per AC bullet, deriving tests before finalizing code; run it red, then green (AC 6).
3. Add the two L4 recorded-halt cases with the stub client (AC 5); run green.
4. Run section 7 command; commit only owned paths with message `emdash-launch U2: launch preflight and pin check`; return the commit id.

Advisory size: about 2 files, under 16 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-6 hold with a pasted green run of `launch-preflight.test.ts` plus the section 7 output and the commit id. The report links C3 to the test file and names the `runLaunch` short-circuit case as U4-owned (unverified here, not missing).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
