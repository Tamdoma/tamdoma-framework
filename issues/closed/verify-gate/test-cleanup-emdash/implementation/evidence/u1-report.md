All steps complete. Filled report below.

## Report — sub-brief 1, `fleet-core`

### Verdict table

`keep` rows share evidence where the guarantee is identical. Proof command for all rows: `bun test ./.claude/skills/admin-emdash-fleet/test/<file>` → green.

| file | check | verdict | evidence | proof |
|---|---|---|---|---|
| fleet.test.ts | readFleet: valid file, unknown top-level key, unknown site key, missing workspace | keep | fleet file schema strictness: a silently-accepted extra key corrupts site resolution for every fleet operation | bun test fleet.test.ts |
| fleet.test.ts | addSite is idempotent | keep | duplicate registration must not produce two site entries | bun test fleet.test.ts |
| fleet.test.ts | siteContext: resolves config/account/bucket/worker (all 3 assertions) | keep | env-resolved credentials and worker identity are the money guarantee — wrong account or bucket writes backups/alerts to the wrong place | bun test fleet.test.ts |
| fleet.test.ts | siteContext: halts RUNTIME_NOT_EMDASH on static worker | keep | runtime refusal must stop emdash-only operations on static sites | bun test fleet.test.ts |
| fleet.test.ts | resolveSite identity + runtimeRefusal names refusal | keep | non-throwing resolve path plus structured refusal for report-only callers | bun test fleet.test.ts |
| fleet.test.ts | siteContext: BACKUP_BUCKET_ENV_EMPTY when unset / empty (2 tests) | keep | missing bucket env must halt, not write to an undefined bucket | bun test fleet.test.ts |
| fleet.test.ts | FleetHalt carries code, message, context | keep | callers and tests key on `halt.code`/context; the field set is the contract | bun test fleet.test.ts |
| fleet.test.ts | schemas: test.each 5 shapes + run-record ok variant | keep | `assertValidSchema` pins contract shapes written to R2; consumers (restore, alert runner) read them back | bun test fleet.test.ts |
| fleet-lock.test.ts | held lock halts FLEET_FILE_LOCKED with path+age, leaves lock | keep | serializes writers; a second register must not silently proceed, and the halt must name the lock to remove | bun test fleet-lock.test.ts |
| fleet-lock.test.ts | waits for lock released within bound | keep | bounded retry lets overlapping runs complete instead of flaking | bun test fleet-lock.test.ts |
| fleet-lock.test.ts | releases lock when critical section throws | keep | stale lock would deadlock every later fleet write | bun test fleet-lock.test.ts |
| health-rules.test.ts | pins exported thresholds | keep | agreed contract values (backup 26 h, D1 80 %/10 GiB, grace 5 min) — drift changes alert cadence fleet-wide | bun test health-rules.test.ts |
| health-rules.test.ts | transitions: 9 tests (pass→fail, fail→fail, fail→pass, first-run both ways, unknown↔fail/pass, multi-check) | keep | alert emission contract: fire exactly on status change, never spam on stable fail/unknown | bun test health-rules.test.ts |
| health-rules.test.ts | health record schema accepts shape, rejects extras | keep | previous-run record is the transition baseline; bad shape breaks diffing | bun test health-rules.test.ts |
| health-checks.test.ts | homepage: 200 text/html passes | replace | verbatim `observed` string has no named contract; guarantee is status mapping plus observed carrying status code and route count | new fields assertions; SB1 red→green |
| health-checks.test.ts | homepage: HTTP error → fail, transport → unknown (2 tests) | keep | fail-vs-unknown split is the alert contract; raw_status carries the real HTTP status | bun test health-checks.test.ts |
| health-checks.test.ts | sitemap: flat sitemap passes | replace | same verbatim-`observed` issue; guarantee is pass plus shape/entry-count/host in observed | new fields assertions; SB2 red→green |
| health-checks.test.ts | sitemap: HTTP error → fail, transport → unknown (2 tests) | keep | same fail-vs-unknown guarantee | bun test health-checks.test.ts |
| health-checks.test.ts | admin-login: redirect to login path passes | replace | verbatim `observed`; guarantee is the redirect lands on the named route `/_emdash/admin/login` (route contract) | new fields assertions; SB3 red→green |
| health-checks.test.ts | admin-login: 200 fails, redirect elsewhere fails (2 tests) | keep | security guarantee: anonymous admin access must be caught | bun test health-checks.test.ts |
| health-checks.test.ts | latest-build: newest success passes | replace | verbatim `observed`; guarantee is newest-build selection by run window plus observed naming the build uuid | new fields assertions; SB4 red→green |
| health-checks.test.ts | latest-build: newest fail fails despite older success | keep | regression guarantee: newest-build selection can't be fooled by older greens | bun test health-checks.test.ts |
| health-checks.test.ts | scheduled-task: 4 tests (healthy, stale, non-200, envelope) | keep | scheduler freshness is a live-site guarantee; envelope vs HTTP maps fail vs unknown | bun test health-checks.test.ts |
| health-checks.test.ts | worker-errors: all-success passes | replace | verbatim `observed`; guarantee is request-count aggregation plus non-success-group filter | new fields assertions; SB5 red→green |
| health-checks.test.ts | worker-errors: non-success group fails; graphql errors → unknown (2 tests) | keep | real-error detection plus transport-vs-site-failure split | bun test health-checks.test.ts |
| health-checks.test.ts | overdue-publications: 7 tests incl. missing-dashboard | keep | overdue-item detection incl. grace window, snake_case field, zero-count skip, and both-checks-degrade-on-missing-dashboard | bun test health-checks.test.ts; strengthened: `toHaveLength(9)` proves runChecks reports all checks (SB7 red→green) |
| health-checks.test.ts | backup-freshness: fresh ok record passes | replace | verbatim `observed`; guarantee is run-record read plus observed naming run_id and computed age | new fields assertions; SB6 red→green |
| health-checks.test.ts | backup-freshness: old / failed / missing record (3 tests) | keep | backup staleness and absence are data-loss guarantees | bun test health-checks.test.ts |
| health-checks.test.ts | usage: 79 % passes, 80 % fails, broken r2 → unknown | keep | spend/quota guarantee at the pinned D1 boundary | bun test health-checks.test.ts |
| health-checks.test.ts | postGraphql: auth header + data return; errors array throws | keep | credential header contract and GraphQL error mapping | bun test health-checks.test.ts |
| health-checks.test.ts | healthSite: clean run writes record, no alerts, ok | keep | SiteResult is a schema'd data contract (not rendered text); record persistence proven via R2 keys | bun test health-checks.test.ts |
| health-checks.test.ts | healthSite: failing check → one fail alert at `_alerts/{id}.json` | keep | alert object key IS the named contract: `writeAlert` stores at `_alerts/${alert.id}.json` and the id shape is produced by `alertFor` | bun test health-checks.test.ts |
| health-checks.test.ts | healthSite: recovered check → recovered alert; missing previous tolerated | keep | recovery alerting and first-run tolerance | bun test health-checks.test.ts |

### Old-to-new mapping table

| old check | new proof | proof lands | old removed |
|---|---|---|---|
| homepage pass: `toEqual` verbatim `observed` | field asserts: id, status pass, raw null, observed contains `HTTP 200` + `1 route`; fails on CheckFailedError injection (SB1) | same commit 0f2fe67d5 | yes |
| sitemap pass: `toEqual` verbatim `observed` | id, status, raw, observed contains `flat`/`1 entries`/`example.test`; fails on injection (SB2) | same commit | yes |
| admin-login pass: `toEqual` verbatim `observed` | id, status, raw, observed contains `302` + `/_emdash/admin/login`; fails on pathname-equality flip (SB3) | same commit | yes |
| latest-build pass: `toEqual` verbatim `observed` | id, status, raw, observed contains `build-success-newest`; fails on outcome-condition flip (SB4) | same commit | yes |
| worker-errors pass: `toEqual` verbatim `observed` | id, status, raw, observed contains `41`; fails on filter mutation (SB5) | same commit | yes |
| backup-freshness pass: `toEqual` verbatim `observed` | id, status, raw, observed contains run_id + `90 min`; fails on status-condition flip (SB6) | same commit | yes |
| missing-dashboard test (kept) | added `expect(checks).toHaveLength(9)` — runner-audit proof; fails on `return checks.slice(0, 4)` (SB7) | same commit | old assertion kept, new assertion added |

No `merge`, `advisory`, `delete`, or `open` rows; no fixture moves; no file split needed (nothing dropped — replaces are assertion-level inside kept scenarios; criterion 8).

### Seeded breaks (all against `scripts/libraries/health-checks.ts`; evidence `.temp/seeded-breaks/`)

- SB1 homepage: inject `throw new CheckFailedError("seeded break", 200)` after the skipped guard → `(fail) homepage > a 200 text/html response passes`, 37 pass / 1 fail; revert → 38/0.
- SB2 sitemap: inject `throw new CheckFailedError("seeded break", "sitemap")` → `(fail) sitemap > a flat sitemap with canonical locs passes`, 37/1; revert → 38/0.
- SB3 admin-login: `!== ADMIN_LOGIN_PATH` → `=== ADMIN_LOGIN_PATH` → fails pass-test + redirect-elsewhere test, 36/2; revert → 38/0.
- SB4 latest-build: `!== "success"` → `=== "success"` → both latest-build tests fail, 36/2; revert → 38/0.
- SB5 worker-errors: filter `!== "success"` → `!== "zzz"` → both worker-errors tests fail, 36/2; revert → 38/0.
- SB6 backup-freshness: `record.status !== "ok"` → `=== "ok"` → 3 backup-freshness tests fail, 35/3; revert → 38/0.
- SB7 runChecks: `return checks` → `return checks.slice(0, 4)` → `(fail) missing dashboard…` on `toHaveLength(9)`, 37/1; revert → 38/0.

Runner audit (ordered step 3): `runChecks` awaits each check in sequence and every check's error is converted inside `outcome()`; a failing check cannot abort the run. A dashboard-read failure degrades exactly the two dashboard consumers to `unknown` and the other 7 still report — now asserted explicitly. `postGraphql` is a single-call transport, nothing to aggregate. No runner change needed.

### Section-8 fields

**Changed files and reasons:** `.claude/skills/admin-emdash-fleet/test/health-checks.test.ts` — 6 verbatim `observed` `toEqual` assertions replaced by parsed-field assertions (criterion 4, no named contract pins the wording); one `toHaveLength(9)` added for the runner audit. Evidence files: `.temp/seeded-breaks/sb{1..7}-*-red.txt`, `sb1-homepage-green.txt`, `sb5-worker-errors-green.txt`, `green-after-revert.txt`.

**Tests run:** `bun test` per file → fleet 17, fleet-lock 3, health-checks 38, health-rules 11 pass; `bun test ./.claude/skills/admin-emdash-fleet/test` → 255 pass / 0 fail (exit 0); `AKROGON_BASE=23fe38631… bun run hooks:parity` → 17/17; `bun run contracts:verify` → `contracts: ok` (pre-existing warnings only, unrelated files).

**Known limitations:** `runChecks` is sequential — a hung check stalls the run (not a reported-failure suppression); pre-existing, out of scope. `.temp/` evidence is untracked per instructions.

**Unverified criteria:** none.

**Commit:** `0f2fe67d5a40f18a3782b6eea6e1ebf61abf0d44`