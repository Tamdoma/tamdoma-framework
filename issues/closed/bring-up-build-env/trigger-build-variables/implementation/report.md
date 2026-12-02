# Implementation report — trigger-build-variables

## Base and head

- Base: `62a67b1670a48179bf694700b76396d29fef9635` (origin/main after the opening refresh; AKROGON_BASE moved from `de118ad04097bd80233680d8288ba3305791d6b5` because main advanced during planning; the opening rebase was conflict-free and the closing rebase was a no-op)
- Committed head: `198001547a3922b05beafebcb2150757484fcb23`
- Run mode: serial-solo (config `implement: subagents`, but every wave in the final plan holds exactly one unit), so no sub-briefs, workers or worktrees existed.

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` — prep variant declares optional `build_env` with pattern, reserved-name refusal (`SITE`, `BUN_VERSION`) and `uniqueItems` (criterion 1).
- `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` — `worker.build_env` mirrored shape so prep's written config validates and re-reads trust it (criterion 1).
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `build_env?: string[]` on `ProjectDeployConfig.worker` and the prep handoff input type.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `setTriggerBuildVariableEntries` PATCHes per-key `{value, is_secret}` and the read-back type admits `value: null` for secret keys; `setTriggerBuildVariables` keeps its two-argument non-secret meaning by delegation (the `dev-build-emdash` `run-upgrade` caller is untouched); `setTriggerBuildEnvironment` gained the optional declared map.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — prep copies `build_env` into `worker.build_env`; `readBuildEnvValues` reads each declared name with `readSecret` once per run and halts `MISSING_ENV` naming the variable; bring-up reads immediately after `resolveAccount` before the runtime branch, go-live after `resolveAccount` for confirmed non-dry-run EmDash only, both ahead of any mutation or wrangler spawn; production PATCH carries declared entries beside SITE, preview PATCH carries declared entries only when non-empty; `assertEmdashTriggerVars` PATCHes declared entries in the same PATCH as SITE/BUN_VERSION and read-back-compares SITE/BUN_VERSION only (criteria 2-4).
- `.claude/skills/_shared/libraries/secret-env/index.ts` — `registerSecret` also registers the JSON-escaped form of each value so provider error echoes inside JSON redact (criterion 3).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `subroutines/prep/emit-deploy-config.md` — optional `build_env` array input declared (criterion 1).
- Test files: see the three test commits `4b95eb85ef`/`c4e72547ce` (red-first cases), `b6f50c79ae` (fixture corrections), `f3f65b4a3a` (fake-client adaptation); each carries its `Test-Change` trailer.

## Commands run and results

All kept through `akrogon run-check`; logs in this folder. Commit `198001547a` unless noted.

Criterion proofs (green):

- `check impl-t1.1-handoff-schema: 0 check-impl-t1.1-handoff-schema-1796134386781-660963.log` — prep handoff carrying `build_env` validates; both manifests declare it optional array (criterion 1).
- `check impl-t-criteria-deploy-core-2: 0 check-impl-t-criteria-deploy-core-2-1796134381224-659861.log` — 16/16 leaf tests pass in 952ms: prep write/copy equality, schema refusals, static production+preview PATCH bodies and ordering with rerun doubling, no-names/empty exact-behavior, MISSING_ENV halts with zero mutations and zero spawns on both runtimes, dry-run and unconfirmed unchanged completion, redaction scan, EmDash bring-up/go-live PATCH contents and ordering, DNS restore with no build on rejected PATCH (criteria 1-4).
- `check impl-t2rest-cfrest: 0 check-impl-t2rest-cfrest-1796134386415-660886.log` — entries-form PATCH/read-back null-secret typing and the preserved two-argument non-secret meaning (criteria 2,4).
- `check impl-t5-secret-env: 0 check-impl-t5-secret-env-1796134386991-661092.log` — raw and JSON-escaped forms redact (criterion 3).
- `check impl-proof-cf-workers-deploy: 0 check-impl-proof-cf-workers-deploy-1796134812369-748975.log` — `bun run test:cf-workers-deploy`, 669 tests 0 fail in 30.57s (planned proof command for criteria 2-4 and U1's deploy-core cases).
- `check impl-proof-hooks-verify: 0 check-impl-proof-hooks-verify-1796134921550-760466.log` — `bun run hooks:verify`, wall time 14:20:16-14:22:01 UTC (105 seconds), the planned proof command for criterion 1's handoff-schema surface.
- `akrogon verify` receipt: `verify leaf 198001547a3922b05beafebcb2150757484fcb23: green` — `verify setup: 0`, `verify cheap: 0` (logs `check-setup-1796134932778-880333.log`, `check-cheap-1796134971808-880333.log`).

Full-suite regression evidence: `check impl-full-deploy-core-3: 0` (493 tests, deploy-core.test.ts whole file) and `check impl-full-emdash-profile: 0` (56 tests) — both on the committed content.

Deliberate breaks (planned in plan.md; each reverted after the red run):

1. Schema `not.enum` removed — `check impl-break1-schema-site: 1` — T1.4 red on `build_env ["SITE"] must be refused`.
2. Preview PATCH dropped — `check impl-break2-preview-patch: 1` — T2.1 red (preview PATCH absent).
3. Reads moved after first mutation surfaces — `check impl-break3-late-read: 1` — T3.1 and T3.2 red.
4. Declared entries dropped from the EmDash PATCH — `check impl-break4-emdash-entries: 1` — T4.1 and T4.2 red.
5. JSON-escaped registration dropped — `check impl-break5-verifier: 1` and `check impl-break5-t35: 1` — T5 verifier names both escaped cases and T3.5 red. An earlier combined run (`impl-break5-escaped-redaction`) showed the same failures but exited 0 because a shell `echo` inside the pipeline swallowed the failing status; the two direct runs above are the recorded receipts.

Planning-era red evidence is in plan.md `## Red-run evidence at planning`.

## Credential and paid-test notes

No `Missing:` lines on `akrogon status` at implement; no credentials were needed beyond the fixture env the suites set themselves. No paid or live call ran: every proof is in-process against fake transports, so no `AKROGON_SESSIONS`/`AKROGON_SESSION_MINUTES` budget applied.

## Wall time

- `test:cf-workers-deploy`: 30.57s.
- `hooks:verify`: 105s (14:20:16 to 14:22:01 UTC).
- `akrogon verify`: 12:22:12-ish start, receipt green within its run (setup 0, cheap 0).
- The first full criteria run consumed 181s because one test's wrong settings fake made `readBackEmdashSiteUrl` poll its 180s budget; the fixture correction (real `workerSettings` bindings shape) is recorded in commit b6f50c79ae and plan.md Implementation notes. No product behavior changed for it.

## Known limitations and unverified criteria

None. All four done-criteria pass with their planned proofs on the committed head. No test was added beyond the planned set; the only test edits after planning were the three corrections recorded in plan.md Implementation notes and the interface adaptation, each in its own commit with `Test-Change` trailers. No base-red judgment was needed: every red met during implement had a cause in the leaf's own diff or fixtures.

## check.fix pass, 2026-12-01 (repair of review-B handoff F1 and F2)

Reviewed head at handoff: `198001547a3922b05beafebcb2150757484fcb23` (base `62a67b1670a48179bf694700b76396d29fef9635`, unchanged through this pass — fetch before and after the repair returned the same tip, no rebase needed). Repaired head: `6b0d35f0437d37262dcb019838ca39e933b1c99e`.

### Reproduction tests committed first (both red on the unfixed head)

- `check-fix-repro-red-1796136673292-1322675.log` — F1 reproduction red: the EmDash go-live PATCH exhausting 429 retries surfaced `CF_API_RATE_LIMIT_EXCEEDED` instead of `BUILDS_TRIGGER_FAILED` and recreated no DNS record.
- `check-fix-repro-red-1796136682893-1325262.log` — F2 reproduction red: the schema-accepted `__proto__` build_env name appeared in neither trigger PATCH; the plain-object accumulator assignment hit the inherited setter.
- Commit `2e9a97c0f7` (`Test-Change:` trailer citing review-B F1/F2, existing expectations unchanged).

### Worker wave record

One wave, one unit (`implementation/brief-1.md`), worker worktree `trigger-build-variables-u1` at `2e9a97c0f7`, spawned as a `pi` subprocess per the harness config. Worker commit `5f93b29d45` validated before picking: diff matches plan decisions F1-D1/F2-D1 exactly, no test files touched, no other paths. Cherry-picked as `6b0d35f043`; worktree removed. Worker-targeted evidence inside its worktree: `check-proto-green`, `check-repro-429-green`, `check-describe-trigger-build-variables` (19 pass), `check-emdash-dry-run`, all exit 0.

### Repairs

- **F1** (`cf-rest.ts`): `setTriggerBuildVariableEntries` re-halts a `DeployHalt` of code `CF_API_RATE_LIMIT_EXCEEDED`/`CF_ACCOUNT_QUOTA_EXHAUSTED` escaping `request()`'s pre-mapping as `BUILDS_TRIGGER_FAILED` with preserved message and context, so the criterion-4 rollback gate applies to retry-exhausted PATCH rejections; other callers keep the wrapper's semantics.
- **F2** (`deploy-core.ts`): `readBuildEnvValues` accumulates through `Object.fromEntries` define semantics; `__proto__` becomes a real own key and reaches both triggers.

### Pass-after proof on the repaired head

- `check fix-repro-green: 0 check-fix-repro-green-1796137049250-1378430.log` — both reproductions green on `6b0d35f043`.
- `check fix-full-deploy: 0 check-fix-full-deploy-1796137083158-1379329.log` — `bun run test:cf-workers-deploy`, 673 tests, 0 fail, 29.43s.
- `akrogon verify` on `6b0d35f0437d37262dcb019838ca39e933b1c99e`: setup 0, cheap 0, `verify leaf ... green` (`check-setup-1796137095301`, `check-cheap-1796137132287`).

No live or paid call ran; all proof is fake-transport in-process. No limitations; every handed Fix repaired with fail-before/pass-after evidence.

## check.fix pass, 2026-12-01 round 2 (repair of review-B round-2 handoff F7)

Reviewed head at handoff: `6b0d35f0437d37262dcb019838ca39e933b1c99e` (base `62a67b1670` unchanged). Repaired head: `15ff5c808d1f9a94c70761a7dccebdf3c403e31f`.

### F7 finding

The round-1 F1 repair caught rate-limit/quota halts at the shared setter boundary, rewriting the recorded halt code for legacy callers (dev-build-emdash `run-upgrade.ts` two-argument `setTriggerBuildVariables`, static SITE-only read-back) to `BUILDS_TRIGGER_FAILED`. Plan decision F1-D1 corrected to F1-D1' in `plan.md` Implementation notes: classification moves to the EmDash-only call path.

### Reproduction tests committed first (all three red on the unfixed head)

- `check-fix2-repro-red-1796137553756-1502741.log` — 429 PATCH, quota PATCH and read-back-429 cases each failed asserting the legacy codes; the unfixed head emitted `BUILDS_TRIGGER_FAILED`.
- Commit `64cdf6d628` (`Test-Change:` trailer citing review-B F7, existing expectations unchanged).

### Worker wave record

One wave, one unit (`implementation/brief-2.md`), worker worktree `trigger-build-variables-u1` at `64cdf6d628`. Worker commit `866438fa76` validated before picking: `cf-rest.ts` restored byte-identical to the pre-F1 state (zero diff vs `c2d0be639d`), the catch re-placed inside `assertEmdashTriggerVars` whose only two call sites are the EmDash bring-up and go-live paths (worker verified by grep). Cherry-picked as `15ff5c808d`; worktree removed.

### Pass-after proof on the repaired head

- `check fix2-repro-green: 0 check-fix2-repro-green-1796137736809-1536104.log` — all three legacy-code reproductions plus the 429 cutover rollback test green.
- `check fix2-full-deploy: 0 check-fix2-full-deploy-1796137773379-1536788.log` — `bun run test:cf-workers-deploy`, 676 tests, 0 fail, 29.61s.
- `akrogon verify` on `15ff5c808d1f9a94c70761a7dccebdf3c403e31f`: setup 0, cheap 0, `verify leaf ... green` (`check-cheap-1796137798983`).

No live or paid call ran. F1's rollback contract holds on the EmDash cutover path; legacy halt codes are byte-for-byte preserved for all other callers.
