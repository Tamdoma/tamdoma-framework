# Implementation report: run-binding

Serial-solo run (both waves hold one unit each; implemented by A, no workers).

Base: `5319be650` (AKROGON_BASE, origin/main at pass start)
Head: `8b162d54e` (committed)
Refreshes: none needed — branch was already on current `origin/main` at both refresh points.

## Changed files

- `integrations/_internal/ssh.ts` — stream mode pipes both child streams to `process.stderr` via new `streamToStderr` and returns captured `stdout`/`stderr` in the `remote-exit` outcome (plan D1). Sole `stream: true` caller is the remote crawl; other SSH callers unchanged.
- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` — profile refusal before any crawl (D2), `runCrawl`/`resolveRunDir`/`env` dependencies (D4, D5), pull-result parsing with stdout/stderr attached on every failure mode (D3), `--run-id` local read with no crawl/fetch/fallback (D5), manifest binding checks for `run_id`, `site`, `config_profile`, `config_sha256` with case-insensitive digest (D6), `buildInventory`/`buildInventoryReport` `(runDir, schemaPath, binding)` signature (D7), `latest.json` reader deleted.
- `.claude/skills/test-audit-technical-seo/subroutines/prep/redirect-inventory.md` — documents `--profile`, `--run-id`, run binding and manifest checks (doc named in plan).
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — planned criterion tests committed at `4838e61b8`; implement-era repair of two test defects (stub case terminators, closure narrowing) in `8b162d54e` with `Test-Change:` trailer.
- `integrations/tests/seo-spider.test.ts` — planned stream-mode unit test committed at `4838e61b8`.
- `integrations/tests/fixtures/seo-spider/modernmedicalfl-2026-10-18/` — recorded crawl fixture committed at `4838e61b8` (plan D8).

## Commands run

- `akrogon run-check --name redirect-continuity-fixtures -- bun run test:redirect-continuity:fixtures` → exit 1 at `4838e61b8` (intended red; 16 failures all on the missing run-binding API: `resolveSiteRoot is not a function`, `Latest crawl pointer is missing`, `runCrawl is not a function`, remote stdout progress landing on pull stdout). Log: `implementation/check-redirect-continuity-fixtures-1792309762781-651529.log`.
- `akrogon run-check --name seo-spider-stream -- bun test integrations/tests/seo-spider.test.ts -t "stream mode routes remote"` → exit 1 at `4838e61b8` (intended red: outcome buffers empty under stream). Log: `implementation/check-seo-spider-stream-1792309767141-658357.log`.
- `akrogon run-check --name redirect-continuity-tsc -- bun run test:redirect-continuity:tsc` → exit 2 at `4838e61b8` (intended red: new options/deps fields unknown to old types). Log: `implementation/check-redirect-continuity-tsc-1792309770704-661052.log`.
- `akrogon run-check --name seo-spider-stream -- …` → exit 0 at `31d6acba0` (stream buffers + stderr routing green). Log: `implementation/check-seo-spider-stream-1792309820831-705137.log`.
- `akrogon run-check --name redirect-continuity -- bun run test:redirect-continuity` → exit 0 at `8b162d54e` (tsc + 40 fixtures, all five criterion tests pass). Log: `implementation/check-redirect-continuity-1792309904424-755342.log`.
- `akrogon run-check --name seo-spider-suite -- bun test integrations/tests/seo-spider.test.ts integrations/tests/runner.test.ts` → exit 0 at `8b162d54e` (71 tests). Log: `implementation/check-seo-spider-suite-1792309906854-756668.log`.
- `akrogon verify` → green at `8b162d54e` on a fresh checkout. Log: `implementation/check-cheap-1792309950865-762127.log`.

## Done-criteria proofs

- C1 (fresh crawl binds pull's run; progress on stderr): "pull result binds the inventory to its own run while remote progress stays off stdout" in `verify-redirect-continuity-fixtures.ts`, green at `8b162d54e` — real pull subprocess with stubbed ssh/scp, pull stdout parses as one result, remote progress on stderr, inventory reads the bound run not the `latest.json` decoy.
- C2 (`--profile not-approved` refused before runner): "an unapproved profile is refused before the crawl runner is called", green at `8b162d54e` — runCrawl spy never called; CLI exit nonzero naming the profile.
- C3 (`--run-id` replay of the recorded run): "--run-id replays the recorded crawl with no crawl call and no network", green at `8b162d54e` — PATH forbids ssh/scp/bun (exit 42); origin `https://modernmedicalfl.com`, `crawl_timestamp 2026-10-18T06-38-43Z`, 152 raw rows.
- C4 (manifest mismatches name the field): "manifest binding mismatches fail naming field, expected and found", green at `8b162d54e` — `run_id`, `site`, `config_profile`, `config_sha256` mutations and a missing folder each fail naming field/path.
- C5 (malformed pull stdout keeps streams): "pull output without a usable crawl binding fails keeping stdout and stderr", green at `8b162d54e` — all four stub modes reject with full stdout and stderr attached.

## Known limitations

- `--crawl-root` remains as an undocumented test-only run-dir override (plan D5); production paths bind via `crawl.path` or `--run-id`.
- Criterion 1 exercises pull's output routing with stubbed external processes; the binding contract on a real crawl is proven by the G2 recording in `readiness.yaml`, per the design's outside-stages line.
- No live crawl, no operator actions consumed; `Missing:` env lines absent.

## 2026-10-18 check.fix round 1

Prior reviewed base/head: `5319be650` / `8b162d54e`. Handed-off base/head: `5319be650` / `37bcbf451`. No refresh needed — `origin/main` unchanged.

Input: `review-B.md` check.repair entry handed F1 (criterion 1) to A — the pre-call decoy `latest.json` was overwritten by the pull's own `writeLatestPointer`, so a latest-reader regression passed green.

- `37bcbf451` — the decoy `latest.json` now lands inside the `runCrawl` wrapper after the real `runSeoSpiderCrawl` resolves (the pull's pointer write has already run), and an assertion pins `latest.path === "crawls/decoy-run"` after inventory completion. `Test-Change:` trailer cites the hand-off and criterion.

### Proof

- `check redirect-continuity: 0 implementation/check-redirect-continuity-1792311094729-2114105.log` — tsc + 40 fixtures green at `37bcbf451`.
- `check deliberate-latest: 0 implementation/check-deliberate-latest-1792311087433-2110802.log` — with `runDir` reverted to a `siteRoot + latest.path` read, criterion 1 turns red: `Crawl run manifest field 'run_id' mismatch ... expected <real run> found decoy-run`. Product file restored byte-for-byte.
- `check deliberate-digest: 0 implementation/check-deliberate-digest-1792311091405-2112904.log` — with the `config_sha256` check disabled, the criterion-4 digest mutation case turns red (`config_sha256 mismatch should name field`). Product file restored byte-for-byte.
- `akrogon verify` → green at `37bcbf451`. Log: `implementation/check-cheap-1792311128003-2116103.log`.

### Earlier check.review-era repairs (committed during review, before check.repair)

Recorded in `review-A.md`: `2713442e0`, `425e2faa3`, `dbe642f34`, `db385a9cf`, `c8b42bb63` — stale ssh stream expectation + lint annotation, crawl-root-without-run-id refusal, dead resolveRunDir fallback, site-field naming, own-key profile gate, shaped pull-result parse, real-runner criterion-1 binding.
