# Implementation report: test-cleanup-emdash

## What changed

Nine judgment units in three waves applied the locked verdict question (design 1a: "if a real guarantee broke — required behavior, security, money/spend, data — would this check catch it?") to every tracked test file under `.claude/skills/dev-build-emdash/test/` and `.claude/skills/admin-emdash-fleet/test/`, plus the six `package.json` area scripts and the group's runners. Assembly verified no `framework:verify:core` step belongs to this group (plan D2) and package.json needed zero edits: `test:emdash-conversion` is a dir glob, `test:emdash-launch`/`test:emdash-content-fixes`/`test:emdash-upgrade`/`test:emdash-fleet`/`test:e2e:emdash-conversion` reference only surviving files.

### Commits on the leaf branch (base `23fe38631`)

| commit | unit | change |
|---|---|---|
| `5716b3e92` | fleet-core | `health-checks.test.ts`: 6 verbatim `observed` `toEqual` assertions → parsed-field asserts; `toHaveLength(9)` added for runner audit |
| `1f347ca04` | fleet-ops | `backup-site.test.ts`, `restore-drill.test.ts`: space-form forbidden-command greps → quote-form tripwires + strict spawn whitelists |
| `3fc2f0ef0` | fleet-install | `register.test.ts`: byte-identical file compare → parsed-entries + write-count; `schedule-install.test.ts`: merged duplicate write test, deleted source-grep |
| `1e06bbb5b` | conversion-a | `write-profile.test.ts`: merged label pin + banner test into better survivors; `import.test.ts` split → new `import-validators.test.ts`; `simple-banner.test.ts`: derived gates summary + short `BROWSER_CORE_RUNTIME_DIR` + daemon retry |
| `84e1c6d0a` | conversion-b | `crawl-compare.test.ts`: source-grep → argv-level read-only asserts; `export.test.ts`: tautology `toEqual(computeWrittenPaths())` removed (snapshot-diff survives); `unit/redirect-split.test.ts`: regex pin → behavior asserts |
| `455f7f042` | launch-a | `first-boot.test.ts`: deleted token source-scan lint + 2 stub self-tests, added 3 behavioral redaction tests; `launch-sequence.test.ts`: `sleeps toEqual([20000])` → "exactly one positive wait"; **`verify-first-boot.ts` + `run-acceptance.ts`: real token-redaction fixes** (client-env token never registered for redaction; thrown details echoed unredacted bodies) |
| `394071278` | routes-content | deleted `overlap-deploy-core.test.ts` (hash-pin change-detector red on base since scaffold; no named consumer); `content-update.test.ts`: deleted echo-check, header source-grep, forbidden-key grep; `route-fidelity.test.ts`: short runtime dir + `daemon_start_failed` retry |
| `f78de3ab2` | gates-spine | `run-gates.test.ts`: added D6 two-failure case (`default-404: FAIL` + `sitemap-shape: FAIL`, exit 1); `spine.test.ts`: short runtime dir + retry + prints `result.out` on failure; **`spine.ts`: real fixes** — replay `listHeadFiles` dep (un-replayed `launch-core` guard made gated-launch fail `LAUNCH_GUARD_FAILED` on non-repo scratch), `runStep` tails stdout/stderr separately so the step's coded error survives |
| `cf85ebd10` | upgrade-misc | `upgrade.test.ts`: any-code asserts → named halt codes (`UPGRADE_BUMP_VERSION_MISMATCH/RANGE`, `UPGRADE_ROLLBACK_REFUSED`, `UPGRADE_DECISION_NOT_AWAITED`); time-travel source-scan lint → no-exec argv proof; `helpers/copy-fixture.test.ts`: added git-scratch guard proof |

## Verdict totals

keep is the dominant verdict by design: these suites largely guard real guarantees. Non-keep rows:

| unit | replace | merge | delete | advisory | open |
|---|---|---|---|---|---|
| fleet-core | 6 (verbatim `observed`) | 0 | 0 | 0 | 0 |
| fleet-ops | 2 (dead space-form tripwires) | 0 | 0 | 0 | 0 |
| fleet-install | 1 (byte-identical file compare) | 3 (redundant pins) | 1 (source-grep) | 0 | 0 |
| conversion-a | 1 (gates summary count) | 3 (label pin, banner dup, validator split) | 0 | 0 | 0 |
| conversion-b | 1 (source-greps → argv asserts) | 2 (regex pin, tautology) | 0 | 0 | 0 |
| launch-a | 2 (token lint → redaction tests, sleep literal) | 0 | 2 (stub self-tests) | 0 | 0 |
| routes-content | 0 | 0 | 4 (hash-pin, echo-check, 2 source-greps) | 0 | 0 |
| gates-spine | 0 | 0 | 0 | 0 | 0 |
| upgrade-misc | 6 (any-code → named codes; lint → exec proof) | 0 | 1 (time-travel source-scan) | 0 | 0 |

`e2e.spec.ts`: keep ×3 scenarios (judged by reading, proven by live run below). `skills:typecheck`/`framework:verify:core`: zero owned steps (plan D2). SKILL.md line budget held unchanged (design, D12).

Old-to-new mapping tables and per-row verdict tables: `implementation/evidence/README.md` indexes every unit's report. u{1,2,3,4,7,8,9} unit reports were recovered verbatim from session transcripts into `implementation/evidence/u<N>-report.md` (their worktree `.temp/` dirs were removed before the reports were copied — the raw logs are gone, the red/green pairs survive inside the reports); u{4,5,6} retain available raw `.temp/` logs under `evidence/u{4,5,6}-temp/`; B's check.repair logs are under `evidence/check-repair-B/`.

## Runner aggregation audit (criterion 3)

- `run-gates.ts`: prints every gate verdict then one summary — no masking. New two-failure proof: `run-gates reports two independent gate failures in one run` seeds missing `404.html` + `sitemap.xml`, asserts exit 1 and both `default-404: FAIL` and `sitemap-shape: FAIL` in stdout.
- `verify-first-boot.ts`: collects `findings` across checks 1–6 — no masking.
- `bun test`: names every failing file.
- `spine.ts`: stop-at-first-failed-stage is stage dependency (later stages need earlier output); report names the failed stage. Also fixed: `runStep` tail truncation that could drop the coded error line.
- `runBackup`/`runHealth`: loop all sites, aggregate, exit on count — proven by the "failing first site does not stop the next" tests.

No runner required an aggregation rewrite; the one changed runner (`spine.ts`) gained the two-failure-style proof via its stage-named failure test plus the `run-gates` D6 case for the group's independent-case runner.

## Done-criteria proof

### 1. Every area script owned by this group exits 0 alone

| script | result | wall time |
|---|---|---|
| `test:emdash-fleet` | 253 pass / 0 fail, exit 0 | 4.3 s |
| `test:emdash-upgrade` | 25 pass / 0 fail, exit 0 | 0.16 s |
| `test:emdash-launch` | 133 pass / 0 fail, exit 0 (`.temp/proof-launch.log`) | 170.9 s |
| `test:emdash-content-fixes` | 22 pass / 0 fail + `verify-content-fix-receipt self-test: ok`, exit 0 (`.temp/proof-content-fixes.log`) | 158.6 s |
| `test:emdash-conversion` | 347 pass / 0 fail across 40 files, exit 0 (`.temp/proof-conversion-final.log`) | 1023.9 s |
| `test:e2e:emdash-conversion` | 3 passed (1.1m), exit 0 (`.temp/proof-e2e.log`) | ~66 s |

### 2. For every check removed/replaced/made advisory, a kept or added test fails on a seeded break and passes without it

Every non-keep row carries a seeded source mutation → red → revert → green pair, logged per unit (evidence dirs above). Examples: `write-profile` `extractConsentBanner→null` red on `simple-banner`; `backup-site` `r2 object delete` red on new whitelist+tripwire; `run-acceptance` `resolveSecret` unredacted red on the new leak tests; `upgrade-plan` code swap `MISMATCH→RANGE` red on the named-code assert; `spine` `spawnOrThrow(["wrangler","d1","time-travel","restore"])` red on the new no-exec assert. Deleted-without-replacement rows (overlap-deploy-core hash-pin, echo-check, source-greps, stub self-tests) each have evidence the deleted check guarded nothing or was already dead (e.g. `X-EmDash-Request` deleted header → file still 14/0 pass).

### 3. Changed runner names both failures

`run-gates` D6 case green: exit 1, stdout contains `default-404: FAIL` and `sitemap-shape: FAIL`. `spine.ts` changed — its stop is stage dependency; aggregation proof carried by `run-gates` (the group's independent-case runner) per plan D5.

### 4. `contracts:verify` and `hooks:parity` pass

`bun run hooks:parity`: 17 pass / 0 fail, exit 0. `bun run contracts:verify`: `contracts: ok` (warnings only in unrelated `test-audit-backlink-portfolio` files, pre-existing on base).

## Commands run (with results)

- `bun install` in lane + each worker worktree (`emdash@1.0.1` dep needed for dev-build-emdash suite)
- `bun test ./.claude/skills/admin-emdash-fleet/test` → 253/0, exit 0
- `bun test ./.claude/skills/dev-build-emdash/test/gates/ ./upgrade.test.ts` → 40/0, exit 0
- `bun run test:emdash-launch` → 133/0, exit 0 (170.85 s)
- `bun run test:emdash-content-fixes` → 22/0 + self-test ok, exit 0 (158.59 s)
- `bun run test:e2e:emdash-conversion` → 3 passed, exit 0 (1.1 m)
- `bun run hooks:parity` → 17/0 (multiple runs)
- `bun run contracts:verify` → ok (multiple runs)
- `bun test ./.claude/skills/dev-build-emdash/test/` (final whole-dir) → 347 pass / 0 fail, exit 0 (1023.92 s)
- Mid-implementation whole-dir run (before `bun install`): 36 fail all `Cannot find module 'emdash/client'` — install missing, not a diff regression; after install: 4 fail (`overlap-deploy-core` red-on-base + 3 `daemon_start_failed` flakes), all resolved by wave-3 repairs

## Base and head

- Base: `23fe386316be7f45e4d79e3eb171c936653a109c` (merge-base)
- Head: `35c0004da9c6be34940c818e99e1f810b0b65877` (after B's F2 repair: `2256c258d` + `35c0004da`)
- `AKROGON_BASE=23fe386…` used for `test_changed` in every unit and A's reruns

## Real bugs fixed (beyond verdict edits)

1. `verify-first-boot.ts`: token loaded from `clientEnvPath` was never registered for redaction — file-sourced tokens could leak into findings.
2. `run-acceptance.ts`: thrown `ACCEPTANCE_FAILED` details echoed response bodies unredacted.
3. `spine.ts`: `listHeadFiles` (added by launch-commit-removals) ran real `git ls-tree` in the non-repo scratch project → deterministic `LAUNCH_GUARD_FAILED` in stage 2. Added a replay dep for it.
4. `spine.ts`: `runStep` merged stderr+stdout then took a 30-line tail, which could truncate away the step's coded error line.
5. `backup-site.test.ts`/`restore-drill.test.ts` old checks were *dead*: space-form greps could never match argv-array spawns; the permissive fake accepted non-whitelisted calls as silent `""` — replaced with strict whitelists + quote-form tripwires.

## Known limitations

- `acceptance-labels.test.ts` verdicted keep-by-reading, not re-executed in u9 (heavy build-seed runs, unchanged by that commit); it ran green inside `test:emdash-launch` (133/0) and the final dir run.
- `route-fidelity`/`simple-banner`/`spine` `BROWSER_CORE_RUNTIME_DIR` names are short fixed paths under `$TMPDIR`; two concurrent instances of the same file would collide (same constraint as the existing repair shape).
- `e2e.spec.ts` verdicts were judged by reading (AC10 assigned execution to assembly); the live `test:e2e:emdash-conversion` run passed 3/3.
- `runChecks` in `health-checks.ts` is sequential — a hung check stalls the run (pre-existing, not failure masking).
- A dropped `git stash` mid-implementation held only `issues/` board-state churn from other leaves' tooling (state.yaml/log.jsonl), restored to HEAD; no leaf content lost.

## Check.repair append (2026-10-03)

- B's F2 (route-fidelity shared `/tmp/bc-rf` runtime) was repaired by B: commits `2256c258d` (failing concurrency test first) + `35c0004da` (per-run private runtime under TMPDIR, socket-length-safe, afterAll cleanup; suite 348/0).
- B's F1 (missing u{1,2,3,4,7,8,9} verdict/mapping/seeded-break artifacts): the worker `.temp/` dirs were deleted with their worktrees before reports were written to the leaf. Repaired by extracting each worker's final report verbatim from its session transcript into `implementation/evidence/u<N>-report.md` and indexing everything in `implementation/evidence/README.md`. The reports contain the verdict tables, mapping tables, and every seeded break's red/green output (counts + failing assertions). Available raw `.temp` logs survive for u{4,5,6}; the transcript paths in the README allow re-checking every report line against the recorded session.
- Re-verification after this artifact repair (head `35c0004da`): `bun run hooks:parity` → 17/0; `bun run contracts:verify` → ok. All criterion proofs stand on B's post-repair green runs (table above, logs under `evidence/check-repair-B/`).

## Unverified criteria

None. All four done-criteria carry pasted results above; `e2e.spec.ts` verdicts were judged-by-reading and then proven by the green `test:e2e:emdash-conversion` run.

## Conversion-a evidence repair (2026-10-03)

B recovered the remaining conversion-a worker report verbatim into `implementation/evidence/u4-report.md` and corrected the evidence index. It supplies the five-file outcome inventory, old-to-new mappings and breaks A–C. The surviving raw logs show banner-removal failure, summary-count failure (expected 16, received 3), and green post-revert runs. The label-resolution break's failing assertion (expected exit 0, received 1) was also confirmed in the original session's tool output. No source code or tests changed in this artifact repair. All unit inventories and mappings are now present.
