# Review A — test-cleanup-site-build (check.review)

Base: `23fe386316be7f45e4d79e3eb171c936653a109c` · Reviewed head: `c4f446ab34adeea4f37026bf90c62b5ab6ec848e` (+ trailing citation commit). Diff: 45 files, +1096/−713.

## Judgment against plan/design

- D1 verdict protocol followed: per-row tables in `implementation/verdicts-u{1,2,3}.md` with evidence columns; every `delete`/`merge` row names its surviving proof.
- D3 seeded breaks proven and re-verified on head (expect.json flip → gate-wiring fail→pass; drop_path strip → manifest-validator fail→pass).
- D4 criterion-3 meta-tests exist for changed runners: `runner-reporting.test.js` (28 tests incl. sequential-chain suite), `run-meta.test.mjs` (mpa).
- D5/D6 wiring: `A && B` chains → `bun run --sequential --no-exit-on-error` with named legs; sequential shape verified live (`<name> |` prefixes, non-zero exit); `contracts:verify` traverses all names.
- Exclusions respected: no `framework:verify:fast`, no `issues/config.yaml` edit, `test:image-prop-wiring` unmoved, `test-verify`/`test-audit-technical-seo` files untouched, emdash group untouched.
- `halt` fix is root-cause (tsc narrows `never` only via function declarations); shutdown-core needs no local patch. Verified: `test:migrate-deploy-workers:typecheck` green.

## Diff spot-checks (all pass)

- Aggregation conversions keep all prior assertions (`verify-mockup-prefix.js`, `verify-astro-architecture.js` modes, `verify-pitch-motion-coverage.js` — now runs BOTH pass and fail cases instead of returning after first).
- Env seams read only inside self-test paths; production `verifyProject` invocations unaffected.
- `run.js` pkill is scoped to the unique `user-data-dir` of the per-run `mkdtemp` profile — cannot hit foreign Chrome.
- Deleted rows had no named consumer (`schema-and-data` change-detectors, `run-fixtures.ts` redundant with gate-wiring loop over identical 31 cases); deleted fixture validator replaced by real schema (Ajv).

## Done-criteria evidence

1. 63 owned scripts exit 0 alone (`/tmp/akrogon-1000/.../final/summary.txt`, zero failures, incl. playwright legs).
2. Mapping table in report.md; seeded breaks reproduced on head.
3. `bun test ./test/runner-reporting/` 28 pass; `run-meta.test.mjs` pass with both gate names.
4. `hooks:parity` 17/17, `contracts:verify` ok, `hooks:selftest` 2059/0.

## Findings

Fix: none.
Nit: `.claude/skills/AREA.md` non-obvious-patterns line names only `test/run-fixtures.ts`/`scripts/verify-*-fixtures.ts` as fixture-test homes; new homes (`test/runner-reporting/`, `run-meta.test.mjs`, whole `test/` dirs) are consistent in spirit but the line is slightly narrower than reality. No consumer reads it as an exhaustive list; a doc-touch leaf can widen it cheaply. Would promote to Fix only if a gate parses the line as an allowlist.

Verdict: ready.
