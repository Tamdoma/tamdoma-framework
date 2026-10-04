# Verdicts: _shared leaf (U1)

Base: 23fe38631 (detached HEAD). Worktree: test-cleanup-shared-u1.
Evidence logs: implementation/evidence-u1/<name>.log (+ <name>.exit). All runs at base, after `bun install`.
Locked question applied per row: would a broken real guarantee (required behavior, security, money, data) be caught?

Summary: every owned test file, runner, fixture family and owned `framework:verify:core` step is verdict **keep**. Nothing removed, replaced or made advisory, so criterion 2 has no seeded-break rows. No edits landed (empty chunk commit). Fail-fast runners are enumerated below for Wave-2 (U4); nothing repaired per brief section 5.

## Verdict rows — framework:verify:core steps

| Step | Verdict | Guard guarantee | Evidence |
|---|---|---|---|
| validators:rule-consistency | keep | contract↔adapter↔INDEX consistency for all 9 blocking humanizer rules + 3 drift fixtures prove the check fires | `bun run validators:rule-consistency` exit 0, "PASS rule consistency" (validators-rule-consistency.log) |
| validators:verify-fixtures | keep | 29 humanizer-validator fixture dirs (known-pass/fail, edge, safe-skip, drift via rule-consistency) + 2 CLI usage-error cases: validator status/violation-rule output contract | `bun run validators:verify-fixtures` exit 0, 31 PASS lines (validators-verify-fixtures.log) |
| validators:verify-mockup-coverage-fixtures | keep | 25 mockup-paragraph-coverage fixtures (dropped-paragraph, unmatched variants, skip-markers) + CLI summary-line contract; expected sentences are hand-written, not derived | `bun run validators:verify-mockup-coverage-fixtures` exit 0, 26 pass 0 fail (validators-verify-mockup.log) |
| validators:verify-render-coverage-fixtures | keep | 9 render-paragraph-coverage fixtures: fail-dropped-paragraph, halt-missing-page-map, route binding | `bun run validators:verify-render-coverage-fixtures` exit 0, 9 PASS lines (validators-verify-render.log) |
| validators:verify-image-slot-coverage-fixtures | keep | 28 image-slot fixtures: stock/broken/unapproved-image fails, allowlist + provenance, canonical /.spec handoff | `bun run validators:verify-image-slot-coverage-fixtures` exit 0, 29 PASS incl. canonical handoff (validators-verify-image-slot.log) |
| validators:verify-repo-paths-fixtures | keep | canonical /.spec,/.claude,/.temp path resolution posix+win32, 7 fixtures + controls | `bun run validators:verify-repo-paths-fixtures` exit 0, "repo-path fixtures passed" (validators-verify-repo-paths.log) |
| validators:verify-motion-vocabulary-fixtures | keep | 60 corpus + 9 drift observers + 2 live kit contract checks + 4 parser diagnostics + 2 30s perf ceilings | `bun run validators:verify-motion-vocabulary-fixtures` exit 0, "PASS motion vocabulary fixtures (60 corpus, 9 drift)" (validators-verify-motion.log) |
| validators:verify-secret-env | keep | MISSING_ENV halt shape, resolveSecret/readSecret, redact incl. registered secrets | `bun run validators:verify-secret-env` exit 0, "secret-env verifier ok" (validators-verify-secret-env.log) |
| validators:verify-secret-env-index | keep | .env.example↔declared-names drift across 6 readers + reader coverage assertions; protects committed-secret hygiene | `bun run validators:verify-secret-env-index` exit 0, self-test + index ok (validators-verify-secret-env-index.log) |
| test:font-inputs | keep | 11 font-delivery self-test cases: missing file/license/embed, stale note detection | `bun run test:font-inputs` exit 0, 11 PASS + "font delivery fixtures verified" (test-font-inputs.log) |
| test:ahrefs-client | keep (whole step). _shared half: keep — auth/cost/quota/retry/redaction/envelope contract. Foreign half (test-audit-journey-strategy ahrefs-pull-runner.test.ts): verdict only, no edit per brief/D7 | `bun run test:ahrefs-client` exit 0, 28 pass across 2 files (test-ahrefs-client.log) |
| test:sanctions-register | keep — standalone step, not in core chain (wiring is a chain-composition matter outside owned entries) | `bun run test:sanctions-register` exit 0, 3-case verdict (test-sanctions-register.log) |
| test:migrate-deploy-workers:typecheck | keep by lock (D2 locked policy check). Recorded: fails at base, exit 2, in foreign `.claude/skills/dev-cf-pages-deploy/scripts/shutdown-core.ts:74,75,115` — evidence migrate-deploy-typecheck.log; repair is that leaf's file | `bun run test:migrate-deploy-workers:typecheck` exit 2 |

## Verdict rows — tracked test files

| File | Verdict | Guard guarantee | Evidence |
|---|---|---|---|
| libraries/build-record.test.ts | keep | build-record schema halts (missing field, bad version, non-string hash), atomic write + sha256, staleness key diff incl. chrome/chrome_plan backfill | `bun test ./.claude/skills/_shared/libraries/build-record.test.ts` exit 0, 11 pass (test-build-record.log). NOTE: not in core chain |
| libraries/chrome-copy.test.ts | keep | ChromeCopyHalt per-field halts, sectionRoots per-site-type ordering, schema-vs-parser consistency | `bun test ./.claude/skills/_shared/libraries/chrome-copy.test.ts` exit 0, 13 pass (test-chrome-copy.log). NOTE: reads foreign schema write-satellite-content/data/chrome.schema.json (valid cross-check). Not in core chain |
| libraries/page-measure.test.ts | keep | real-Chromium nav-chrome capture ops (menu-open, scrolled, anchor, header-fit overflow), BROWSER_UNAVAILABLE halt, review-variants import contract | `bun test ./.claude/skills/_shared/libraries/page-measure.test.ts` exit 0, 5 pass / 126s (test-page-measure.log). Not in core chain |
| libraries/satellite-review-records.test.ts | keep | site-review + review-envelope schema halts (finding kinds, p1 state/width sets, evidence-required-on-fail), reviewFreshness stale/failed detection | `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts` exit 0, 24 pass (test-review-records.log). Not in core chain |
| libraries/satellite-site-capture.test.ts | keep | capture manifest shape/filenames/determinism, failed-request attribution, anchor reflow regression | `bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` exit 0, 4 pass incl. real-Chromium cases (test-site-capture.log). Not in core chain |
| libraries/static-http.test.ts | keep | path-traversal 403, exact bytes, index resolution, custom 404, transform scoping | `bun test ./.claude/skills/_shared/libraries/static-http.test.ts` exit 0, 5 pass (test-static-http.log). Not in core chain |
| libraries/tree-hash.test.ts | keep | path-independent hashing, exclusion handling | `bun test ./.claude/skills/_shared/libraries/tree-hash.test.ts` exit 0, 2 pass (test-tree-hash.log). Not in core chain |
| libraries/cf-transport/cf-transport.test.ts | keep | preload transport registry, dry-run, secret redaction in error bodies, 429/5xx retry budget | `bun test ./.claude/skills/_shared/libraries/cf-transport/cf-transport.test.ts` exit 0, 7 pass (test-cf-transport.log). Not in core chain |
| libraries/ahrefs-client/test/ahrefs-client.test.ts | keep | see test:ahrefs-client row | test-ahrefs-client.log (gated via test:ahrefs-client) |
| libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts | keep | see validators:verify-mockup-coverage-fixtures row | validators-verify-mockup.log (gated) |
| scripts/pool-smell.test.ts | keep | smell gate used by prepare-briefs halt + arch-* skills: banned-token/formulaic/repetition detection, per-field groups, missing pool reporting, CLI exit contract | `bun test ./.claude/skills/_shared/scripts/pool-smell.test.ts` exit 0, 9 pass (test-pool-smell.log). Not in core chain |
| .claude/scripts/test-preview-server.ts | keep | traversal guard (encoded ../, drive paths), 127.0.0.1 bind, ephemeral port, no-cache | `bun .claude/scripts/test-preview-server.ts` exit 0, 7 pass (test-preview-server.log). Not in core chain |
| subroutines/validation/fixtures/formspark/formspark.spec.ts | keep | formspark/Botpoison static-export submit-path contract (stubbed SDK, intercepted network) | `npx playwright test` in fixture dir: 2 passed (list + run at HEAD). Ad-hoc suite per AREA.md; not in core chain |

## Verdict rows — runner/verify scripts (file-level)

| File | Verdict | Note | Evidence |
|---|---|---|---|
| humanizer-validator/scripts/verify-validator-fixtures.ts | keep | collect-all runner for the step above | validators-verify-fixtures.log |
| humanizer-validator/scripts/verify-rule-consistency.ts | keep | fail-fast, see list below | validators-rule-consistency.log |
| render-paragraph-coverage/scripts/verify-fixtures.ts | keep | collect-all | validators-verify-render.log |
| image-slot-coverage/scripts/verify-fixtures.ts | keep | collect-all | validators-verify-image-slot.log |
| repo-paths/scripts/verify-fixtures.ts | keep | fail-fast | validators-verify-repo-paths.log |
| motion-vocabulary/scripts/verify-fixtures.ts | keep | fail-fast | validators-verify-motion.log |
| secret-env/scripts/verify-secret-env.ts | keep | fail-fast | validators-verify-secret-env.log |
| secret-env/scripts/verify-secret-env-index.ts | keep | entry point: self-test + collectors + aggregated drift message | validators-verify-secret-env-index.log |
| secret-env/scripts/verify-secret-env-index-self-test.ts | keep | unit self-test imported by index runner | same log ("self-test ok") |
| secret-env/scripts/verify-secret-env-index-shared.ts | keep | shared collector/assert library for the index runner | same log |
| sanctions-register/scripts/verify-fixtures.js | keep | fail-fast 3-case verifier of dev-build-astro verify-composition-coverage sanctions behavior | test-sanctions-register.log |
| scripts/check-font-delivery.ts | keep | production gate + collect-all --self-test | test-font-inputs.log |
| libraries/ahrefs-client/scripts/ahrefs-v3-live-smoke.ts | keep | operator diagnostic (requires AHREFS_API_KEY + flags; not a gate). Collects per-endpoint failures before AhrefsSmokeHalt | `bun .../ahrefs-v3-live-smoke.ts` (no args) exit 1, AHREFS_SMOKE_INPUT as coded (ahrefs-smoke-noargs.log) |

## Verdict rows — fixture families

| Family | Verdict | Judged with runner |
|---|---|---|
| humanizer-validator/kit/fixtures/** (29 dirs + 3 drift) | keep | verify-validator-fixtures.ts / verify-rule-consistency.ts |
| image-slot-coverage/kit/fixtures/** (28 dirs) | keep | verify-fixtures.ts |
| impeccable-design-contract/fixtures/** (13 dirs) | keep | foreign runner test-audit-design-impeccable/test/run-fixtures.ts (read-only run): all 13 + full suite PASS, exit 0 (impeccable-fixtures.log) |
| mockup-paragraph-coverage/kit/fixtures/** (16 dirs) | keep | verify-fixtures.test.ts |
| motion-vocabulary/fixtures/** (corpus.json + 9 drift) | keep | verify-fixtures.ts |
| render-paragraph-coverage/kit/fixtures/** (9 dirs) | keep | verify-fixtures.ts |
| scripts/fixtures/font-delivery/** (11 dirs) | keep | check-font-delivery.ts --self-test |
| subroutines/validation/fixtures/formspark/** | keep | formspark.spec.ts (ad-hoc playwright) |

## Fail-fast runners (Wave-2 / U4 repair list; NOT repaired here)

1. `humanizer-validator/scripts/verify-rule-consistency.ts` — first throw exits. Loops: rules at :69 (9 blocking rule ids × ~6 checks each), drift fixtures at :118 (3 cases). Run order: assertConsistent → assertDriftFixtures.
2. `repo-paths/scripts/verify-fixtures.ts` — first throw exits (:39,:54,:67). Loop :27-28: 2 platforms × (7 fixtures + 1 default-spec + 3 negative controls) = 22 cases, plus rooted/unrooted env block (~2 cases).
3. `motion-vocabulary/scripts/verify-fixtures.ts` — first throw exits. Loops: corpus :48 (60 cases), malformed :64 (2), offset :91 (2), observer contract :110 (2), canonical kit :120 (2 skills), drift :131 (9), 2 timing blocks (no loop). ≈79 cases.
4. `secret-env/scripts/verify-secret-env.ts` — linear asserts, ~9 checks, first failure exits; no result collection.
5. `sanctions-register/scripts/verify-fixtures.js` — 3 sequential case blocks via assert() → process.exit(1) at :55; cases ~lines 80/95/107.
6. `secret-env/scripts/verify-secret-env-index.ts` (with -self-test/-shared) — mixed: every collector and `assertConsumerCoverage` (shared :58) throws first-error; `computeIndexDrift`/`assertNoDrift` (shared :203) already aggregates missing+extra names. Counted as fail-fast for U4 decision.
7. `humanizer-validator/scripts/verify-validator-fixtures.ts` — partial: fixture loop collects pass/fail, but any non-ValidatorHalt throw inside runFixture rethrows and aborts the run (infra errors hide remaining fixtures).
8. `render-paragraph-coverage/scripts/verify-fixtures.ts` — partial: collects expected mismatches; non-RenderCoverageHalt throws inside runFixture abort the whole run.
9. `image-slot-coverage/scripts/verify-fixtures.ts` — partial: collects expected mismatches; unexpected throws (runCoverage, materializeProject) abort the whole run.

## Already collect-all

- `scripts/check-font-delivery.ts --self-test` — 11 cases accumulated, all printed, single exit code.
- `scripts/pool-smell.ts` (CLI under pool-smell.test.ts) — emits all POOL_SMELL_FAILED lines.
- `mockup-paragraph-coverage/scripts/verify-fixtures.test.ts` — bun:test, one test() per fixture, collect-all by runner.
- All `bun:test` unit files (build-record, chrome-copy, page-measure, satellite-*, static-http, tree-hash, cf-transport, ahrefs-client, pool-smell.test.ts) — framework collects failures per test.
- `.claude/scripts/test-preview-server.ts` — sequential assert accumulator, prints all, single exit.
- `ahrefs-v3-live-smoke.ts` — collects per-endpoint failures, throws AhrefsSmokeHalt naming all.
- `formspark.spec.ts` — playwright runner collects.
- `verify-secret-env-index.ts` drift comparison — aggregates (see mixed note above).

## Non-test files inspected, no row

- `scripts/check-batch-reads.ts` — production preflight validator for batch-lane (not a test runner); referenced by inject-context tests (foreign). Exit-2 usage verified by inspection.
- `scripts/pool-smell.ts`, `batch-lane.ts`, `gate-repairs.ts`, `repairs-envelope.ts`, `inject-context.ts`, `.claude/scripts/preview-server.ts` — production code.
- `libraries/diffusion-curve-method/calibration-reference/` — reference data, no runner.

## No seeded-break rows

No check was removed, replaced or made advisory; criterion 2 is vacuously satisfied. Rows lacking evidence would have been left `open` — none lack evidence.

## Wiring notes

- All 12 named owned script steps exit 0 standalone at base except `test:migrate-deploy-workers:typecheck` (exit 2, foreign file, see row).
- Loose `*.test.ts` files and `.claude/scripts/test-preview-server.ts` pass standalone but are not named in `framework:verify:core` or merge_checks; whether loose suites join the merge gate is alias/composition scope (verify-aliases leaf), not this leaf's named package.json entries. No new script entries were created.
