# Plan: gate-token-proof

Synthesis pass, slot A, 2026-11-28. Red outputs are recorded beside each criterion in § Verification after the test runs.

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` — the library this leaf rewrites.
- `.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts` — criterion 1, 2, 3 proofs land here.
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — prove call site, recovery CLI parse, `defaultDeployPlaceholder`, `discoverSiblingRegistry`.
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts` — criterion 4 proofs land here.
- `.claude/skills/dev-build-emdash/test/launch-recovery.test.ts` and `test/launch-sequence.test.ts` — `proveGate`/`openGate` stubs that must survive the new signature.
- `.claude/skills/dev-build-emdash/test/upgrade.test.ts`, `test/launch-preflight.test.ts` — same for run-upgrade.
- `.claude/skills/dev-build-emdash/scripts/spine.ts` — `proveGate` replay stub.
- `.claude/skills/dev-build-emdash/subroutines/launch/gate-close-recovery.md` — operator doc carrying the wrong command.
- `issues/chart/emdash-launch-fleet/forks/charting-proofs.md` — P2 (token duration sets lifetime, doc default 8760h), P3 (Access answers), P5 (`/_emdash/api/health` public in emdash 1.0.1, kit pinned).
- `learnings/LESSONS.md` — no lesson hits this surface; the closest (async-expect on browser-heavy promises) does not apply, these tests are in-process stubs.

## Decisions

- **D1** Token lifetime: `openGate` passes duration `"8760h"` to `createAccessServiceToken` as its own constant; every Access app keeps `session_duration: "24h"`. Locked design 2a.
- **D2** Authed-probe verdict: the decision rule is implemented in `satisfied`, not in `verdict` assignment: an authed check satisfies a `"passed"` expectation only when `check.verdict === "passed"` and `check.status < 400`. A 302 to `*.cloudflareaccess.com` keeps verdict `"gated"`, which never satisfies `"passed"`. This is the one-line form of the locked rule "below 400 and not the Access redirect": `verdict: "passed"` is already the not-the-Access-redirect half, and the `< 400` test adds the other half only for authed checks. Locked design 3a. Anonymous verdicts are untouched.
- **D3** Probe target: in `probeExpectations`, the authed probe generated for the allow path exactly equal to `/_emdash/api` requests `/_emdash/api/health` instead. Other allow paths probe themselves. Anonymous probes (manifest, content POST) are unchanged. Locked design 3a; `FREEZE_ALLOW_PATHS` in `upgrade-plan.ts` is read-only.
- **D4** `proveGate` signature: `proveGate(record, credentials, recordPath, deps?)` — `recordPath` placed where `closeGate` carries it, after the identity arguments and before the optional deps. On success it sets `record.proofs.prove` and writes the record through `writeGateRecord` before returning. A halted proof writes nothing (no complete proof exists to persist; the open record from `openGate` is what recovery needs).
- **D5** Callers: `runLaunch` passes its `recordPath` (already computed one line up) to `deps.proveGate`; `runCheck` in `run-access-gate.ts` passes `recordPath` and its own `writeGateRecord` call plus import after prove are deleted; `run-upgrade.ts` passes `ctx.gateRecordPath`. `LaunchDeps.proveGate` and `UpgradeDeps.proveGate` types gain the `recordPath` parameter. Test stubs in `spine.ts`, `launch-preflight.test.ts`, `launch-recovery.test.ts`, `route-cli.test.ts`, `upgrade.test.ts`, `launch-sequence.test.ts` accept the parameter in their signature for contract fidelity but do not write — **open design question answered: spine.ts's replay does not change behavior** because nothing downstream reads the mid-launch record file (recovery needs only app ids/token id, and `closeGate`'s write covers the final record). The spine report's replay list is unchanged, so `spine.test.ts` keeps passing.
- **D6** Recovery requires `--registry`: `parseArgs` recover mode gains the missing-`--registry` refusal (USAGE, exit 2 in the subprocess), the `recoverClientFactory` fallback drops `discoverSiblingRegistry` and the function plus `REGISTRY_SIBLING_NAMES` are deleted, and `defaultDeployPlaceholder`'s `?? deployConfigPath` fallback is deleted (`registryPath` is now always passed from the CLI; in-module fallback needs none). Locked brief item 4: "no fallback: the registry comes from the flag, and recovery halts without it."
- **D7** The `gate-close-recovery.md` subroutine declares `registry_path` in `inputs.required` (same description style as `launch.md`/`go-live-ready.md`) and passes `--registry <registry_path>` in its command.

## Needed interfaces

- `writeJsonAtomic` via `writeGateRecord` — already exported in `access-gate.ts`, reused inside `proveGate`, no new machinery.
- `createCfRestClient` stub shape in tests — unchanged.
- The record schema (`data/access-gate-record.schema.json`) — unchanged: proofs.prove is already `object|null`, verdict enum unchanged (`D2` keeps verdict semantics as-is and decides in `satisfied`).

## File/criterion checklist

Every unit below lists owned paths. No shared test resource: all fixtures are per-test `mkdtemp` scratch. Tests are committed first on the leaf branch, red-shown below, before any product code.

### Wave 1 — U1: access-gate library + its tests

Owns:
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts` (D1 token duration, D2 satisfied, D3 health probe, D4 proveGate signature + write)
- `.claude/skills/dev-cf-workers-deploy/scripts/run-access-gate.ts` (prove call passes recordPath; own writeGateRecord call and import deleted)
- `.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts` (criterion 1, 2, 3 tests)

Prerequisites: none.

### Wave 2 — U2: launch-core + recovery CLI + spine + its tests

Owns:
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` (D5 prove call site, D6 parse/fallback deletion)
- `.claude/skills/dev-build-emdash/scripts/spine.ts` (D5 stub signature)
- `.claude/skills/dev-build-emdash/subroutines/launch/gate-close-recovery.md` (D7)
- `.claude/skills/dev-build-emdash/test/route-cli.test.ts` (criterion 4 tests + proveGate stub + `--registry` additions)
- `.claude/skills/dev-build-emdash/test/launch-recovery.test.ts` (proveGate stubs)
- `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` (proveGate stub)
- `.claude/skills/dev-build-emdash/test/launch-preflight.test.ts` (proveGate stub)

Prerequisites: U1 (the `LaunchDeps.proveGate` type and real signature must exist for typecheck of the edited call sites).

### Wave 2 — U3: run-upgrade + its test

Owns:
- `.claude/skills/dev-build-emdash/scripts/run-upgrade.ts` (prove call passes `ctx.gateRecordPath`; dep type)
- `.claude/skills/dev-build-emdash/test/upgrade.test.ts` (proveGate stub signature)

Prerequisites: U1. Independent of U2 (disjoint files).

### Affected docs

- `.claude/skills/dev-build-emdash/subroutines/launch/gate-close-recovery.md` — gains `registry_path` input and `--registry` in the command (D7).
- No other doc: `dev-cf-workers-deploy/SKILL.md` line 303 ("proveGate polls anonymous and service-token probes until they read gated/passed") stays true — verdict strings do not change. `dev-build-emdash/SKILL.md` route table rows describe behavior, not flags; they stay true. No README or agent doc names the token duration, the probe verdict rule, or the sibling lookup.

## Verification

Proof commands use runners that exist at `AKROGON_BASE`: the narrow file forms of `test:cf-workers-deploy` (line 58 of package.json) and `test:emdash-launch` (line 238). Each criterion's proof is one direct `bun test` invocation over the named file. No paid calls, no live Cloudflare: signpost 5a holds, proofs are stubbed fetch/client responses shaped like charting P2/P3/P5.

### Criterion 1 — token 8760h, apps 24h

Observation: the duration argument reaching `createAccessServiceToken` and the `session_duration` on every created app input, at the real `openGate` boundary with a stubbed `CfRestClient`. Product failure caught: the browser session constant again doubling as the token lifetime (recovery failing after 24 h, #901).

Proof command: `akrogon run-check --name crit1-token-duration -- bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts`

Test plan:
- Change the existing expectation in "openGate worker plan creates the token then one worker app and records each step" from `duration: "24h"` to `duration: "8760h"` — outdated expectation, brief-designated, changed with the decision as reason. The same test already pins `input.session_duration` `"24h"` for the app. Extend "openGate paths plan creates one allow app per path plus one bypass app per path" with `session_duration` `"24h"` expectations on the allow and bypass inputs (new expectation, same decision).

Decision-condition trace (D1): the value is made at the `openGate` call site of `createAccessServiceToken` in `access-gate.ts` and dies inside that one call; no helper, no later iteration can rewrite it. The app `session_duration` is built in `planAppInputs` literals. Condition cases: token duration 8760h — red on main because main passes `SESSION_DURATION` "24h" to the token (the violation is main's own state). App session stays 24h — violation edit E1 shown red at planning: pass `"8760h"` as the app `session_duration` too (a single constant for both), which the 24h expectation catches. Red outputs recorded below.

### Criterion 2 — authed probe verdicts and the health target

Observation: probe URLs, verdicts and the `ACCESS_PROOF_FAILED` halt at the real `proveGate` boundary with a stubbed fetch, responses shaped like charting P3/P5 (Access 302 to `*.cloudflareaccess.com`; emdash 401 on non-public routes; 200 on the public health route). Product failure caught: a rejected token's 401/403 counted as a passed probe (#902), so launch/upgrade trusted dead credentials.

Proof command: `akrogon run-check --name crit2-probe-verdicts -- bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts`

Test plan (all in `access-gate.test.ts`, PATHS_PLAN with `/_emdash/api` in allowPaths):
- Change the authed expectation in "proveGate paths plan checks allow gated, bypass and public pass, authed pass" to `https://www.emdash-fixture.test/_emdash/api/health` — outdated expectation, brief-designated, changed with the decision as reason. Red on main: main probes `/_emdash/api` itself. This is also the 200-passes proof.
- New test: authed probe answering 401, then 403, then 404 (three fresh runs sharing one handler pattern) each halts `ACCESS_PROOF_FAILED`. Red on main for 401/403 (brief-designated): main's verdict is "passed" on any non-302 so the proof completes.
- New test: authed probe answering the Access 302 halts `ACCESS_PROOF_FAILED` after exactly 6 attempts. Green on main (main already verdicts it "gated") — characterization, needs violation edit E2 for the decision-condition proof.

Decision-condition trace (D2, D3): the verdict value is made in the probe loop inside `proveGate` and consumed by `satisfied` in the same iteration; the health target is made in `probeExpectations` and consumed in the same function's URL join. No call carries them further. Cases: refuse 401/403/404 — red on main (main accepts them, the violation is main's state). Refuse the Access 302 — violation edit E2: drop the cloudflareaccess-host test so every answer verdicts "passed" (the regression the Access re-gate would be). Health target — red on main (main probes the bare path, the violation is main's state). Pass on 200 — violation edit E3: require `status === 200` instead of `< 400` inside the authed rule (a 302 false-pass appears and the positive expectation breaks); hmm, refined at edit time: the simplest violation falsifying the 200-passes direction is requiring `status > 400` — the exact form is recorded with the edit. Red outputs recorded below.

### Criterion 3 — proveGate persists proofs.prove with no close

Observation: the gate record file on disk immediately after the real `proveGate` returns, read from disk. Product failure caught: launch keeping the proof only in memory, so a crash before close loses the evidence (#903).

Proof command: `akrogon run-check --name crit3-prove-record -- bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/access-gate.test.ts`

Test plan:
- New test in `access-gate.test.ts`: `openGate` then `proveGate(record, credentials, recordFile, {fetch, sleep})` on a stubbed happy-path fetch, then read the file: `proofs.prove` equals the returned proof, `proofs.close` is null, `closed_at` is null. Red on main: main's `proveGate` writes nothing and its signature lacks `recordPath`.
- All existing `proveGate` calls in the file gain the `recordFile` argument (signature follows the decision).

Decision-condition trace (D4, D5): the write happens inside `proveGate` before return; the "no close" condition means the write must not invent or smuggle a close. Violation edit E4: write `closed_at` as part of the proof write (a copy/paste of closeGate's write shape) — the test's `closed_at === null` assertion catches it. Red-on-main covers the write's existence. Caller direction (run-access-gate's own write deleted, launch/run-upgrade pass their path): structural, one call site each, verified by typecheck in the cheap gate plus the behavior proofs above; no runtime case separable from D4's own proof. Red output recorded below.

### Criterion 4 — recovery requires --registry and the placeholder reads it

Observation: the subprocess exit code and stderr of the real CLI for the missing-flag case; the env vars reaching the spawned project-local wrangler binary for the placeholder deploy with `--registry` given. Product failure caught: recovery reading the wrong registry (the sibling lookup never matches the real path) or silently deploying with no registry at all (#904).

Proof command: `akrogon run-check --name crit4-recovery-registry -- bun test --isolate --timeout=30000 ./.claude/skills/dev-build-emdash/test/route-cli.test.ts`

Test plan (all in `route-cli.test.ts`):
- New test: subprocess `--recover-gate-close --deploy-config <x> --evidence-dir <y>` without `--registry` exits 2 with stderr containing `--registry`. Red on main: main proceeds past parsing and exits 1 (LAUNCH_RECOVERY_UNSAFE/USAGE-other or a crash), never the flag-naming refusal.
- Update "route-cli recover-gate-close closes an open gate with stubbed client" and "route-cli recover-gate-close refuses an unsafe close" (in-process and subprocess forms) to pass `--registry fix.registryPath` — outdated by the decision, brief-designated. These stay green through both states.
- New positive test "route-cli recover-gate-close placeholder deploy reads the --registry registry": full worker-kind recovery through `cliMain` with `--project` and `--registry` pointing at the fixture registry rewritten to custom env names (`CF_ACCOUNT_ENV`/`CF_TOKEN_ENV` already are custom in this fixture), the sibling `inputs/deploy-registry.json` deleted so only the flag's file can answer; `deployPlaceholder` NOT injected (the real default runs), `recoverClientFactory` and `closeGate` injected, credentials file written to disk. A fake executable at `<projectRoot>/node_modules/.bin/wrangler` records `CLOUDFLARE_API_TOKEN`/`CLOUDFLARE_ACCOUNT_ID` into cwd and prints `Version ID: v-stub-placeholder`. Assertions: the captured env equals the custom registry's env values, recovery completes `closed=true`. Green on main in its success shape (main already prefers a passed `--registry`) — needs violation edit E5 for the decision-condition proof; red on main at planning only where main's fallback path differs, recorded honestly below either way.

Decision-condition trace (D6): the flag is parsed in `parseArgs`, the registry path flows into `recoverClientFactory` and `defaultDeployPlaceholder` inside `cliMain`. Halt-without-flag — red on main (main does not halt; the violation is main's state). Reads-the-flag-registry — violation edit E5: reinstate a fallback in `defaultDeployPlaceholder` (`input.registryPath ?? input.deployConfigPath`) so the deploy config is read as the registry and `validateRegistry` fails before wrangler spawns; the test red-proves because the env capture never appears and the run throws. Red outputs recorded below.

### Doc criterion (D7)

The subroutine doc change is verified by read-back of the diff: `registry_path` declared in `inputs.required`, the command line carries `--registry <registry_path>`. No test — it is a doc; the behavior it documents is criterion 4's proof.

## Paid sessions and timing

No paid calls, no live Cloudflare, no new proof machinery. All proofs run over stubbed fetch and client responses. Budget n 0, m 0. Estimated per-proof time: access-gate file seconds, route-cli file ~15 s. Size: seconds. Rerun trigger: any change under `dev-cf-workers-deploy/scripts/libraries/access-gate.ts`, `run-access-gate.ts`, `dev-build-emdash/scripts/launch-core.ts`, `run-upgrade.ts` — rerun the two proof commands.

## Open limitations

- Gates already open on 24h tokens and the leftover tokens/apps on the tamdoma account are consumer state (signposts 4a) and stay untouched by this leaf.
- An authed probe answered by an origin (non-Access) 3xx redirect still counts as passed under the locked rule "below 400 and not the Access redirect". The design fixes this rule verbatim; recorded here as the accepted residue, matching P5's placeholder worker (200 on every path) and emdash's public health route.
- C's standing dissent on 2a (a leftover token stays a valid credential up to a year) is unanswered by design; nothing in this leaf worsens or repairs it.

## Red-output record

All runs 2026-11-28 on the unmodified product code (`a1eaa34974`) plus the test edits of this plan; the violation edits were applied one at a time and reverted with `git checkout` immediately after each run. Product files are untouched in the test commit.

### Red on main (missing behavior)

- `check crit123-plan-red: 1 implementation/check-crit123-plan-red-1795888202132-3025020.log`
  - Criterion 1: "openGate worker plan creates the token then one worker app and records each step" fails with `duration: "24h"` received where `"8760h"` is expected — the token lifetime doubles as the browser session constant, the exact defect.
  - Criterion 2: "proveGate paths plan authed probes fail ACCESS_PROOF_FAILED on 401, 403, and 404" fails because main's verdict is `passed` on any non-Access answer, so the proof completes instead of halting. "proveGate paths plan checks allow gated, bypass and public pass, authed pass" fails because the authed probe hits `/_emdash/api`, never `/_emdash/api/health` (the edited expectation).
  - Criterion 3: "proveGate writes the record file with proofs.prove and no close before returning" fails — main's `proveGate` treats the third argument as deps, falls back to real fetch (`ENOTFOUND www.emdash-fixture.test`), and writes nothing. The pre-existing proveGate call-site tests fail the same way for the same signature absence, which is the intended red of the signature change.
- `check crit4-plan-red2: 1 implementation/check-crit4-plan-red2-1795888328157-3037524.log`
  - Criterion 4 negative: "route-cli recover-gate-close without --registry exits 2 naming the flag" fails — main parses the invocation fine, proceeds into recovery and exits 1, never the USAGE/exit-2 refusal naming `--registry`.
  - Criterion 4 positive: "route-cli recover-gate-close placeholder deploy reads the --registry registry" passes on main because main already prefers a passed `--registry` (the defect is the fallback and the doc, not the preference). Its decision-condition proof is violation edit E5 below.
- `check plan-stub-sanity: 0 implementation/check-plan-stub-sanity-1795888511066-3069375.log` — launch-recovery and upgrade suites green with the updated stub signatures, confirming the stubs stay behavior-compatible through the signature change.

### Violation edits (decision-condition proofs, applied and reverted)

- E1 (criterion 1, apps must stay 24h): single `SESSION_DURATION = "8760h"` constant serving both token and apps — `check e1-violation-app-duration: 1 implementation/check-e1-violation-app-duration-1795888379790-3047867.log`: both openGate tests red with `session_duration` `"8760h"` received where `"24h"` expected. The shared-constant regression is caught.
- E2 (criterion 2, the Access 302 must fail): verdict test keyed on `.never-match.invalid` so every answer verdicts `passed` — `check e2-violation-no-access-detection: 1 implementation/check-e2-violation-no-access-detection-1795888391466-3051442.log`: the Access-302 test red, the proof completes instead of halting. The lost-Access-detection regression is caught.
- E3 (criterion 2, a 200 must pass): `satisfied` passed-branch gains `&& !check.authed` — `check e3-violation-authed-never-pass: 1 implementation/check-e3-violation-authed-never-pass-1795888415622-3056964.log`: the happy-path paths-plan test red with ACCESS_PROOF_FAILED though every authed answer is 200. The authed-never-passes regression is caught.
- E4 (criterion 3, the write must not invent a close): proveGate writes the record with `proofs.close` and `closed_at` populated — `check e4-violation-prove-smuggles-close: 1 implementation/check-e4-violation-prove-smuggles-close-1795888433010-3059507.log`: the record test red on `proofs.close`/`closed_at` non-null. The close-smuggling regression is caught.
- E5 (criterion 4, the placeholder must read the flag's registry): cliMain drops `registryOpt` when calling `defaultDeployPlaceholder`, so the fallback chain reads the deploy config as the registry — `check e5-violation-flag-dropped: 1 implementation/check-e5-violation-flag-dropped-1795888447935-3061496.log`: the positive test red, no wrangler-env-capture written, validateRegistry throws before the spawn. The dropped-flag regression is caught.

### Rerun sizing

Both proof commands run in seconds (access-gate file ~0.2 s, route-cli file ~15 s). Rerun trigger: any edit under the four product files of waves 1-3; implement reruns both commands plus `test:cf-workers-deploy` and `test:emdash-launch` before finishing, since those are the configured runners covering the touched files.

## Implementation notes

- 2026-11-28: Brief criterion 3 requires each caller to pass its gate record path. Check the argument in the existing launch and upgrade tests and read the access-gate CLI record at the first close operation.
