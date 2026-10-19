# Plan: dilutor-liveness

Debate off (`debate: "no"`); synthesized directly from brief and design.

## Decisions

- **D1** — The check reads `04-content/dilutors.json` exclusively through `loadDilutors` (`.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts:20`), importing it into `audit-core.ts`. The dead `urls` shape and the `DilutorManifest` interface at `audit-core.ts:145-147` are removed. Distinct URLs are collected from `pages[].dilutors[].url`, each URL keeping the slugs of every page citing it (`cited_by`, manifest page order).
- **D2** — `checkDilutorLiveness(siteRoot)` becomes `async` and returns a `CheckResult`; `runNamedCheck` at `audit-core.ts:385` awaits and returns it. Per-URL evidence lives in `details` as stableJson, so a `CheckResultHalt` carries it into `deploy-readiness.json` through `failPerSite` — readable after the `08-audit.failed.event-N` rename. No separate evidence file is written.
- **D3** — Probe: `fetch(url, { redirect: 'manual', headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000) })`. Redirects are followed manually with `new URL(location, current)` resolution and a visited set, so a redirect loop and the hop limit produce deterministic outcomes. 20 s timeout (design proof used 20 s), max 5 redirect hops, concurrency `config.dilutor_liveness_concurrency ?? 4` (worker-pool over distinct URLs), UA `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36`. Up to 2 attempts per URL; retry fires only on timeout, connection failure, or a final 5xx. 50 ms between attempts.
- **D4** — Outcome taxonomy per URL, in precedence order on every response hop: `cf-mitigated` header containing `challenge` (any status incl. 200, any hop) → outcome `challenge`, unverified; final 401/403/429 → unverified reason `status-<n>`; final 2xx → `live` (keeps `original_url`, `final_url`, `status`); else `dead` with reason `status-<n>`, `timeout`, `connection_failure`, `redirect_loop`, or `redirect_hop_limit`. A `Response.redirect` without a `Location` header falls through to status classification (e.g. 304 → `status-304` dead). Challenge detection is header-only; `details` carries `challenge_detection: 'cf-mitigated header only; challenges served without the header are not detected'`.
- **D5** — Halt codes: any `unverified` → `CheckResultHalt('DILUTOR_LIVENESS_UNVERIFIED', result)`; else any `dead` → `CheckResultHalt('DILUTOR_LIVENESS_FAILED', result)`. Unverified wins over dead: a bot-walled answer names the gate's doubt and does not mark the URL dead. All URLs are probed before halting so evidence is complete. Zero distinct URLs after collect → `CheckResultHalt('DILUTOR_LIVENESS_FAILED')` (never pass with zero requests).
- **D6** — Loader adapter inside the check: `try { loadDilutors(...) } catch (e) { if (e instanceof ArtifactLoadStop) throw new AuditHalt(e.code, e.message); throw e; }`. `ArtifactLoadStop.message` already embeds code, file and field (`DILUTORS_MISSING`, `DILUTORS_UNREADABLE`, `DILUTORS_INVALID`). The shared loader is unchanged; `runPerSite` keeps catching only `AuditHalt`. `join(siteRoot, '04-content', 'dilutors.json')` is removed from `requiredInputPaths` (`audit-core.ts:847`) so a missing file reaches the loader and halts `DILUTORS_MISSING` with code+file+field instead of a bare `MISSING_INPUTS` path; the check's inputs section in the subroutine doc already declares the file required.
- **D7** — Fixtures: `run-fixtures.ts` `makeSite` writes a real `DilutorsFile` — every page citing one fixture-server URL, or `/missing` under `deadDilutor` (dedup exercised by default). The two `{urls: []}` writes (1632, 1910) become minimal valid manifests (unprobed, kept writer-consistent). A module-level `Bun.serve` (port 0) serves the outcome matrix and is stopped in the existing `finally`. New cases named `dilutor liveness <case>`. The weave-manifest `manifestDilutorUrl` fixture is unchanged — `dilutors.json` no longer drives it; the `DILUTOR_LEDGER_MISSING` case now also needs `dilutors.json` carrying `other-dilutor.example` is wrong: keep ledger test's manifest URL pointing at `/live` so liveness passes and provenance halts as today. Correction: that case needs `dilutors.json` to contain a reachable URL (the mismatch lives in weave-manifest vs placed_dilutor_urls, not dilutors.json), so `makeLocalQaSite`'s makeSite-supplied manifest suffices — weave `manifestDilutorUrl` stays `https://other-dilutor.example/` and is never fetched.
- **D8** — Evidence record per distinct URL: `{ url, final_url, status, outcome, reason, cited_by, attempts }`. `status` is the last response's status or null on timeout/connection failure; `attempts` is 1 or 2. `details` JSON: `{ urls: [...], distinct_urls, requests, challenge_detection }`. Check id/name unchanged.
- **D9** — Docs: SKILL.md `browser-backed` → direct HTTP; subroutine rewrites steps to probe over HTTP with redirects bounded, names the three halt codes, and notes header-only challenge detection. Criterion 6.
- **D10** — Producer-shape tests: leg 1 builds `dilutors.json` via real `allocateSiteLinks` (the function `network-plan.ts:1161` stages) with citations pointing at the fixture server; leg 2 rewrites it via the real swap expression `parseDilutors(applyDilutorSwaps(plan, dilutorsDoc, swaps).dilutors, path)` from `finalize-network.ts:430`. Both files then drive `runNamedCheck('check-dilutor-liveness')` at `runNamedCheck` boundary (minimal handoff: site_root + dilutors.json, minimal 0.4.0 ledger, minimal config). Running the two full pipelines is rejected: it re-tests orchestration (persona/sitemap/ledger) that `network-plan.test.ts` and `finalize-network.test.ts` already cover; the check's input is the file, and the producer/swap code paths are the ones the stage CLIs call.

## Read-first paths

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `checkDilutorLiveness` `:1090`, dispatch `:385`, `CheckResult` `:119`, `AuditHalt`/`CheckResultHalt` `:287`, `DilutorManifest` `:145`
- `.claude/skills/arch-plan-satellite-network/scripts/link-plan-contract.ts` — `loadDilutors` `:20`
- `.claude/skills/_shared/libraries/artifact-contract.ts` — `ArtifactLoadStop` `:10`, `loadJsonArtifact` `:38`
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` — `DilutorsFile` `:53`, `allocateSiteLinks`/`allocateDilutors` `:176`, `applyDilutorSwaps` `:292`
- `.claude/skills/write-network-link-plan/dilutors.schema.json` — `pages[].dilutors[]` contract
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `makeSite` `:561`, `perSiteHandoff` `:1085`, `expectHalt`/`captureCase` `:1166`, dilutors writes `:579,:1632,:1910`
- `.claude/skills/test-audit-satellite-network/SKILL.md:6`, `subroutines/validation/check-dilutor-liveness.md`
- `docs/reference-index.md`; `learnings/LESSONS.md` (fixture-server lesson 2026-09-26 applies only to `spawnSync` children — `runPerSite` is awaited in-process, in-thread server is the established `Bun.serve` pattern)

## Interfaces needed

- `loadDilutors(file: string): DilutorsFile` — exists, throws `ArtifactLoadStop`
- `DilutorsFile.pages[].{slug, dilutors[].{url, title, source, verified_at}}` — exists
- `ArtifactLoadStop { code, file, field }` — exists
- `runNamedCheck('check-dilutor-liveness', handoff): Promise<CheckResult>` — exists; gains an awaited call
- `runPerSite` failure path — unchanged; carries `CheckResultHalt.checkResult` into readiness (`failureChecks` `:523`)

## Waves

Tests land first (committed): `run-fixtures.ts` fixture updates + per-site cases, `test/dilutor-liveness.test.ts` runNamedCheck cases + doc assertion.

### Wave 1 (2 units, disjoint paths)

| Unit | Owns | Needs |
|---|---|---|
| U1 check engine | `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (check, dispatch, `DilutorManifest`, `requiredInputPaths`), `.claude/skills/test-audit-satellite-network/scripts/check-dilutor-liveness.ts` | — |
| U2 wording | `.claude/skills/test-audit-satellite-network/SKILL.md`, `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` | — |

Docs affected: SKILL.md description line, subroutine check-dilutor-liveness.md. No agent docs affected.

## Verification

| Criterion | Observation | Test | Command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 producer + swap manifests read; dedup; 1 retry; bounded hops | `runNamedCheck` result details: `requests` == distinct URLs, `cited_by` lists all citing pages, attempts ≤ 2, hop-bound evidence | `test/dilutor-liveness.test.ts` producer + swap cases; `run-fixtures.ts` dedup/hop cases | `akrogon run-check --name dilutor-liveness-test -- bun test ./.claude/skills/test-audit-satellite-network/test/dilutor-liveness.test.ts` | minutes | check, allocator or fixture changes |
| 2 only clean 2xx passes; redirect→2xx keeps both URLs | pass CheckResult with `final_url != url` and both recorded | dilutor-liveness.test.ts; run-fixtures pass+redirect cases | same + `akrogon run-check --name audit-fixtures -- bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only 'dilutor liveness'` | minutes | same |
| 3 challenge/401/403/429 → unverified, not dead | halt `DILUTOR_LIVENESS_UNVERIFIED`, each URL + status named, outcome `challenge`/`status-<n>` | dilutor-liveness.test.ts matrix cases | same | seconds | same |
| 4 404/5xx/timeout/conn/loop/hop-limit → dead | halt `DILUTOR_LIVENESS_FAILED`, `reason` per URL | same | same | minutes (hang case ~40 s) | same |
| 5 missing/invalid file → per-site failure path with code+file+field; evidence readable post-rename; no zero-request pass | `runPerSite` returns failed readiness, `08-audit.failed.event-*` holds evidence with per-URL rows | run-fixtures missing/invalid/mixed cases | audit-fixtures run | seconds | same |
| 6 direct HTTP named | SKILL.md + subroutine contain `direct HTTP`, no `browser` claim | doc grep case in dilutor-liveness.test.ts | bun test run | seconds | doc edits |

Whole-suite check already required by `checks.cheap` does not cover this skill; `test:audit-satellite-network` runs under `framework:verify:core` (merge gate `verify`). The brief names no whole-suite rerun for the leaf itself; the merge gate runs `framework:verify` which includes it.

## Red test results (recorded at plan time)

New tests committed on the leaf branch before product code, run via `akrogon run-check`:

- `check dilutor-liveness-test: 1` — `implementation/check-dilutor-liveness-test-1792277847200-712451.log`: all 8 tests fail. Producer/swap/dedup/redirect cases return a generic pass row with `details: 'Check passed deterministically.'` (JSON parse of `details` throws). Challenge/403/404 cases: `runNamedCheck` completes with no halt. Criterion-6 doc test: SKILL.md lacks `direct HTTP` and still says `browser-backed`.
- `check audit-fixtures-dilutor: 1` — `implementation/check-audit-fixtures-dilutor-1792277850356-712846.log`: all 12 `dilutor liveness *` cases fail. Dead/unverified/loop/hop-limit/conn/timeout/invalid/mixed cases: `runPerSite did not halt` (old code reads the absent `urls` key, `|| []` passes everything). Dedup/redirect/retry cases: generic `details` text, not JSON. Missing-manifest case: halted `MISSING_INPUTS` (preflight `requiredInputPaths`), not the loader's `DILUTORS_MISSING` — expected until D6 lands.

Failure signatures recorded against today's code: `action did not halt with DILUTOR_LIVENESS_FAILED`, `runPerSite did not halt`, `JSON Parse error: Unexpected identifier "Check"`, `MISSING_INPUTS ... dilutors.json`.

## Risks

- R1: redirect `Location` may be relative — resolve with `new URL(location, current)`. Mitigated in D3.
- R2: `/hang` timeout case costs ~40 s of suite time — accepted, single sequential case.
- R3: Bun `fetch` error surface for refused connections is a TypeError with `cause`; classify by `error.name === 'TimeoutError'` → timeout, else connection_failure. Verified at implement by the matrix cases.
- R4: fixture `dilutors.json` change touches every `makeSite` consumer — contained in run-fixtures.ts; `{urls: []}` leftovers at 1632/1910 become valid manifests (unprobed paths).
- R5 (open limitation): challenge detection is `cf-mitigated`-header only; non-header challenges pass undetected — evidence `challenge_detection` field states this (criterion 3 last sentence).
