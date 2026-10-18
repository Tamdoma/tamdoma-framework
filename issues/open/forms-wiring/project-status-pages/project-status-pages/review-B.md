# Review B: project-status-pages

Date: 2026-10-18. Phase: check.review. Verdict: fix.

Base: `5319be6502399d03d1aa668cfd3b963a0cb1afb2`.
Reviewed head: `e0a0976f8f8319983d2c70a1e136b93b4783b1ff`.

Reviewed the whole diff against the brief, design, plan and implementation report.
Debate is disabled, so no positions/rebuttal artifacts are expected. No peer
review was read. No code was edited or committed.

## Fixes

### F1: Commented script openers hide real markup from Check 2

Location: `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js:72-76`.

Criterion 4 requires ignoring comment/script text while still finding the same
tag in actual markup. This explicitly permits a labelled synthetic proof.
The new helper processes script bodies before comments, so a script opener
inside a comment consumes everything through a later real script's closing
tag, including real page markup between them.

Synthetic criterion reproduction:

```html
<!-- Old integration: <script src="/old.js"> -->
<p>Real page content</p>
<script>const enabled = true;</script>
<StatusPanel data={data} />
```

`findFirstDisallowedHtmlTag` returns `null` and `countAllDisallowedTags` returns
`[]`. Expected: `{ tag: 'p', line: 2 }` and `['p']`. Thus Check 2 now admits
inline content it previously rejected. This is a criterion-4 failure, not an
inferred production incident. The same helper also feeds the suspicious-tag
scanner and literal-copy check. Repair the lexical handling of comments and
script/style blocks together, preserving real markup and line numbers, and
cover this criterion case with a regression test.

Evidence, executed at the reviewed head and read back with `akrogon log`:
`check review-B-comment-script: 1 implementation/check-review-B-comment-script-1792311238852-2236816.log`.
The log records the full input, stripped output, actual results and failing
assertion. An earlier same-named log ending `1792311223898-2219594` is empty
because run-check did not forward the heredoc stdin. It is not proof.

### F2: The recorded real finalize session fails the required post-build gate

Source: the planned `real-site-first-form-status` session, revision
`3e2093ef9e1782b8e65392101de79e6bd0cf6d85`, run at
`2026-10-18T08:11:00.294Z`.

Brief criterion 5 requires the built site to be admitted by Check 2 **and the
post-build gate**. The saved `implementation/evidence/real-site-first-form-status/report.json`
has `post-build-gate-clean.pass: false` and the case verdict is false. Its
finalize log reports architecture-compliance, nav-closure, href-gate and
schema-conformance failures, plus a stale CSP pre-check and `result: failed`.
Status assets are emitted and Check 2 passes, but the site is not admitted by
the post-build gate. The report's status-only interpretation and the plan's
known-noise note cannot weaken this locked done-criterion.

Evidence read back with `akrogon log`:
`check live-first-form-status: 1 implementation/check-live-first-form-status-1792311060442-1522483.log`.
The retained finalize log names the concrete fixture/layout/schema/CSP causes.
The runner's `finalizeGateFailures` requires all recorded gates and finalize's
`done` result, and the diff changes neither this runner nor its fixture helper.
Obtain a passing real session and save its revision/date/command and gate
evidence. Do not filter the failed gates or change the required outcome.

## Verification and scope

Evidence logs below are under this leaf's `implementation/`. Cited logs were
read back with `akrogon log` using their absolute paths.

- `check status-pages-generator: 0 check-status-pages-generator-1792310493803-1412843.log`:
  generator self-test covers criteria 1–3, including route-mirrored imports,
  distinct data files, component production, and authored page/data/component
  preservation.
- `check status-tag-scan: 0 check-status-tag-scan-1792310495540-1416067.log`:
  10 tests pass. They cover simple script/comment inputs but do not catch F1.
- `check lead-trigger: 0 check-lead-trigger-1792310530899-1454043.log`:
  four build/browser legs pass, including localized distinct-route copy,
  project overrides and lead attribution.
- `check scan-helpers-check5: 0 check-scan-helpers-check5-1792310495665-1416298.log`:
  six tests pass. `check sb-arch-selftests: 0 check-sb-arch-selftests-1792310534093-1471039.log`
  also passes.
- `akrogon verify` evidence: `check cheap: 0 check-cheap-1792311138698-2120238.log`.
  The kept output runs the printed cheap check set. No planned test or runner
  configuration is skipped, filtered or disabled by this diff.
- Planned red-to-green evidence was inspected:
  `check status-pages-generator: 1 check-status-pages-generator-1792310363848-1271784.log`
  (17 failures) and
  `check status-tag-scan: 1 check-status-tag-scan-1792310368615-1276314.log`
  (six failures), followed by the green runs above.
- All implementation runs are at `3e2093ef9`; the later `e0a0976f8` commit
  adds only a commit-message trailer. `git diff 3e2093ef9..HEAD` is empty, so
  those runs cover the latest source, tests, helpers and fixtures.

Changed documentation was opened at
`.claude/skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`
and checked against the generator and `dev-build-astro/SKILL.md`'s finalize
entry. Route-mirrored paths, produced component/data assets, report fields,
and authored overrides are documented. No AREA.md is changed or deleted.
Check 2's caller and tag lists are unchanged. No lessons were removed.

## Test-Change trailers

Trailers in `5319be650..HEAD`, judged against `src/test-files.ts` and their
cited evidence:

1. `7ab1d2209`: generator self-test extended, citing
   `check-status-pages-generator-1792310363848-1271784.log`; the same trailer
   also mentions the contact/devis fixture split. This matches criteria 1–3
   and the plan's full-route data contract. The generator path itself does
   not match the installed changed-test path rule.
2. `db017eb88`: separate exact-path trailers for
   `.claude/skills/dev-build-astro/test/lead-trigger/projects/distinct-ga4/src/data/pages/contact.json`
   and `devis.json`, citing `check-status-route-contract-1792310380289-1285058.log`.
   The log shows the two real fixture status routes `/merci/contact` and
   `/merci/devis`; the old basename lookup read the same files as the authored
   form pages. The new route mirrors keep their localized status copy while
   the flat files retain form-page data. Supported by D2 and the passing
   lead-trigger browser assertions.
3. `e0a0976f8`: generator fixture G expected-written set includes
   `src/pages/form-error.astro`, citing the generator red log. That output
   already follows from non-empty entries. Fixture G is newly added in this
   leaf, not removal of a pre-existing regression assertion.

No existing regression test is deleted. New scanner tests are additive.

## Operator actions and nits

None. No required environment value is missing. `readiness.yaml` has no live
mutation grants. The planned provider proof is read-only, with no browser
submission. The retained implementation call log records three GETs and zero
mutations. No new live action is required to repair F1.

## B's live retry and disposition

Replayed the exact D8/criterion-5 command, case, consumer root and holder
identity. Local setup first passed under the configured install lock:
`check review-B-setup: 0 implementation/check-review-B-setup-1792311254128-2269631.log`.

```bash
akrogon run-check --name review-B-live-first-form-status-retry -- \
  bun --env-file=/home/ivan/Work/personal/MDConsultingNY/formspark-proof/.env \
  .claude/workflow/scripts/run-formspark-build-wiring-proof.ts \
  --consumer-root /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer \
  --case real-site-first-form-status
```

`check review-B-live-first-form-status-retry: 1 implementation/check-review-B-live-first-form-status-retry-1792311807425-2291723.log`.
Read back with `akrogon log`. The case ran to completion and again failed
`post-build-gate-clean` on architecture-compliance, nav-closure, href-gate and
schema-conformance, with finalize `failed`. This is a consistent failure,
not a flaky green retry. The trailing `git HEAD` warning does not explain the
four gate failures, which are independently recorded in the real finalize log.

Saved `implementation/evidence/review-B-retry/report.json` and the finalize
log. Report revision is the reviewed head `e0a0976f8`, with
`run_at_utc: 2026-10-18T08:23:27.284Z`. The real finalize log shows both page
files, both data files and StatusPanel produced, and a successful five-route
Astro build. Its named gate failures match the original run's causes.
Evidence capture:
`check review-B-retry-capture: 0 implementation/check-review-B-retry-capture-1792311833218-2872580.log`.

Ran `akrogon verify --known-red`: exit 0, reusing green receipt
`354d93e2-508f-496e-9fb0-5bc47f97445c`, tree
`eeef6b401d97402759aad3b5181f2bdff6fd3c4e`.
There is no red configured check for it to compare with the base: this live
proof is an additional named criterion, not part of `checks.cheap`. The
receipt therefore does not excuse F2, and no base/head known-red test
equivalence is claimed. The leaf's named done outcome remains unmet.

Grant scope: reused only the planned read-only provider boundary and local
consumer fixture. Identity: the plan's formspark-proof holder, retained form
`DflCxYxDi`. Retry call log: three GETs, zero mutations, no browser submit,
retained identity/read-back ready. No provider resource was created or
deleted, so no provider fixture cleanup or absence check applies. Evidence
was copied without opening any environment file. F1 and F2 remain open.

## 2026-10-18 check.repair

Repair base: `e0a0976f8f8319983d2c70a1e136b93b4783b1ff`.
Repaired code head: `16e0282845110a9ead77d91ec514d1e12e38c56a`.
Reviewed both seats' findings. Codes below retain the originating seat to
distinguish A's F1/F2 from B's F1/F2.

### Repaired

- **A-F1, authored data overwrite:** reproduction commit `ed66b7bbc`, fix
  `58a79fcb2`. Seeding now checks file absence instead of treating an unreadable
  JSON value as proof that the file does not exist. Malformed authored data
  remains byte-identical and its status page stays skipped.
  `check repair-A-F1-red: 1 implementation/check-repair-A-F1-red-1792311923104-2976085.log`
  fails only the new authored-data preservation reproduction.
  `check repair-A-F1-green: 0 implementation/check-repair-A-F1-green-1792311932138-2982290.log`
  passes it and all existing generator checks.
- **B-F1, real markup hidden by a commented script opener:** reproduction
  commit `15a45c4a7`, fix `ef84bf08b`. One left-to-right replacement consumes
  complete comments or script/style elements at their actual opening point.
  A token inside an already-consumed comment cannot become a script opener.
  Newline-preserving whitespace and all four helper consumers remain intact.
  `check repair-B-F1-red: 1 implementation/check-repair-B-F1-red-1792311957098-3001211.log`
  reports 10 pass / 1 fail on the recorded criterion-4 reproduction.
  `check repair-B-F1-green: 0 implementation/check-repair-B-F1-green-1792311957468-3001735.log`
  reports 17 pass / 0 fail across the Check 2 and Check 5 suites.
- **A-F2, unwired Check-2 tests:** command fix `16e028284`. The existing
  `test:sb-scan-helpers` script now names both scanner suites, retaining its
  architecture/full-verify callers. No assertion or expected result changed.
  Before: `check repair-A-F2-before: 0 implementation/check-repair-A-F2-before-1792311970954-3025065.log`
  prints the script naming only Check 5.
  After: `check repair-A-F2-after: 0 implementation/check-repair-A-F2-after-1792311971374-3025354.log`
  runs the architecture suite and both scanner files, with 17 tests passing.

Both reproduction tests were committed while red, before their separate fix
commits. Test-Change trailers cite the originating findings and criteria.
No existing expectation was corrected or removed. The installed test-path
rule requires a trailer on the changed Check-2 test file; that trailer is in
`15a45c4a7`. Generator self-test evidence is also cited in its test commit.

### Repaired-head proof

All cited logs were read back with `akrogon log`.

- `check repair-status-pages-generator: 0 implementation/check-repair-status-pages-generator-1792311971713-3026287.log`:
  planned criterion-1/2/3 proof rerun after both product edits. Existing
  author-A assertions pass as well as the single new data-loss reproduction.
- `check repair-A-F2-after: 0 implementation/check-repair-A-F2-after-1792311971374-3025354.log`:
  planned scanner/architecture checks cover criterion 4, including the
  original author-A tests that B did not write.
- `check repair-lead-trigger: 0 implementation/check-repair-lead-trigger-1792312001060-3045186.log`:
  all four build/browser legs pass on the repaired head.
- `akrogon verify`: green on committed head `16e028284`.
  `verify cheap: 0 implementation/check-cheap-1792312004174-3026507.log`.
  No merge_checks were run.
- `check repair-diff: 0 implementation/check-repair-diff-1792312011877-3076100.log`:
  repair diff checked, no whitespace errors, clean working tree.

No brief or design decision changed. No new operator action, dependency,
provider mutation or fixture resource was introduced. Neither seat's nits
were expanded into additional work.

### Handed to A

- **B-F2 / criterion 5:** the proof needs a passing real-session capture using
  the existing `run-formspark-build-wiring-proof.ts --case real-site-first-form-status`
  and `lib/blueprint-fixture.ts` helpers. The recorded case exists and runs;
  its full-gate result remains red on the fixture's composition naming,
  navigation-spec shape, missing `/about` target, route policy and CSP setup.
  This is the skill's proof/capture correction exception, not absent machinery
  or a new live action. A owns any correction of fixture/test expectations and
  the missing passing recording. Retain the full gate requirement and obtain
  criterion-5 evidence at the final head.

The repaired-head replay completed with
`check repair-live-first-form-status: 1 implementation/check-repair-live-first-form-status-1792312471446-3048323.log`.
Its output again names architecture-compliance, nav-closure, href-gate and
schema-conformance as failures and finalize as failed. The log was read back
with `akrogon log`. This is not a passing criterion-5 proof.

Required same-command retry on the same repaired head:
`check repair-live-first-form-status-retry: 1 implementation/check-repair-live-first-form-status-retry-1792312903669-3720989.log`.
Read back with `akrogon log`. The saved finalize log again reports the same
four failed gates, including the same concrete Check 16/18, navigation-spec,
`/about` and `/contact/` causes. This time CSP freshness passes. Neither live
run is inconsistent or accepted as green.

Saved the retry report and finalize log under
`implementation/evidence/repair-live-retry/`; revision
`16e0282845110a9ead77d91ec514d1e12e38c56a`, date
`2026-10-18T08:41:43.528Z`, with the exact planned command recorded in the
report. Both pages, both data files and StatusPanel were produced and the
five-route Astro build succeeded. Capture evidence:
`check repair-live-retry-capture: 0 implementation/check-repair-live-retry-capture-1792312912247-4047148.log`.

`akrogon verify --known-red` exits 0 by reusing green receipt
`3bd2c3de-2573-4639-96bb-6e1b29ead8f9`, tree
`712b810e2e42dfa288737b9e81e0ae2e0d4f31e7`. As in review, the additional live
criterion is outside configured `checks`, so this is not base/head evidence
excusing its failure. B-F2 remains open and is handed to A.

Live scope remained the exact planned case, consumer root, formspark-proof
holder and read-only boundary. Retry call log: three GETs and zero mutations.
The retained form identity is unchanged. No provider resource was created or
deleted, so no provider cleanup or absence check applies. No environment file
was opened by B. The first replay's kept log is retained; its consumer report
was reset by the retry, so the separate saved report is the completed retry's.

Disposition: A-F1, A-F2 and B-F1 repaired and verified. B-F2 / criterion 5
handed to A under the proof/capture exception. No operator action is open.

Final handoff head: `ec35fd0a3925c364aa0bb3289eed15a9cb4995fa`.
The first phase attempt required a fresh citation after the generator's latest
touch because its self-test is frozen by the lifecycle command. Added empty
commit `ec35fd0a3` with the exact generator `Test-Change` trailer citing A-F1
and its red/green proof. It changes no file or expectation.
`check repair-final-head: 0 implementation/check-repair-final-head-1792312947034-4062076.log`
confirms `git diff 16e028284..HEAD` is empty and the working tree is clean.
`akrogon verify` reuses the same green tree receipt on this final commit.

## 2026-10-18 check.review after check.fix

Verdict: **fix**.
Prior reviewed base: `5319be6502399d03d1aa668cfd3b963a0cb1afb2`.
Prior reviewed head: `e0a0976f8f8319983d2c70a1e136b93b4783b1ff`.
B's repair handoff: `ec35fd0a3925c364aa0bb3289eed15a9cb4995fa`.
Reviewed head: `370f6e86d78927dd7178919bdf91ed78fd850971`.

Reviewed A's repair diff from the recorded handoff through this head. The
implementation report records no branch refresh or rejected merge, so neither
range-diff nor rejected-merge rerun evidence applies. B's earlier generator,
scanner and command repairs are unchanged and remain verified. No code was
edited or committed in this review.

### Earlier findings

- **A-F1, A-F2, B-F1:** remain resolved by the previously recorded repairs and
  proofs; A's subsequent repair does not change those files or expectations.
- **B-F2 / criterion 5:** resolved. The kept real session at the reviewed head
  records all 13 assertions passing, both generated pages, both data files,
  StatusPanel and a five-page build. Its finalize log records `result: DONE`,
  all post-build gates exiting 0, strict architecture checks 1–27 passing,
  and `Final Status: PASS`. Revision, date and command are present in
  `implementation/evidence/fix-bf2-green-live/report.json`:
  `370f6e86d`, `2026-10-18T10:12:14.705Z`, the planned trusted-root command.
  The call log records three GETs, zero mutations and no browser submit.
  `check fix-bf2-live-rerun9: 0 implementation/check-fix-bf2-live-rerun9-1792318334851-3202219.log`
  was read back with `akrogon log`. The trailing consumer `git HEAD` warning
  does not negate the recorded revision and completed real case.

### F3: The repaired gate-parser bug has no regression test

Location: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts:2329-2334`
and `.claude/workflow/scripts/check-formspark-capture-cases.test.ts`.

Actual source: A's real `fix-bf2-live-rerun7` finalize session. Its kept log
shows a completed recovery narrated as “page-map fail with
PAGE_MAP_SHAPE_MISMATCH on the first build. Normalized and rebuilt.” The old
non-table parser interpreted that historical failure as a current failed gate,
rejecting the real proof. Commit `2242b1089` repairs this behavior by accepting
only result-shaped failure bullets outside tables.

Consequence today: no committed test catches reintroduction of this known
false-red bug. The two existing gate-parser tests cover tables, ordinary
bullets and missing evidence; neither contains the actual recovered-failure
narrative. The latest green live finalize log also contains no such narrative.
Thus it does not exercise the behavior repaired by `2242b1089`.

Verified this gap without editing the worktree: a temporary Bun loader restored
the prior non-table FAIL branch in memory, printed the restored module path,
and ran the existing capture suite. All 10 tests still passed. The temporary
loader was removed in `finally`.
`check recheck-parser-regression-confirm: 0 implementation/check-recheck-parser-regression-confirm-1792318564405-3480269.log`.
The real source evidence is
`implementation/check-fix-bf2-live-rerun7-1792317248323-2565273.log`, read back
with `akrogon log`; this is not a hypothetical handcrafted-input finding.

This meets the skill's blocking rule that a realistic Fix needs a test. Add
one small regression in the existing gate-parser suite using the recorded
recovered-failure narrative plus successful final gate evidence. Show it red
with the prior branch and green with the current repair. Keep the existing
failure-table/bullet assertions. No further live model call is needed for
this parser-only regression case.

### Verification, docs and scope

- `check recheck-capture-unit: 0 implementation/check-recheck-capture-unit-1792318515401-3472745.log`:
  B refreshed the targeted suite on the reviewed head because the report's
  `fix-bf2-unit` run preceded later runner/helper changes. All 10 tests pass.
- `check cheap: 0 implementation/check-cheap-1792318374716-3420351.log`:
  current configured-check evidence was read back. No configured command was
  skipped, filtered or disabled by the repair. The reported green live case
  also ran after the final fixture-helper edit.
- `check recheck-repair-diff: 0 implementation/check-recheck-repair-diff-1792318405909-3446674.log`:
  repair commits, whole repair diff and clean worktree inspected.
- `check recheck-evidence: 0 implementation/check-recheck-evidence-1792318429215-3455599.log`:
  retained evidence inventory and current-head report inspected.
- Finalize's changed `outputs_written` directory declaration was opened and
  agrees with the generator's route-mirrored data behavior. No other
  documented product behavior changed. No AREA.md or lesson is changed.
- No `Test-Change` trailers occur in `ec35fd0a3..370f6e86d`, and no existing
  file matched by `src/test-files.ts` changes there. The fixture-helper file
  is under `lib/`, not a `fixture/` or `fixtures/` path segment. The new F3
  reproduction remains to be added to the existing `.test.ts` suite.

No operator actions or reusable nits. No live resources were created or
deleted during this review. Earlier B-F2 is closed, and F3 alone holds merge.

## 2026-10-18 check.repair — F3 disposition

Head remains `370f6e86d78927dd7178919bdf91ed78fd850971`.
F3 is a missing proof case for an already-corrected parser, rather than an
unrepaired behavior defect. The skill assigns a proof needing only a case in
existing machinery to A. No code, test expectation or locked decision was
changed, and no commit was created in this pass.

### Handed to A

- **F3:** proof-case exception. Existing tool:
  `bun test ./.claude/workflow/scripts/check-formspark-capture-cases.test.ts`,
  using its `testConsumer`/temporary phase-log helpers and the real exported
  `finalizeGateFailures`. Missing case: a successful final log containing the
  recovered `PAGE_MAP_SHAPE_MISMATCH` narrative recorded in
  `check-fix-bf2-live-rerun7-1792317248323-2565273.log`. Add the regression to
  the existing suite, prove it fails with the pre-`2242b1089` non-table branch
  and passes with the current parser. Preserve current failure-table/bullet
  checks. No new runner, fixture factory, live action or model replay is
  needed.

`check repair-F3-scope: 0 implementation/check-repair-F3-scope-1792318662497-3500541.log`
confirms the unchanged head, clean worktree, existing suite and current
parser. The kept log was read back with `akrogon log`.
`akrogon verify` reuses green receipt
`936e473b-d250-409b-94b0-1a0a1d6a4768`, tree
`d237157458a1de94faff8f66bd378857bfac459f`. With no changed proof inputs,
earlier targeted and real criterion-5 evidence remains applicable. No
operator action or reusable nit is open. F3 remains the sole handoff.

## 2026-10-18 check.review — F3 re-check

Verdict: **ready**.
Base remains `5319be6502399d03d1aa668cfd3b963a0cb1afb2`.
Prior reviewed/handoff head: `370f6e86d78927dd7178919bdf91ed78fd850971`.
Reviewed head: `08338fe16121087de914373dec119c5663598095`.

The repair adds one regression case to the existing capture suite. It invokes
the real `finalizeGateFailures` on a temporary phase log containing the exact
recovered-failure narrative from the recorded rerun7 source, successful gate
rows and `result: done`. It expects no current gate failure and cleans up its
temporary root in `finally`. Existing failure-table and bullet assertions
remain unchanged. No product or runner source changes in this repair.

**F3 is resolved.** Read both kept proofs with `akrogon log`:

- `check f3-red: 1 implementation/check-f3-red-1792318709026-3536727.log`:
  the prior non-table branch rejects precisely the new recovered-narrative
  case; the other ten cases pass.
- `check f3-green-confirm: 0 implementation/check-f3-green-confirm-1792318712756-3541764.log`:
  all eleven cases pass with the repaired parser. The proof includes the
  final test contents and no later helper or fixture edit supersedes it.
- `check cheap: 0 implementation/check-cheap-1792318751911-3550052.log`:
  configured verification passed on the reviewed commit.
- `check recheck-F3-diff: 0 implementation/check-recheck-F3-diff-1792318771920-3635870.log`:
  the complete one-file repair, commit trailer, clean worktree and whitespace
  check were inspected.

`08338fe16` carries `Test-Change:` for the exact changed `.test.ts` path. Its
source is review F3 and the real rerun7 log, with both red and green proof
logs cited. The added test changes no existing expected result and does not
mock the parser under test.

All earlier findings remain closed. Criterion-5's passing recording at
`370f6e86d` remains applicable because this commit changes only the regression
test, which the live runner removes from its consumer before dispatch. No
live proof command, product input, helper, fixture, configuration or lockfile
changed. No live rerun is needed.

No documented behavior changed. No AREA.md, documentation, lesson or runner
configuration changed. No branch refresh or rejected merge is reported, so
range-diff and rejected-merge rerun evidence do not apply. No new findings,
operator actions or reusable nits remain. No code was edited or committed
by B during this re-check.

## 2026-10-18 merge — applied stack red

Attempt: `627ce1c7-ebe3-4421-90bb-f937ceac1102`.
Rebase target / built-on base: `b36314884238724ce9584bf1597acaf654e7d29c`.
Tested top: `892d65bb085ab1730fd10c29bc536beb62664ac0`.
Holder pre-stack head: `08338fe16121087de914373dec119c5663598095`.
Members: purchase-facts, formspark-settings-update, shown-prop-coverage,
export-ingest, url-serving, frozen-assignment.

The command had already applied the stack. B confirmed HEAD equals the supplied
top and the working tree is clean, fetched/rebased nothing and committed
nothing. Completion-owner briefs were gathered for all members and the holder
under forms-wiring, product-facts-intake, seo-crawl-exports,
satellite-deploy-truth and satellite-hosting-assignment.

Ran `akrogon verify --attempt 627ce1c7-ebe3-4421-90bb-f937ceac1102`.
Result: red. The configured failing command, exactly as configured:

```bash
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Kept evidence:
`verify verify: 1 implementation/check-verify-1792334204742-3050123.log`.
Read back with `akrogon log`, including the failing assertion output and runner
summary. `hooks:selftest` completed with 4339 pass / 2 fail across 4341 tests.

### M1: Formspark update test writes scratch fixtures inside the checkout

Failing test:
`scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout`.

It reports `checkout-write` at
`integrations/tests/formspark-update.test.ts:123,124,130,131`. The new
`makeRepo()` anchors `fixtureBase` at `REAL_INTEGRATIONS/../.temp`, creates a
temporary repo beneath it and writes its fixture files there. The test is
new in this stack through formspark-settings-update. The failure therefore
has a concrete cause in the stack, not an unrelated baseline or flaky run.

### M2: Purchase-facts unit-spec read trips the runner-input audit

Failing test:
`input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads`.

Actual assertion output:
`.claude/skills/write-content/scripts/check-purchase-facts.ts:purchase_facts`.
The new purchase-facts validator reads `spec.inputs.purchase_facts` at line 46.
That source is introduced by the purchase-facts member and is scanned by the
handoff-input audit, which reports it as undeclared. Its unit-spec input must
be distinguished from handoff input according to the actual contract when
repairing this failure. This is a causal new-source/audit interaction in the
stack, not evidence of an unrelated red baseline.

### Disposition

No retry or known-red comparison: both failures have causes in the stack's
new files. With members recorded, B cannot commit repairs on this top.
Return through the attempt-scoped `check.fix` ending so the command records
the rejected stack and restores the holder for its solo turn. No push,
completion or broadcast was attempted.

Supporting kept traces:
`check merge-stack-state: 0 implementation/check-merge-stack-state-1792334121292-3049322.log`,
`check merge-red-rules: 0 implementation/check-merge-red-rules-1792334228139-3120793.log`,
`check merge-red-causes: 0 implementation/check-merge-red-causes-1792334239028-3129745.log`.

Observed ending: the attempt-scoped `check.fix` call exited 0 and printed
`stack red; holder turn restarts alone`. This is the stacked ending: the
holder has not moved to A's check.fix, and its next merge turn starts alone.

## 2026-10-18 merge — memberless applied top

Attempt: `4809bc74-b8aa-4159-b552-62746554a8df`.
Built-on base: `b36314884238724ce9584bf1597acaf654e7d29c`.
Tested top: `93a42394de40910089e6c379c453caab337e49bc`.
The command mechanically rebased the holder from reviewed head `08338fe16`;
this attempt has no members. B confirmed the supplied top and clean worktree,
performed no fetch/rebase and made no code changes or commits.

`akrogon verify --attempt 4809bc74-b8aa-4159-b552-62746554a8df` passed.
`verify verify: 0 implementation/check-verify-1792335092977-3144333.log`.
The configured full `bun run framework:verify` command ran in the fresh merge
verification checkout; its kept log was read back with `akrogon log`.
The configured cheap check is covered by this full merge check. No advisory
failures were configured. The preceding rejected member-stack failures M1/M2
are outside this memberless top and do not reproduce in its full verification.

Completion-owner briefs for forms-wiring were gathered before the completion
call. No live provider action or fixture resource was created in this pass.

Final merge gate returned `ok`. The attempt-scoped `merged` call exited 0 and
printed `moved merged`, completing the command-owned push and leaf transition.
It printed no `issue complete` or `epic complete` line, so no completion-owner
broadcast was due.

The merge command also reported a local self-update failure:
`Cannot sync over ignored operator paths`, under
`.claude/skills/write-satellite-publish-cadence/test/fixtures/satellite-network/drip-cadence-fixture/.spec/workspaces/seo/satellite-network/fixture-drip-2026-q2/deployed/`.
The named paths are site-1/site-2 current records and revision snapshots/trees.
This did not reverse the successful merge. B changed none of those operator
paths and did not retry or expand the task into repairing local self-update.
