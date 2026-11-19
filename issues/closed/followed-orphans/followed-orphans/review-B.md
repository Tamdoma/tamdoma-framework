# Review B: followed-orphans

Date: 2026-11-18. Slot B, initial `check.review`.

Base: `a7062d76dbecbdbe44855729464efbd46a31a6fb`.
Reviewed head: `91a889b35c5b5dd378065de63f15218f25396fdb`.
Verdict: **fix**.

## Fixes

### F1 — The preflight proof retains the Follow header

Location: `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts:521`.

The full-tier preflight test transforms the committed `triage-rule-edges` link export with `/,"(true|false)",/`. This removes data cells but leaves the literal `"Follow"` heading. The resulting input has 16 header columns and 15 data columns. `check-ingest-input-completeness.ts` reads only the header when checking required columns, so this passing test never exercises an absent Follow column.

Source and consequence today: the exact committed test named by plan.md as the preflight proof for brief done-criterion 4 invokes the real preflight on an input that still declares Follow. A regression requiring Follow would still pass this test. The separate missing-Follow mapper test never invokes the preflight. No other test in the reviewed suite covers that rejection. This is a blocking missing criterion proof under check-issue's acceptance-test rule, not a demonstrated product failure.

Evidence: `check fo-review-B-boundaries: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/followed-orphans/followed-orphans/implementation/check-fo-review-B-boundaries-1795040020627-1878942.log`, read back with `akrogon log`. It applies the committed transform to the committed export and reports `followColumnPresent:true`, `headerColumns:16`, `firstDataColumns:15`. A separate scratch copy with the header and matching cells actually removed reports `followColumnPresent:false`, preflight exit 0, and `{"complete":true}`. Thus the current product accepts the required input, while the committed regression test does not protect it.

Required repair: remove the Follow column from the header as well as the data in this existing preflight case, then rerun the planned file-scoped command after the change. Keep the expected acceptance result. The existing runner and fixture-copy helper suffice. No product change or new proof machinery is needed.

## Verification evidence

- Read brief.md, design.md, plan.md and implementation/report.md from the authoritative leaf, the review skill and its lifecycle/ponytail/lesson references, and the design's standing-design source. Reviewed both commits and all three changed files. The worktree was clean before and after the local proof. No peer review was read.
- `check fo-implement-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/followed-orphans/followed-orphans/implementation/check-fo-implement-tests-1795039854279-1796195.log`, read with `akrogon log`: planned `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`, 18 pass, 0 fail, 125 assertions. This run follows the latest committed test/helper changes and exercises the committed mapper head. Its green preflight case is subject to F1.
- Read the kept `check-followed-orphans-tests-before2-1795039313360-1446606.log` through `akrogon log`: 11 pass and 7 fail, including the empty orphan map on the old mapper, missing cause, missing partial findings and missing source_robots. The report's reference to eight failures is an inaccurate count, but the recorded failures establish the intended before-state. Later test additions are exercised by the current implementation run.
- The implementation reports `akrogon verify` green on the reviewed head. Read its kept `check-cheap-1795039890084-1804150.log` through `akrogon log`; it identifies this base and head and includes completed passing checks. No check command, runner configuration, fixture or lockfile changed in this diff. No known-red disposition is needed.
- The local boundary inspection above ran through `akrogon run-check`, with the configured locked `bun install --frozen-lockfile --backend=copyfile` first. It made no dependency changes and removed its scratch directory in `finally`. No full-suite rerun was needed for this specific fixture concern.
- Criteria 1–3, 5 and 6 have current planned boundary-test evidence. Criterion 4's mapper partial outcome has current evidence, but its preflight regression coverage requires F1. The review established no additional product defect.

## Docs, contracts and scope

Opened docs/reference-index.md, the skills area entry, the owning skill, consumer-design-notes.md, and the mapper's ingest/triage consumers. The changed consumer-contract sentence describes cause, source_robots and the partial outcome consistently with the implementation. The ingest/triage prose is explicitly excluded and owned by ingest-runner. Follow remains optional in the registry and absent from LINK_REQUIRED_COLUMNS. No AREA.md, index, lesson, recording or runner configuration is changed. No additional documentation finding.

## Test-Change trailers

Target: the configured AKROGON_BASE above. One trailer exists in `<target>..HEAD`:

```text
fb375439f1cd5d1ee71dc390f4f58f95e315a8cd
Test-Change: .claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts followed-orphans plan D1-D9 traces the followed-link walk and its partial outcomes; the synthetic followed.ref.test bundle fails on the current mapper because it counts any internal link row and reads neither Follow nor source robots
```

The file matches the installed `src/test-files.ts` path rule. The trailer cites the plan's binding behavior and the root bug described by the brief's #687 source. Existing expectations were extended with cause/source_robots assertions, not weakened or deleted. The new test input defect is F1.

## Grants and operator actions

No grants, paid calls, live mutations, retained resources or operator actions. All inspected launches are local tests, installs or local deliberate-break proofs. No paid/live count applies.

## Nits

None held.

## check.repair — 2026-11-18

Read both initial reviews and the current brief, design, plan and implementation report. Review A has no Fixes. Review B's F1 is the only Fix. HEAD remains `91a889b35c5b5dd378065de63f15218f25396fdb`, with a clean worktree.

No Fix requires a product repair by B. F1 lacks the intended acceptance-proof input, and check-issue's check.repair rule assigns a criterion's missing case that existing tools can run to A. No code, test expectations, plan or design was changed, and no commits were made.

Re-read the existing `check fo-review-B-boundaries: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/followed-orphans/followed-orphans/implementation/check-fo-review-B-boundaries-1795040020627-1878942.log` through `akrogon log`: the committed transform retains Follow, whereas the actual missing-Follow input passes the real preflight. This evidence remains current. No proof inputs changed, so no tests or checks were rerun. No operator action, live launch or paid call is involved.

### Handed to A

- **F1 / done-criterion 4:** correct the existing full-tier preflight case in `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts:521` so its scratch export removes the `Follow` header and corresponding data cells. Reuse `cpSync(EDGES)`, `withTemp`, and the real `check-ingest-input-completeness.ts` invocation. Keep exit 0 and complete=true as the expected outcome. Run the planned `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts` after the correction and record current evidence. Exception: a criterion proof lacks only its intended case, which the existing runner and helpers already support.

## check.review after check.fix — 2026-11-18

Prior reviewed base: `a7062d76dbecbdbe44855729464efbd46a31a6fb`.
Prior reviewed head: `91a889b35c5b5dd378065de63f15218f25396fdb`.
Handed-off base: `a7062d76dbecbdbe44855729464efbd46a31a6fb`.
Reviewed repair head: `c31055b753d2431ae995a3ba3def6330e6464dd9`.
Verdict: **ready**. F1 resolved. No new Fixes, Nits or operator actions.

### Repair scope and judgment

Read the current brief, design, plan, report and skill references. Independently computed `git range-diff a7062d76dbecbdbe44855729464efbd46a31a6fb..91a889b35c5b5dd378065de63f15218f25396fdb a7062d76dbecbdbe44855729464efbd46a31a6fb..c31055b753d2431ae995a3ba3def6330e6464dd9`. Both original commits are unchanged, and the only added commit is `c31055b75`. Evidence: `check fo-review-B-range: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/followed-orphans/followed-orphans/implementation/check-fo-review-B-range-1795040290941-1931259.log`, read back through `akrogon log`.

The repair diff changes one line in the existing preflight test: the transform now matches `Follow` as well as `true` and `false`. On the committed fixture, it removes the Follow header and corresponding data cells before invoking the real preflight. Expected acceptance remains exit 0 and complete=true. This closes the missing input scenario in F1 without weakening an assertion or changing product behavior. No documented behavior changed, and no AREA.md, index, fixture, helper, configuration, lockfile or product code changed in the repair. The worktree is clean.

### Current evidence

`check fo-checkfix-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/followed-orphans/followed-orphans/implementation/check-fo-checkfix-tests-1795040209957-1913396.log`, read in full through `akrogon log`: the exact planned `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts` passes 18 tests, 0 failures, 125 assertions. This rerun follows the repaired test input and covers all six criteria. The repair changes no later helper or fixture input, and no planned test is skipped, filtered or disabled.

The report records green `akrogon verify` on `c31055b753d2431ae995a3ba3def6330e6464dd9`; read the completion tail of its kept `check-cheap-1795040241636-1915403.log` through `akrogon log`. No known-red disposition applies. Existing current evidence suffices, so B did not rerun tests or checks. No covered operation, paid call or live mutation was launched.

### Additional Test-Change trailer

The original trailer remains listed above. The only additional trailer in the configured base..HEAD range is:

```text
c31055b753d2431ae995a3ba3def6330e6464dd9
Test-Change: .claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts review-B F1 — the criterion-4 preflight case must invoke check-ingest-input-completeness on an export whose Follow column is actually absent; the prior transform dropped only data cells and left the header declaring it
```

The path matches `src/test-files.ts`. F1 and brief done-criterion 4 directly justify correcting this fixture transform. No expectations were weakened or deleted. No reusable Nit remains to record.
