# Brief 1 — hosting-ledger library (U4)

## 1. Goal

Implement `.claude/skills/_shared/libraries/hosting-ledger/` (`index.ts` + `cli.ts`) and move `parseCsv` into `_shared`. Plan decisions D1-D10, D16, D17. This library is the leaf's only D1 boundary: the team ledger on Cloudflare D1 via the REST `/query` endpoint through `requestCf`.

## 2. Acceptance criteria

From the leaf plan's done-criteria (proved by A later; your bar is the exported interface + the memory double making the offline tests green):

- `HostingLedger` interface: `{ ensureSchema(): Promise<void>; query(sql: string, params?: readonly unknown[]): Promise<unknown[]>; importSheet(csvText: string): Promise<ImportCounts>; assign(networkKey: string, sites: ReadonlyArray<{site_id: string; pinnedAccountId: string | null}>): Promise<{rows: AssignmentRow[]; paramCounts: number[]}>; release(networkKey: string, siteId: string, ref: string): Promise<'released' | 'noop'>; assignmentsFor(networkKey: string): Promise<AssignmentRow[]>; listAccounts(): Promise<AccountRow[]> }`.
- `ImportCounts` = `{ accounts, enabledAccounts, legacyAssignments, networks, reportedRows }` (all numbers).
- `AccountRow` = `{ account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at }`; `AssignmentRow` = `{ network_key, site_id, account_id, legacy, assigned_at, released_at, release_ref }`.
- Exports: `createHostingLedger(opts?: { accountId?: string; apiToken?: string; databaseId?: string })` (production D1 client; env `TAMDOMA_LEDGER_CF_ACCOUNT_ID`/`TAMDOMA_LEDGER_D1_TOKEN` read lazily, missing halts naming the var; `databaseId` defaults to lookup by name `tamdoma-hosting-ledger`), `memoryHostingLedger()` (same interface on `bun:sqlite`), `networkKeyForOrigin(originUrl, networkId)`, `resolveConsumerOrigin()`, `createDisposableLedgerDb()`, `dropLedgerDb(uuid)`, `getLedgerDb(uuid)` (returns `null` on 404 code 7404, rethrows else), `DisposableDb` type.
- Schema, verbatim (idempotent `ensureSchema`): `accounts(account_id TEXT NOT NULL PRIMARY KEY, label TEXT NOT NULL UNIQUE, account_id_env TEXT NOT NULL, api_token_env TEXT NOT NULL, other_sites INTEGER NOT NULL CHECK (other_sites >= 0), enabled INTEGER NOT NULL CHECK (enabled IN (0,1)), source TEXT NOT NULL, observed_at TEXT NOT NULL)`; `assignments(network_key TEXT NOT NULL, site_id TEXT NOT NULL, account_id TEXT NOT NULL REFERENCES accounts(account_id), legacy INTEGER NOT NULL CHECK (legacy IN (0,1)), assigned_at TEXT NOT NULL, released_at TEXT, release_ref TEXT, PRIMARY KEY (network_key, site_id))`; `CREATE UNIQUE INDEX IF NOT EXISTS assignments_fresh_unique ON assignments(network_key, account_id) WHERE legacy = 0`.
- `importSheet(csvText)` over the moved `parseCsv` header `account_id,account_name,website,network_label,status`: per-account upsert (label=account_name, `account_id_env`/`api_token_env` = `CF_<first8 upper>_ACCOUNT_ID`/`_API_TOKEN`, other_sites 0, source 'sheet', enabled 1 iff status `active`, never re-enable a stored 0); each row → assignment `('legacy/<network_label>', website, account_id, legacy=1)`; empty `network_label` → no assignment + enabled=0 + counted reported; identical reimport no-op; conflicting stored account/assignment/legacy/release state → throw naming the row; refuse legacy insert into a `legacy/<label>` key holding `legacy=0` rows; return the counts.
- `assign`: one atomic batch (D1 `batch` or `/query` transaction semantics — see read-first), statements pinned-first then unpinned in input order; statement 0's value is `CASE WHEN EXISTS (SELECT 1 FROM assignments WHERE network_key=?) THEN NULL ELSE <value> END`; pinned statements bind the resolved account id; unpinned use the score subquery `ORDER BY other_sites + unreleased assignment count, account_id LIMIT 1` excluding accounts already in this network's unreleased rows; `account_id NOT NULL` rolls back on NULL. On failure or transport error, read stored rows: adopt iff site set matches and every pinned site resolves to the same stored account and no row is released; else throw. Return `{rows, paramCounts}` (paramCounts = bound params per statement).
- `release`: `UPDATE assignments SET released_at=?, release_ref=? WHERE network_key=? AND site_id=?` with `retries: 0`, then verify by read; unknown → throw; stored released_at + same ref → `'noop'`; different ref → throw; on transport error reconcile by read (committed same-ref → `'noop'`, different ref → throw, unreleased → rethrow). Return `'released' | 'noop'`.
- `cli.ts` commands: `import-sheet <csv>`, `release <network_key> <site_id> --ref <evidence>`, `list [--network <network_key>]`, `assign` is intentionally NOT a CLI command (init owns it). Usage text prints commands on no/unknown arg. `list` prints label, account_id, enabled, score (other_sites + unreleased rows), networks per account; `--network` prints that key's rows.
- `memoryHostingLedger()` implements the same semantics on `bun:sqlite` so `offline.test.ts` passes unchanged.

## 3. Read-first list

- `.claude/skills/_shared/libraries/hosting-ledger/live.test.ts` + `offline.test.ts` (committed tests — your contract; do not edit)
- `.claude/skills/_shared/libraries/cf-transport/index.ts` (`requestCf`, `CfTransportError`)
- `.claude/skills/_shared/libraries/repo-paths/index.ts` (`repoRoot`)
- `.claude/skills/test-audit-technical-seo/scripts/lib/parse-csv.ts` (parser to move)
- `ponytail.md` in this skill folder
- D1 REST reference (already proven, issues/chart/satellite-hosting-assignment/forks/hosting-assignment.md Proof records): `GET /accounts/<id>/d1/database?name=`, `POST /accounts/<id>/d1/database/<uuid>/query` body `{sql, params}` or batch `[{sql, params}]`, `POST /d1/database`, `DELETE /d1/database/<uuid>`, `GET /d1/database/<uuid>`.

## 4. Change list and needed interfaces

- NEW `.claude/skills/_shared/libraries/hosting-ledger/index.ts` — all of the above.
- NEW `.claude/skills/_shared/libraries/hosting-ledger/cli.ts` — thin argv wrapper.
- NEW `.claude/skills/_shared/libraries/parse-csv.ts` — moved parser.
- EDIT `.claude/skills/test-audit-technical-seo/scripts/lib/parse-csv.ts` — replace contents with `export { parseCsv } from "../../../_shared/libraries/parse-csv";` (keep the file as re-export so its callers are untouched).
- You own only these paths. No other file changes. `query` may be a public method; live tests call it to seed.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — a wrong/red planned test is a mismatch, return it.
- Do NOT write `.env` or read/print env values — consume `TAMDOMA_LEDGER_*` only via `process.env` inside the client.
- Do NOT add a Worker, wrangler subprocess, or any Cloudflare SDK — `requestCf` + fetch only.
- Do NOT run live tests (no env); run only `offline.test.ts`.
- Do NOT add commands beyond the four above (no assign CLI: init owns assign).
- Return a mismatch with evidence rather than change scope/interface; the exception is a revised brief from A.

## 6. Ordered steps

~3 files, under 12 turns.

1. Write `index.ts`: types, `networkKeyForOrigin`, `resolveConsumerOrigin` (`git remote get-url origin` at `repoRoot()`, throw `INIT_HOSTING_ORIGIN` when missing), `createHostingLedger` (lazy env check, list-by-name database resolution), D1 helpers (`createDisposableLedgerDb` name `probe-YYYYMMDD-ledger-1`, `dropLedgerDb`, `getLedgerDb`), `memoryHostingLedger`, and the shared `importSheet`/`assign`/`release`/`listAccounts`/`assignmentsFor`/`ensureSchema`/`query` implementation parameterized over a `query` executor (HTTP for D1, `bun:sqlite` for memory).
2. Write `cli.ts` (usage + the three commands).
3. Move `parseCsv` to `_shared`, re-export in the old file.
4. Run `bun test ./.claude/skills/_shared/libraries/hosting-ledger/offline.test.ts` — green required.

## 7. Commands

Targeted: `bun test ./.claude/skills/_shared/libraries/hosting-ledger/offline.test.ts`. Through `akrogon run-check --name u4-offline -- bun test ./.claude/skills/_shared/libraries/hosting-ledger/offline.test.ts`. No other suites.

## 8. Done-when, evidence and report

`offline.test.ts` green; `index.ts`/`cli.ts`/`parse-csv.ts` compile under the repo's TypeScript (run `bun x tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/_shared/libraries/hosting-ledger/index.ts` through run-check). Commit on the worktree HEAD with the four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
