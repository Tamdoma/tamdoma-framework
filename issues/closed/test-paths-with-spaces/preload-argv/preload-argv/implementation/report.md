# Report: preload-argv

Serial-solo run (single-unit wave per plan). A implemented; no workers.

## Changed files

- `.claude/skills/dev-cf-pages-deploy/test/_helpers/network-fixture.ts` — `runNetworkDeploy` spawn argv `["bun", "--preload", preload_path, RUN_NETWORK_SCRIPT, handoffPath]`; `BUN_OPTIONS` deleted (D1).
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/self-test.test.ts` — `runProbe` argv preload, `preload?: boolean` option, `REGISTRATION_GUARD` preamble exit-1 before any fetch/DNS (D2, D3).
- `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` — header comment BUN_OPTIONS → argv (D4).

## Commits (base → head)

- Base: `4df23a318` → rebased onto `e8668e9fc` (origin/main at implement start).
- `677b34697` test(offline-cloudflare): argv-preload criteria under spaced root (tests first, all red).
- `b624f9309` fix(offline-cloudflare): pass the offline preload as spawn argv (head).

## Proof results

| Check | Command | Head | Result |
|---|---|---|---|
| new-criteria (red) | `bun test --test-name-pattern "argv --preload\|refuses when started\|never set BUN_OPTIONS" .../self-test.test.ts` | `677b34697` | `check new-criteria: 1` — `Script not found "spaced"` (C1 #190 repro), probe exit 0 (C2), BUN_OPTIONS literals (C3) |
| new-criteria (green) | same | `b624f9309` | `check new-criteria: 0` — 3 pass |
| self-test | `bun test .../self-test.test.ts` | `b624f9309` | `check self-test: 0` — 9 pass, no regressions in existing probes |
| spaced-tmpdir-deploy (C1 whole-run) | `env TMPDIR="/tmp/tamdoma spaced #%+ root" bun run test:cf-pages-deploy` | `b624f9309` | `check spaced-tmpdir-deploy: 0` — 101 pass across deploy-core, network-deploy, self-test, redeploy-reconcile + 4 more files; offline fetch/DNS/Wrangler records produced under a spaced tmpdir |
| verify | `akrogon verify` | `b624f9309` | `verify cheap: 0`, `verify leaf b624f9309: green` |

Logs: `implementation/check-new-criteria-1792273987026-2631911.log` (red), `check-new-criteria-1792274039736-2635691.log` (green), `check-self-test-1792274042633-2635844.log`, `check-spaced-tmpdir-deploy-1792274069109-2640455.log`, `check-cheap-1792274101332-2643039.log`.

## Criteria

1. C1 — proven by `spaced-tmpdir-deploy` (101 pass under `TMPDIR` holding ` #%+`) and the dedicated spaced-root argv test (live `has-preload true`).
2. C2 — `the probe child refuses when started without the preload` green; guard runs before any fetch/DNS in every `runProbe` child.
3. C3 — static absence test + `bun-options unset` observed inside the child.

## Known limitations

- Static C3 coverage is limited to the two owned files (plan's open limitation).
- `kill_parent_after`'s raw `Bun.spawn` helper child intentionally has no preload — its probes never fetch.

## Wall time

- spaced-tmpdir-deploy: ~11s. verify (cheap): ~90s.
