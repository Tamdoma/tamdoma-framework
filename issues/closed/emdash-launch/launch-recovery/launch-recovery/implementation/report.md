# Implement report — launch-recovery

Serial-solo implement (plan D10: one unit, every surface shares `launch-core.ts`).

## Outcome

All offline checks green on the rebased head. The C5/C6 live proof was accepted
by operator decision **O1 (2026-10-18): no live run for this leaf** — the
missing live evidence is accepted as is. One live run already executed during
this implement window (see "Live run" below): it forced the real wound state,
proved recovery refuses correctly instead of closing an unsafe gate, and is
recorded here as evidence.

## What changed

- `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `recoverGateClose`
  rewritten to the D1 order: `deployPlaceholder` → deployments read (script
  name, 100% newest) → authed inert probes (15 s/5 min propagation retry) →
  builds pre-read → triggers list → delete all listed + persisted → triggers
  re-read empty → builds poll to terminal (15 s/10 min) → deployments re-read →
  `closeGate` → creds file deleted → `production_trigger_uuid` (and
  unsatisfiable `builds.provisioned`) dropped via `writeYamlAtomic`+schema.
  `runLaunch` writes `access-gate.credentials.json` (0600) after `openGate` and
  deletes it at both close paths; the rerun claim reconcile verifies a saved
  `.env` token even without a recorded claim. CLI `--recover-gate-close`
  accepts `--project`.
- `.claude/skills/dev-build-emdash/kit/placeholder-worker/` — inert worker +
  `wrangler.jsonc` answering the `x-launch-placeholder` marker on every route.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` —
  `listWorkerTriggers`, `listWorkerBuilds`, `listDeployments` widened with
  optional `versions`.
- Docs: `subroutines/launch/gate-close-recovery.md`, `SKILL.md` rows.
- `.claude/skills/dev-build-emdash/test/live/launch-recovery-live.ts` — the
  C5/C6 live script, committed for future use (grant-bounded, `PROBE_INDEX`).

## Commands run (head 34d6b2228, after rebase onto b996684fc)

| Command | Result | Log |
| --- | --- | --- |
| `bun test test/launch-recovery.test.ts` | 19 pass | check-test-launch-recovery-green2-1792347783549-2446913.log |
| `bun test test/launch-sequence.test.ts` | 33 pass | check-test-launch-sequence-green2-1792347785760-2448445.log |
| `bun test test/placeholder-worker.test.ts` | 1 pass | check-test-placeholder-worker-green2-1792347785937-2454076.log |
| `bun test test/route-cli.test.ts` | 19 pass, 1 fail (known-red) | check-test-route-cli-rebased-1792347800993-2454521.log |
| `akrogon verify` | green | check-cheap-1792347851313-2498359.log |

Earlier: first `akrogon verify --known-red` failed cheap on `skills:typecheck`
(new `CfRestClient` methods broke two stub objects in
`access-gate.test.ts`/`emdash-profile.test.ts`) and two lint errors in
`launch-core.ts` (`new URL(...).pathname`, `\x1b` regex). Repaired, committed
with `Test-Change:` trailers; subsequent verifies green.

## Known-red

- `route-cli launch writes launch.json on stubbed success` fails with
  `LIVENESS_HTTP_ERROR` (stub fetch answers 404 on `/`). Red on a clean stash
  of the base — no cause in this diff; not a declared `checks` command.
  Recorded known-red, not repaired (pre-existing at merge base).
- Running the four test files in one `bun test` invocation cross-contaminates
  (launch-sequence replaces `Bun.spawn`); per-file runs are the valid evidence
  shape. Pre-existing, recorded here for the merge run's sake.

## Live run (executed once during implement, final evidence)

`check live-launch-recovery: 1` — `probe-20261018-launch-recovery-1` on
tamdoma-primary, grant-bounded, 4.3 min. Forced `triggerBuild` failure fired
after the wrangler deploy with the trigger persisted and the gate open — the
C5 wound state, constructed live. `--recover-gate-close` then correctly
refused the unsafe close: `LAUNCH_RECOVERY_UNSAFE placeholder-serving probe
GET /_emdash/admin/setup answered 200`. That refusal was the product bug it
also exposed: the placeholder had been deployed under `record.plan.workerTag`
(the hex builds tag) so it landed on a stray worker while probes correctly saw
the real still-live setup surface. Fixed in commit `86efd6802` (script name +
propagation retry) and covered by the offline suite.

Cleanup: the run deleted every created resource (trigger, connection, access
app+token, worker, D1, KV, R2, GitHub repo) with authenticated absence reads;
the stray worker `75a3208c…` was deleted by hand under the same grant.

## Criterion coverage

- C1 (placeholder deploys, setup/admin routes answer inert through open gate):
  `launch-recovery.test.ts` happy path + probe route set; live run proved the
  deploy step executes against real Cloudflare (wrong name then fixed).
- C2 (worker-tag reads, build quiescence before gate close): `launch-recovery.test.ts`
  six pending-state halts + late-build-race + poll-bound tests.
- C3 (non-placeholder → LAUNCH_RECOVERY_UNSAFE, gate open): six tests —
  not-serving, <100%, swapped version, non-inert route, triggers-still-listed,
  plus the live refusal above.
- C4 (persisted + listed triggers deleted, recorded in launch.json,
  `production_trigger_uuid` removed): happy-path and multi-trigger tests;
  config write schema-checked.
- C5 (gate closed only after full proof): happy-path order assertion
  (`deployPlaceholder` → … → `closeGate`); live run showed the unsafe close is
  refused end to end.
- C6 (rerun reuses ids, recreates trigger, no second app): `rerun` tests in
  `launch-recovery.test.ts` (reused ids + trigger recreate after gate proof +
  `claim.skipped`) plus the claim-reconcile case.
- C5/C6 **live** proof: accepted as absent per operator O1.

## Base/head

- Base: `b996684fc` (origin/main at rebase; refreshed this pass).
- Head: `34d6b2228` (`86efd6802` rebased).

## Unverified / limitations

- C5/C6 live evidence absent by operator acceptance (O1). The live script is
  committed; a later pass or manual run can execute it after bumping
  `PROBE_INDEX`.

## Operator actions

None.

## check.fix — 2026-10-18 (handoff from check.repair B)

B repaired three product Fixes on `82f0b0220` (verified-import close-only path,
build drain after trigger delete, probes on `record.plan.baseUrl`) and handed
one item to A: strengthen the six pending-state cases to prove the trigger
delete + re-read precede polling and the full 600,000 ms wait budget is spent
before refusal (B F2 / C2).

- Commit `9fa3030e0` (pre-rebase) adds those assertions to each of the six
  cases: `deleteBuildTrigger:<uuid>` then `listWorkerTriggers` then
  `listWorkerBuilds` ordering, `stub.sleeps` = 40×15,000 ms, and the trailing
  41 `listWorkerBuilds` reads (one at each boundary).
- Proof of catch: `RECOVERY_BUILD_POLL_BUDGET_MS` lowered to 150,000 turns
  exactly the six cases red (16 pass, 6 fail); reverted, 22 pass.
  `check test-launch-recovery-fix1: 0`.
- Rebased onto origin/main (`b996684fc` → current, no leaf-relevant main
  changes). Post-rebase head `88af3c81d`: `check test-launch-recovery-postrebase:
  0` (22), `check test-launch-sequence-postrebase: 0` (33),
  `check test-placeholder-worker-postrebase: 0` (1),
  `check test-route-cli-postrebase: 1` (same known-red `route-cli launch
  writes launch.json`), `verify cheap: 0` → `verify leaf ... green`.
- No product change in this pass; no live run (operator O1 stands).

## check.fix round 2 — 2026-10-19 (M1 from memberless merge attempt 3055cdfe)

- `listDeployments` now preserves `versions` for the recovery serving proof
  (plan D5); the recorded real-response test only expected `id`/`created_on`.
- Commit `f9232ac92` updates the expectation to include the recorded
  `versions` row (`048db193-…` at 100%); count and id/date assertions kept.
- `check fix-m1-cf-workers-deploy: 0` — deploy-core.test.ts 382 pass.
- `akrogon verify` on `f9232ac92`: `verify cheap: 0`, leaf green.
- No product change; no live run.

## M4 — red-merge replay proof — 2026-10-19

Rejected merge attempt `3055cdfe-6476-4772-ab62-b5b385d68d53`:

- Original rejected command (verbatim, eleven-file suite via framework:verify):
  `["akrogon","run-check","--name","verify","--","sh","-c","flock \"$(git rev-parse --git-path akrogon-install.lock)\" sh -c 'bun install --frozen-lockfile --backend=copyfile' && akrogon guard own-modules && sh -c 'bun run framework:verify'"]`
- Rejected run: base `8b7e0943951e004fee6267595cab71469833ee27`, head
  `ced96163551295ca94fb4cee3da9d0f68d803edf`, exit 1.
  Log: `implementation/check-verify-1792361465835-3638462.log`.

Replay reproducer (reduced scope, stated explicitly): the single suite file
containing the M1 failure —
`bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
Same command, same arguments, on both heads:

- Rejected head `ced96163551295ca94fb4cee3da9d0f68d803edf` (base
  `8b7e0943951e004fee6267595cab71469833ee27`), detached temp worktree,
  `bun install` under lock equivalent: **red**, 381 pass / 1 fail, failing test
  `listDeployments parses the recorded real deployments response`.
  `check fix-m4-rejected-head-red: 1` —
  `implementation/check-fix-m4-rejected-head-red-1792361941425-64826.log`.
- Repaired head `f9232ac923c3dbf7576c69573aea260a50b25e31` (same base):
  **green**, 382 pass / 0 fail.
  `check fix-m1-cf-workers-deploy: 0` —
  `implementation/check-fix-m1-cf-workers-deploy-1792361685631-4076439.log`.

The full eleven-file merge command's red evidence is preserved in the rejected
verify log above; the reduced reproducer isolates the same failing file with
identical arguments on both heads. Temp worktree removed; no product change.
