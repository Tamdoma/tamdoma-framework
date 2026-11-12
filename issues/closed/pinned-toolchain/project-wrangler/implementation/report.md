# project-wrangler — implementation report

## Mode

Serial-solo (A implemented directly). The plan's wave structure (U1 → U2/U3) was executed by slot A in the resumed plan.synthesis pass; all code, seam plumbing, fixtures and tests landed on the leaf branch as one product commit plus a Test-Change citation commit.

## Base / head

- Refresh 1 (implement): prior base `07d7438ba6`, new base `1ade05db39` (origin/main); prior head `1dd2ed2ac5`, new head `1fe3ea2f71`. Fast-forward-style rebase, no conflicts. `drop-bun-pin` landed in between (`55d7bcd955`, `90748cd219`, `1ade05db39`); it removed a root `bun` devDependency while this leaf adds root `wrangler` — disjoint.
- Prior plan.synthesis head before implement: `1dd2ed2ac5` on base `07d7438ba6`.

## Changed files and reasons

- `package.json` + `bun.lock` — root `wrangler: 4.54.0` exact devDependency; closure recorded so `bun install --frozen-lockfile` materializes `node_modules/.bin/wrangler` in every adopting consumer (brief criterion 6).
- `.claude/skills/_shared/libraries/wrangler-bin.ts` (new) — the single wrangler resolver: `wranglerBin(root)`, `wranglerRoot()` (`TAMDOMA_WRANGLER_ROOT` → `repoRoot()`), `resolveWrangler` → `ok|missing|failed|mismatch`. Deviates from plan D2 only in the root-binding mechanism: the plan scoped `setRepoRootOverride`, which broke canonical `/<rel>` handoff resolution through `repoRoot()`; the env var binds only the wrangler lookup (recorded in plan.md D3b).
- `dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` — runner spawns `wranglerBin(wranglerRoot())` (absolute, never PATH); `assertWranglerVersion` maps missing → `WRANGLER_NOT_INSTALLED` (names path + `bun install --frozen-lockfile`), failed → `WRANGLER_VERSION_MISMATCH` with stderr+exit code, mismatch → `WRANGLER_VERSION_MISMATCH` with `{expected, actual}`; dry-run bypass preserved.
- `dev-cf-pages-deploy/scripts/libraries/halt-codes.ts`, `kit/quickref.md`, `data/deploy-error.schema.json` — `WRANGLER_NOT_INSTALLED` registered.
- `dev-cf-workers-deploy/scripts/libraries/wrangler-runner.ts` — same resolution via `projectRoot`; messages byte-identical to pre-leaf (criterion 5).
- `dev-cf-pages-deploy/test/offline-cloudflare/index.ts` — seam stub installs at `<wranglerRoot>/node_modules/.bin/wrangler` (+ `.cmd`); a pre-existing real binary is renamed to `wrangler.seam-hidden` (deviation from plan D7: the preserve lives inside the seam so `materialize` needs no pre-rename).
- `.claude/workflow/scripts/run-satellite-update-replay.ts` — `materialize` passes `consumer.root` as `wranglerRoot`; `prepareLiveWrangler`/`assertLiveWrangler`/`installLiveKillShim`/`restoreLiveWrangler` exported and used in `stageLive`/`runLiveCycle`; `seamFromState` rebuilds `wrangler_path`/`wrangler_hidden_path` for resumes.
- `.claude/workflow/scripts/run-satellite-cadence-capture.ts` — `STUB_SEAM` literal gained the two new `OfflineCloudflare` fields (typecheck).
- `.claude/workflow/scripts/fixtures/satellite-update-replay/wrangler-kill-shim` — forwards to `./wrangler.real` beside itself instead of scanning PATH (production resolves `.bin`, so the shim replaces the binary in place).
- `.claude/skills/AREA.md` — one line documenting `wrangler-bin.ts`.
- Test surfaces: `site-fixture.ts` (`.bin` fixture + `withFixtureWranglerRoot` + argv log), `network-fixture.ts` (`CLAUDE_PROJECT_DIR` binding), `deploy-core.test.ts`/`shutdown-core.test.ts` (wrapping + new C1–C3/dry-run cases), `network-deploy.test.ts`, `redeploy-reconcile.test.ts`, `wrangler-replay.test.ts`, `offline-cloudflare/self-test.test.ts`, `renderer-deploy-contract.test.ts` (wraps/spawns by absolute `wrangler_path`), `emdash-profile.test.ts` + workers `deploy-core.test.ts` (byte asserts), `run-satellite-update-replay.test.ts` (stageLive cases), `admin-factory-update/test/project-wrangler.fixtures.ts` (new C6).

## Commands run and results

| Check | Command | Result |
|---|---|---|
| c123-pages-deploy-core | `bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | 70 pass / 0 fail |
| c4-pages-suites | `bun test` shutdown/network/redeploy/wrangler-replay/self-test/renderer-contract/url-smoke | 102 pass / 0 fail |
| c4-pages-full | `bun run test:cf-pages-deploy` | 182 pass / 0 fail |
| c4-replay-units | `bun test ./.claude/workflow/scripts/run-satellite-update-replay.test.ts` | 30 pass / 0 fail |
| c5-workers-bytes | `bun test ./.claude/skills/dev-cf-workers-deploy/test/emdash-profile.test.ts` | 51 pass / 0 fail |
| c5-deploy-core-bytes | `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | 421 pass / 0 fail |
| c5-workers-full | `bun run test:cf-workers-deploy` | 580 pass / 0 fail |
| c6-consumer-fixture | `bun .claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts` | `project-wrangler-ok version=4.54.0` (consumer at OLD_BASE, updated, `env -i` probe) |
| cheap-gate | `bun run framework:verify:cheap` | all commands pass |
| hooks:typecheck | `bun run hooks:typecheck` | clean |

Capture logs under `implementation/check-*` and `capture-*` in this folder.

## Red-first and guard evidence

- Pre-implementation reds recorded: pages deploy-core 36 fails (PATH `wrangler` ENOENT), pages suites 38 fails, replay units 4 fails, C6 consumer fixture `updated consumer has no node_modules/.bin/wrangler`.
- Guard breaks shown red and reverted: one-word change to the workers `WRANGLER_NOT_INSTALLED` message red the byte asserts (`c5-guard-break`); removing the dry-run bypass red `dry run touches no wrangler binary` (`c4-dry-guard-break`).
- Mid-implementation red: unwrapped `expect(...).rejects` calls executed the real pinned wrangler against real Cloudflare (11 fails incl. real API call) — every deploy-entry call wrapped; rerun green.

## Done-criteria mapping

1. **C1** — `wrangler runs the project-local binary with a wrangler-free PATH`: pass path with PATH = bun+node dirs + uncalled decoy; shim argv log shows `--version` then `deploy`.
2. **C2** — `preflight halts WRANGLER_NOT_INSTALLED naming the project-local path`.
3. **C3** — `WRANGLER_VERSION_MISMATCH on a wrong local version` (`{expected: 4.54.0, actual: 9.9.9}`) + `carrying stderr and exit code` (exit 3).
4. **C4** — all wrangler traffic at `.bin` paths across deploy/shutdown/network/redeploy/replay; stageLive cases prove swap + probe + kill-shim restore; `dry run touches no wrangler binary`.
5. **C5** — workers suite 580 green with byte-exact halt asserts; deliberate message break red the asserts.
6. **C6** — `project-wrangler.fixtures.ts`: updater-updated consumer gains `node_modules/.bin/wrangler` printing `4.54.0` under `env -i` PATH holding no global wrangler.

## Slow-run notes

- C6 (`project-wrangler.fixtures.ts`): ~5 min wall time (consumer clone, updater, real `bun install`). Sized "minutes" in plan.md.
- The AC9 live stage (`stageLive` with `--hosting-*` flags) is live-only by design (operator-flagged); the leaf's unit coverage exercises `prepare`/`assert`/kill-shim in-process and the C6 fixture proves the real binary end to end. No live credentials were required or used.

## Known limitations / unverified

- The full `run-satellite-update-replay` driver (offline + live stages) was not executed end to end — it is an hours-scale live run requiring hosting flags; the new stageLive functions are covered by unit tests instead.
- `wrangler.cmd` (Windows) generated by the seam is a test-seam artifact only.
