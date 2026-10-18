# Review A: run-binding

Base: `5319be650` · Reviewed head: `c8b42bb63` · Verdict: **ready**

Merges sibling review B (head `8b162d54e`, verdict fix): all three B findings were real, repaired in this pass and re-verified. See `review-B.md` for the original findings.

## Scope reviewed

Whole diff `5319be650..c8b42bb63`: ssh stream routing, inventory run binding, criterion tests, recorded fixture, subroutine doc.

## Verification evidence

- `check redirect-continuity: 0 check-redirect-continuity-1792310850602-1874563.log` — tsc clean, 40/40 fixtures at final head, including the rewired criterion 1.
- `check integrations-suite: 0 check-integrations-suite-1792310174911-992856.log` — 460/460.
- `check ssh-internal: 0 check-ssh-internal-1792310460135-1371126.log` — 6/6.
- `check lint: 0 check-lint-1792310459972-1369915.log`.
- `akrogon verify` → green at `c8b42bb63` (`check-cheap-1792310888673-1881509.log`).
- `check deliberate-break: 0 check-deliberate-break-1792310849254-1873796.log` — temporary `--config` removal from `runSeoSpiderCrawl` turned the criterion-1 test red ("forward the approved profile ... got 1"); restored file is green. The latest-pointer break is proven by the decoy `latest.json` in the same test: a regression to latest-pointer binding fails the manifest `run_id` check with `decoy-run`.

## Findings found and repaired during this pass

### A-findings (initial review, prior head `dbe642f34`)

- A-F1 (`2713442e0`, `425e2faa3`): `ssh.test.ts` stream expectation contradicted the new contract (captured buffers kept, output piped to parent stderr); updated to assert both. Its `let outcome;` then tripped `lint/noImplicitAnyLet` — this was the true cause of the `checks.cheap` red, proven by `verify --known-red` running the base green; annotated `Awaited<ReturnType<typeof sshExec>>`.
- A-F2 (`2713442e0`): `--crawl-root` without `--run-id` silently ran a fresh remote crawl — inverted the flag's "read this run" semantics. Now refuses naming the flag pair.
- A-F3 (`2713442e0`): `defaultResolveRunDir` carried a dead `siteSlugFromUrl(runId)` fallback that slugged a run id into a site slug; reduced to `crawlPath`-only resolution.
- A-F4 (`dbe642f34`): unparseable `manifest.site` threw a bare `TypeError` instead of the criterion-4 field-named mismatch; folded into the `'site'` mismatch error.

### B-findings (sibling review, merged)

- B-F1 (`c8b42bb63`): criterion 1 injected `runCrawl` returning a parsed ref, so the real `runSeoSpiderCrawl` command and parse were never exercised on the success path. The test now passes the stub-PATH env to the real runner, asserts a second real run dir plus a second `--config`-forwarded remote crawl in the decoded ssh log, and keeps the decoy `latest.json`. Deliberate-break probe verified the binding.
- B-F2 (`db385a9cf`): `JSON.parse` result typed as an object meant `stdout = "null"` crashed on `result.crawl` and lost the captured streams. The parse now guards object shape before field reads, so the named-context failure preserves stdout and stderr; fixture stub gained a `null-result` arm.
- B-F3 (`db385a9cf`): `approvedProfiles[profile] !== undefined` accepted inherited Object property names (`toString`), invoking the crawl runner for an unconfigured profile. Gate now uses `Object.hasOwn`; test covers the inherited-name refusal.

## Nits (non-blocking)

- N1: `pull-result.json` committed under `integrations/tests/fixtures/seo-spider/modernmedicalfl-2026-10-18/` is referenced by no test; it documents the recorded pull contract beside the manifest. Harmless either way.
- N2: the criterion-1 ssh-log assertions decode `-EncodedCommand` lines in-line twice; a shared decoder would shorten the test. Not worth a new helper for two uses.

## Docs

- `prep/redirect-inventory.md` updated for `--profile`, `--run-id`, run binding and manifest checks — matches the implementation.
- `whole-skill-crawl.md` unchanged and still accurate: `latest.json` still written by `pull` for its other consumers; C3 reads only the returned binding.
- `integrations/seo-spider/README.md`, `docs/` unchanged: no documented claim contradicted. No AREA.md in the diff.

## Checks and trailers

- `akrogon verify` green at `c8b42bb63`; the earlier red was the leaf's own lint error, repaired.
- `Test-Change:` trailers cover every test-file touch: `verify-redirect-continuity-fixtures.ts` (three commits incl. `c8b42bb63`), `seo-spider.test.ts`, `ssh.test.ts` (two commits).
- No grants, env values, or live operations used; `Missing:` lines absent.
