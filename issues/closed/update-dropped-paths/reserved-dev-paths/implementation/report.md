# Implementation report: reserved-dev-paths

Base: `c42e7ae51913923883a54a782e56cee4e5f418d4` (AKROGON_BASE, also origin/main at refresh).
Final head: `e8bee003ad1b887c10a1ad8415561ef3d103e956`.

Refresh: fetched origin before the first step and again before the final verify.
origin/main stayed at the base, so no rebase moved the branch (prior base = new base =
`c42e7ae519`; pass-start head was the planning test commit `ea20afa96f`).

## Commits on this branch

- `ea20afa96f` test: add reserved-dev-paths criteria steps (planning commit, present at pass start)
- `093ba4bf2d` feat: reserve framework dev paths and remove them on update
- `779455dd7f` test: stage reserved-dev-paths module in isolated copies (Test-Change trailers per staged test file)
- `e8bee003ad` docs: test-census reason for reserved staging lines

## Changed files and reasons

Product (`093ba4bf2d`):

- `.claude/skills/admin-factory-update/scripts/reserved-dev-paths.ts` (new): the one
  definition. Exports `RESERVED_DEV_PATHS`, `CONSUMER_EXCLUDED_FRAMEWORK_DIRS` and
  `CONSUMER_EXCLUDED_RELS` (the subsets, included in the flat list), imports nothing.
- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`: imports the list;
  `isReservedDevPath` matches at a slash boundary. `planUpdate` resolves every HEAD path
  under a reserved entry absent from incoming and not protected into one `remove` before
  the owned loop, excluded from `localEdits`, unmatched-overlap refusals and the retired
  loop. `runUpdateWithGenesis` skips those paths in the shipped walk, so no shipped tuples
  are built for them. Reserved paths present in incoming keep today's owned behaviour.
- `.claude/skills/admin-factory-update/scripts/release-build.ts`: `RELEASE_DROPS` is now
  `RESERVED_DEV_PATHS` spread plus `issues`, `learnings`, `fix-A-report.md` and
  `.github/workflows/release-branch.yml`. Explicit `drops` still replaces the defaults.
- `.claude/workflow/scripts/lib/consumer-exclusions.ts`: imports the fixture/recording dirs
  and `CONSUMER_EXCLUDED_RELS` back from the reserved module; `issues`/`learnings` stay
  local. `CONSUMER_ARCHIVE_PATHSPECS` is byte-identical output (verified against base).
- `.claude/docs/getting-started.md`: one reservation bullet beside the `/.spec/` line.

Staging (`779455dd7f`, no expectation changed in any file):

- `spaced-checkout.test.ts`: reserved module added to CHAIN.
- `run-with-root-state-guard.test.ts`: flat sandbox rewrites the import to
  `./reserved-dev-paths` and copies the module beside it; mirrored temporary consumer
  library copies it to the mirrored path.
- `release-strip.fixtures.ts`: builder-check repo copies it beside builder and exclusions.
- `release-runner.fixtures.ts` and `install-scripts.fixtures.ts`: synthetic incoming
  releases of the real-delegation cases ship it beside runner and root-files.

## Criterion proofs

All runs below via `akrogon run-check` on the product+staging content (committed
immediately after as `093ba4bf2d` + `779455dd7f`); the final commit `e8bee003ad` adds only
the census reason file, which no criterion proof reads. Each run finished in seconds
(root-guard suite reports 7.78s of test time).

- C1 marker-backed + incoming-present (C1/C2/C3 sections): `bun
  .claude/skills/admin-factory-update/test/retired-unresolved.fixtures.ts` — green,
  `check retired-unresolved: 0 .../check-retired-unresolved-1797275064313-3859698.log`.
  Output lines `reserved-marker-backed-ok`, `reserved-incoming-present-ok`.
- C1 markerless + incoming-present: `bun
  .claude/skills/admin-factory-update/test/markerless-pre-adoption-untouched.fixtures.ts`
  — green, `check markerless-pre: 0 .../check-markerless-pre-1797275067976-3860888.log`.
- C2 edited/dirty/staged: same retired-unresolved run (`reserved-edited-and-refusals-ok`).
- C3 retired results outside reserved entries + protected paths: existing sections of the
  two fixture files above, green in the same runs; protected-path assertions sit inside
  the C1 steps.
- C4 recorded run: `bun .../reserved-dev-paths/c4-reserved-set.ts` — green,
  `baseDrops=68 expectedReserved=64 actualReserved=64`, `c4-reserved-set-ok`,
  `check c4-reserved-set: 0 .../check-c4-reserved-set-1797275109795-3865365.log`.
  C4 kept step: release-strip run below (`PASS reserved-entry-dropped`).
- C5 kept delegation/sandbox cases: `release-runner.fixtures.ts` green
  (`check release-runner: 0 .../check-release-runner-1797275090766-3862399.log`);
  `install-scripts.fixtures.ts` green (`.../check-install-scripts-1797275095568-3863447.log`);
  `release-strip.fixtures.ts` green incl. builder-check (`.../check-release-strip-1797275068431-3861548.log`);
  spaced-checkout `bun test ./.claude/skills/test-verify/test/spaced-checkout.test.ts` 2 pass
  (`.../check-spaced-checkout-1797275093086-3863254.log`);
  root-guard `bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts` 32 pass
  (`.../check-root-guard-1797275107176-3864095.log`).
- C6 recorded run: `bun .../reserved-dev-paths/c6-pinned-pair.ts` — green,
  `plan removes=15218 reservedSurvivors=0`, `workflowUnresolved=true tscDiagnostics=0`,
  `c6-pinned-pair-ok`, `check c6-pinned-pair: 0 .../check-c6-pinned-pair-1797275113403-3865450.log`.
- C7: doc diff read is the reviewing seat's proof per plan.md; the bullet states framework
  ownership and next-update removal of committed files under the reserved paths incoming
  does not ship, additions and committed edits included.

## Deliberate breaks for never-red cases

Each break was applied to the committed code, run once through `akrogon run-check`, then
reverted (`git checkout -- <file>`); the committed head is unbroken.

- C1 incoming-present (break: dropped the `!incoming.has(p)` guard):
  `check break-incoming-present: 1 .../check-break-incoming-present-1797275130455-3866116.log`,
  excerpt `incoming-present reserved path planned for removal` (both fixture files red).
- C4 reserved-entry-dropped (break: removed `integrations/tests` from the reserved list):
  `check break-c4-entry: 1 .../check-break-c4-entry-1797275135978-3867645.log`, excerpts
  `FAIL reserved-entry-dropped: default release still ships integrations/tests/` and
  `missing from reserved: integrations/tests`.
- C2 dirty subcase (break: skipped the dirty refusal for reserved removes):
  `check break-dirty-gate: 1 .../check-break-dirty-gate-1797275141921-3868320.log`,
  excerpt `dirty reserved file not refused`.
- C2 staged subcase (break: index gate skipped when every staged path was a reserved
  remove): `check break-staged-gate: 1 .../check-break-staged-gate-1797275150654-3869474.log`,
  excerpt `staged reserved stop missing: "refusal: .claude/hooks/tests/reserved-shipped.ts dirty"`.

## Verify

- First `akrogon verify` on `779455dd7f`: red, `check-cheap-1797275168966-3870801.log`.
  Cause in this diff: `check:test-census` — `.claude/hooks` +9 lines and
  `.claude/skills/test-verify` +1 line with no reason file. Repaired by `e8bee003ad`
  (`.claude/test-growth/reserved-dev-paths-staging.md` naming both areas); no retry or
  known-red taken, the failure had a cause in the diff.
- Final `akrogon verify` on `e8bee003ad`: green — `verify cheap: 0
  .../check-cheap-1797275219443-3874758.log`, `verify leaf e8bee003ad...: green`.

## Limitations

None known. C7's wording read is left to the reviewing seat by plan design.
