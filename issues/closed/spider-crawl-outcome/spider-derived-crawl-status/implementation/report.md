# Implementation report: spider-derived-crawl-status

Base: `origin/main` `01b06a57e2`; committed head `46e8cd81a5`. Branch state: `git log origin/main..HEAD` = 4 commits (0359b5794f test-first, 78d9392447 test-helper repair, 7c04409f42 U1 product, 46e8cd81a5 U2 docs). No refresh moves: main did not advance during the pass.

## Changed files and reasons

- `integrations/seo-spider/shared.ts` — `parseInternalAllCsv` moved here verbatim with the one structural change (recordless input returns `{ header: [], rows: [] }`); `deriveCrawlOutcome` added (explicit missing-file check, zero-byte size check, parser shape for rows/column/reach, `/^\d+$/` + `parseInt >= 100`); `CrawlManifest` widened (`status: 'complete' | 'failed'`, `failure_reason` present only on failed); `writeManifest` always writes and derives both fields; `executeCrawlAndFetch` gates `writeLatestPointer` on `crawl_list === null && manifest.status === 'complete'`
- `integrations/seo-spider/commands/pull.ts`, `commands/resolve.ts` — `ok` derived from `manifest.status === 'complete'`; `crawl.failure_reason` copied on failed
- `integrations/pagespeed/shared.ts` — imports `parseInternalAllCsv` from `../seo-spider/shared`; local copy deleted
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` — C2 stops on pull result `ok: false` reporting `crawl.failure_reason`/`crawl.manifestPath`, artifact confirmation and failure-honesty sentence kept, no crawl rule of its own
- `integrations/seo-spider/README.md` — `latest.json` tree line says the last complete crawl pulled or reused
- Test files (planning commits, before product code): `integrations/tests/seo-spider.test.ts`, `seo-spider-shared.test.ts`, `runner.test.ts`, `pagespeed.test.ts`, `seo-spider-subroutines.test.ts`, plus the byte-verbatim fixture `integrations/tests/fixtures/seo-spider/buffaloexterminators-failed-2026-11-30/` and its `-text` `.gitattributes`

Failure-reason phrasing: shipped strings are `internal_all.csv is missing` / `internal_all.csv is a zero-byte file` / `internal_all.csv has no rows` / `internal_all.csv has no Status Code column` / `no row reached a URL (all N rows lack an HTTP status)` — each contains its locked test token; plan example strings were illustrative, tokens normative.

## Wave execution

Delegated run, config `implement: subagents`. One wave, two workers (U1, U2), disjoint owned paths, no shared test resource, no dependency.

- **U1** (worker sc-u1): commit `a6b54b8e47` (cherry-picked as `7c04409f42`), exactly the four owned product files. Returned one mismatch: the `no-status-code` case helper `dropStatusCodeColumn` re-derived the column index per line, and data rows never carry the header name, so the helper threw inside test setup before any product code ran. Mismatch accepted — the same defect A fixed in lane commit `78d9392447` (index computed once from the header; expectation unchanged, `Test-Change` trailer). Worker's probe of the corrected input showed the product derives `internal_all.csv has no Status Code column` correctly. `Test-Change` trailer rule: U1's commit touches no test files.
- **U2** (worker sc-u2): commit `3001d10b45` (cherry-picked as `46e8cd81a5`), exactly the two doc files, C2 contract test green.
- Both worker worktrees removed after landing. No wave conflicts. U2's C2 text naming `crawl.failure_reason` pairs correctly with U1's shipped field — checked at wave return.

## Proof results (all on committed head `46e8cd81a5` unless noted)

| Criterion | Command | Result |
|---|---|---|
| 1+2+4 (pull/resolve derivation, failing export, 4 malformed variants, --list, --skip-crawl) | `akrogon run-check --name sc-wave1-seo-spider -- bun test --isolate integrations/tests/seo-spider.test.ts integrations/tests/seo-spider-shared.test.ts` | green, 68 pass 0 fail — check-sc-wave1-seo-spider-1796120441103-2802879.log |
| 3 (reached-row complete case, latest.json moves) | same command — cases "pull over an export holding one row with an HTTP status…" and both writeManifest derivation cases | green, same log |
| 5 (runner exits 1 on `ok: false`) | `akrogon run-check --name sc-wave1-runner -- bun test --isolate integrations/tests/runner.test.ts` | green, 41 pass 0 fail — check-sc-wave1-runner-1796120447463-2810760.log |
| 6 (one parser, eligibility list unchanged) | `akrogon run-check --name sc-wave1-pagespeed -- bun test --isolate integrations/tests/pagespeed.test.ts` | green, 46 pass 0 fail — check-sc-wave1-pagespeed-1796120447249-2807334.log |
| C2 (stop contract) | `akrogon run-check --name sc-wave1-subroutines -- bun test --isolate integrations/tests/seo-spider-subroutines.test.ts` | green, 26 pass 0 fail — check-sc-wave1-subroutines-1796120447626-2811154.log |
| checks (`cheap`) | `akrogon verify` on committed head `46e8cd81a5` | green: setup 0, cheap 0 — check-setup-1796120466246-2834598.log, check-cheap-1796120496172-2834598.log; receipt `verify leaf 46e8cd81a5: green` |

Criterion red-on-base evidence lives in plan.md's proof table with its log citations; every red case is green on the head above. The `no-status-code` case's red on base was demonstrated for the wrong helper — its green on the head runs against the corrected input derivation (commit `78d9392447`); the other 7 failure-shape cases red on base were all green here, including the remaining three malformed variants in the same test.each.

## Commands run

- `akrogon run-check` criterion proofs above (all exit 0 on head)
- `akrogon verify` — green receipt, ~30s setup + ~5min cheap; sizes seconds/minutes as planned
- `bun install --frozen-lockfile --backend=copyfile` ×2 under the install flock (worker worktree setup)
- No paid, live or outside calls anywhere in the pass (signpost 7a); no credentials used; no slow runs, so no overlap or budget records

## Known limitations

- Nothing detects a crawl that reaches URLs but breaks mid-export; the rule is exactly the charted one (reached = at least one row with an HTTP status) — preserved from plan.md.
- `resolve`'s write-guard (`--agent-acknowledged-write`) is the runner's concern, unchanged; tests call the handler directly as before.

## Unverified criteria

None. All six done-criteria plus the C2 surface are green on the committed head.
