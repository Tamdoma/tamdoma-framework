# Review B: source-fields

Date: 2026-10-11
Phase: check.review
Base: `9a3e8312dfec4de563114474e708dbed98859c2c`
Reviewed head: `0f168bcc40c1e09f95826b3ca004e6dd74b928e2`
Verdict: **fix**

## Fixes

### F1: Capture starts at the first form page, losing the actual landing URL

Source: a visitor lands on a framework page without a Formspark form, then
opens the contact page and submits. Page assembly invokes forms/formspark
only when a section renders a provider-backed form
(`.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md:204`).
Its SECONDARY-page example at lines 356-375 renders prose with header/footer,
without requiring a form. There is no contract that every route renders one.

Trace: forms/formspark Step 3 emits the capture script only with the form.
The canonical snippet's first storage write is at
`.claude/skills/_shared/libraries/formspark/source-fields.html:17-20`.
Thus no first-page write happens on a page without the script. The later
form page writes its own URL and parses its own query instead.

Browser verification: served the two existing validation-fixture HTML files
unchanged from a local HTTP server, blocked the external SDK script, and
navigated in one Chromium page from
`/static-unprotected.html?utm_source=google&gclid=click-123` to
`/static-botpoison.html`. No provider submission or external mutation occurred.
First-page storage was `null`. The subsequent form contained:

```json
{"page_url":"http://127.0.0.1:41399/static-botpoison.html","landing_url":"http://127.0.0.1:41399/static-botpoison.html","utm_source":"","utm_medium":"","utm_campaign":"","utm_term":"","utm_content":""}
```

Consequence today: builds following the instructions lose the acquisition
URL, gclid and UTMs for visitors entering on pages without forms. Criteria
1 and 3 and the binding capture decision require the first URL opened in
the tab, without a form-bearing-page exception. Criterion 2's first-write
semantics also start too late in this flow.

The implementation note cannot narrow those outcomes. Adding FormsparkForm
to both fixture landing pages hides the missing site-wide capture rather
than proving the original scope. The report's claim that production page
assembly emits forms on every page contradicts the conditional wiring above.

Repair: capture the first URL on all site entry pages, while keeping field
filling tied to Formspark forms. Add proof for entry on a page without a form
followed by submission on another page. This requires correcting the plan's
per-form capture assumption and belongs to A under the repair handoff rule.

### F2: The changed cheap offer-forms check remains reachable only at merge

Source: the configured leaf checks run parity/contracts/selftest and
`framework:verify:cheap`. The edited
`.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` runs through
`test:sb-offer-forms`, included only in `framework:verify:rest-b`
(`package.json:166`), reached by merge's `framework:verify` command.
`framework:verify:cheap` at line 163 does not run it.

Consequence today: routine implementation/repair checks do not exercise the
new source-fields doc contracts and wiring assertions. A broken rule or
snippet can pass every configured leaf check and fail only at merge.
This hits check-issue's explicit requirement to route a changed script's
cheap check through an existing checks command when a repository script
edit can do so. A manual planned proof does not change that routing.

Repair: route `test:sb-offer-forms` through `framework:verify:cheap` in
package.json. It is already an existing command and needs no new machinery.
The reviewed run completed successfully in well under one second.

## Verification and scope

- Read brief, design, plan, implementation report, reference index, provider
  rule page, both changed subroutines and affected page-assembly behavior.
  Debate is off, so no positions/rebuttal artifacts exist. No AREA.md changed.
- Inspected all eleven changed files. No existing assertion was changed or
  deleted. No runner, skip, filter or disabled planned test was introduced.
  The five source-fields browser cases, SDK case, and offer-forms contracts
  correspond to the plan, but the browser entry pages were changed to avoid
  the F1 scenario. Criterion 5's added test submits on its landing page rather
  than proving a cross-page SDK conversion independently.
- Reported planned commands are `bun run test:mpa-navigation`, fixture-folder
  `bunx playwright test`, and `bun run test:sb-offer-forms`. The report records
  green runs and the required deliberate input-removal break. Existing check
  logs show parity 23/23, contracts complete with backlink warnings, final
  test_changed complete, selftest 3667/0 and cheap complete. The report records
  the earlier selftest checkout-guard failure and subsequent clean rerun.
  No full-suite rerun was needed for the isolated capture/routing concerns.
- Ran the configured setup under the installation lock successfully, then
  ran `bun run test:sb-offer-forms`: all three new doc contracts and all fixture
  cases passed. This proves its current behavior, not its inclusion in checks.
- Ran the focused browser probe above successfully with `TMPDIR=/tmp`. The
  initial attempt used the long inherited TMPDIR and Chromium aborted before
  any page ran with `Socket path too long`, the infrastructure limitation
  already recorded in the plan. The corrected environment produced the
  complete F1 observation. No product test failed in that launch attempt.
- Worktree remained clean. No code edits, commits, live submissions or
  operator actions. No Nits held.

## Test-Change trailers

All trailers in base..HEAD were inspected against their cited outcomes and
the installed akrogon `src/test-files.ts` path rule. The seven paths match
its test/fixtures/e2e segment rule:

| Commit | Path | Judgment |
|---|---|---|
| 97faa85e5 | `.claude/skills/dev-build-astro/test/mpa-navigation/e2e/form-archetype.spec.ts` | New criterion 1-4/6 cases, no changed old expectations. |
| 97faa85e5 | `.claude/skills/_shared/subroutines/validation/fixtures/formspark/formspark.spec.ts` | New criterion-5 case, no changed old expectations. |
| 97faa85e5 | `.claude/skills/dev-build-astro/test/offer-forms/run-fixtures.ts` | Added rule IDs, field names and wiring assertions are fixed contract references. No old expectations removed. F2 covers routing. |
| 0f168bcc4 | `.claude/skills/_shared/subroutines/validation/fixtures/formspark/static-botpoison.html` | Markup adds criterion-5 fields and fill behavior. |
| 0f168bcc4 | `.claude/skills/dev-build-astro/test/mpa-navigation/src/components/FormsparkForm.astro` | Markup implements the library rule. |
| 0f168bcc4 | `.claude/skills/dev-build-astro/test/mpa-navigation/src/pages/index.astro` | Citation describes the edit, but its claimed production equivalence is unsupported. F1 covers the hidden scenario. |
| 0f168bcc4 | `.claude/skills/dev-build-astro/test/mpa-navigation/src/pages/about.astro` | Same F1 concern. |

Fixture citations were added in the final trailer-only commit rather than
their individual editing commits. They are present for every changed old
test-matched path across the reviewed range. No assertion correction needs
an additional source citation.

## check.repair: 2026-10-11

Started from reviewed head `0f168bcc40c1e09f95826b3ca004e6dd74b928e2`.
Repair head: `0d1bb0e06`.

### Repaired

F2 routing: commit `0d1bb0e06` adds the existing `test:sb-offer-forms` command to
`framework:verify:cheap` in package.json. Before, the command ended at
`validators:verify-secret-env-index` and offer-forms ran only through the
merge stage. After, configured cheap checks print all offer-forms
doc-contract and fixture PASS results, followed by
`test:sb-offer-forms | Done in 12ms`.
Evidence: `implementation/check-cheap-1791723193050-851168.log`, lines 38-45
and its terminal completion. This is a command-routing repair. No product
behavior, old test expectation, or test-matched file changed. Integration is
not yet green: the selftest baseline expectation correction below remains
handed to A.

### Handed to A

- F1: per-form-only capture contradicts the binding first-tab-URL decision
  and criteria 1-3. The plan lacks capture on pages without forms. Correcting
  that assumption, emission instructions, and the planned proof belongs to
  A. Preserve first-page capture without requiring a Formspark form on every
  entry page. The initial review's browser evidence remains applicable.
- F2 expectation correction: `.claude/hooks/tests/verify-aliases.test.ts:257`
  compares the cheap command to the old `fastBaseline` exactly. The required
  routing change adds `test:sb-offer-forms` and fails that assertion. This is
  directly caused by the repair, not an unrelated red. Update the expectation
  using F2's source and reason, preserve the existing verification guarantees,
  and add the required Test-Change trailer. B hands all test-expectation
  corrections to A under check-issue. No retry or base comparison applies.

### Verification

All six configured checks were run on repair head through their configured
`akrogon run-check` wrappers with locked setup and `guard own-modules`.

| Check | Result | Evidence under implementation/ |
|---|---|---|
| parity | Exit 0, 23/23 | check-parity-1791723186368-851164.log |
| contracts | Exit 0, existing backlink warnings | check-contracts-1791723185614-851165.log |
| test | Exit 0, parity and contracts | check-test-1791723186744-851167.log |
| test_changed | Exit 0, required AKROGON_BASE set | check-test_changed-1791723186718-851166.log |
| cheap | Exit 0, includes offer-forms | check-cheap-1791723193050-851168.log |
| selftest | Exit 1, 3666 pass / 1 fail, 373.05s | check-selftest-1791723558596-851169.log |

The sole selftest failure is `verify-aliases > framework:verify:fast is cheap
plus hooks:selftest, and cheap is exactly the baseline`. At log lines
5569-5572, expected ends with `validators:verify-secret-env-index`, received
ends with `validators:verify-secret-env-index test:sb-offer-forms`.
The existing baseline-preservation, closure and duplicate-core-file tests
all pass (lines 5574-5576). The terminal selftest result is complete and red.

Planned criterion commands also ran on repair head:

| Command | Result | Evidence under implementation/ |
|---|---|---|
| `TMPDIR=/tmp bun run test:mpa-navigation` | Exit 0, 10 specs, all 15 gates and deliberate negative phases pass | repair-B-mpa.log |
| `TMPDIR=/tmp bunx playwright test` from the formspark fixture folder | Exit 0, 3 specs | repair-B-sdk.log |
| `bun run test:sb-offer-forms` | Exit 0, all doc contracts and fixture cases | repair-B-offer.log |

These reruns retain the existing form-bearing entry scenarios. They do not
resolve F1's missing entry-page behavior, which remains explicitly handed
to A. No merge_checks command was run. No operator action is open.

Disposition: move to check.fix for A's F1 plan correction and F2 expectation
correction. Worktree is clean and the one-line package.json repair is
committed. There are no newly held Nits, helper files or live fixtures.

## Re-check: 2026-10-11

Prior reviewed base/head: `9a3e8312dfec4de563114474e708dbed98859c2c` /
`0f168bcc40c1e09f95826b3ca004e6dd74b928e2`.
B repair head before refresh: `0d1bb0e0694b4a9b7130b8f2f001dc0efd81a103`.
Handed-off base/head after refresh: `5a7718c10` / `0782b5db0`.
Reviewed repair head: `d7e27f79e1dc25dfd0c67778ce39fb78ddf3c07b`.
Verdict: **ready**.

### Scope and refresh

Computed the report's required comparison directly:
`git range-diff 9a3e8312d..0f168bcc4 5a7718c10..d7e27f79e`.
All six initial commits compare equal. The additions are B's command-routing
repair rebased as `0782b5db0`, the F1 reproduction `e929afbed`, and A's repair
`d7e27f79e`. No changed initial commit or conflict resolution appeared.
Inspected B's rebased package.json diff and A's full repair diff
`0782b5db0..d7e27f79e`. Main's commits were excluded from repair review.

### Earlier findings

- F1 resolved: the layout now emits the unchanged capture/fill script at
  end-of-body on every fixture page. The index/about Formspark mounts were
  removed, so existing browser scenarios now start without Formspark forms.
  Library rule, snippet placement instructions, emission subroutine and
  validator agree on page-scoped script plus per-form inputs. The corrected
  implementation note supersedes the earlier narrowed entry-page assumption.
- F2 resolved: cheap still runs offer-forms, and the test baseline now includes
  that required command. The expectation change cites the observed routing
  repair. Existing baseline preservation and closure checks remain intact.

### Verification

- Independently ran `TMPDIR=/tmp bun run test:mpa-navigation` on reviewed
  repair head: exit 0, 10 browser specs, all 15 gates and negative phases
  pass. Criteria 1-3 now pass on entry pages without Formspark forms.
  Evidence: `implementation/recheck-B-mpa.log`.
- Independently ran
  `bun test --timeout=30000 --isolate ./.claude/hooks/tests/verify-aliases.test.ts`:
  exit 0, 17 pass / 0 fail. Evidence:
  `implementation/recheck-B-aliases-path.log`. The initial invocation omitted
  the leading `./`, so Bun treated the argument as a filter and ran no tests
  (`implementation/recheck-B-aliases.log`); corrected the path before judging
  any result. No failing test unit or base comparison arose from that mistake.
- Confirmed A's final selftest log: 3667 pass / 0 fail, 348.38s,
  `implementation/check-selftest-1791724084889-1227682.log`.
  Confirmed cheap's offer-forms PASS output in
  `implementation/check-cheap-1791723743951-1227680.log` and final
  test_changed evidence in
  `implementation/check-test_changed-1791723733376-1226754.log`.
  A's report also records successful SDK and offer-forms planned proofs.
  No skipped planned tests or changed browser expectations appear in repair.
- No newly introduced defect found. No held Nit, operator action, lesson
  removal or AREA.md change. No code edits or review commits. Worktree clean.

### Repair Test-Change trailers

`e929afbed` cites F1's observed form-less-entry loss for the index/about
mount removals. `d7e27f79e` cites F2 routing for
`.claude/hooks/tests/verify-aliases.test.ts` and corrected emission scope
for the FormsparkForm and BaseLayout fixture edits. All five old
test-matched repair paths are covered. The reproduction preserves browser
expectations and makes their entry-page setup representative of F1.
The sole corrected assertion reflects an actual command change and retains
the preceding baseline commands.

## Merge: 2026-10-11

Attempt: `14e2a3bf-c9b8-4cc4-b8d2-5f2c98a2b10b`.
Batch base: `5a7718c10d9915bd65180717b165ed513f2f3a86`.
Recorded and tested top: `d7e27f79e1dc25dfd0c67778ce39fb78ddf3c07b`.
No carried members. HEAD matched the prompt, and the worktree was clean.
Applied-top mode: no fetch, rebase or commit.

All configured leaf checks are named in merge_covers, so only the configured
merge check is run:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

First run: terminal exit 1. Cheap completed, but hooks:selftest ended
3666 pass / 1 fail in 502.41s. The failed unit is
`.claude/hooks/tests/schema-spine.test.ts`, runner `hooks:selftest`, full name
`stages 8-9: real astro build, published record, post-build gate > astro build
emits every planned route plus the build records`. It ran 83029.10ms and
exceeded its 30000ms test timeout. Fast stage exited 1, so core did not run.
Log: `implementation/check-verify-1791724766575-1577427.log`, failure lines
4891-4892 and terminal/stage evidence at 1388-1390 and 6322-6332.

Cause judgment: schema-spine's buildSite copies its own unchanged
`hooks/tests/fixtures/schema-spine/fixture-site` and recorded worker pages,
then runs Astro in that scratch project. Neither the test, copied fixture,
recorded output nor its build mechanism is in `git diff 5a7718c10...HEAD`.
The changed mpa-navigation layout belongs to a separate fixture. There is
no plausible product cause in the stack, and this is not a source-fields
done-criterion. The same reviewed head previously completed selftest green.

Saved the first run in `merge-verify-comparison.json` before starting exactly
one retry of the identical configured command, args, cwd and scope. The
retry completed with terminal exit 0. No base run occurred, and no known-red
claim is made. The first timeout is classified as inconsistent.

Retry log: `implementation/check-verify-1791725426515-2164120.log`.
Fast stage passed in 362.3s (line 1388), core passed in 240.7s (line 4249).
The previously timed-out schema-spine unit passed in 446.18ms (line 7754),
and selftest completed 3667 pass / 0 fail (lines 9184-9185). The complete
configured merge check is green on the recorded top. Comparison record
`merge-verify-comparison.json` holds both runs and is bound to this attempt.
Its inconsistent record has no known-red units. No advisory checks exist.

Verification generated an untracked backlink-script `__pycache__` directory;
removed it after the terminal result. The worktree is clean and HEAD still
equals the recorded top. Completion context includes source-fields and
the already-merged copy-rules leaf, the two leaves of formspark-source-url.

Merge check stamp: `akrogon phase source-fields merged --slot B --check
--attempt 14e2a3bf-c9b8-4cc4-b8d2-5f2c98a2b10b --compare
merge-verify-comparison.json` exited 0 and printed `ok`.
After gathering both completion briefs, `akrogon phase source-fields merged
--slot B --attempt 14e2a3bf-c9b8-4cc4-b8d2-5f2c98a2b10b` exited 0 and printed
`moved merged`, `issue complete formspark-source-url`, and
`deployed 5a7718c10d99..d7e27f79e1dc`.
The remote-tracking main revision is the tested top and the worktree is clean.

The command warned that green-red-entry resolution was skipped because the
record is inconsistent, then that the old open-folder comparison path no
longer exists after closure. The comparison and logs are preserved in this
closed issue folder. Those warnings did not reject the merge.
