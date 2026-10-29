# Review B: binding-checks

Date: 2026-10-28. Phase: check.review, initial blind review.
Base: `565f50ed069dc24b75cdc428ad8551ffbc4b95ed`.
Reviewed head: `9567d13560fd9623c13e45d5412ca8e765d12e2a`.
Verdict: **nits**. No Fixes or operator actions.

## Findings

### N1 — duplicate-regex detector misses the actual old definition

At `.claude/hooks/tests/binding-checks.test.ts:36`, the new source-matching RegExp
returns false against the actual base `check-extracted-entries.js`, which contains
`const EXTERNAL_SCHEME_RE = /^[a-z][a-z0-9+.-]*:\S/i;`.
The matcher does not quote all of the regex-source metacharacters it intends to find.
The implementation report's claim that a copied scheme literal still matches this
detector is therefore unsupported.

Evidence, read back with `akrogon log`:
`check b-structural-detector-argv: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-b-structural-detector-argv-1793224051055-3084688.log`.
It reads the real base file with `git show`, applies the exact committed detector,
and prints `detectsBaseScheme:false`, `detectsCurrent:false`.

Deferred because the product currently shares the one exported definition and the
separate `not.toContain('EXTERNAL_SCHEME_RE')` assertion still catches restoration
of the actual former copy. This is a weakness in future regression coverage, with
no current checker failure. A duplicate definition in the live product that escapes
the remaining guard, or loss of that guard leaving C3 untested, would promote it
to a Fix. No extra test or issue added in review.

Reusable judgment Nit recorded in the registered checkout's
`learnings/history/2026-10-28-negative-source-detector-not-exercised.md` and
`learnings/LESSONS.md`, left uncommitted for the operator.

## Scope and contracts

Reviewed all 24 changed files against brief C1–C5 and plan D1–D4.
The scheme export is consumed at both extraction sites; the candidate's two
classification sites share it. href/action/media remain always checked, and the
existing unsafe-scheme and supported-destination branches retain their order.
The shape gate is confined to the resolved-value loop. Membership, dangling,
claims and shown checks remain active. Both prop maps are filled in the same
binding-prop loop, so the new bound-kind access has its upstream guarantee.

Traced both production checkBinding callers, its extraction literal-value pass,
and hook-test callers. Extraction continues to judge actual object/scalar/array
values through literal bindings. No caller relies on ref-derived shape errors.

Opened `docs/reference-index.md`, the hooks/skills area entry points,
`design-create-compositions/kit/contracts.md` Candidate Binding,
`subroutines/finalize/composition-validator.md` Gate 12, and
`dev-build-astro/subroutines/finalize/coverage.md` Step 4.
No documented behavior changed beyond the two intended false-report corrections.
No AREA.md changed or was deleted, and no lesson was removed.

## Verification

Retained implementation logs were read with `akrogon log`; no suite rerun was
needed. The worktree was clean at the reviewed head. Planned tests and runner
configuration have not been skipped, filtered beyond their planned targeted
commands, or disabled by this diff. The whole-file run also covers the existing
supported/unsafe targets and undeclared ref prop controls.

- C1 and C4 fail-before evidence: `check plan-c1-colon-literals: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-plan-c1-colon-literals-1793223667659-2833118.log`,
  `check plan-c4-ref-shape-skip: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-plan-c4-ref-shape-skip-1793223674721-2836478.log`, and extraction
  `check plan-c1c5-fixtures: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-plan-c1c5-fixtures-1793223692156-2837485.log`. These show the exact prose unresolved-ref and
  four ref-shape props-misfit findings described by the brief.
- C3 before: `check plan-c3-single-scheme: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-plan-c3-single-scheme-1793223680101-2837199.log` proves the missing export and old
  local definition. Current `check c3-single-scheme: 0` has 2 pass / 0 fail.
  The detector limitation is N1.
- C1/C2/C4/C5 current:
  `check c-all-spine: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-c-all-spine-1793223881455-2935000.log`
  runs the planned `bun test --timeout=30000 ./.claude/hooks/tests/composition-spine.test.ts`:
  99 pass / 0 fail, including all four added cases and existing negative controls.
- Extraction C1/C5:
  `check c1c5-extraction-fixtures: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-c1c5-extraction-fixtures-1793223877771-2928722.log`
  runs the planned `bun run test:check-extracted-entries`: all 23 fixtures pass,
  including colon-prose, both object-prop legs, and the retained #165 regression.
- C3 current:
  `check c3-single-scheme: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-c3-single-scheme-1793223849990-2891460.log`
  runs the planned `bun test ./.claude/hooks/tests/binding-checks.test.ts`.
- Configured gate:
  `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-cheap-1793223915683-2942160.log`.
  Its schema-baseline output names the reviewed base and head. The implementation
  report records the green `akrogon verify` receipt on this head.
- Freshness: final C3, fixture and spine logs postdate the corresponding last
  test/fixture modifications, confirmed by `check b-proof-freshness: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-b-proof-freshness-1793224116519-3098679.log`. No changed test
  relies on an earlier green run. No proof-command correction, live proof,
  external fixtures, known-red disposition, or review test retry was required.

## Test-Change trailers

All trailers below were extracted from `565f50ed069dc24b75cdc428ad8551ffbc4b95ed..HEAD`
and checked against `src/test-files.ts`'s path rule.

`85c7e6a264b0cb9a8ee11d6c51301e309d3fb2ed`: existing spine file only adds
criterion cases. The other paths are new criterion tests/fixtures, requiring no
prior-source justification. No former regression assertion is removed there.

`9567d13560fd9623c13e45d5412ca8e765d12e2a`: the detector change cites the real
placeholder-host matcher, which is not a standalone scheme classification rule.
Its remaining coverage weakness is N1. The #165 expected-finding deletion cites
brief C1 and its actual `anchor: service-area` prose input. The original dropped
paragraph regression remains enforced by `unbound-unit intro#paragraph-1` and
the before/after fixture, so the change is justified.

```text
Test-Change: .claude/hooks/tests/binding-checks.test.ts — criterion 3 detector corrected: only a scheme-char-class ending in a bare colon counts as a scheme regex; the '://' inside the placeholder host matcher is host extraction, not a scheme test
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/165-anchor-comment/fixture.json — brief criterion 1: 'anchor: service-area' is "Word: text" prose and cannot yield unresolved-ref; the #165 defect remains proven by the unbound-unit finding, expectCount 2 -> 1
Test-Change: .claude/hooks/tests/composition-spine.test.ts — four new stage-5 cases: "Word: text" literal prose (C1), scheme-boundary negatives (C2), ref-shape skip with dangling control (C4), literal wrong-shape controls (C5); no existing expectation changed
Test-Change: .claude/hooks/tests/binding-checks.test.ts — new file: single-scheme-rule structural proof for criterion 3
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/colon-prose/component-map.json — colon-prose fixture for criterion 1
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/colon-prose/components/comp-section-content.astro — colon-prose fixture for criterion 1
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/colon-prose/composition.json — colon-prose fixture for criterion 1
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/colon-prose/data/page.json — colon-prose fixture for criterion 1
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/colon-prose/fixture.json — colon-prose fixture for criterion 1
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/colon-prose/log.md — colon-prose fixture for criterion 1
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/colon-prose/manifest.yaml — colon-prose fixture for criterion 1
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/colon-prose/writer-manifest.yaml — colon-prose fixture for criterion 1
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/colon-prose/writer/plumbing.md — colon-prose fixture for criterion 1
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/object-prop/component-map.json — object-prop fixture for criterion 5
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/object-prop/components/comp-section-content.astro — object-prop fixture for criterion 5
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/object-prop/composition.json — object-prop fixture for criterion 5
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/object-prop/data/page-bad.json — object-prop fixture for criterion 5
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/object-prop/data/page.json — object-prop fixture for criterion 5
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/object-prop/fixture.json — object-prop fixture for criterion 5
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/object-prop/log.md — object-prop fixture for criterion 5
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/object-prop/manifest.yaml — object-prop fixture for criterion 5
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/object-prop/writer-manifest.yaml — object-prop fixture for criterion 5
Test-Change: .claude/skills/dev-build-astro/test/check-extracted-entries/object-prop/writer/plumbing.md — object-prop fixture for criterion 5
```

## Merge attempt 1129b07a-5de0-4673-a219-272df9ca8fcc — 2026-10-28

Rebase target: `7ed70ac92334aa2478378b756869d587391290cf`.
Prior reviewed base/head:
`565f50ed069dc24b75cdc428ad8551ffbc4b95ed` /
`9567d13560fd9623c13e45d5412ca8e765d12e2a`.
Applied and tested top: `2bfb8d3ffd98375ac757e2159553f98bc981294b`.
Worktree clean. B neither fetched nor rebased nor changed code.
Computed range-diff shows both commits unchanged apart from rebase IDs:
`85c7e6a26 = ff2715634`, `9567d1356 = 2bfb8d3ff`.
Evidence read with `akrogon log`:
`check merge-b-red-location: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-merge-b-red-location-1793224672455-3468129.log`.

The command-owned merge verify run
`34b06c14-3180-48c3-9800-f03be867cc01` completed red.
Exact configured command as resolved and invoked: `bun run framework:verify`, exit 1.
Log read with `akrogon log`:
`check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-verify-1793224642771-3287322.log`.

Actual failure, excluding intentionally red fixtures that their suites accept:

- F1: `test:cf-workers-deploy`, test
  `capture waits for the current document load after a previous document loads during goto`,
  `deploy-core.test.ts:10259`: captured `/loaded.txt?w=<width>` response hash
  expected `2cab953f2b3607b36259abeb3703329d6b301b31277402ebf9f2b3b93e31dd53`,
  received `undefined`. Suite completed with 574 pass / 1 fail.
Remote-image passed. Its Shopify CONNECT failure line belongs to the deliberately
planted fetch in proxy-control.js, which requires its subprocess to exit 1. The
normal fixture prints `remote-image: all assertions passed` and exits green.
B corrected its initial misclassification before any disposition or filing.

Causal judgment: neither the failed test, runner, capture implementation, package configuration
nor dependencies changed in the leaf. The diff
only changes candidate-binding classification, its extraction consumer and their
tests/fixtures. The browser test serves a local iframe/navigation response through
`captureSite`; no changed binding-checker code is on that path. This is unrelated red verification, so B started the one unchanged-head retry:
`akrogon verify --attempt 1129b07a-5de0-4673-a219-272df9ca8fcc`,
run `04b7b0bd-fd97-4a31-91d4-6b780ea734d7`.

### Unchanged-head retry and base comparison

The retry `04b7b0bd-fd97-4a31-91d4-6b780ea734d7` ran the identical
`bun run framework:verify` command on
`2bfb8d3ffd98375ac757e2159553f98bc981294b` and exited 1.
Completed log read with `akrogon log`:
`check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-verify-1793224950640-3469993.log`.
F1 passed on retry. The same `test:cf-workers-deploy` unit instead finished
572 pass / 3 fail:

- F2: `capture waits for a fetch chained off a delayed response at both widths`
  (`deploy-core.test.ts:10093`): expected response hash
  `9983b8c1bfd96495f910a9a9308680e641e4db12f8bf812e6616cde0ed901d5e`,
  received `undefined`.
- F3: `capture fails its settle bound naming route, width and a request hung after load`
  (`:10166`): expected error to contain `390`; received
  `capture did not settle for route "/" at 1440px within 1000ms; unfinished requests: http://127.0.0.1:34665/hang.txt`.
- F4: `capture enforces its settle bound while a load handler blocks page tasks`
  (`:10206`): expected elapsed time < 1800 ms, received 2526 ms.

Known-red command:
`akrogon verify --attempt 1129b07a-5de0-4673-a219-272df9ca8fcc --known-red`,
exit 1, ending:
`verify merge 7ed70ac92334aa2478378b756869d587391290cf: green`;
`verify known-red 2bfb8d3ffd98375ac757e2159553f98bc981294b: fail`.

Its base comparison run `5dfbc294-563e-4b4e-9252-998a154af881` reused the
completed green base receipt `3902d51b-e82b-40d1-bff0-9a10683af000`
for the identical command and tree at
`7ed70ac92334aa2478378b756869d587391290cf`.
Base command log read with `akrogon log`:
`check verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/analytics-sink-skip/implementation/check-verify-1793224362830-3098815.log`.
The base suite completed 575 tests / 0 failures and explicitly passed F1–F4.
Runner completeness and causal fit do not establish a known base red: no head
failing test also fails on that compared base. No base-red issue is filed.

### Handed to A

The merge gate remains red on the unchanged head. B makes no in-place repair:
the leaf's code has no demonstrated causal defect, and browser-capture timing
needs investigation rather than a mechanical generator/lint/version correction.
No expectation was weakened and no product file changed.

The configured failing command is `bun run framework:verify`.
The nested suite command is package.json's `test:cf-workers-deploy`
(`bun test --isolate --timeout=30000` over its 11 listed test files).
Start reproduction through run-check with the smallest affected test file and
named failing cases, preserving isolation and timeout:

```sh
akrogon run-check --name merge-capture-repro -- bun test --isolate --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t 'capture waits for a fetch chained off a delayed response at both widths|capture fails its settle bound naming route, width and a request hung after load|capture enforces its settle bound while a load handler blocks page tasks|capture waits for the current document load after a previous document loads during goto'
```

This focused reproduction is a handoff command, not an additional run claimed
by B. Any proof-command correction follows plan.synthesis's equivalence guard.
Rejected run base: `7ed70ac92334aa2478378b756869d587391290cf`;
rejected head: `2bfb8d3ffd98375ac757e2159553f98bc981294b`.
The next action is `check.fix` with the held attempt ID. Nothing was pushed.

## Re-check after check.fix — 2026-10-28

Verdict: **nits**. No new Fixes. Prior N1 remains deferred, with its reusable
lesson already recorded. No new lesson, issue, commit or test is added by B.

Prior reviewed/rejected head and handed-off head are identical:
`2bfb8d3ffd98375ac757e2159553f98bc981294b`.
Prior merge base and handed-off base are both
`7ed70ac92334aa2478378b756869d587391290cf`.
B checked the worktree and repair diff: clean, no new commits, no changed files.
B independently computed:

```sh
git range-diff 7ed70ac92334aa2478378b756869d587391290cf..2bfb8d3ffd98375ac757e2159553f98bc981294b 7ed70ac92334aa2478378b756869d587391290cf..HEAD
```

Both commits compare equal. No main commits or prior approved implementation
were re-reviewed as repair. No new Test-Change trailers exist in
`2bfb8d3ffd98375ac757e2159553f98bc981294b..HEAD`; the earlier trailer judgments
remain applicable. No documented behavior, AREA pointer, runner configuration,
test expectation, fixture or lesson changed.

Evidence read back with `akrogon log`:
`check b-recheck-scope-and-evidence: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-b-recheck-scope-and-evidence-1793225216802-3865754.log`.

### Red-merge handoff evidence

The implementation report records the rejected full command
`bun run framework:verify`, both red runs and their failing observations,
and rejected base/head. Its rerun section explicitly refers to B's
`Handed to A` four-case command above and the unchanged rejected head.
Its abbreviated `<the four named cases>` argument is resolved by that explicit
reference and confirmed by the retained output: every F1–F4 case actually ran.

`check merge-capture-repro: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-merge-capture-repro-1793225092563-3744800.log`,
read with `akrogon log`, names all four cases, 4 pass / 0 fail and 15 assertions.
This is the focused green rerun on the rejected head, with no product repair
or proof-command correction. A new fail-before repair test is not required when
no product change was made. The four original failure observations remain in
the merge entry for audit.

The green leaf verification receipt is
`0de9482b-74cf-4741-bd41-542e12eb7035` on this exact head/tree.
It records setup exit 0 and the configured cheap command exit 0:
`check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-cheap-1793225126259-3755886.log`.
The log was read through `akrogon log`.
C1–C5 inputs did not change, so their prior green proofs remain valid.

The focused rerun shows non-reproduction in that invocation. It does not prove
that parallel load caused the failures or that the full merge suite is now
green. The earlier full merge reds are not converted to a known-red pass.
A fresh merge verification must still succeed before landing. Returning to
merge is supported by the unchanged implementation, green requested narrow
rerun and current green configured leaf receipt. B ran no merge suite during
this re-check.
