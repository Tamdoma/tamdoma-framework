# Implementation report: audit-plan

Serial-solo run (plan's single unit); implemented by A during plan.synthesis red-evidence building, landed here unchanged. No workers, no sub-briefs.

## Changed files

- `7f44298b76` (test wave): `.claude/skills/test-audit-live-site/test/plan-audit.test.ts` (new; 24 cases over done-criteria 1-5 plus condition cases), `package.json` (`test:audit-live-site` script, `framework:verify:rest-d` membership beside `test:audit-design-impeccable`).
- `6993ef10da` (product wave): `.claude/skills/test-audit-live-site/scripts/plan-audit.ts` (CLI + `planAudit` + `renderSummary`; D1-D11 of plan.md), `.claude/skills/test-audit-live-site/data/settings.yaml` (serp/business-info unit prices and fixed caps with source lines).

Reasons: done-criteria 1-5 of brief.md, design run-folder layout and interfaces. No SKILL.md by design (audit-blueprint owns it; `scan-skill-shape.ts` scans only SKILL.md folders).

## Base and head

- Base (AKROGON_BASE, unchanged at refresh): `46fccee99d`; fetch at implement start moved only `origin/release`. Rebase no-op; head `6993ef10da` unchanged.
- Committed head: `6993ef10da`.

## Commands run and results

| Command | Result | Log |
|---|---|---|
| `bun test --isolate ./.claude/skills/test-audit-live-site/test/` (run-check `plan-audit`) | green, 24 pass / 912 expects, head `6993ef10da` | `implementation/check-plan-audit-1795234528554-3569741.log` |
| `bun run test:audit-live-site` (run-check `audit-live-site-script`) | green, same suite via the package script | `implementation/check-audit-live-site-script-1795234591980-3581513.log` |
| `bunx tsc --noEmit -p tsconfig.skills.json` (run-check `skills-typecheck`) | exit 0 | `implementation/check-skills-typecheck-1795234410455-3551343.log` |
| `bun .claude/skills/test-audit-live-site/scripts/plan-audit.ts ...` (run-check `cli-smoke`) | exit 1 `plan-audit: MISSING_INPUT: /tmp/phrases.yaml` — CLI prefix and exit shape confirmed | `implementation/check-cli-smoke-1795234546511-3571339.log` |
| `bun install --frozen-lockfile --backend=copyfile` (run-check `setup`) | exit 0 (fresh worktree had no node_modules) | `implementation/check-setup-1795234595384-3581994.log` |
| `akrogon verify` (checks: `cheap` flock install + own-modules + `framework:verify:cheap`) | `verify leaf 6993ef10da90d127efa529871e3657d00e07466f: green` | `implementation/check-cheap-1795234615921-3581994.log` (and siblings) |

Deliberate-break reds recorded at planning (each a one-edit violation, reverted before the test commit): `red-dedup`, `red-placeid`, `red-lang`, `red-slash`, `red-office`, `red-drop403`, `red-ua`, `red-gbp`, `red-ambig`, `red-officemis`, `red-officemis2`, `red-runexists`, `red-cap`, `red-answers`, `red-sitemapindex`, plus `plan-audit-red1` red-by-absence — logs under `implementation/check-*` and indexed in `plan.md` ## Red-at-planning evidence.

## Done-criteria proof map

1. C1 (task files accepted by real commands through stub transport): suite `criterion 1` four tests — task sets derived from the committed Buffalo fixture, `runPaidBatch` dispatch observed via `setDataforseoRuntimeForTests` stub (39 serp + 3 business-info calls to api.dataforseo.com, all task bodies equal to the written files, zero outside calls). Green on head.
2. C2 (plan.json route rows, statuses, office resolution, both asymmetric rows): `criterion 2` two tests, including `/about/` trailing-slash and `parent.route` office. Green.
3. C3 (one fetch per live-and-planned URL, six index fields, 403 and redirect kept, honest UA): `criterion 3` two tests + `fetch row details` error/no-body rows. Green.
4. C4 (halts before any task file): `criterion 4` nine tests covering every named condition in both office-mismatch directions. Green.
5. C5 (printed plan mirrors plan.json, source lines, answers/ empty): `criterion 5` three tests. Green.

## Grants / env

`grants: []`, `produces: []`, `env_names: []`; no `Missing:` lines in `akrogon status audit-plan`. No paid or live operation was run; DataForSEO calls only through the stub transport, page fetches only through the injected stub.

## check.fix, 2026-11-21

Input: `review-B.md` Handed to A — B F1 (fetch the published sitemap URL, keep origin boundary), B F5 (assert each named refusal leaves no task file), B F6 (assert each summary line against plan.json), A F1 (reconcile reference-index claim).

### Refresh

`origin/main` moved from `46fccee99d` to `2c69e23faa` (three capture-review-reuse commits). Rebase replayed all 9 leaf commits cleanly: prior head `496ecb5d08` -> new head `87a24207b6`; my two repair commits sit on top.

### Repairs

- **B F1** `e096067818` (test, red `implementation/check-fix-f1-red-1795235456954-3995846.log`) + `f62501e9e6` (fix). `sitemapUrls` now returns `{loc, pathname}` pairs; `liveByPath` keys the comparison on the stripped pathname, `fetch_list` uses the published loc (so `/about/` is fetched with its slash), and a loc outside the audit origin refuses `SITEMAP_INVALID` (keeps the F4 destination boundary). Green `implementation/check-fix-plan-audit-1795235459801-3996765.log`.
- **B F5** `e096067818`. `expectHalt` now asserts `readdirSync(outRoot)` is empty after every pre-run-folder refusal (MISSING_BUSINESS_DATA, both OFFICE_MISMATCH directions, LOCATION_UNRESOLVED, LOCATION_AMBIGUOUS, CAP_EXCEEDED, MISSING_INPUT, LANGUAGE_AMBIGUOUS); the seeded `RUN_FOLDER_EXISTS` case uses `expectHaltAfterRunFolder` and asserts the seeded folder still holds only `plan.json`. Red proven by an injected write-before-refuse: `implementation/check-fix-f5-red-1795235444336-3985501.log`.
- **B F6** `e096067818`. The summary test reads `plan.json` and checks each `name:` line for its own `${task_count} tasks`, `expected $X`, `cap $Y`, `price_source` and `source`, plus the fetch list verbatim. Red proven by dropping the spend and a source: `implementation/check-fix-f6-red-1795235440662-3985348.log`.
- **A F1** withdrawn: `grep -rn "reference-index" brief.md design.md plan.md` returns nothing — the cited checklist step and `Files ->` line do not exist in the current artifacts; B's correction is accurate. No index edit made; review-A.md's F1 stands superseded by this record.

### Post-repair runs

- `bun test --isolate ./.claude/skills/test-audit-live-site/test/` green, 27 pass / 936 expects on head `f62501e9e6`: `implementation/check-fix-plan-audit-1795235459801-3996765.log`.
- `bunx tsc --noEmit -p tsconfig.skills.json` clean on the worktree (run beside the suite, exit 0).

### check.fix round 2, 2026-11-21

- **B F6** `cacd62df62`: the three numeric assertions in the summary test now parse `(<n>) tasks`, `expected $<n>` and `cap $<n>` from each command line and compare numerically against `plan.json` — B's mutation (`cap $1` printed as `cap $10` while `plan.json` kept `$1`) is red in `implementation/check-fix2-f6-red-1795235803460-92406.log`; unchanged planned suite green 27/936 in `implementation/check-fix2-plan-audit-1795235804780-93028.log` on head `cacd62df62`.

## Limitations

- `pages/` saves only bodies a stub or the site returns; the default fetch path itself is exercised by CLI smoke (early halt) and by the audit-blueprint pull route, not by a committed live GET (design: no live GET in committed proof).
- `LANGUAGE_AMBIGUOUS` and `LOCATION_UNRESOLVED` are proven on mutated fixtures, not a real run folder.

## Refresh record

Fetch at implement start 2026-11-21: `origin/main` unchanged (`46fccee99d`); rebase no-op; no commits or files changed by the refresh.
