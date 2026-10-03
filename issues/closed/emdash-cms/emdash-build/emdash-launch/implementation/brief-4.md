# Brief U4: gated launch, gate recovery, L5 message fix, sequence test

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-launch-u4` (all paths below are relative to it).

## 1. Goal

Implement the one-process gated launch and crash recovery in `launch-core.ts`, fix the L5 already-open message to name recovery, and prove the sequence with recorded-response tests. Plan D4, D5, D7; criterion C4 plus the C3 `runLaunch` short-circuit case.

## 2. Numbered acceptance criteria

1. `runLaunch` calls in order: `runEmdashPreflight`, pin check, `openGate`, `proveGate`, `runPrep`, `commitExactFiles` over the conversion receipt `written_paths`, `runBringUp` with `{accessHeaders}`, `claimSetup`, guarded `runSiteImport`, `closeGate`. Nothing is pushed before `proveGate` passes; `runBringUp` receives `accessHeaders(credentials)` and `runSiteImport` receives `emdashHeadersValue(credentials)`.
2. Launch-owned guard failures throw `LAUNCH_GUARD_FAILED` naming the guard: ungated prove (Worker destination, both policies, three anonymous 302s), claim unless status `step: start` / verify + `/auth/me` role 50 / token scopes exactly `["admin"]`, import unless exactly one role-50 user + every seed slug in the manifest + receipt `verification: verified` with `receiptDigestValid: true`, close only after a verified receipt, post-close proof (anonymous setup POST 400 `SETUP_COMPLETE`, `GET /_emdash/admin` 302 to login).
3. `recoverGateClose` calls `closeGate` with the record alone when `launch.json` lacks `bringup` (static still serving) or records `claim` or a verified `import`; halts `LAUNCH_RECOVERY_UNSAFE` closing nothing when `bringup` exists without `claim`. A rerun skips a recorded claim once `/auth/me` with `EMDASH_TOKEN` returns role 50.
4. `openGate` on an existing open record halts `ACCESS_GATE_ALREADY_OPEN` with a message naming `gate-close-recovery` (L5 one-line fix; fail-first case in `access-gate.test.ts`).
5. After a full recorded run, neither Access credential appears in captured stdout/stderr, the client env, the gate record, or any evidence file; the client env gains no `EMDASH_ACCESS_*` name; `EMDASH_TOKEN` appears in none of stdout/stderr/gate record/evidence.
6. A `runLaunch` short-circuit case in `launch-preflight.test.ts`: failed `runEmdashPreflight` calls neither `openGate` nor `runPrep`. `launch-sequence.test.ts` is green.

## 3. Read-first list

- This brief (contract; D4/D5/D7 copied into sections 2 and 4).
- Landed `scripts/launch-core.ts` (U2 skeleton: `CodedError`, preflight, pin; extend at the placeholder, do not reshape).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` (`workerGatePlan(workerTag, adminEmail, baseUrl)`, `openGate`, `proveGate`, `closeGate`, header helpers), `scripts/deploy-core.ts:705-712` (one-line tag-match logic to copy; it is not exported), `scripts/libraries/repo-provision.ts` (`commitExactFiles`, `verifyRemoteProductionCommit`), `scripts/libraries/contracts.ts` (prep handoff with `runtime: emdash` + `emdash_placement` + `emdash_alert_inbox`; bring_up handoff), `scripts/libraries/emdash-profile.ts` (`runEmdashPreflight`).
- `.claude/skills/dev-build-emdash/scripts/import.ts` (`RunSiteImportInput`), `test/launch-preflight.test.ts` (append-only target), `test/access-gate.test.ts:70` (`captureHalt`: add the fail-first case beside the existing already-open case, if any).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: `scripts/launch-core.ts` (extend), `test/launch-sequence.test.ts` (new), `test/launch-preflight.test.ts` (append one case only), `dev-cf-workers-deploy/scripts/libraries/access-gate.ts` (one message line), `dev-cf-workers-deploy/test/access-gate.test.ts` (one case).
Lands first: U2 (skeleton). Consumed outputs: U2's `CodedError` + `assertEmdashPin`; `claimSetup` signature is plan-fixed (`(siteUrl, headers, {clientEnvPath, adminEmail, adminName, evidenceDir})`), so no U3 wait (tests inject a stub). Shared test resources: none.

Binding interface:
- `LaunchDeps { runEmdashPreflight, openGate, proveGate, closeGate, runPrep, runBringUp, runSiteImport, claimSetup, createCfRestClient, fetch?, sleep? }` (`fetch` defaults to global, `sleep` to `Bun.sleep`; tests inject both).
- `runLaunch(input: {projectRoot, registryPath, deployConfigPath, evidenceDir, handoffDir, conversionReceiptPath}, deps: LaunchDeps): Promise<{launchJsonPath: string}>`.
- `recoverGateClose(input: {evidenceDir, recordPath}, deps: {closeGate, createCfRestClient, fetch?}): Promise<{closed: boolean}>`.
- `launch.json` schema (U8 consumes; keep exact keys): `{version: 1, preflight?: {at}, gate?: {recordPath, openedAt}, prep?: {handoffPath, at}, bringup?: {commit, workerTag, at}, claim?: {adminId, claimedAt, skipped}, import?: {verification, receiptDigestValid, packageDigest, at}, gateClose?: {closedAt}}`. Each step object is written before the next step starts; gate record path is `<dirname(deployConfigPath)>/access-gate.json`.
- Prep handoff: build from the existing project config + `runtime: emdash`, `emdash_placement: {mode: "smart"}`, `emdash_alert_inbox` = resolved admin email value, `workers_dev_url` from config. Bring-up handoff: `{deploy_action: "bring_up", project_root, project_config_path, registry_path}`. Worker tag: copy the `workerTagFor` match over `client.listWorkerScripts()`; on miss throw `CodedError("LAUNCH_WORKER_NOT_FOUND", ...)`. Admin email: `readSecret` of the registry `admin_email_env` value. Seed slugs: `<projectRoot>/.emdash/seed.json` `collections[].slug`. Post-close wait: 20 s via injected `sleep`.
- L5 fix: replace `run close before opening another gate` with `run the gate-close-recovery route before opening another gate`, same code.
- Redaction test: fake credentials `TEST-ACCESS-ID-9f2c` / `TEST-ACCESS-SECRET-7d1a` / `TEST-EMDASH-TOKEN-4b8e`; intercept `console.log/error`, run full sequence on stubs, assert absence in captures, client env file, gate record, and every evidence file.

## 5. Do-not, reasons and exceptions

- Do not reshape U2's skeleton, `CodedError`, or exported names (U8 and the live run consume them). No exception.
- Do not store Access credentials anywhere or pass them to any function except the in-memory header builders and the two call sites in AC 1. No exception.
- Do not touch other L4/L5 files beyond the one message line (in-branch repair scope is minimal by rule). No exception.
- Do not change scope or an interface on a conflict; return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from A authorizing the change.
- Reasons restated: reshaping breaks downstream consumers; credential spread breaks the memory-only rule; broad L4/L5 edits exceed repair scope. Exceptions restated: only an A-revised brief authorizes scope or interface changes.

## 6. Ordered steps

0. `bun install` in the worktree (AC all).
1. Extend `launch-core.ts` at the placeholder: deps type, handoff builders, `runLaunch`, `recoverGateClose`, launch.json writer (AC 1-3).
2. Apply the L5 one-line fix with its fail-first case red then green (AC 4).
3. Write `launch-sequence.test.ts` with stub deps + injected fetch/sleep covering AC 1-3 and AC 5, red then green.
4. Append the short-circuit case to `launch-preflight.test.ts` (AC 6); run both files green.
5. Run section 7 command; commit only owned paths with message `emdash-launch U4: gated launch, recovery, sequence test`; return the commit id.

Advisory size: about 5 files, under 28 turns. Work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=e756948db7c46ca57e353214c46ecd2ec0225ef2
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC 1-6 hold with pasted green runs of `launch-sequence.test.ts`, `launch-preflight.test.ts`, and `access-gate.test.ts`, plus the section 7 output and the commit id. The report links C4 and the C3 short-circuit case to their tests and pastes the L5 before/after lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
