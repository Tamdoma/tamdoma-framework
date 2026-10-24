# Plan: hosting-inventory

Debate off (`debate: "no"`); synthesized directly from `brief.md` and `design.md`. Design wins where they diverge. Grant (readiness.yaml): disposable D1 `probe-<YYYYMMDD>-ledger-<n>` create/schema/query/delete in the ledger account, max 3 per pass, one alive at a time; permanent `tamdoma-hosting-ledger` (uuid `8e52253b-504c-45ab-98e1-5865c42fcae1`) gets schema + import + SELECT only, once, for criterion 7. Both env values are present (`akrogon status` shows no `Missing:` lines).

## Decisions

- D1 — Library shape. New `.claude/skills/_shared/libraries/hosting-ledger/` owns `index.ts` (client, schema, import, assign, release, list, network-key derivation) and `cli.ts` (thin argv wrapper over library commands). One `HostingLedger` value is the injectable boundary; production construction is lazy.
- D2 — Transport. All D1 traffic through `requestCf` (`.claude/skills/_shared/libraries/cf-transport/index.ts`). Live client resolves the database by name via `GET /accounts/<id>/d1/database?name=` and calls `POST /accounts/<id>/d1/database/<uuid>/query`. Test/database lifecycle uses `POST /d1/database`, `DELETE /d1/database/<uuid>`, `GET /d1/database/<uuid>`.
- D3 — Injectable `HostingLedger` surface: `ensureSchema()`, `importSheet(rows: CsvRow[]): ImportCounts`, `assign(networkKey: string, sites: {site_id, pinnedAccountId: string|null}[]): AssignmentRow[]`, `release(networkKey, siteId, ref)`, `listAccounts()`, `assignmentsFor(networkKey)`. Two conforming doubles: `memoryHostingLedger()` backed by `bun:sqlite` (real SQL semantics for offline tests), and the production D1 client. `runInit` gains `deps?: { hosting?: HostingLedger; networkKey?: string }`; production creates the client and derives the key only inside the fresh-ledger path. The existing-ledger path returns before either is touched.
- D4 — Env. `TAMDOMA_LEDGER_CF_ACCOUNT_ID`, `TAMDOMA_LEDGER_D1_TOKEN` read on first client use, not import. Missing halts `HALT: INIT_HOSTING_LEDGER_ENV: <NAME>` (or the CLI's `HOSTING_LEDGER_ENV: <NAME>`) before any request or write.
- D5 — `network_key` = `<owner/repo>/<network_id>`; owner/repo from `git remote get-url origin` in `repoRoot()`, normalizing `https://…[/]`, `git@host:…`, and `.git` suffixes. Library exports `networkKeyForOrigin(originUrl, networkId)`; init calls it with the resolved origin. A repo without an origin halts `INIT_HOSTING_ORIGIN` on the fresh path only.
- D6 — Schema (verbatim from brief): `accounts(account_id TEXT NOT NULL PRIMARY KEY, label TEXT NOT NULL UNIQUE, account_id_env TEXT NOT NULL, api_token_env TEXT NOT NULL, other_sites INTEGER NOT NULL CHECK (other_sites >= 0), enabled INTEGER NOT NULL CHECK (enabled IN (0,1)), source TEXT NOT NULL, observed_at TEXT NOT NULL)`; `assignments(network_key TEXT NOT NULL, site_id TEXT NOT NULL, account_id TEXT NOT NULL REFERENCES accounts(account_id), legacy INTEGER NOT NULL CHECK (legacy IN (0,1)), assigned_at TEXT NOT NULL, released_at TEXT, release_ref TEXT, PRIMARY KEY (network_key, site_id))`; `CREATE UNIQUE INDEX IF NOT EXISTS assignments_fresh_unique ON assignments(network_key, account_id) WHERE legacy = 0`. Created by `ensureSchema()` at client open (idempotent).
- D7 — `importSheet`: CSV parsed by moving the existing `parseCsv` (`test-audit-technical-seo/scripts/lib/parse-csv.ts`) into `_shared/libraries/parse-csv.ts` with the old file re-exporting it. Per `account_id` upsert: `label`=`account_name`, `account_id_env`=`CF_<first8 upper>_ACCOUNT_ID`, `api_token_env`=`CF_<same>_API_TOKEN`, `other_sites`=0, `source`='sheet'; `enabled` = 1 for `status=active` else 0, never raising an existing 0 to 1 on reimport. Each row becomes `legacy/<network_label>`/`website`/`account_id`/`legacy=1`. Empty `network_label`: no assignment, `enabled=0`, counted as reported. Identical reimport is a no-op; a row whose stored account state, assignment account, legacy flag or release state conflicts halts naming the row. Import refuses to add a legacy row to a `legacy/<label>` key holding fresh (`legacy=0`) rows. Counts only: accounts, enabled accounts, legacy assignments, networks, reported rows.
- D8 — `assign` contract: caller validates pins first (label→account read; disabled → `INVALID_HOSTING_LABEL`; duplicate pinned account → halt) before any write. One `/query` batch, statements ordered pinned-first then unpinned in config order. Statement 0 carries `CASE WHEN EXISTS (SELECT 1 FROM assignments WHERE network_key = ?) THEN NULL ELSE <value> END`; later statements carry no guard. Pinned statements bind the account id; unpinned statements compute `(SELECT account_id FROM accounts a WHERE enabled=1 AND a.account_id NOT IN (SELECT account_id FROM assignments WHERE network_key=? AND released_at IS NULL) ORDER BY other_sites + (SELECT COUNT(*) FROM assignments x WHERE x.account_id=a.account_id AND x.released_at IS NULL), a.account_id LIMIT 1)`. `account_id NOT NULL` makes NULL roll back the batch. Each statement binds ≤ 6 params. `assign` returns rows plus `paramCounts: number[]` per statement for criterion 3's per-statement bound check.
- D9 — Adopt-on-conflict: `assign` sends the batch unconditionally. On failure or a transport error after send, it reads stored rows: adopt iff site set equals request, every pinned site resolves to the same stored account, and no stored row has `released_at`; else halt. Post-success verification of returned rows.
- D10 — `release`: `UPDATE assignments SET released_at=?, release_ref=? WHERE network_key=? AND site_id=?` issued with `retries: 0` through `requestCf`, then a read verifies the state. Unknown row → halt. Stored `released_at`+same `release_ref` → success no-op. Different `release_ref` → halt. On transport error, the verifying read reconciles: matching committed release → success; different ref → halt; unreleased → rethrow. Never deletes.
- D11 — init rewiring (fresh-ledger path, `init.ts` where the pool-local loop sits at :155-215): order = config validation → deferred-domain check for every site → pin resolution (`cf_hosting_label`→account, disabled→`INVALID_HOSTING_LABEL`, two pins sharing an account halts) → one `assign` batch → write `infrastructure.cf_hosting_pool` entries `{cf_hosting_label: label, account_id, account_id_env, api_token_env}` from ledger rows and merge labels into `per_site_overrides` → `assertValidSatelliteConfig` → collision check retained → atomic `writeJsonAtomic` → `config_hash` over labeled config → seeds → ledger with `hosting_network_key`. The pool-local selection loop is deleted; the labeled-config publication and hash semantics are unchanged.
- D12 — Ledger field: `hosting_network_key?: string` on `NetworkLedger` (`satellite-ledger.ts:65`) and optional in `schemas/ledger.schema.json` top-level properties. Absent = today's path everywhere.
- D13 — Teardown: `Ledger` interface gains `hosting_network_key?: string`; `buildCfWorkerDeleteHandoff` adds optional `hosting_network_key` and `cf_account_id` (from `workerDeployCredentialsForSite` reading `deploy_log.cf_account_id`) to `CfWorkerDeleteHandoff.inputs`. `run-delete-worker.ts`: after the successful DELETE, write the delete log first, then iff `hosting_network_key` present call `release(hosting_network_key, site_id, `worker-delete:${cf_account_id}/${worker_name}`)` with `retries: 0` + reconcile. A rerun after lost response replays delete (`already_absent`/10007 → success), rewrites the log, and the same-ref release no-ops. Pages archive unchanged.
- D14 — Readers unchanged: `pickHostingAccount` returns the sticky label first and `assignedHostingAccounts` inherits it; init-written labels make both resolve the frozen accounts. Criterion 5 proves by test.
- D15 — Docs: rewrite `arch-plan-satellite-network/SKILL.md` Route init paragraph (env invocation, ledger assign order, `hosting_network_key`, import/list/release commands); rewrite `runbook.md:13` pool paragraph (ledger, env-file command, import/list/release, `release legacy/<label> <website>`). `cli.ts` self-documents via usage text. No other doc.
- D16 — Tests red-first committed before product code: `hosting-ledger/live.test.ts` (criteria 1,2,2a,3,6-release), `hosting-ledger/offline.test.ts` (release edge semantics + in-memory double self-check), `arch-plan-satellite-network/test/init.test.ts` extensions (criteria 4,5), `arch-plan-satellite-network/test/init-preload.ts` (spawn mock), `admin-satellite-network-decommission/test/delete-worker-hosting.test.ts` (criterion 6 teardown), `delete-worker-preload.ts` (stub fetch + in-memory ledger). Criterion 7 is proofed by a live `import-sheet`+`list` invocation, not a committed test.
- D17 — Spawned-CLI mocking: `--preload init-preload.ts` uses `mock.module` on `hosting-ledger/index.ts` to return the in-memory client and fixture origin (verified: `mock.module` intercepts under `bun --preload`). In-process `runInit` gets `deps.hosting` directly. `run-delete-worker.ts` tests preload a module substituting `fetch` and `requestCloudflareWorkersApi`/`requestCf` behavior.
- D18 — `run-delete-worker` reads the ledger env lazily through the same client factory; missing env names halt by name. It needs `hosting_network_key` + account id; both come from the handoff, not re-derived.

## Read-first

- `.claude/skills/_shared/libraries/cf-transport/index.ts` (requestCf contract, retry semantics)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`repoRoot()`)
- `.claude/skills/_shared/libraries/secret-env/index.ts` (secret registration/redaction)
- `.claude/skills/arch-plan-satellite-network/scripts/init.ts` (fresh/existing paths, lines 110-270)
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (types, `assertValidSatelliteConfig`, `updateNetworkLedger`)
- `.claude/workspaces/seo/satellite-network/lib/network-paths.ts` (`networkControlRoot`, ledger path)
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` (ledger schema)
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (config schema)
- `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts` (:200-240 handoff types, :410-432 context, :648-675 `buildCfWorkerDeleteHandoff`, :795-802 `deleteCfWorker`, :833+ stage 2 rerun)
- `.claude/skills/admin-satellite-network-decommission/scripts/run-delete-worker.ts` (whole file)
- `.claude/skills/dev-cf-pages-deploy/subroutines/prep/pick-hosting-account/index.ts` (whole file)
- `.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts` (`assignedHostingAccounts` :87-113)
- `.claude/skills/test-audit-technical-seo/scripts/lib/parse-csv.ts` (parser to move)
- `.claude/skills/arch-plan-satellite-network/test/init.test.ts` (whole file; extends)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`execNetworkInit` :209-216)
- `.claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts` + `fixtures/peer-skill-mocks/cf-workers-delete-mock.ts` (handoff contract the mock consumes)
- `learnings/LESSONS.md` (CLAUDE_PROJECT_DIR/git-checkout guard; bun test `./` prefix; in-memory vs real D1)

## Interfaces

- `HostingLedger` — `{ ensureSchema(): Promise<void>; importSheet(rows): Promise<ImportCounts>; assign(networkKey, sites): Promise<{rows: AssignmentRow[]; paramCounts: number[]}>; release(networkKey, siteId, ref): Promise<'released'|'noop'>; assignmentsFor(networkKey): Promise<AssignmentRow[]>; listAccounts(): Promise<AccountRow[]> }` in `hosting-ledger/index.ts`. `memoryHostingLedger()` returns the same interface on `bun:sqlite`.
- `runInit(cli, deps?)` — `deps.hosting?: HostingLedger`, `deps.networkKey?: string`.
- `buildCfWorkerDeleteHandoff` — adds `hosting_network_key?: string`, `cf_account_id: string` to `inputs`; `CfWorkerDeleteHandoff` + mock contract + `run-delete-worker.ts` handoff type updated together.
- `hosting cli` — `bun --env-file=<fw>/.env <fw>/.claude/skills/_shared/libraries/hosting-ledger/cli.ts <import-sheet <csv>|assign|release <network_key> <site_id> --ref <evidence>|list [--network <network_key>]>`.
- Moved `parseCsv` — `.claude/skills/_shared/libraries/parse-csv.ts` (moved), `test-audit-technical-seo/scripts/lib/parse-csv.ts` (re-export, callers unchanged).

## Waves

### Wave 1 — red tests (commit before product code)

- U1 (hosting-ledger): `live.test.ts`, `offline.test.ts`. Owns `.claude/skills/_shared/libraries/hosting-ledger/`, `.claude/skills/_shared/libraries/parse-csv.ts`, `package.json` test entry. No prerequisites.
- U2 (init): `init.test.ts` extensions + `init-preload.ts`. Owns `init.test.ts`, `test/init-preload.ts`. No prerequisites (tests reference not-yet-written exports; that is the red state).
- U3 (teardown): `delete-worker-hosting.test.ts` + `delete-worker-preload.ts`. Owns both files. No prerequisites.

### Wave 2 — hosting-ledger library

- U4 (hosting-ledger implementation): `index.ts`, `cli.ts`, `parse-csv.ts` move. Prerequisite: U1. Owns `.claude/skills/_shared/libraries/hosting-ledger/index.ts`, `cli.ts`, `.claude/skills/_shared/libraries/parse-csv.ts`, `test-audit-technical-seo/scripts/lib/parse-csv.ts` (re-export).

### Wave 3 — consumers

- U5 (init + ledger field): `init.ts` rewiring, `satellite-ledger.ts` `hosting_network_key`, `schemas/ledger.schema.json`, `satellite-network-config.schema.json` only if the label write path needs it (already schema-allowed — inspect, change only if needed). Prerequisite: U2 + U4 (needs `HostingLedger`/`InitDeps` types). Owns `init.ts`, `satellite-ledger.ts`, `schemas/ledger.schema.json`, `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`execNetworkInit` deps wiring).
- U6 (teardown implementation): `teardown-core.ts` handoff, `run-delete-worker.ts` release call, `test/fixtures/peer-skill-mocks/cf-workers-delete-mock.ts` contract update. Prerequisite: U3 + U4. Owns `teardown-core.ts`, `run-delete-worker.ts`, the mock.

### Wave 4 — docs

- U7: `arch-plan-satellite-network/SKILL.md` Route init + `runbook.md` pool paragraph. Prerequisite: U4 + U5. Owns the two docs.

Waves: W1 = {U1,U2,U3} disjoint paths (already drafted, uncommitted — implement commits them red); W2 = {U4}; W3 = {U5,U6} disjoint paths; W4 = {U7}. No shared test resource between U5 and U6 (different temp dirs, no shared D1).

Serial-solo check: not serial — waves hold 3, 1, 2, 1.

## Done-criteria → tests, commands, deliberate breaks

Every criterion test runs under `akrogon run-check --name <label> -- <cmd>` and is committed red first. Live commands use `bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env`.

- Criterion 1 (import fixture CSV): `hosting-ledger/live.test.ts` case "import fixture CSV: 5 accounts, 6 legacy rows, K5 disabled; reimport no-op; changed row halts; K5-active reimport keeps disabled". Command: `akrogon run-check --name c1-import -- bun --env-file=<fw>/.env test ./.claude/skills/_shared/libraries/hosting-ledger/live.test.ts -t "import fixture"`. Size: minutes. Rerun trigger: import or schema change; the disposable D1 is the fixture.
- Criterion 2 (assign): same file cases "pin last → K1 pinned, K3+K4 unpinned, never K2/K5", "retry same adopts", "retry changed pin halts", "retry different sites halts", "concurrent disjoint leaves one network", "5-site 4-account halts INIT_HOSTING_POOL_EXHAUSTED", "pin K5 halts", "direct duplicate-pin INSERT fails partial index". Command: `-t "assign"`. Size: minutes.
- Criterion 2a (pin-last ordering): "pin-last ordering" on a second disposable D1 seeded KA 0/KB 1/KC 2; last-in-config pin on KA → pinned gets KA, unpinned gets KB. Command: `-t "pin-last"`. Size: minutes.
- Criterion 3 (bound params): "30-site assign, each statement < 100 bound params" asserts `paramCounts.every(n => n <= 100)` and `paramCounts.reduce > 100` on the third disposable D1. Command: `-t "bound params"`. Size: minutes.
- Criterion 4 (init offline): `init.test.ts` new cases: "in-memory ledger writes pool+labels+hosting_network_key+config_hash", "deferred domain halts with zero assign calls", "missing env halts by name", "crash-after-commit rerun adopts rows", "existing ledger makes no request", "different cwd same network_key" (spawned CLI case extended). Command: `akrogon run-check --name c4-init -- bun test ./.claude/skills/arch-plan-satellite-network/test/init.test.ts`. Size: seconds.
- Criterion 5 (producer→reader): `init.test.ts` case "assignedHostingAccounts + pickHostingAccount return stored account_ids; drift halts fire". Command: `akrogon run-check --name c5-readers -- bun test ./.claude/skills/arch-plan-satellite-network/test/init.test.ts -t "producer to reader"`. Size: seconds.
- Criterion 6 (release + teardown): `live.test.ts` "release marks; next assign counts free; same-ref noop; different-ref halts; unknown halts" plus `delete-worker-hosting.test.ts` "confirmed delete releases; failed delete does not; committed release + 5xx recovers; crash before log recovers; ledger without field releases nothing". Commands: `-t "release"` and `akrogon run-check --name c6-teardown -- bun test ./.claude/skills/admin-satellite-network-decommission/test/delete-worker-hosting.test.ts`. Size: minutes + seconds.
- Criterion 7 (live import): `akrogon run-check --name c7-live-import -- bun --env-file=<fw>/.env .claude/skills/_shared/libraries/hosting-ledger/cli.ts import-sheet /home/ivan/Downloads/accounts.csv` then `list`; assert 19 accounts, 19 enabled, 80 legacy, 8 networks, and `list` reads back. Size: minutes. This is the one permanent-DB write.
- Criterion 8 (suites + deliberate breaks): `akrogon run-check --name suites -- sh -c 'bun run test:satellite-network-plan && bun run test:satellite-fixture-network && bun run test:satellite-network-decommission && bun run test:cf-domain-purchase && bun run test:cf-pages-deploy && bun --env-file=<fw>/.env test ./.claude/skills/_shared/libraries/hosting-ledger/'`. Deliberate breaks (each one red, recorded in report): (a) remove the whole-network guard `CASE WHEN EXISTS…` → criterion 2 concurrent/disjoint case goes red; (b) drop the partial unique index → the direct duplicate-pin insert case goes red; (c) put unpinned inserts before pinned → criterion 2a goes red. Size: minutes per break.
- Criterion 9 (cleanup): each live test's `afterAll` deletes its disposable D1 and GETs 404 code 7404; failure path uses `try/finally`. Verified by the same live-test run output. Size: seconds.

## Draft artifacts written this pass (moved out of the worktree, uncommitted)

The red-first tests and spawn preloads are drafted under `implementation/draft-tests/` for implement to restore, review and commit red before product code:

- `implementation/draft-tests/init.test.ts.patch` — full rewrite of the hosting tests + criteria 4/5
- `implementation/draft-tests/.claude/skills/_shared/libraries/hosting-ledger/` — `live.test.ts` (criteria 1,2,2a,3,6-release) and `offline.test.ts`
- `implementation/draft-tests/.claude/skills/arch-plan-satellite-network/test/init-preload.ts`
- `implementation/draft-tests/.claude/skills/admin-satellite-network-decommission/test/delete-worker-hosting.test.ts` and `delete-worker-preload.ts`

Restore with `git apply implementation/draft-tests/init.test.ts.patch` and `cp -r implementation/draft-tests/.claude/ .claude/`.

Red evidence recorded (all fail on the missing library/module, as intended):
- `check plan-red-hosting-ledger: 1` — `implementation/check-plan-red-hosting-ledger-1792434650377-2989559.log`
- `check plan-red-init: 1` — `implementation/check-plan-red-init-1792434650486-2989658.log`
- `check plan-red-delete-worker: 1` — `implementation/check-plan-red-delete-worker-1792434650655-2989768.log`

## Restart boundaries

Each live criterion is one `bun test -t` invocation: a rerun creates a fresh disposable D1, seeds, proves, deletes. No state persists between reruns except the permanent database (untouched except criterion 7). Offline tests are idempotent. If a pass dies mid-run, the next `bun test` reruns cleanly; a leftover `probe-*-ledger-*` is deleted before continuing.

## Docs affected

- `.claude/skills/arch-plan-satellite-network/SKILL.md` — Route init paragraph rewritten for ledger assign.
- `.claude/workspaces/seo/satellite-network/runbook.md` — pool paragraph rewritten for ledger + env-file invocation.
- `.claude/skills/_shared/libraries/hosting-ledger/cli.ts` — usage text (self-documenting).
- No consumer-repo, agent or other doc touched.

## Implementation notes

- 2026-10-19 check.fix: proof-command correction for criterion 3. The planned filter `-t "bound params"` selects no test (Bun exits 1: `regex "bound params" matched 0 tests`; recorded in `check-review-b-bound-filter-1792438253952-3595453.log`). The live test's title is "bound parameters: a 30-site batch exceeds 100 total while each statement stays under (c3)". Corrected command: `akrogon run-check --name c3-bound -- sh -c 'bun --env-file=/home/ivan/Work/infra/tamdoma/framework/.env test ./.claude/skills/_shared/libraries/hosting-ledger/live.test.ts -t "bound parameters"'`. Equivalence: same test file, same test, same assertions and fixture scope; only the -t substring matches the title's actual wording. The whole-file criterion-8 suites command also selects it.
