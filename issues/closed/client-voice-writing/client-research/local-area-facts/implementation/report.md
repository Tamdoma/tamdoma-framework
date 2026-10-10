# Implement report: local-area-facts

- Base: `e8b66d89ce39562fb855543292d026f2d3cce298`
- Head: `751a42d5d` (branch `local-area-facts`, tree clean, no `issues/` path in `git diff e8b66d89c...HEAD`)
- Mode: `implement: subagents`. Briefs are `implementation/brief-1..5.md`. Workers ran in `<worktree_store>/local-area-facts-u<N>`, and every worker worktree is removed.
- Grant: `readiness.yaml` grants[0], cleared for S1-S7 (plan IN1). It was reused and not widened.

## Commits

| Commit | Unit | What |
|---|---|---|
| 9ca84908b | U1 | `local` research route: facts pass, `libraries/local-facts.md`, `check-local-facts.ts`, LBW Phase 1r, route and check tests |
| 8e398e451 | U2 | website review lane checks local claims against the spec's assigned area facts |
| a80690ecc | U3 | `allocate-area-facts.ts`, prep Step 5b, `inputs.area_facts` in contracts, reading lines in four unit files |
| 61cd6f4e8, 9959f49ad | U3 repair | allocator quotes date-like strings and reads spec inputs through a named record |
| 48d7fe7e4 | U4 | seven-session capture driver, local wireframes, README, export-only edits to capture-website/review |
| 286c3f2e2 | A fix | S7 rewrite unit id comes from the S4 spec names, which vary between runs |
| ce58e3076 | A fix | a location page takes one area entry per covered place, and an entry-less place gets a folder row plus `EXHAUSTED` |
| 6ad1bd35a | A fix | the facts check rejects invisible spaces (`INVISIBLE_CHARACTER`), and the library tells the writer to use plain spaces |
| e56cac08d | A | run-4 recording under `fixtures/client-voice-spine/local/recording/` |
| 751a42d5d | U5 | spine stage 2 local and stage 3 area_facts cases, `local-area-facts.test.ts`, allocation test on recorded inputs, `allocateRequestOf` in replay.ts, stage-3 todo removed |

Every changed existing test-path file has a `Test-Change:` trailer in its commit. No commit has a co-author line.

## Changed files and reasons

- `write-research-voc/` (SKILL.md, quickref, two new subroutines, library, check script): route `local` gathers and saves cited place facts, with the conflict, reuse and gap rules (D1-D5).
- `local-business-website.md`: LBW research runs on route `local` (criterion 1).
- `skill-dependencies.yaml`, `AREA.md`, `context-loading-coverage.md`: regenerated or one line for the new library and check.
- `write-review-copy/subroutines/lanes/website.md`: review reads the assigned area facts and checks prices against business records (D9, criterion 7).
- `write-content/` (allocator, `extract-unit-specs.md`, `contracts.md`, four unit files): distinct area entries per area-using unit, and rewrite keeps sibling entries (D6-D8, criteria 4-6).
- Capture driver, inputs and recording: the live seven-session proof (D10).
- Tests: `research-route`, `local-facts-check`, `area-facts-allocation`, `local-area-facts` (new), `research-voc-context`, `website-writer-context`, `client-voice-spine` (extended), `replay.ts` (`allocateRequestOf`, so tests read the recorded allocator request without running recorded shell).

## Worker returns

- **U1** 9ca84908b. New tests red first, then green. contracts, verify-libraries, skills:scan and sections:scan green.
- **U2** 8e398e451. review-copy-edit green.
- **U3** a80690ecc plus two repairs. Allocation test red first, then green. website-writer-context green.
- **U4** 48d7fe7e4. Typecheck green and `--help` exit 0. It ran no live session.
- **U5** 751a42d5d. 143 pass, 1 todo (stage 6, outside this leaf), 0 fail. Deliberate breaks B1-B25 plus a request-JSON break each went red and were reverted. Checksums do not apply because there is no `generate-checksums.ts` and no tracked `checksums.json`. Limitation: the "spec in context" check strips `cat -n` line numbers before matching.

## Final checks on 751a42d5d

| Command | Result | Wall |
|---|---|---|
| `flock ... bun install --frozen-lockfile && bun run hooks:selftest` | exit 0, 3442 pass, 1 todo, 0 fail, 3443 tests in 232 files | 144 s |
| `bun run hooks:typecheck` | exit 0 | 2 s |
| `AKROGON_BASE=e8b66d89c... bun run hooks:parity && bun run contracts:verify` | exit 0, `contracts: ok` (3 warnings in `test-audit-backlink-portfolio`, untouched) | 2 s |
| `bun test --isolate` on spine, local-area-facts, area-facts-allocation, local-facts-check, research-route, website-writer-context, research-voc-context, review-copy-edit | exit 0, 215 pass, 1 todo, 0 fail | 6 s |
| `bun run hooks:verify-libraries` | PASS, 97 skills, coverage file unchanged | <1 s |

Earlier selftest runs before each live capture: 48d7fe7e4 green in 150 s (3408 pass), ce58e3076 in 147 s (3409 pass), 6ad1bd35a in 146 s (3410 pass).

## Done-criteria proof

| # | Proof | Result |
|---|---|---|
| 1 | `research-route.test.ts` and spine stage 2 default and local handoff cases | green |
| 2 | spine stage 2 local cases on S1-S3, plus `meta.json` wall, cost and model_usage per session | green. S3 printed `NO_AREA_FACTS Quillmere Hollow` |
| 3 | `local-facts-check.test.ts` and spine conflict, folder and write-order cases | green. The OWNER_CONFLICT row for the Chatham incorporation year (owner 1927, record 1897) is in the file, and the folder is unedited |
| 4 | `area-facts-allocation.test.ts` and spine stage 3 area_facts describe | green. No entry repeats across siblings, each service has 2 rows, and homepage and contact have no key |
| 5 | allocation rewrite and exhaustion cases, and the spine S7 case | green. S7 changed only `services-sports-injury.yaml` |
| 6 | `research-route.test.ts` location-page cases and `website-writer-context.test.ts` | green |
| 7 | `local-area-facts.test.ts` | green. Review removed the planted year and replaced `$165` with `$145`, citing `business/info.md:24` |
| 8 | `bun run hooks:selftest` | green, 144 s, stage-3 todo removed |

Bug fixes with fail-before and pass-after: ce58e3076 (the new entry-less location case was red before the fix and green after) and 6ad1bd35a (the thin-space case was red before and green after). 286c3f2e2 is a driver fix, proved by run 2 reaching S7 and exiting 0.

## Live capture (slow run)

Command: `bun .claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-local.ts --case local`, one run at a time.

| Run | Commit | Wall | Cost | Outcome |
|---|---|---|---|---|
| 1 | 48d7fe7e4 | 20 m 34 s | n/a | exit 1 at S7 because the hardcoded rewrite id was missing. Fixed in 286c3f2e2. Partial evidence deleted |
| 2 | 286c3f2e2 | 21 m 49 s | ~$7.36 | exit 0. The recording showed summit taking chatham-02 instead of a Quillmere Hollow folder row. Fixed in ce58e3076. Discarded |
| 3 | ce58e3076 | 24 m 06 s | ~$8.05 | exit 0. The recording showed a thin space lost on the S3 gap retype of berkeley-heights-05. Fixed in 6ad1bd35a. Discarded |
| 4 | 6ad1bd35a | 25 m 01 s | ~$7.03 | exit 0. Committed as e56cac08d |

Each rerun followed a distinct code fix, which the grant bounds allow. Every fix changed a file the sessions read, so each rerun started fresh at S1 (restart boundaries). No stage was reused across runs.

Run-4 sessions (S1-S7):

| Session | Wall | Cost |
|---|---|---|
| S1 | 793 s | $2.78 |
| S2 | 49 s | $0.37 |
| S3 | 133 s | $0.85 |
| S4 | 160 s | $0.99 |
| S5 | 110 s | $0.43 |
| S6 | 200 s | $1.16 |
| S7 | 51 s | $0.44 |

Run-4 results:

- S1 and S3 checks are `usable`. S1 saved 22 entries, and all of them are unchanged in S3.
- The S1 and S2 facts bytes match, and the S2 and S3 VOC bytes match.
- locations-summit area_facts: new-providence-01, chatham-03, berkeley-heights-02, madison-02, summit-02, plus a folder row for Quillmere Hollow.
- Plants:
  - The summit year: new-providence-01 was planted as 1766, record 1759.
  - The pelvic-floor `$165`: the record is `$145`.
- Review removed both plants. The price row cites `.spec/shared/business/business/info.md:24`, and the year row cites `unit-specs/locations-summit.yaml:85-96`. `check-review-edit check` exited 0.

Cleanup and absence checks after each run:

- The consumer dir and the evidence root are absent.
- There are 0 `~/.claude.json` trust entries under `.temp/client-voice/local-area-facts/`.
- `blepsis list_tabs` shows only `about:blank`. `blepsis stop` ran after run 2.

Blocked checks: none.

## D12 judged self-test

A read each source with WebFetch, and used pdftotext for the govinfo PDF.

| Run | Entries checked | Verdict |
|---|---|---|
| 4 (committed) | summit-01; new-providence-01 (1759 balcony); chatham-01 (John Day's Bridge, 1773); berkeley-heights-01 (1951 referendum); madison-01 (Rose City) | each excerpt is verbatim at its URL and supports the statement |
| 3 | summit-01, new-providence-01, chatham-01, chatham-03 (PDF, 1837), berkeley-heights-01, madison-01 | all supported |
| 2 | summit-01, new-providence-03, chatham-01 (PDF), chatham-02, berkeley-heights-01, madison-04 | all supported |
| planted | a release year stated as the filming year | rejected. The excerpt supports the release year and "set in", not the filming year or place |

## Known limitations

- L1-L5 from plan.md remain open:
  - L1: completeness per place is not proven.
  - L2: `refresh` is not live-proven.
  - L3: a mid-run facts failure is proven structurally only.
  - L4: the conflict proof depends on the research finding the subject. Run 4 found it on the first S1.
  - L5: public pages can change before a recapture.
- The U5 "spec in context" check strips `cat -n` prefixes, so it depends on the Read output format.

## Unverified criteria

None.

## check.fix (2026-10-09)

- Input: the newest review-B.md entry, "Handed to A": B-F1 and B-F2.
- Before: `5d62c0aa4`. After: `7aa00770a` (tree clean, no `issues/` path in `git diff e8b66d89c...HEAD`).
- Grant: `readiness.yaml` grants[0], reused and not widened.

### Repairs

| Commit | What |
|---|---|
| 428b90f81 | prep Step 5b: covered places come from the current folder and IA, never from `facts/local.md`. A PLB location page covers its own `geo-areas.md` rows. An SAB service-area page covers its own `service_areas` area. Other area-using units cover every place of the location they serve |
| 27e62d70b | capture driver adds the fixture place `Larkspur Glen` to `geo-areas.md` after S3 and before S4. README S4 row updated |
| da1cd67c0 | run-5 recording (93 Test-Change trailers) |
| 7aa00770a | new S4 UNRESEARCHED case, plus two expectation changes cited below |

plan.md "Implementation notes (2026-10-09, check.fix)": IN5 refines D7 (request places from the current folder, citing design Q3-3a). IN6 records the late place and why the chain restarted at S1.

- **B-F2** repaired and proven live. On the old recording the new test was red ("Expected to contain: Larkspur Glen"). On run 5 it is green. Deliberate break: removing Larkspur Glen from the recorded S4 request turned it red, and restoring it turned it green.
- **B-F1** repaired in prose (the SAB bullet in Step 5b). It is not live-proven. See the operator blocker below.

Expectation changes, each with its real source:

- Spine owner-conflict case: it now matches the row by `owner_value` containing the wrong year, not by exact subject. Source: run 5's S1 wrote a correct conflict row (owner 1927, record 1897) with subject "incorporation date of the borough".
- `area-facts-allocation.test.ts` create and rewrite stdout: adds one `UNRESEARCHED <place>` line per requested place missing from `scope.places`. Source: run 5's real S4 request names Larkspur Glen (review-B F2).

### Live capture run 5

Ran `capture-local.ts --case local` once on 27e62d70b, 19:56:25-20:24:50, wall 1705 s, exit 0, ~$8.57.

| Session | Wall | Cost |
|---|---|---|
| S1 | 876 s | $3.98 |
| S2 | 38 s | $0.51 |
| S3 | 148 s | $0.98 |
| S4 | 309 s | $1.13 |
| S5 | 109 s | $0.44 |
| S6 | 126 s | $0.88 |
| S7 | 90 s | $0.63 |

- The prompt change in 428b90f81 invalidated S4 and every later session. The consumer was gone, so the chain restarted at S1. No stage was reused.
- S1-S3 checks are `usable`. S4 printed `UNRESEARCHED Larkspur Glen` and made no outside read. S7 changed only `sports-injury.yaml`.
- Plants:
  - chatham-01 planted as 1780 (record 1773) on summit.
  - `$165` planted on pelvic-floor (record `$145`).
- Review removed both. `$145` is present.
- Cleanup and absence checks:
  - `.temp/client-voice/local-area-facts*` is absent.
  - 0 `~/.claude.json` trust entries.
  - The research child left a Google "sorry" tab. It was closed by its full id, then `blepsis stop`. `list_tabs` shows only `about:blank`.

D12 on run-5 S1 (23 entries, 5 places), each read with WebFetch:

| Entry | Verdict |
|---|---|
| summit-01 (1869 Summit Township) | supported |
| new-providence-01 (Turkey Town) | supported |
| chatham-01 (John Day's Bridge, 1773) | supported |
| berkeley-heights-01 (John Berkeley) | supported |
| madison-01 (Rose City) | supported |

Each excerpt is verbatim at its URL. The planted release-year rejection from implement stands.

### Final checks on 7aa00770a

| Command | Result | Wall |
|---|---|---|
| `bun run hooks:typecheck` | exit 0 | 2 s |
| `AKROGON_BASE=e8b66d89c... bun run hooks:parity && bun run contracts:verify` | exit 0, `contracts: ok` (same 3 untouched warnings) | 2 s |
| `bun run hooks:selftest` | exit 0, 3444 pass, 1 todo, 0 fail, 3445 tests in 232 files | 145 s |
| `bun test --isolate` on the 8 changed test files | exit 0, 217 pass, 1 todo, 0 fail | 6 s |
| `bun run hooks:verify-libraries` | PASS, 97 skills | <1 s |

Pre-capture on 27e62d70b: typecheck 0, parity+contracts 0, selftest 0 (145 s, 3443 pass). Done-criteria 1-8 keep the proofs listed above, rerun green on the run-5 recording.

### Operator blocker: B-F1 live SAB proof (resolved: the operator added the grant operation, see the next section)

- Name/operation: one `local` research session plus one prep session on an SAB fixture business, recorded to prove an SAB service-area page requests its own `service_areas` area.
- Attempted operation: none was run. A compared it with grants[0] before running.
- Identity: the operator's Claude Code login, used by `launchSkillSession`.
- Error: outside the grant. grants[0] allows prep only "on the same fixture business", a single-location PLB. There is no SAB fixture business in the grant.
- Owner: operator.
- Operator action: add to `readiness.yaml` grants[0] an operation "one local research + one prep session on an SAB fixture business (fixture variant of the local case), recorded for spine stage 3", then rerun check.fix.

## check.fix, B-F1 live SAB proof (2026-10-09, after the operator grant)

- Grant: `readiness.yaml` grants[0] operation "one local research and one prep session on an SAB fixture business (fixture variant of the local case), recorded for spine stage 3". It was reused and not widened.
- Before: `7aa00770a`. After: `009ef5366` (tree clean, no `issues/` path in `git diff e8b66d89c...HEAD`).
- plan.md IN7 records the SAB capture case.

| Commit | What |
|---|---|
| 083b71b01 | `capture-local.ts --case sab` and the `local/sab-inputs/` fixture. The SAB business is the website business without `locations/`, with an `info.md` that lists the service areas Union County and Morris County. The three-page SAB IA has sports-injury plus one SERVICE-AREA page per county, with a meta mapping and SERVICE and SERVICE-AREA wireframes. README SAB section added. The local case is unchanged |
| 67abdb198 | SAB recording `local/sab-recording/` (new files) |
| 009ef5366 | spine describe "area_facts for SAB service-area pages", three cases |

### Live capture (SAB)

Ran `capture-local.ts --case sab` once on 083b71b01, 20:54:48-21:15:29, wall 1241 s, exit 0, ~$4.55.

| Session | Wall | Cost |
|---|---|---|
| S1 research route local | 1123 s | $3.83 |
| S2 prep create | 113 s | $0.72 |

- S1:
  - `check-voc-research` and `check-local-facts` both printed `usable`.
  - The facts build has two places with `location: null` and 6 entries each, with no conflicts.
  - `facts_calls` is 19.
- S2:
  - The recorded allocator request was `{"units":[{"unit_id":"sports-injury","places":["Union County","Morris County"]},{"unit_id":"union-county","places":["Union County"]},{"unit_id":"morris-county","places":["Morris County"]}]}`.
  - Specs: union-county got union-county-02, morris-county got morris-county-01, and sports-injury got union-county-01 and morris-county-02. No id is assigned twice.
  - S2 made 13 Bash calls and no outside read.
- Cleanup:
  - The absence check printed `case dir absent=true evidence root absent=true trust entries under root=0`.
  - `blepsis list_tabs` showed only `744780DD about:blank` before and after, then `blepsis stop` ran.

### Proof

- On the recording, the new describe has 3 pass, 0 fail.
- Deliberate break: emptying the union-county places in the recorded S2 request made "S2 requests each service-area page for its own county..." fail (2 pass, 1 fail). Restoring the file brought back 3 pass.
- There is no fail-before on the old prompt. The grant allows each run once on the final commit, and the old Step 5b selection is gone since 428b90f81. Review-B F1's own trace of that selection on the Union County record (`step5bRequest: []`) is the before evidence.

D12 on the SAB entries the specs use. A read each one with WebFetch, plus the Wikipedia raw source where WebFetch truncated the quote:

| Entry | Verdict |
|---|---|
| union-county-01 (formed 1857 from Essex County, last of 21 counties) | verbatim and supported |
| union-county-02 (flat and low, Watchung Mountains in the northwest) | verbatim and supported |
| morris-county-01 (created 1739 from Hunterdon County) | verbatim and supported |
| morris-county-02 (Morristown is the seat, in the southeast) | verbatim and supported |

### Final checks on 009ef5366

| Command | Result | Wall |
|---|---|---|
| `bun run hooks:typecheck` | exit 0 | 2 s |
| `AKROGON_BASE=e8b66d89c... bun run hooks:parity && bun run contracts:verify` | exit 0, `contracts: ok` | 2 s |
| `bun run hooks:selftest` | exit 0, 3447 pass, 1 todo, 0 fail, 3448 tests in 232 files | 146 s |
| `bun test --isolate` on the 8 changed test files | exit 0, 220 pass, 1 todo, 0 fail | 6 s |
| `bun run hooks:verify-libraries` | PASS, 97 skills | <1 s |

Pre-capture on 083b71b01: parity+contracts 0, selftest 0 (144 s, 3444 pass). Done-criteria 1-8 keep their proofs. Criterion 4 now also covers SAB: each SERVICE-AREA page gets its own county's rows, and no entry is assigned twice. B-F1 and B-F2 are both repaired and live-proven. No operator action is open.

## check.fix, merge lint failure (2026-10-09)

- Input: review-B.md "merge" entry. `framework:verify` exited 1 on the rebased head `e8bf27dca` (base `633713f41`) with biome `lint/suspicious/noShadowRestrictedNames` at `local-area-facts.test.ts:56` (`const escape`).
- Before: `e8bf27dca`. After: `7d849e9fd`.
- Repair `7d849e9fd`: the helper is renamed to `escapeRegExp` at line 56 and in its two uses at line 84. The regex and assertions are unchanged. The commit has a Test-Change trailer.
- Fail before and pass after: `bun run lint --diagnostic-level=error` exited 1 with one `noShadowRestrictedNames` on `e8bf27dca` and exits 0 on `7d849e9fd`.

| Command on 7d849e9fd | Result | Wall |
|---|---|---|
| `bun run hooks:typecheck` | exit 0 | 2 s |
| `AKROGON_BASE=633713f41... bun run hooks:parity && bun run contracts:verify` | exit 0 | 2 s |
| `bun run lint` | exit 0 (infos only) | <1 s |
| `bun run hooks:verify-libraries` | exit 0 | <1 s |
| `bun test --isolate` on the 8 changed test files | exit 0, 224 pass, 0 fail | 6 s |
| `bun run hooks:selftest` | exit 0, 3455 pass, 0 fail, 230 files | 202 s |

`framework:verify` was not rerun here, because merge runs it. Tree clean, and there is no `issues/` path in `git diff 633713f41...HEAD`. No live run was needed, because the rename changes no prompt or recording.
