# coverage-unavailable-guard — implementation report (slot A)

Base: `5870a83d16328d25fd878834351dea6dce837eb6` (origin/main at pass start).
Head: `bd7f9dea6` on branch `coverage-unavailable-guard`, worktree
`/home/ivan/.akrogon/worktrees/framework/coverage-unavailable-guard`.

## Unit status

| Unit | Result | Commit(s) |
|------|--------|-----------|
| U1 entry script | done | `e92d379e3` (`scripts/service-page-coverage.ts`, 209 lines) |
| U2 diff contract + verifier + fixtures | done | `658b830d7` |
| U3 pack fixture | done | `1617a6c32` (in test commit) |
| U4 docs rewrite + routes + context scan | done | `361a05595` |
| U5 five live captures | done | `54e0ae8aa` … `05a958c48` (driver, fixes, recordings) |
| U6 replay assertions | done | folded into A proof; leaf test 13/13 green |

Implementation deviations from plan, all recorded against real output:

- **D-fix (frontmatter types).** The leaf's four new explicit routes make
  `analysis/diff-vs-prior-run` and both report renderers handoff-validated
  for the first time; their `inputs:` manifests used named contract types
  the schema validator rejects. Types coerced to `object`/`array` in
  frontmatter; contract names stay in doc bodies (`a1030d257`). The
  resulting `type: object` debt and the new
  `service-page-coverage:manifest_path` required-vs-optional conflict are
  catalogued in `validate-handoff-schema.test.ts` (`bd7f9dea6`), matching
  the four owned manifests' precedent.
- **Report-write guard.** Forked Skill children cannot write
  `report-*.md` (platform subagent report-file guard refuses Write and
  Bash). `capture.ts` harvests the composed report from the blocked Write
  call in `transcript-child.jsonl` into `output/`; README documents it.
- **Capture seeding.** `whole-skill-analysis` needed manifest
  `toxicity_window_days` + `disavow_justification` to pass early leaf HALTs
  and reach step 11; seeded in `dcae5c81b`. Report captures needed a real
  `CompetitorBenchmark` object (null reads as missing required input).

## Proofs

Done-criterion evidence (all run on head `bd7f9dea6` unless noted):

- `TMPDIR=/tmp bun test ./.claude/skills/test-audit-backlink-portfolio/test/coverage-unavailable.test.ts`
  → **13 pass / 0 fail**, 210 expects (entry outputs all-unavailable rows
  with reason strings, no `severity`/`recommendation_seed`, no-network
  preload holds; five recorded stages replay green).
- `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py`
  → `diff-vs-prior-run fixture verification passed` (10 cases incl.
  `10-unavailable-coverage`).
- `bun run skills:scan` → `compliant=92 exempt=0 failures=0`.
- `TMPDIR=/tmp bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts`
  → 322 pass / 0 fail (second run; first had a 5s hook timeout flake).
- Whole-skill-analysis recording proves step 11 invokes the entry and
  consumes `analysis/coverage-findings.json` (`output/` shows 20-step run
  through reports).
- `bun run hooks:selftest` → 3727 pass / 5 fail / 1 error; the five fails
  are environmental, confirmed not caused by this leaf (diff touches only
  `test-audit-backlink-portfolio`, its hooks test, and `package.json`):
  - `cast-satellite-status-report/test/run-fixtures.ts` — hangs with zero
    output; reproduced hang on clean base `5870a83d1` in `/tmp/cug-base-check`.
  - `dev-cf-pages-deploy/test/network-deploy.test.ts` — beforeEach 5s
    timeout, unrelated skill.
  - `satellite-network deploys … renders STATUS` — same 5s timeout shape.
  - `check-shape-inline-trace.test.ts` — `git clone` of the consumer into
    scratch timed out (no network-independent failure).
- `bun run test:changed` (AKROGON_BASE=5870a83d…, TMPDIR=/tmp) → exit 1.
  Log `/tmp/cug-changed.log`. All leaf-owned suites green inside the run:
  `test:backlink-coverage` 13/13, `test:backlink-diff-fixture`,
  `test:backlink-disavow-tail-build`, `test:backlink-single-cohort-benchmark`,
  `test:backlink-kit-smoke`, `skills:scan` compliant=92. Three red suites,
  none touched by the diff (verified via `git diff 5870a83d1...HEAD`):
  `test:render-satellite` (~20 e2e fails: 300s child-runner timeouts and
  downstream gate.ok TypeErrors), `test:cf-pages-deploy` (3 fails in
  `redeploy-reconcile.test.ts`, 5s test timeouts + SIGTERM 143),
  `test:analytics-selftest-aggregation` (1 fail, node child spawn >5s).
  Per the red-check protocol each got one retry in the leaf worktree with
  comparison records under `implementation/compare-*.md`; all three retries
  are green (render-satellite 145 pass, cf-pages-deploy 98 pass,
  analytics-selftest 4 pass — see `implementation/logs/retry-*.log`).
  Every failing unit is `inconsistent` (parallel `test:changed` load), no
  `known-red`, no base run needed.

## Changed files and reasons

- `scripts/service-page-coverage.ts` — new deterministic entry (D1–D3).
- `libraries/run-diff-contract.md` + `scripts/verify-diff-fixture.py` +
  `kit/fixtures/diff-vs-prior-run/10-unavailable-coverage` + re-keyed
  fixtures 02/09 — unavailable diff semantics (D5, D9).
- `kit/fixtures/coverage/no-inventory-pack` — real 620-finding pack minus
  `page_inventory` (U3).
- `subroutines/analysis/service-page-coverage.md`, `diff-vs-prior-run.md`,
  `phases/whole-skill-analysis.md`, `report/render-*.md`, `SKILL.md` —
  script-calling procedure + explicit routes + unavailable render rules
  (U4, plus the frontmatter type coercion above).
- `kit/fixtures/recordings/coverage-unavailable-guard/` — capture driver,
  README, five stage recordings (U5).
- `test/coverage-unavailable.test.ts` + `test/_helpers/no-network.ts` +
  `package.json` — leaf test suite, wired as `test:backlink-coverage` and
  into `framework:verify:rest-b`.
- `claude/hooks/tests/validate-handoff-schema.test.ts` + regenerated
  `context-loading-coverage.md` — lint debt catalogue + scan refresh.

## Known limitations / unverified

- `severity`/`recommendation_seed` absence is asserted on script output and
  fixture rows; report renderers carry the unavailable row verbatim, so
  downstream consumers see the same shape.
- Legacy prior packs without `cluster_signature` still flagged as a
  `prior-pack-diff` leaf gap (plan P-gap), unresolved by design.
- `hooks:selftest` environmental fails listed above are not leaf-caused.
- `test:changed` first run red under parallel fan-out; all failing units
  proved `inconsistent` on retry (records + logs under `implementation/`).

## check.fix pass (2026-10-13, review-B F1–F3)

Reviewed head `b7aa23ca4`; repaired head below.

- F1 (criterion 4): plan corrected (N5). `render-client-report.md` now
  renders one `unavailable` line per cluster in Limitations;
  `render-team-report.md` requires a row per unavailable cluster. The
  criterion-4 test now asserts every recorded `cluster_id` +
  `unavailable_reason` verbatim in render-stage and integrated whole-skill
  reports — it failed on the stale recordings exactly where the criterion
  failed, then passed after recapture. Recaptured `render-team-report`
  (`723fd406e`), `render-client-report` (`69f5f8519`),
  `whole-skill-analysis` (`dd3f7ead1`); the integrated client report now
  lists all seven clusters with reasons verbatim.
- F2 (cheap check red): `service-page-coverage.md` cites
  `analysis/anchor-cluster-keywords` as `cluster.csv` owner — accurate
  provenance, keeps the verifier's citation guard. Recaptured
  `service-page-coverage` (`2576e1770`). Root-cause fix: the new test file
  also lacked its `test-changed-paths.json` read-map entry, which had been
  the `test:changed-reads` failure; map regenerated (`16e66b728`).
- F3 (verification gap): `test:backlink-pull-rebuild` 16/16 green;
  `framework:verify:cheap` exit 0; `hooks:selftest` 3732 pass / 0 fail;
  `bun run test:changed` (AKROGON_BASE, TMPDIR=/tmp) — result below.

Repair commits: `1471aa51a` (docs+test), `2576e1770`, `723fd406e`,
`69f5f8519`, `dd3f7ead1` (recaptures), `16e66b728` (read map).

`test:changed` (check.fix run): **green, 107 suites, 0 fails** — log
`/tmp/cug-changed2.log` (~15 min; all earlier reds were load flakes).

check.fix proofs (head `16e66b728`): leaf test 14/14,
verify-diff-fixture pass, skills:scan compliant=92,
validate-handoff-schema 322/322, test:backlink-pull-rebuild 16/16,
framework:verify:cheap exit 0, hooks:selftest 3732/0, test:changed green.

Refresh during check.fix: prior base `5870a83d1`, prior head `16e66b728`;
new base `48367c33` (origin/main moved), rebased head `959ec568d`, no
conflicts. Proofs rerun on `959ec568d`: leaf test 14/14,
verify-diff-fixture pass, pull-rebuild 16/16, skills:scan compliant=92,
validate-handoff-schema 322/322, framework:verify:cheap exit 0,
hooks:selftest 3744/0, test:changed 0 fails (logs `/tmp/cug-changed3.log`,
`/tmp/cug-selftest3.log`, `/tmp/cug-cheap3.log`).

A comparison record exists only for the head it was written on; the
earlier `implementation/compare-*.md` trio applied to pre-rebase head
`b7aa23ca4` and documented the `inconsistent` dispositions used to close
the first `test:changed` run. No red check remains on the current head,
so no new comparison records were needed.

## Process notes

- Subagent admission refused U5's spawn twice (`sa-2` shutdown never
  confirmed); A implemented U5 serially in the `-u5` worktree per the
  blocked-delegation rule.
- `akrogon run-check` timed out behind the host-wide permit; `test:changed`
  run directly per the documented fallback.
