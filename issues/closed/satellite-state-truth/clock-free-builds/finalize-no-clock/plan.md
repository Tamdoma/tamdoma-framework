# Plan: finalize-no-clock

Base: `origin/main` at 09f2d80419 (worktree HEAD = merge-base). Branch `finalize-no-clock`.
Suite language/toolkit: TypeScript / bun:test. Runner: `bun test <path>` (lesson: `./` prefix required).

## Decisions

- **D1** `finalize-network.ts` stops writing `iso_timestamp`: delete `isoTimestamp` (line ~384), the `iso_timestamp` key in the placed-row literal (line ~495) and in `refusalsDoc` (line ~507). Local type has none; literals are anonymous.
- **D2** `finalize-network.ts` writes `weave-manifest.json`, `refusals.json`, `refusals-explained.md` through the existing `atomicWriteIfChanged` (lines ~540-542; already used for `dilutors.json`). Prevents mtime churn and makes "unchanged" observable; bytes alone would already be stable after D1.
- **D3** `weave-manifest.schema.json` `$defs.placed_dilutor_url`: remove `iso_timestamp` from `required`, keep it in `properties`. `additionalProperties: false` means removing the property entirely would reject every committed stamped file; optional keeps read-validation (assemble-page.ts:726, verify-network.ts validateManifest) green on recordings and accepts new stamp-free rows.
- **D4** `refusals.schema.json`: delete `iso_timestamp` (required + property). Validated on write only — the sole compiler is `finalize-network.ts:71`; `verify-satellite-vocabulary-enums.ts` references only `$defs/refusal` keys. Writers stop writing it, so no valid doc carries it and no re-record is needed.
- **D5** `assemble-page.ts`: drop `iso_timestamp` from `PlacedDilutorUrl` (line ~182), delete `isoTimestamp`, the `priorTimestamps` map and its comment (lines ~719-737), and emit rows `{ site_id, page_slug, url }`. Rebuilt rows carry no stamp at all instead of inheriting one.
- **D6** `verify-network.ts`: drop `iso_timestamp` from the `WeaveManifest` row type (line ~228), delete `isoNow` (line ~1238) and the stamp key in the `kept.push` literal (line ~1258). Untouched rows on disk keep any existing stamp — `validateManifest` allows the optional property and the verbatim rewrite preserves it.
- **D7** `contract-test.ts` (fixture-network phases): drop `iso_timestamp` from `PlacedDilutorUrl` (line ~79) and remove it from the required-field loop (line ~140: `['page_slug','url','iso_timestamp']` → `['page_slug','url']`). Recorded manifests keep their stamps; the check keeps validating `site_id`, `page_slug`, `url` and the placed/dilutor multiset.
- **D8** `record-fixture-weave.ts`: drop `iso_timestamp` from the local `WeaveManifest` row type (line ~223). Type-only: `mergeManifest` copies recorded rows verbatim by `page_slug`, so committed recordings keep their stamp bytes. `record-model-artifacts.ts` is **not** touched — its `iso_timestamp: FROZEN` output remains schema-valid and committed recordings must not change (criterion 3).
- **D9** Test edits in `finalize-network.test.ts`: AC6.1's `placed_dilutor_urls` assertion drops `iso_timestamp` (type member line ~607 and `iso_timestamp: expect.any(String)` line ~626). These are the "stamp assertions" the design replaces; they are product-locked behavior (the new bytes), deleted in the product commit, not the test commit — removed at test-commit they would assert a non-existent field, kept they go red only after D1/D3 land.
- **D10** Criterion-1/2 tests pin the clock with `setSystemTime` (used in prepare-briefs.test.ts:3030,3130, reset in `afterEach`) at two distinct instants so identical output is never a clock collision; runs are in-process `runFinalize` so the fake clock applies.
- **D11** The `weave_manifest` input hash is asserted through the real consumer `currentBuildInputHashes(siteRoot).weave_manifest` (`.claude/skills/_shared/libraries/build-record.ts:91`), imported into `finalize-network.test.ts` — not a re-implemented sha256 of the file.
- **D12** Fixture network for criterion 1/2 (design open question): the existing in-process tmp-repo fixture in `finalize-network.test.ts` (`makeRepo`), configured `['site-1','site-2']`, one article each. Not the committed `fixture-network` seed — that cannot run finalize twice cheaply in bun:test and carries recordings the leaf must not change.
- **D13** Criterion-3 schema proof lives in `content-batch-schemas.test.ts` (the file that already owns `weave-manifest.schema.json` acceptance): a stamp-free copy of `VALID_MANIFEST` validates. The stamped `VALID_MANIFEST` case stays and proves recordings stay valid.
- **D14** No other writer of `weave-manifest.json` rows exists beyond the three named scripts (design open question, verified by grep): `halt-handler.ts` writes `evidence.manifest` verbatim (row shape follows finalize output); `regenerate-fixture.ts` writes `placed_dilutor_urls: []`; `record-fixture-weave.ts` copies recorded rows (`mergeManifest`); `audit-core.ts` reads rows without the stamp (`{site_id,page_slug,url}` only); `network-text/index.ts` reads `pages` only; test files construct literals, unaffected because the property stays declared.

## Read-first paths

- `issues/open/satellite-state-truth/clock-free-builds/finalize-no-clock/{brief,design}.md`
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` (82-93 atomic writes, 384 stamp, 480-545 outputs/write loop)
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` (176-188 types, 714-753 manifest upsert)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` (224-230 type, 1225-1270 swap write)
- `.claude/skills/write-satellite-content/data/weave-manifest.schema.json` ($defs.placed_dilutor_url), `data/refusals.schema.json`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/contract-test.ts` (74-84, 124-145)
- `.claude/workflow/scripts/record-fixture-weave.ts` (220-225, 330-360 mergeManifest)
- `.claude/skills/_shared/libraries/build-record.ts` (`currentBuildInputHashes`)
- `.claude/skills/write-satellite-content/test/finalize-network.test.ts` (fixture helpers, AC6.1), `test/content-batch-schemas.test.ts` (`VALID_MANIFEST`), `test/run-in-process.ts` (`runMain`)
- `learnings/LESSONS.md` — relevant: `bun test` path needs `./` prefix; cast fixtures need real builder state; added cases to existing test files need `Test-Change:` trailers, single lines in the final trailer block.

## Needed interfaces

- `currentBuildInputHashes(siteRoot): Promise<BuildInputHashes>` — `.weave_manifest` is the hash the criterion names; missing files hash to EMPTY_SHA256 so fixture sites need no design/build dirs.
- `setSystemTime(date?)` from `bun:test` — freeze/reset clock around in-process `runFinalize`.
- `runMain(main, args, {repoRoot, specRoot})` — in-process CLI run (existing helper).
- `atomicWriteIfChanged(file, content)` — existing in `finalize-network.ts:89`.
- `assertSiteContract(siteRootPath, configSiteId)` — contract-test export, unchanged signature.

## Work units

| Unit | Owned paths | Shared test resource | Depends on |
|---|---|---|---|
| U1 criterion tests | `.claude/skills/write-satellite-content/test/finalize-network.test.ts`, `.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts` | none (tmp repos, tmp Ajv) | — |
| U2 finalize + schemas + contract check | `scripts/finalize-network.ts`, `data/weave-manifest.schema.json`, `data/refusals.schema.json`, `test/fixture-network/phases/contract-test.ts` | — | U1 (tests must land first) |
| U3 assemble + verify + recorder type | `scripts/assemble-page.ts`, `scripts/verify-network.ts`, `.claude/workflow/scripts/record-fixture-weave.ts` | — | U1 |

Wave 1: U1. Wave 2: U2, U3 (disjoint owned paths, no shared resource, no inter-dependency; U2 and U3 meet only inside Ajv schema files they both read but do not share as a mutable resource — schema change is write-only in U2 and U3's row literals validate under both old and new schema… actually U3's new stamp-free rows require D3 to pass `validateManifestSchema`; U3 must land after or with D3. U2 owns D3, so U2 and U3 can share wave 2 only if their commits are indifferent to order — they are not: U3 alone on base makes assemble emit invalid rows. Therefore **wave 2: U2; wave 3: U3**.)

Revised waves: Wave 1: U1. Wave 2: U2. Wave 3: U3. (Every wave holds one unit → **serial-solo**: A implements the plan itself, no workers.)

Commit order inside the run: test commit (U1, `Test-Change:` trailers for both edited test files, committed on the leaf branch before product code) → product commit (U2+U3 together or U2 then U3; serial-solo may keep two commits: `U2` then `U3`) — simplest: one product commit after tests, since serial ordering already guarantees schema-before-rows within the diff.

## Criterion → proof mapping

### C1 — done-criterion 1: two finalize runs, no content change → three per-site files byte-identical and `weave_manifest` hash unchanged

- New test `finalize-network` › `'clock-free: a second finalize at a later clock leaves every site's files and weave_manifest hash byte-identical'` in `finalize-network.test.ts`.
- Mechanism: `makeRepo` + `writeConfig/writeLedger` for `['site-1','site-2']`; `writeSitemap` (partner_business), `writeLinkPlan`, `writeDilutors`, `writePage`, `writeBrief`, `writeEvidence` per site; `writeContentManifest` with both page units. `setSystemTime(2026-11-23T10:00:00Z)` → `runFinalize` → snapshot `{weave-manifest.json, refusals.json, refusals-explained.md}` bytes per site + `(await currentBuildInputHashes(siteRoot)).weave_manifest` per site; `setSystemTime(2026-11-24T10:00:00Z)` → `runFinalize` → expect byte-equal and hash-equal. `afterEach` resets the clock.
- Boundary/observation: real `finalizeMain` over a real file tree; bytes and the real `currentBuildInputHashes` consumer hash before vs after.
- Product failure it catches: any per-run value (clock, counter) re-entering the three files → hash churn → #860 rebuild storm.
- Red at plan time: current code stamps `isoTimestamp` under each frozen clock → files differ → fail. Recorded below.
- Command: `akrogon run-check --name criterion-1 -- bun test --isolate ./.claude/skills/write-satellite-content/test/finalize-network.test.ts -t 'byte-identical'`
- Size: seconds. Rerun trigger: any change to finalize writers, the two schemas, or the test file.

### C2 — done-criterion 2 (B): one site's page re-assembled through `assemble-page.ts` between runs → no other site's files or hash change

- New test `finalize-network` › `'clock-free: a re-assembled page changes only its own site's outputs'` in `finalize-network.test.ts`.
- Mechanism: same two-site fixture. `setSystemTime(T1)` → `runFinalize` → snapshot site-2 trio + hash (and site-1 manifest bytes). Rewrite `site-1/04-content/bodies/page-01.body.md` to a body that still links `https://d.example/fixture`; `writeAssemblyBrief` (carries `client_url`, `dilutors:[FIXTURE_DILUTOR]`); `runMain(assembleMain,[brief,body])` → `setSystemTime(T2)` → `runFinalize`. Assert: site-1 `weave-manifest.json` bytes differ from run-1 (the new body hash lands — assemble itself rewrote the manifest before run 2, so the assertion compares run-1 manifest to post-run-2 manifest); site-2's three files byte-identical and `weave_manifest` hash unchanged.
- Deliberate break shown at plan time: on current code, finalize run 2 stamps site-2's files at T2 → site-2 hash changes → red (the site-isolation violation is the live default, no temporary edit needed).
- Command: `akrogon run-check --name criterion-2 -- bun test --isolate ./.claude/skills/write-satellite-content/test/finalize-network.test.ts -t 'only its own site'`
- Size: seconds. Rerun trigger: same as C1.

### C3 — done-criterion 3 (B): stamped recordings/manifests still validate on read; no committed recording changes

- New case in `content-batch-schemas.test.ts`: `'weave-manifest schema accepts placed rows without iso_timestamp'` — `const stampFree = structuredClone(VALID_MANIFEST)` with the member deleted from the placed row; `expect(validateManifest(stampFree)).toBe(true)`. Red at plan time: `iso_timestamp` is `required` today → false.
- Command: `akrogon run-check --name criterion-3 -- bun test --isolate ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts -t 'iso_timestamp'`
- Diff part: `git status --short` on the leaf branch shows no change under `test/fixture-network/`, `test/fixtures/`, `test/recordings/` or `.claude/hooks/tests/fixtures/`; recorded in `implementation/report.md`.
- Existing cover kept: stamped `VALID_MANIFEST` schema case (same file), `contract-test.ts` run inside `test:satellite-fixture-network` over recorded manifests.
- Size: seconds. Rerun trigger: schema or recording-input changes.

## Condition check (each decision × its criterion's conditions)

- D1 vs C1 "no content change → identical": covered by C1 test — red shown on current head (the violation itself); a surviving writer would still be caught by the same test (any per-run value in the files fails byte-identity under two clocks).
- D5 vs C2 "only the edited site moves": covered by C2 test — assemble writes site-1 rows; if assemble re-added a stamp or finalize rewrote site-2, site-2 hash moves → red shown on current head.
- D6 vs C2: verify-network is not exercised by the fixture (no applied swaps); its stamp removal is unobservable to the criterion — kept-state reasoning: `isoNow` writes into `kept.push` rows inside an applied-swap loop only, unreachable with `appliedSwaps` empty; covered statically by the schema staying `additionalProperties:false`-compatible and by the type drop.
- D3 vs C3 "stamped files still validate": covered by the kept stamped `VALID_MANIFEST` case — a deletion of the property instead of requirement-drop would turn it red (deliberate-break direction exists; not run, since the planned edit itself is the optional-property form).
- D7 vs C3 "contract check accepts recorded files": `test:satellite-fixture-network` (in `checks.cheap`) re-runs `assertSiteContract` over the committed seed manifests; dropping the field loop member cannot weaken the placed-row checks that remain (`site_id`, `page_slug`, `url`, multiset equality).
- D2 vs C1: `atomicWriteIfChanged` writes only on content difference; a regression to `atomicWrite` would still pass C1/C2 (bytes equal) — accepted: the design locks the means, not a tested behavior; mtime is not a criterion surface.

## Verification summary

| Criterion | Proof | Command | Size | Red evidence |
|---|---|---|---|---|
| 1 | new test + real hash consumer | `bun test --isolate ./.claude/skills/write-satellite-content/test/finalize-network.test.ts -t 'byte-identical'` | seconds | below |
| 2 | new test | same file, `-t 'only its own site'` | seconds | below |
| 3 | new schema case + diff | `bun test --isolate ./.claude/skills/write-satellite-content/test/content-batch-schemas.test.ts -t 'iso_timestamp'` + `git status` | seconds | below |

Existing checks that must stay green: `test:satellite-fixture-network` (in configured `checks.cheap`), `test:satellite-content` (full file run after implement), `skills:typecheck` (type-member drops compile-clean).

## Docs affected

None — grep of `SKILL.md`, `kit/`, `docs/`, `.claude/skills/AREA.md` shows no `iso_timestamp` claim; SKILL.md describes `refusals.json`/`weave-manifest.json` by name only.

## Limitations / notes

- Mtime stability is design intent, not a done-criterion; no test asserts mtimes.
- `record-model-artifacts.ts` still stamps `iso_timestamp: FROZEN` when *re-recording* — new recordings would carry stamps; criterion 3 forbids changing committed ones, and the field stays schema-valid. Recorded for review.
- Brief vs design: no conflict found.
- No credentials or env vars are named by the design; `akrogon status` shows `env_names: []` → no Missing blocker.
- Serial-solo: every wave holds one unit → A implements the plan itself.

## Red evidence (plan.synthesis runs, unmodified product code)

- `check criterion-1: 1 implementation/check-criterion-1-1795474723745-2938896.log` — `error: site-1/weave-manifest.json changed between runs` (stamp written under each frozen clock).
- `check criterion-2: 1 implementation/check-criterion-2-1795475135626-4041236.log` — `error: site-2/weave-manifest.json changed` (an untouched site is restamped by the rerun; the site-isolation violation is the live default, no temporary edit needed).
- `check criterion-3: 1 implementation/check-criterion-3-1795475137442-4043375.log` — `weave-manifest schema accepts placed rows without iso_timestamp` fails (`required` rejects the new writer shape).
- `check plan-satellite-content-files: 1 implementation/check-plan-satellite-content-files-1795475142485-4063708.log` — full files: 39 pass, 3 fail, all three fails the planned reds; every existing test green.

`run-check` held once on `waiting for framework/build-record-no-clock land`; a rerun after the land released produced the c2/c3 logs above.

## Implementation notes

(none — no locked-means replacement)
