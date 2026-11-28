# Opening territory map, slot C: `emdash-launch-fleet`

Checked on `main` at `7197f08c06` (`git rev-parse --short HEAD` `[primary: observed]`). No `.env` files opened. Every claim cites `path:line` or command and evidence tier (`[primary: code]`, `[primary: observed]`, `[primary: doc]`, `[intake]`, `[outside-unobserved]`).

Shorthand paths:
- `CF_TR` = `.claude/skills/_shared/libraries/cf-transport/index.ts`
- `CF_REST` = `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts`
- `GATE` = `.claude/skills/dev-cf-workers-deploy/scripts/libraries/access-gate.ts`
- `LAUNCH` = `.claude/skills/dev-build-emdash/scripts/launch-core.ts`
- `VFB` = `.claude/skills/dev-build-emdash/scripts/verify-first-boot.ts`
- `CU` = `.claude/skills/dev-build-emdash/scripts/content-update.ts`
- `ACC` = `.claude/skills/dev-build-emdash/scripts/run-acceptance.ts`
- `FLEET` = `.claude/skills/admin-emdash-fleet/scripts`

---

## 1. Per-report map on `main` and shared causes

**Already fixed on `main`?** None of the 13 reports are fixed at `7197f08c06` `[primary: code]`. `#911` is actively red on `main` (`bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"` exited 1 at `:1194` `[primary: observed]`).

**Belongs to sibling chart `emdash-static-parity`?** None. The convert kit (`write-profile.ts:366-373`, `lib/convert-fit.ts:197-230` `[primary: code]`) already implements the right logo rule; `#899` is a stale duplicate check in `LAUNCH:218-233`. `#908`, `#909`, `#911` live in `VFB`, `CU`, `ACC`, and `launch-sequence.test.ts`. Zero overlap with convert-kit files.

### Shared cause A — Paginated Cloudflare list reads (`#891`)
- **`#891` (`listR2Buckets` single-page read)**:
  - On `main`: `CF_TR:29-35` `CfResultInfo` lacks `cursor?: string`. `CF_REST:44-48` defines a local `CfResponse<T>` that strips `result_info` from `requestCf`'s `CfEnvelope<T>` (`CF_TR:37-42`). `CF_REST:356-366` `listR2Buckets` issues a single `GET /r2/buckets` with comment "Single page: the R2 bucket list envelope does not expose per_page pagination here" `[primary: code]`. Callers: `deploy-core.ts:2947,2950,3289`, `emdash-profile.ts:327`, `FLEET/run-setup.ts:75`, `FLEET/run-register.ts:72`, `FLEET/run-restore-drill.ts:421` `[primary: code]`.
  - **Audit of other single-page `list*` helpers in `CF_REST` and `admin-emdash-fleet`**:
    - Already paginated: `listD1Databases` (`:353`), `listKvNamespaces` (`:369`), `listAccessApps` (`:373`), `listAccessServiceTokens` (`:377`), `accountSubscriptions` (`:477`) via `listPaginated` (`per_page=50&page=N`, `:178-186`); `listWorkerTriggers` (`:276-290`) and `listWorkerBuilds` (`:292-305`) via `per_page=100&page=N`; `FLEET/libraries/cf-builds.ts:96-111` via `per_page=50&page=N` `[primary: code]`.
    - Single-page on `main`: `listBuildTokens` (`/builds/tokens`, `:235-244`), `listWorkerScripts` (`/workers/scripts`, `:246-255`), `listDeployments` (`:257-274`), `listWorkerDomains` (`/workers/domains`, `:307-317`), `listEmailSendingSubdomains` (`:465-474`), `dnsRecords` (filtered by exact `name`, `:514-525`), `listCertificatePacks` (per-zone, `:558-583`) `[primary: code]`. Note: `/builds/tokens` and `/workers/scripts` should be checked during the one read-only charting probe to see if Cloudflare returns `result_info` pagination on accounts with >20 workers/tokens `[outside-unobserved]`.
  - **Smallest change (preferring deletion)**: delete duplicate `CfResponse<T>` (`CF_REST:44-48`) and use `CfEnvelope<T>` from `CF_TR`; add `cursor?: string` to `CfResultInfo` (`CF_TR:29-35`); in `listR2Buckets` (`CF_REST:357-366`), loop page 1 at `/r2/buckets` (preserving `emdash-profile.test.ts:860` `[primary: code]`) then `/r2/buckets?cursor=${encodeURIComponent(cursor)}` while `response.result_info?.cursor` is non-empty and not equal to the previous cursor (infinite-loop guard). `dryRun` in `CF_TR:89` returns no `cursor`, so dry-run exits in 1 call.

### Shared cause B — One app root for subfolder fleet apps (`#892` + `#906`)
- **`#892` (fleet scripts run Wrangler from `repoRoot` + double-relative `--repo`)** — **recurrence after `#197` (`bc64515866`)**:
  - On `main`: `FLEET/libraries/fleet.ts:40-48` (`resolveSite`) already computes `ctx.appRoot` (`subdirectory === "/" ? site.repo_root : path.join(site.repo_root, subdirectory)`). Commit `bc64515866` (`git show --stat bc64515866` `[primary: observed]`) moved `backup-site.ts:268,279`, `run-register.ts:116`, and `run-restore-drill.ts:473` to `ctx.appRoot`. Six scripts still pass `repoRoot` to `createFleetRunner` `[primary: code]`:
    1. `FLEET/run-setup.ts:113` (also `:110` takes raw `values.repo` without `path.resolve`)
    2. `FLEET/run-watch-install.ts:186`
    3. `FLEET/write-heartbeat.ts:30`
    4. `FLEET/write-health-heartbeat.ts:29`
    5. `FLEET/health-site.ts:137`
    6. `FLEET/run-alert-test.ts:88`
  - **Double-relative root cause**: `wranglerBin(root)` in `.claude/skills/_shared/libraries/wrangler-bin.ts:35` returns `path.join(root, 'node_modules', '.bin', 'wrangler')` (relative when `root` is relative!). When `run-setup.ts --repo .` gives `appRoot = "website"`, `wrangler-runner.ts:40-42` calls `Bun.spawn({ cmd: [bin, ...args], cwd: projectRoot })`, so the OS resolves `cmd[0]` relative to `cwd` (`website/website/node_modules/.bin/wrangler`) `[primary: code]`.
  - **Why `#197`'s proof missed it (signpost 6a)**: `admin-emdash-fleet/test/wrangler-pin.test.ts:113-125` only grepped that scripts do not call bare `createWranglerRunner(`; it never constrained the root argument, and the 6 scripts' unit tests inject `fakeRunner` without exercising `main()` or checking `createFleetRunner`'s root `[primary: code]`. Even `issues/chart/emdash-fleet-unattended/CHART.md:23` noted this as Off-route B R4 `[primary: doc]`.
  - **Smallest structural fix**:
    1. Change `createFleetRunner` (`FLEET/libraries/fleet-runner.ts:11`) to accept `(ctx: Pick<SiteContext, "account" | "appRoot">, dryRun = false)` (all 9 callers become `createFleetRunner(ctx)` — shorter, net deletion of args, and passing `repoRoot` becomes a compile error; `run-restore-drill.ts:474` passes `{ account: ctx.account, appRoot: worktree }` where `worktree` is already `appDir` from `:337,380`).
    2. Normalize `repoRoot = path.resolve(site.repo_root)` inside `resolveSite` (`fleet.ts:28`), `path.resolve(values.repo)` in `run-setup.ts:110`, and `path.resolve(root, 'node_modules', '.bin', 'wrangler')` in `wrangler-bin.ts:35`.
    3. Tighten `wrangler-pin.test.ts` so it verifies every fleet script passes `SiteContext`/appRoot (and add a real subfolder-repo test with relative `--repo` for `resolveSite` + `createFleetRunner`).
- **`#906` (`EMDASH_TOKEN` in `<project>/.env` vs repo-root `.env`)**:
  - On `main`: `LAUNCH:448,760,768,811,1179` writes (`setup-claim.playwright.ts:287`) and reads `EMDASH_TOKEN` (and `EMDASH_ADMIN_PASSKEY`) at `path.join(projectRoot, ".env")` (`<appRoot>/.env`). `FLEET/run-health.ts:51,94-99` spawns `health-site.ts` with `cwd: site.repo_root` and `env: childEnv(process.env)` so Bun loads `<repo_root>/.env` (account CF creds). `FLEET/health-site.ts:138` calls `resolveSecret("EMDASH_TOKEN")`, which only checks `process.env` (`_shared/libraries/secret-env/index.ts:50`), missing `<appRoot>/.env` `[primary: code]`. `FLEET/../subroutines/phases/health.md:26` documents loading `EMDASH_TOKEN` from the client repo's `.env` `[primary: doc]`.
  - **Shared cause with `#892`**: Yes — `health-site.ts` ignores `site.appRoot` for both Wrangler (`:137`) and site-scoped `.env` (`:138`). Both resolve cleanly once `site.appRoot` owns app-scoped resources (Wrangler + `EMDASH_TOKEN`) while `site.repo_root` owns repo/account resources (`.spec`, Cloudflare account env).
  - **Smallest change (preferring shared helper + deletion)**: add one `readEnvFileSecret(envPath, envVar)` (with `registerSecret`) to `.claude/skills/_shared/libraries/secret-env/index.ts` (replacing/ready to deduplicate the 5 copy-pasted `.env` parsers in `dev-build-emdash/scripts/{launch-core,verify-first-boot,verify-go-live,verify-client-acceptance,admin-session}.ts` `[primary: code]`). In `health-site.ts:138`, resolve `EMDASH_TOKEN` from `path.join(site.appRoot, ".env")` first, falling back to `resolveSecret("EMDASH_TOKEN")` (`process.env`). Update `health.md:26` to state `<appRoot>/.env` (same as `<repo_root>/.env` when `repo_subdirectory` is `/`). See Fork F1.

### Shared cause C — Access gate token, proof, and recovery (`#901` + `#902` + `#903` + `#904`)
- **`#901` (24h service token + no refresh in recovery)**:
  - On `main`: `GATE:49` defines one `SESSION_DURATION = "24h"` used for both Access apps (`:109,118,125`) and `createAccessServiceToken(..., SESSION_DURATION)` (`:187`). `LAUNCH:985-1014` (`assertRecoveryProbesInert`) probes `RECOVERY_PROBE_ROUTES` with saved `access-gate.credentials.json`; an expired token answers `401`, burning the 5-min budget (`RECOVERY_PROBE_BUDGET_MS = 300_000`) and halting `LAUNCH_RECOVERY_UNSAFE` ("routes never answered inert ... answered 401") without refreshing or naming expiry `[primary: code]`. `CF_REST` has no `refreshAccessServiceToken` `[primary: code]`.
  - Smallest change: see Fork F2 (recommended: add `refreshAccessServiceToken(id)` in `CF_REST` calling `POST /access/service_tokens/${encodeURIComponent(id)}/refresh`, call it in `recoverGateClose` before `assertRecoveryProbesInert`, and name Access auth rejection if a probe still gets `401`/`403`).
- **`#902` (`proveGate` authed probe counts 401 as `"passed"`)**:
  - On `main`: `GATE:281` sets `verdict = (status === 302 && locationHost?.endsWith(".cloudflareaccess.com")) ? "gated" : "passed"`. `GATE:242-246` `satisfied(check, "passed")` returns `check.verdict === "passed"`. Any `401`/`403` from an invalid/revoked/expired service token passes `proveGate` `[primary: code]`.
  - **Crucial nuance**: `proveGate` runs in two modes: (1) `worker` plan on `GET /` BEFORE bring-up (`LAUNCH:684` — origin can return `200` static site OR `404` inert placeholder on rerun after recovery), and (2) `paths` plan (`run-upgrade.ts:1378` `[primary: code]`) with authed `GET /_emdash/admin` (`302` to `/_emdash/admin/login`) and `GET /_emdash/api` (bare prefix — status must be confirmed `404` vs `401` on live EmDash!). See Fork F3.
- **`#903` (`proveGate` proof never written to `access-gate.json`)**:
  - On `main`: `GATE:248-302` `proveGate(record, credentials, deps?)` assigns `record.proofs.prove = proof` in memory (`:300`) and does NOT write disk; compare `openGate` (`:198,202`) and `closeGate` (`:333`) which both take `recordPath` and call `writeGateRecord`. `dev-cf-workers-deploy/scripts/run-access-gate.ts:84-85` manually calls `writeGateRecord` after `proveGate`, whereas `LAUNCH:684` and `run-upgrade.ts:1378` do not `[primary: code]`. If launch crashes before `closeGate`, `access-gate.json` keeps `proofs.prove: null` and `recoverGateClose` later reads and re-saves that `null`.
  - **Smallest change (one home per fact)**: make `proveGate` take `recordPath` (matching `openGate` and `closeGate`) and call `await writeGateRecord(record, recordPath)` at `GATE:300`; delete the manual `writeGateRecord` call in `run-access-gate.ts:85`; pass `recordPath` from `LAUNCH:684` and `run-upgrade.ts:1378` (only 3 production callers total).
- **`#904` (`gate-close-recovery.md` lacks `--registry`)**:
  - On `main`: `.claude/skills/dev-build-emdash/subroutines/launch/gate-close-recovery.md:6-17` lacks `registry_path` (and `project_path`), and `:35` runs `--recover-gate-close --project <project_root> --deploy-config <deploy_config_path> --evidence-dir <evidence_dir>` without `--registry` `[primary: doc]`. `LAUNCH:1381-1384` throws `USAGE: recover needs --registry <path>` whenever no sibling registry exists beside `deploy.yaml` — which is always true in consumer repos (`.spec/workspaces/<ws>/infrastructure/deploy.yaml` vs `.spec/shared/infrastructure/deploy-accounts.yaml`) `[primary: code]`.
  - Smallest change: add `registry_path` (and `project_path`) to `gate-close-recovery.md` frontmatter and `--registry <registry_path>` to `:35` (matching `launch-preflight.md:44`, `launch.md:44`, `go-live-ready.md:41` `[primary: doc]`), plus a doc/CLI parity check in `route-cli.test.ts`.

### Independent reports (`#895`, `#899`, `#907`, `#908`, `#909`, `#911`, `#896`)
- **`#895` (`admin-emdash-fleet` absolute fleet file declared `type: path`)**:
  - On `main`: `.claude/hooks/validation/validate-handoff-schema.ts:773-779` routes `type: path` through `.claude/hooks/infrastructure/path-security.ts:94-107`, which refuses any host-absolute path outside `/.spec/`, `/.claude/`, `/.temp/`, or active workspace `[primary: code]`. Four fleet phases declare the host-external fleet file as `type: path`: `backup.md:9`, `health.md:9`, `schedule-install.md:9` (`fleet_path`), `register.md:12` (`EMDASH_FLEET_FILE`) `[primary: doc]`. **Bonus finding**: `setup.md:9` also declares `repo_root` as `type: path` (`run-setup.ts --repo <repo_root>`), which refuses absolute paths too `[primary: doc]`.
  - Smallest change: change `type: path` -> `type: string` in those 4 (or 5 with `setup.md`) phase frontmatters; `validateStringInput` (`validate-handoff-schema.ts:781-784`) still enforces required non-empty string with zero hook code added. See Fork F4.
- **`#899` (preflight requires `logo.*` while `write-profile.ts` reads `site-chrome.json` `logo.src`)**:
  - On `main`: `LAUNCH:218-233` checks `public/images/brand/` for `/^logo\..+/` and `/^favicon\..+/`, immediately BEFORE calling `collectConvertFitFindings` at `LAUNCH:237-249`, which ALREADY runs `brandFileFindings` (`dev-build-emdash/scripts/lib/convert-fit.ts:121,197-230`) validating `site-chrome.json` `logo.src` under `/images/brand/` exists in `public/` AND `favicon.svg` or `favicon.png` exists — the exact contract `write-profile.ts:366-373` relies on `[primary: code]`. (`LAUNCH:227` also disagreed with `write-profile.ts:372` on `favicon.ico`.)
  - Smallest change: **delete `LAUNCH:218-233`** (and unused `readdir` import at `LAUNCH:30`, update comment at `:13-14`) — net -17 LOC! Update `launch-preflight.test.ts:150-166` to assert `BRAND_FILE_MISSING` / `public/images/brand` and add a test with `<brand>-logo.png` passing preflight. See Fork F5.
- **`#907` (`worker-errors` fails on `clientDisconnected`)**:
  - On `main`: `FLEET/libraries/health-checks.ts:215` filters `group.dimensions?.status !== "success" && (group.sum?.requests ?? 0) > 0`, and `health.md:35` states "Any non-success group with sum.requests > 0 fails" `[primary: code]`, `[primary: doc]`.
  - Smallest change: define `const BENIGN_WORKER_STATUSES = new Set(["success", "clientDisconnected"])` (fail-closed allowlist — any genuine or new CF fault still fails!) in `health-checks.ts:205`, filter `!BENIGN_WORKER_STATUSES.has(group.dimensions?.status ?? "")`, update `observed` text (`:219`) and `health.md:35`, and add unit test in `health-checks.test.ts`.
- **`#908` (first-boot check 5 hardcodes `pages` + `body_prose` + `eyebrow`/`heading`/`subheadline`)**:
  - On `main`: `VFB:862-1051` reads `home` from `page-entry-map.json` (`:874`) and fetches `home` data (`:877`), then hardcodes `["title", "eyebrow", "heading", "subheadline"]` (`:905-909`), pushes 4 `{ _type: "body_prose", body: ... }` blocks (`:912-917`), hardcodes collection `"pages"` (`:926,953,985,997,1021,1047`), and on non-201 logs only the status code without `createText` (`:933-935`) `[primary: code]`. Converted sites built by `build-seed.ts` only register block types/fields present in their composition maps (`lib/block-mapping.ts` `[primary: code]`).
  - Smallest change: target `home.collection` (not hardcoded `"pages"`), clone `liveData` (already satisfies required collection fields for THIS site!), pick/clone a valid block from `liveData.blocks` or local `seed/seed.json` (like `ACC:187-199` already does!), and always include redacted `createText.slice(0, 300)` in failures. See Fork F6.
- **`#909` (acceptance fails on `&` in HTML and does not revert on failure)**:
  - On `main`: `CU:848,853` (`proveServedPage`) uses raw `html.includes(s)` — fails when title/text contains `&` (rendered `&amp;`), `'`, `"`, `<`, `>`. `ACC:144-334` has **zero `try/finally` blocks** across all 6 live mutations (`block-edit` `:150`, `temp draft` `:169`, `add-block` `:200`, `image+media` `:214,283`, `menu-edit` `:313`, `setting-edit` `:326`), so ANY failure leaves live changes on the site `[primary: code]`.
  - Smallest change: fix HTML matching once in `proveServedPage` (`CU:845-855`) via a tiny zero-dep HTML entity decoder (fixes all 5 callers: `ACC`, `VFB`, `spine`, `verify-go-live`, `run-content-fix-apply`), and add one LIFO `cleanups` stack in `ACC` run in a `finally` block covering all 6 mutations. See Fork F7.
- **`#911` (`go-live-ready doc` test red on `main`)**:
  - On `main`: `dev-build-emdash/test/launch-sequence.test.ts:1193-1195` searches `SKILL.md` for a line containing `launch/go-live-ready`, `project_path`, and `registry_path` `[primary: code]`. Commit `e52c06553` intentionally dropped key-inputs/key-outputs columns from all 44 `SKILL.md` catalogs (`git show --stat e52c06553` `[primary: observed]`). `subroutines/launch/go-live-ready.md:6-23,41` still declares `project_path` + `registry_path` and runs `--email-ready --registry <registry_path>`, and `SKILL.md:143,166` still lists `launch/go-live-ready` `[primary: doc]`.
  - Smallest change: update `launch-sequence.test.ts:1193-1195` to assert `SKILL.md` lists `launch/go-live-ready` (keeping the `go-live-ready.md` assertions). See Fork F8.
- **`#896` (alert sender derived by design)**:
  - On `main`: `FLEET/run-watch-install.ts:62` `[primary: code]`. **Not charted** per signposts 3a / N1 (operator close only).

---

## 2. Open forks

### F1 (`#906`): Where is the one home for `EMDASH_TOKEN` on subfolder sites, and who reads it?
- **O1 (pick)**: **`<appRoot>/.env`** (equals `<repo_root>/.env` when `repo_subdirectory === "/"`). `LAUNCH` already writes/reads it (`LAUNCH:760,1179`). Add one `readEnvFileSecret(envPath, key)` in `_shared/libraries/secret-env/index.ts`; `health-site.ts:138` reads `path.join(site.appRoot, ".env")` first, falling back to `process.env.EMDASH_TOKEN` (`resolveSecret`). Update `health.md:26`.
  - *Why*: One home for all app-scoped state (Wrangler + `EMDASH_TOKEN` + `EMDASH_ADMIN_PASSKEY`), supports multiple subfolder workspaces in one repo without token collision, works immediately for already-launched subfolder sites, and aligns with `#892`.
  - *Could break later*: Standalone dev scripts invoked from `repo_root` that call bare `resolveSecret("EMDASH_TOKEN")` without `--client-env` (`ACC:80`, `run-upgrade.ts:522`, `add-offer.ts`, `end-offer.ts`) still need `cwd = appRoot` or explicit `--client-env` on subfolder sites.
- **O2**: Move `EMDASH_TOKEN` (and `EMDASH_ADMIN_PASSKEY`) to `<repo_root>/.env` in `LAUNCH:760,1179`.
  - *Could break later*: Two EmDash workspaces in one repo overwrite each other's `EMDASH_TOKEN`; breaks existing subfolder sites whose `.env` is in `<project>/.env` and requires editing `launch-core.ts` + launch tests.

### F2 (`#901`): How does gate-close-recovery survive a >24h gate?
- **O1 (pick)**: **Refresh the service token in `recoverGateClose`** (`POST /access/service_tokens/{token_id}/refresh` in `CF_REST`, called once before `assertRecoveryProbesInert`), AND make `assertRecoveryProbesInert` (`LAUNCH:1003`) explicitly name Access service-token auth failure on `401`/`403` (fail fast or surface clear diagnosis instead of burning 5 min on "answered 401"). Keep `SESSION_DURATION = "24h"`.
  - *Why*: Works for any gate regardless of age (including already-open >24h gates or multi-day delays), preserves least-privilege 24h token expiry (`access-gate.test.ts:317` `[primary: code]`), and `/refresh` was already proven live by `#901` `[intake]`.
  - *Could break later*: Requires `Access: Service Tokens Edit` permission (already checked by `emdash-profile.ts` since `createAccessServiceToken` needs it) and one new ~8-line method on `CfRestClient` (fake clients in tests only need it when testing recovery).
- **O2**: Separate `TOKEN_DURATION` (e.g., `"8760h"` or `"168h"`) from `SESSION_DURATION` in `GATE:49,187` with no refresh call.
  - *Could break later*: Does not recover a gate left open past the new limit or a manually expired/existing 24h token; still needs the clearer `401` error diagnosis in `assertRecoveryProbesInert`.
- **O3**: Keep 24h and only improve the error message naming token expiry.
  - *Could break later*: Leaves the operator with a repeated manual curl step whenever recovery runs >24h after failure (fails signposts 3a).

### F3 (`#902`): What must a passing authed probe in `proveGate` observe?
- **O1 (pick)**: **Not Access-gated (`302` to `*.cloudflareaccess.com`) AND status not `401` and not `403`** (record `verdict: "denied"` or `"rejected"` in `GateProofCheck` + `access-gate-record.schema.json:60` when `authed && (status === 401 || status === 403)` so the saved proof record never lies `"passed"` on a 401/403 retry attempt).
  - *Why*: Cloudflare Access returns `401`/`403` on rejected service tokens instead of `302`. Crucially, valid authed probes legitimately receive `200` (static site), `302` to `/_emdash/admin/login` (`pathFreezePlan` `/_emdash/admin`), OR `404` (inert placeholder on rerun after recovery, and bare `/_emdash/api` in `pathFreezePlan` — verify once read-only!).
  - *Could break later*: If an origin route probed by `authed: true` itself returns `401`/`403` without an EmDash Bearer token (e.g., if bare `/_emdash/api` returns `401` instead of `404`), `pathFreezePlan` would fail-closed until its authed probe target is checked (which our charting probe catches up front!).
- **O2**: Require `200 <= status < 400` on authed probes.
  - *Could break later*: Breaks rerun-after-recovery (`GET /` hits the inert placeholder returning `404`) and breaks `pathFreezePlan` if `GET /_emdash/api` returns `404`!

### F4 (`#895`): How should `admin-emdash-fleet` declare host-external paths?
- **O1 (pick)**: Change `type: path` -> `type: string` in `backup.md:9`, `health.md:9`, `schedule-install.md:9`, `register.md:12` (and `setup.md:9` `repo_root`).
  - *Why*: Zero changes to global security-sensitive `path-security.ts`; `validateStringInput` (`validate-handoff-schema.ts:781-784`) still enforces required non-empty string.
  - *Could break later*: Does not validate that the string is an absolute path at handoff time (the script immediately validates existence/readable YAML via `readFleet` / `existsSync`).
- **O2**: Add a `path_class: host-absolute` mode to `validate-handoff-schema.ts` and `path-security.ts`.
  - *Could break later*: Expands global hook complexity and weakens the clean invariant "`type: path` means repo-relative" for one operational skill.

### F5 (`#899`): What is the one logo source?
- **O1 (pick)**: **Delete `LAUNCH:218-233`**; let `collectConvertFitFindings` (`convert-fit.ts:197-230` reading `site-chrome.json` `logo.src` + `favicon.{svg,png}`) be the sole source of truth, matching `write-profile.ts:366-373`.
  - *Why*: Pure deletion (-17 LOC), one home per fact, accepts any filename under `public/images/brand/`, and removes a latent favicon mismatch (`favicon.ico`).
  - *Could break later*: None — `launch-preflight.test.ts:150-166` just updates its expected message substring from absolute `brandDir` to `BRAND_FILE_MISSING` / `public/images/brand`.
- **O2**: Force `logo.*` naming in `convert-fit.ts` and `write-profile.ts`.
  - *Could break later*: Breaks every static site whose brand file is `<brand>-logo.png`, requiring manual file copies and colliding with `emdash-static-parity`.

### F6 (`#908`): How does first-boot check 5 handle sites without `body_prose` or `pages`?
- **O1 (pick)**: **Build the fixture from `home.collection` + cloned `liveData` + site schema (`seed/seed.json` / `liveData.blocks`)**, and always log redacted `createText.slice(0, 300)` on non-201.
  - *Why*: `liveData` (already fetched at `VFB:877`) already satisfies every required collection field for THIS site (no hardcoded `eyebrow`/`heading`/`subheadline`), and cloning a block from `liveData.blocks` (or selecting a schema-declared text/markdown block from `seed/seed.json`) guarantees the block type is valid AND renders in the site's Astro template! Test markdown payloads (table/list/link) when the chosen field is markdown/rich text, and always test unicode + multiline + `seo.noIndex` `true -> false` + omitted optional field + publish/serve + delete cleanup.
  - *Could break later*: If a site's chosen non-markdown string field escapes/normalizes newlines in HTML, the served check must match what that field type renders (e.g., unicode + distinct text tokens, plus HTML-decoded matching via `#909`!).
- **O2**: Skip check 5 when the schema lacks `pages` or `body_prose`.
  - *Could break later*: Silently skips field round-trip, `noIndex` boolean round-trip, and publish/serve verification on every converted site without `body_prose`.

### F7 (`#909`): HTML matching in `proveServedPage` + revert scope in `run-acceptance.ts`
- **O1 (pick)**: **Decode HTML entities in `proveServedPage`** (`html.includes(s) || decodeHtmlEntities(html).includes(s)` for both `present` and `absent`, decoding `&lt;`, `&gt;`, `&quot;`, `&apos;`, numeric `&#...;`/`&#x...;`, and `&amp;` last) **AND revert all 6 mutations via one LIFO `cleanups` stack in `finally` in `ACC`**.
  - *Why*: Decoding handles `&amp;`, `&#38;`, `&#39;`, `&#x27;`, `&quot;` uniformly across Astro/Svelte/EmDash renderers and fixes all 5 callers of `proveServedPage`. A LIFO cleanup stack in `ACC` is smaller and cleaner than 6 nested `try/finally` blocks and closes the exact same live-corruption bug on block-edit, draft, add-block, image+media, menu-edit, and setting-edit.
  - *Could break later*: If a revert itself fails inside `finally`, log/attach it without masking the primary error so the operator sees both the cause and any un-reverted state.
- **O2**: Escape `s` (`&` -> `&amp;`) and wrap only `setting-edit` in `try/finally`.
  - *Could break later*: Misses numeric HTML entities (`&#39;`, `&#x27;`, `&#38;`) and leaves 5 other acceptance mutations un-reverted on failure.

### F8 (`#911`): Fix the test vs restore `SKILL.md` vs delete the test
- **O1 (pick)**: **Fix the test** (`launch-sequence.test.ts:1193-1195`): keep the `go-live-ready.md` assertions (`registry_path`, `--email-ready`, `--registry <registry_path>`) and assert `SKILL.md` lists `launch/go-live-ready` without expecting dropped catalog input cells.
  - *Why*: Respects `e52c06553` (44-skill catalog rule, one home per fact) while preserving the regression guard on `go-live-ready.md`.
  - *Could break later*: Nothing.
- **O2**: Restore `project_path`/`registry_path` cells in `SKILL.md`. *Breaks*: violates `e52c06553` repo-wide catalog convention and duplicates subroutine frontmatter.
- **O3**: Delete the test. *Breaks*: drops regression coverage on `go-live-ready.md`'s `--email-ready` / `--registry` contract.

---

## 3. Proof per outcome and outside charting observations

### Deterministic boundary proofs (no live changes, signpost 5a)
- **`#891`**: `dev-cf-workers-deploy/test/emdash-profile.test.ts` — multi-page `listR2Buckets` fixture returning `result_info.cursor` on page 1 -> target bucket on page 2 (empty/absent cursor), plus repeated-cursor termination guard and single-page/dry-run regression.
- **`#892` + `#906`**:
  - `admin-emdash-fleet/test/wrangler-pin.test.ts` — static/wiring proof that every script under `admin-emdash-fleet/scripts` uses `createFleetRunner` with `SiteContext`/`appRoot` (never `repoRoot`), PLUS real temp-dir subfolder repo (`repo_subdirectory: website`, Wrangler shim ONLY in `website/node_modules/.bin/wrangler`) invoked with both absolute and relative `--repo` (proving no `website/website/` doubling!).
  - `admin-emdash-fleet/test/fleet.test.ts` & `health-checks.test.ts` & `run-health.test.ts` — subfolder repo with `EMDASH_TOKEN` ONLY in `website/.env` (and CF creds in `repo_root/.env`), proving `health-site` loads `website/.env`'s token, redacts it via `registerSecret`, and prefers `appRoot/.env` over a different token in `repo_root/.env`.
- **`#895`**: `.claude/hooks/tests/` (existing handoff-schema test suite) — run `validateHandoffSchema` on real handoffs for `admin-emdash-fleet` routes `backup`, `health`, `schedule-install`, `register`, `setup` carrying `/home/operator/.config/emdash-fleet/fleet.yaml` (passes) and `""` (refused).
- **`#907`**: `admin-emdash-fleet/test/health-checks.test.ts` — fixture with `[{ status: "success", requests: 41 }, { status: "clientDisconnected", requests: 4 }]` passes; fixture adding `scriptThrew` / `exceededCpu` / unknown non-benign status still fails.
- **`#901`, `#902`, `#903`, `#904`**:
  - `dev-cf-workers-deploy/test/access-gate.test.ts`: `proveGate` fails (`ACCESS_PROOF_FAILED`) on authed `401` and `403`, passes on authed `200`/`302`/`404` (non-Access), writes `proofs.prove` atomically to `access-gate.json` on disk; `runCheck` still leaves saved `prove` + `close`.
  - `dev-build-emdash/test/launch-sequence.test.ts`: `runLaunch` leaves `access-gate.json` with non-null `proofs.prove` after `proveGate` (even if launch crashes before `closeGate`); `recoverGateClose` calls `refreshAccessServiceToken(record.token_id)` before probing, and surfaces an explicit token-auth failure when probes still return `401`/`403`.
  - `dev-build-emdash/test/route-cli.test.ts`: `gate-close-recovery.md` command includes `--registry` and `cliMain` succeeds with `--registry` when no sibling registry sits beside `deploy.yaml`.
- **`#899` + `#911`**:
  - `dev-build-emdash/test/launch-preflight.test.ts`: site with `/images/brand/brand-logo.png` in `site-chrome.json` (no `logo.*`) passes `runLaunchPreflight`; missing `logo.src` file or missing `favicon.{svg,png}` fails `LAUNCH_PREFLIGHT_FAILED` with `BRAND_FILE_MISSING`.
  - `dev-build-emdash/test/launch-sequence.test.ts -t "go-live-ready doc"`: green.
- **`#908` + `#909`**:
  - `dev-build-emdash/test/first-boot.test.ts`: (1) check 5 against a stub site whose `pages` schema has NO `body_prose` and NO `eyebrow`/`subheadline` (only a custom block type, and a second case where `home.collection !== "pages"`) creates, round-trips, publishes, serves, and deletes cleanly; non-201 failure includes redacted response body; (2) `runAcceptance` against a site whose title has `&` (`"Pain & Vascular"`) rendered as `Pain &amp; Vascular` passes; forced failure on `setting-edit` (and `menu-edit`/`block-edit`/`image-change`) still reverts live state in `finally`.
  - `dev-build-emdash/test/served-page-proof.test.ts`: `proveServedPage` matches `&`, `'`, `"` rendered as `&amp;`, `&#39;`, `&#x27;`, `&quot;` for both `present` and `absent`.

### External operations needing one read-only observation at charting
1. **Cloudflare R2 list pagination + other single-page list endpoints (`#891`)**:
   - *Smallest read-only call*: `GET https://api.cloudflare.com/client/v4/accounts/{account_id}/r2/buckets?per_page=1` (then one follow-up with `?per_page=1&cursor=<returned_cursor>`), plus `GET .../r2/buckets` (confirm default page size & `result_info.cursor` shape/last-page omission), plus one `GET .../workers/scripts` and `GET .../builds/tokens` to record whether either returns `result_info` pagination.
   - *Identity*: `CLOUDFLARE_API_TOKEN` (R2 Read + Workers Read) + `CLOUDFLARE_ACCOUNT_ID` on an account with >=2 R2 buckets (ideal: >20 buckets to confirm default 20-per-page).
2. **Cloudflare GraphQL `workersInvocationsAdaptive` `status` values (`#907`)**:
   - *Smallest read-only call*: `POST https://api.cloudflare.com/client/v4/graphql` running schema introspection on `AccountWorkersInvocationsAdaptiveDimensions` (or 24h grouped `workersInvocationsAdaptive` query on one live worker) to verify exact `status` string literals (`clientDisconnected`, `canceled`?, `scriptThrew` vs `scriptThrewException`).
   - *Identity*: `CLOUDFLARE_API_TOKEN` (Account Analytics Read) + `CLOUDFLARE_ACCOUNT_ID`.
3. **EmDash bare `/_emdash/api` anonymous HTTP status (`#902`)**:
   - *Smallest read-only call*: one unauthenticated `GET https://<live-emdash-site>/_emdash/api` (or local `startLocalEmDash` — zero live credentials needed!) to confirm whether EmDash itself returns `404` or `401` on the bare `/_emdash/api` prefix probed by `pathFreezePlan`.
   - *Identity*: none (public read-only GET or local `workerd` fixture).
4. **EmDash `/_emdash/api/manifest` schema shape & 409 body (`#908`)**:
   - *Smallest read-only call*: **local only** via `startLocalEmDash` on the existing kit fixture (`dev-build-emdash/test/fixture`, no live site or credentials needed) — inspect `GET /_emdash/api/manifest` response shape and one local `POST /_emdash/api/content/pages` with an unknown block type to record the exact 409 error JSON.
5. **Cloudflare Access `/access/service_tokens/{id}/refresh` (`#901`)**:
   - *Note*: `/refresh` is a POST mutation (no live change under signpost 5a). `#901` intake already observed live that `POST /accounts/{id}/access/service_tokens/{id}/refresh` extended an expired token and kept its existing `client_id`/`client_secret` working `[intake]`. Only a read-only `GET /accounts/{id}/access/service_tokens` (or existing recording check) is needed to confirm the REST path prefix and response envelope shape (`{ success: true, result: { id, expires_at, ... } }`).

---

## 4. Proposed leaf split

Five leaves with clean file ownership; four can run in parallel immediately, and the red test on `main` (`#911`) clears in Leaf 2 with zero external waits.

| Leaf | Reports | Owned surfaces | Dependencies |
|---|---|---|---|
| 1. `cf-r2-list-pagination` | `#891` | `CF_TR`, `CF_REST` (delete `CfResponse`, paginate `listR2Buckets` + any audited list), `emdash-profile.test.ts` | None |
| 2. `launch-preflight-logo-and-doc-test` | `#899`, `#911` | `LAUNCH:218-233` deletion, `launch-preflight.test.ts`, `launch-sequence.test.ts:1183-1196` | None (turns `main` green fast) |
| 3. `access-gate-proof-and-recovery` | `#901`, `#902`, `#903`, `#904` | `GATE`, `access-gate-record.schema.json`, `CF_REST` (`refreshAccessServiceToken`), `run-access-gate.ts`, `LAUNCH` (`proveGate` path + `recoverGateClose`), `run-upgrade.ts`, `gate-close-recovery.md`, `access-gate.test.ts`, `launch-sequence.test.ts`, `route-cli.test.ts` | Blocked-by Leaf 1 (`CF_REST`) and Leaf 2 (`LAUNCH`, `launch-sequence.test.ts`) for clean merges only |
| 4. `fleet-subfolder-and-health` | `#892`, `#895`, `#906`, `#907` | `_shared/libraries/wrangler-bin.ts`, `_shared/libraries/secret-env/index.ts`, `admin-emdash-fleet/scripts/**`, `admin-emdash-fleet/subroutines/phases/{backup,health,register,schedule-install,setup}.md`, `admin-emdash-fleet/test/**`, hook handoff test | None (disjoint files) |
| 5. `first-boot-and-acceptance` | `#908`, `#909` | `VFB`, `CU` (`proveServedPage`), `ACC`, `served-page-proof.test.ts`, `first-boot.test.ts` | None (disjoint files) |

- **Not charted / close**: `#896` — states no defect ("This is not a failure"), recorded only, operator close under Needs N1.

---

## 5. Pitfalls over the work's lifetime and what removes each

1. **Another `#197`-style partial fix on `admin-emdash-fleet` scripts**: Any new fleet script calling `createFleetRunner(..., repoRoot)` would silently regress subfolder sites.
   - *Removal*: Change `createFleetRunner` to accept `Pick<SiteContext, "account" | "appRoot">` (type-level prevention) + enforce in `wrangler-pin.test.ts` across all `admin-emdash-fleet/scripts/*.ts`.
2. **Relative `--repo` path doubling in `wrangler-bin` / `fleet.ts`**: Even with `ctx.appRoot`, a relative `--repo .` makes `wranglerBin` return `website/node_modules/.bin/wrangler` while `cwd` is `website`.
   - *Removal*: `path.resolve(...)` inside BOTH `resolveSite` (`fleet.ts:28`) and `wranglerBin` (`wrangler-bin.ts:35`), plus a relative-`--repo` test.
3. **`proveGate` breaking rerun-after-recovery or `pathFreezePlan` (`#902`)**: Checking `status === 200` or `status < 400` on authed probes breaks inert placeholder `404` and bare `/_emdash/api` `404`.
   - *Removal*: Reject `401`/`403` (and Access `302`) specifically, verify bare `/_emdash/api` status at charting, and add explicit `404`-placeholder and `302`-login authed-probe tests in `access-gate.test.ts`.
4. **Infinite loop in cursor pagination (`#891`)**: A misbehaving API or stub returning the same `result_info.cursor` forever hangs bring-up/fleet setup.
   - *Removal*: Track `seenCursors` (or require `nextCursor !== cursor` and `nextCursor.length > 0`) and test repeated-cursor termination.
5. **Double-decoding HTML entities in `proveServedPage` (`#909`)**: Decoding `&amp;` before `&lt;` turns `&amp;lt;` into `<` (false positive/negative).
   - *Removal*: Single-pass regex entity replacement (not chained `.replaceAll`!) tested with `&amp;`, `&#38;`, `&#39;`, `&#x27;`, `&quot;`, and literal `&amp;lt;`.
6. **Masked primary errors when `run-acceptance.ts` revert fails in `finally` (`#909`)**: Throwing inside `finally` hides the original acceptance failure (e.g., why `setting-edit` failed).
   - *Removal*: Catch per-cleanup errors inside `finally`, collect them, and append `revert-failed: ...` to the primary error (or throw them only when the body succeeded).
7. **Schema-built check 5 (`#908`) assuming every site's text field renders raw markdown**: On a site whose only block text field is plain string (not markdown/portableText), asserting rendered HTML for markdown table/list/link syntax may fail or differ.
   - *Removal*: Inspect field type from `seed/seed.json` (or `liveData` shape) so markdown-specific assertions run on markdown/rich-text fields while unicode + multiline + `noIndex` + publish/serve + delete run on every site.
8. **Silent token leak or wrong-site token in multi-workspace repos (`#906`)**: Reading `appRoot/.env` without `registerSecret` could leak `EMDASH_TOKEN` in health error messages; letting `repo_root/.env` beat `appRoot/.env` breaks multi-site repos.
   - *Removal*: Centralize `readEnvFileSecret` in `_shared/libraries/secret-env/index.ts` (always calls `registerSecret`) and check `appRoot/.env` before `process.env` in `health-site.ts`.
9. **Other `dev-build-emdash` scripts reading bare `process.env.EMDASH_TOKEN` on subfolder sites (`#906` follow-on)**: `ACC`, `run-upgrade.ts`, `add-offer.ts`, `end-offer.ts` read `process.env.EMDASH_TOKEN` without `appRoot` resolution; note in `health.md` / leaf brief as known boundary (not silently widened into unrelated scripts unless needed).
