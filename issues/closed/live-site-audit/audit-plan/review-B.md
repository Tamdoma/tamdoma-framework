# Slot B review, 2026-11-21

- Verdict: `fix`
- Base: `46fccee99d4edfc56278a5e701f5e78ea1b69095`
- Reviewed head: `6993ef10da90d127efa529871e3657d00e07466f`

## Fixes

- **F1. Fetch the URL published in the sitemap.** `plan-audit.ts:244–260,435–437` discards the sitemap URL and builds a new one from the operator's origin and normalized route. The framework's accepted `directory-format-pass/dist/sitemap.xml:4` lists `https://example.com/about/`. Replaying that build produced a 404 capture for `https://example.com/about` even though the sitemap URL served the about page. This breaks criterion 3. The current test already includes `/about/` in the XML but expects the rewritten URL at `plan-audit.test.ts:457–460`. Keep pathname normalization for comparison and assert that the fetch and index preserve the sitemap URL.

- **F2. Acquire exclusive ownership of the run folder before any writer uses it.** Two CLI invocations for the same site and output root in one UTC second get the same path. Both can pass the `plan.json` check at `plan-audit.ts:391–397` while the first waits for the site. Recursive directory creation and direct writes at lines 439–502 then let both succeed against the same folder. The replay reproduced one successful run's printed fetch list disagreeing with its plan on disk after the other run finished. It can also mix data from the two runs. This breaks the design's rule that each audit gets a new run folder and criterion 5's agreement between printed and saved values.

- **F3. Reject HTTP success bodies that are not sitemaps.** The audited site's sitemap request can redirect to a home or login page and finish with HTTP 200 and HTML. The default fetch follows redirects, and `plan-audit.ts:228–255` treats a parsed document with neither sitemap root as an empty URL list. Replaying the committed Astro homepage as that response classified all 83 Buffalo routes as `planned-not-live` and still wrote 39 SERP tasks. This breaks D6's invalid-sitemap refusal and makes criterion 2's route evidence false. Require a valid sitemap document at the root and a valid URL set for each followed child.

- **F4. Keep sitemap requests within the authorized target.** D6 starts with the operator's explicit site, but the audited server supplies the child URLs. `plan-audit.ts:244–251` sends each child URL directly to fetch, and the default fetch follows redirects at lines 125–129 without a destination check. A site-controlled sitemap or redirect can cause requests to services reachable from the audit runner outside the target site. This crosses the brief's live-site input boundary. Apply the target boundary before making child requests and before following sitemap redirects. No network reproduction was run.

- **F5. Prove criterion 4 refuses before writing tasks.** `expectHalt` at `plan-audit.test.ts:483–491` only checks the thrown error. The named unresolved-location, ambiguous-location, office-mismatch, missing-keyword-path and cap cases would still pass if, for example, the script wrote a task file first and then raised the expected error. Assert the task-file invariant for each named refusal, including both office-mismatch directions.

- **F6. Prove what the operator sees in criterion 5.** The summary test at `plan-audit.test.ts:612–627` looks for fragments across the full text. Removing the expected-spend amount from both command lines still passes. Removing the business-info price source also passes. The next test checks the persisted values independently, so it cannot detect either omission. Check the count, expected spend, cap and source on the corresponding command line against `plan.json`, plus the emitted fetch URLs.

## Evidence

- The implementation's post-commit `bun run test:audit-live-site` expanded to the exact planned `bun test --isolate ./.claude/skills/test-audit-live-site/test/` and passed 24 tests with 912 assertions. The planning run of that command also passed. Kept logs `implementation/check-audit-live-site-script-1795234591980-3581513.log` and `implementation/check-plan-audit-1795234528554-3569741.log`. No planned proof command was filtered or replaced. The new script is wired through `framework:verify:rest-d` into `framework:verify`.
- The configured `cheap` check passed on the reviewed head. Verify receipt `af3f0151-460c-4dcb-a636-af444dd5d304` and kept log `implementation/check-cheap-1795234615921-3581994.log`.
- `check review-b-audit-boundaries: 0` in `implementation/check-review-b-audit-boundaries-1795234840489-3829722.log` recorded the three local diagnostics for F1–F3. It used the committed Buffalo inputs and Astro build files with injected HTTP responses. Two earlier invocations failed to load the Bun stdin script before any diagnostic ran. Running the same diagnostic as a temporary script completed it. The script and its fixture directory were removed.
- No paid or outside operation was launched. The empty grant list agrees with the reviewed suite's stubbed DataForSEO transport, the report and the leaf's timing records.
- No documented behavior changed. The existing `halt.md` recovery recognizes the emitted missing-GBP record code. The honest User-Agent follows the orchestrator's plain HTTP guidance. The price citations resolve under the registered checkout. No `AREA.md` changed.

## Test-Change trailers

- `7f44298b76` cites `.claude/skills/test-audit-live-site/test/plan-audit.test.ts` against brief criteria 1–5. It is a new file under the test-file path rule and its red-by-absence log is present. The proof gaps in F1, F5 and F6 stand separately.
- `7f44298b76` cites `package.json`. The path rule does not require a trailer for that file. The runner wiring agrees with the leaf design. No existing test or fixture expectation changes in the reviewed range.

## 2026-11-21 check.repair

Repaired head `5ef9f4c76fc93ba00a687d647a347f8c19ae6871`.

- **F2.** `69437ae286` reproduces both concurrent runs reaching success. `769ec63d39` reserves the timestamped directory with exclusive mkdir before writing any artifacts. The losing caller gets `RUN_FOLDER_EXISTS`. Kept red `implementation/check-repair-b-f2-red-1795235067694-3910838.log` (exit 1), then green `implementation/check-repair-b-f2-green-1795235084215-3915569.log` (exit 0).
- **F3.** `e0b5e9dd99` replays the committed Astro homepage as a successful root or child response. `e4e798c551` validates the XML and requires a URL set at the root or in each followed child. Kept red `implementation/check-repair-b-f3-red-1795235101164-3919781.log` (exit 1), then green `implementation/check-repair-b-f3-green-1795235134827-3934655.log` (exit 0).
- **F4.** `d137cff407` exercises the default sitemap transport with mocked responses. `5ef9f4c76f` checks sitemap child URLs and each default sitemap redirect against the operator's HTTP(S) origin before fetching. Same-origin redirects still resolve. A change of scheme, host, or port requires the canonical origin as the input site. Kept red `implementation/check-repair-b-f4-red-1795235190475-3949826.log` (exit 1), then green `implementation/check-repair-b-f4-green-1795235240710-3951823.log` (exit 0).

The planned `bun test --isolate ./.claude/skills/test-audit-live-site/test/` passed on the committed head with 27 tests and 920 assertions in `implementation/check-repair-b-plan-audit-1795235279367-3955860.log`. Skill typecheck passed in `implementation/check-repair-b-skills-typecheck-1795235283667-3955861.log`. All proofs used stubs or committed fixtures.

The first phase move required a citation for the frozen planner script. Metadata-only commit `496ecb5d0852adaf5e495c4af577f94c1db62233` supplies it and retains the verified tree `05cf7b89ab188343948a46ec3341201645e40143`.

### Handed to A

- **B F1.** The page URL product correction is coupled to an existing test expectation at `plan-audit.test.ts:457–460` that requires the rewritten URL. Update the product and the expectation together. Keep the sitemap destination boundary from F4 when using published URLs.
- **B F5.** Criterion 4 needs proof that each named refusal leaves no task file. The existing Bun suite, fixture helpers and `expectHalt` can observe `outRoot` after each refusal.
- **B F6.** Criterion 5 needs proof that each rendered command line and the fetch list agree with `plan.json`. The existing Bun suite can compare `renderSummary` with the saved plan.
- **A F1.** Reconcile the index finding against the current artifacts before editing an index owned by A. The stated checklist step and brief Files section are absent. The actual checklist is `plan.md:51–61` and `plan.md:117–119` assigns the skill surface to audit-blueprint.

## 2026-11-21 check.review, round 1

- Verdict: `fix`
- Base: `2c69e23faa82b2ec4fbcc0d4a3a28ae5d38c86e0`
- Reviewed head: `2af875746ef467fab8404aeb7a37bf7be8280af8`

### Prior findings

- **B F1 resolved.** The fetch uses the published sitemap URL and keeps pathname normalization for comparison. The replay of the original Astro directory build fetched `/about/` once, recorded HTTP 200, and saved the published body. The same-origin guard applies to sitemap page entries before they reach the fetch list. Evidence is `implementation/check-recheck-b-published-url-1795235677311-43215.log`.
- **B F2–F4 remain resolved.** The rebase preserved those commits, and the current planned suite passes the run-folder collision, invalid sitemap, and sitemap destination cases.
- **B F5 resolved.** The named pre-run refusals now assert an empty output root. The seeded run-folder case separately checks its contents. The deliberate write before a location refusal failed the added assertion in `implementation/check-fix-f5-red-1795235444336-3985501.log`.
- **A F1 closed.** A withdrew the index finding after checking the current brief and plan. No documentation changed in the repair.
- **B F6 remains a Fix.** The repaired check at `plan-audit.test.ts:652–656` matches numeric prefixes. With the real SERP cap of `$1` from the skill settings, `cap $10` passes `toContain('cap $1')`. I changed only the printed SERP cap to `$10` in a disposable copy and left `plan.json` at `$1`. All 27 tests still passed. The same prefix issue affects expected spend and the task-count substring can accept a longer number. Criterion 5 requires the operator-facing numbers to equal the saved values. Compare whole numeric values for each command on the existing Bun proof. Evidence is `implementation/check-recheck-b-summary-cap-mutation-1795235695184-50557.log`. The current product prints the right cap. The failure is in the repaired proof.

### Verification

- The range-diff from `46fccee99d..496ecb5d08` to `2c69e23faa..2af875746e` shows all nine prior leaf commits replayed unchanged and adds `e096067818`, `f62501e9e6`, and the metadata-only citation `2af875746e`. Evidence is `implementation/check-recheck-b-audit-range-1795235556784-4104809.log`.
- The `Test-Change` trailer on `e096067818` cites B F1, F5 and F6 for the changed test file. The `2af875746e` trailer cites B F1 for the frozen production file. Both paths and citations match the repair diff.
- The unmodified planned suite passed 27 tests and 936 assertions in `implementation/check-fix-plan-audit-1795235459801-3996765.log`. The configured `cheap` check passed in `implementation/check-cheap-1795235518402-4010062.log` with receipt `b2883727-899e-40ed-ac02-7370ef9c464e`. Both runs used `f62501e9e6`, which has the same tree `86623d7e2d831311b3d0469a75a953ac18488009` as the reviewed metadata-only head.
- The first cap diagnostic selected two occurrences of the cap expression, and the second omitted the Astro homepage fixture. The completed run included the full fixture set, and the scratch copies were removed. Review proofs used committed fixtures and stubs.

## 2026-11-21 check.repair, round 2

Reviewed head remains `2af875746ef467fab8404aeb7a37bf7be8280af8`. B F6 is the sole open finding. The first repair checked the correct command line for each value but still used substring matching. A search of the audit suite found the same weakness in all three numeric assertions at `plan-audit.test.ts:654–656`. The kept counterexample in `implementation/check-recheck-b-summary-cap-mutation-1795235695184-50557.log` still applies to this head.

### Handed to A

- **B F6.** This is a correction to an existing test expectation. In the existing Bun summary test, compare the whole task count, expected spend and cap for each command with the values in `plan.json`. Show the existing printed SERP cap mutation from `$1` to `$10` fails, then show the unchanged planned suite passes on the repaired head.

## 2026-11-21 check.review, round 2

- Verdict: `ready`
- Base: `2c69e23faa82b2ec4fbcc0d4a3a28ae5d38c86e0`
- Previous reviewed head: `2af875746ef467fab8404aeb7a37bf7be8280af8`
- Reviewed head: `cacd62df628a44f4744a20d5fc09fa106564d38c`

**B F6 resolved.** The summary proof now parses the printed task count, expected spend, and cap and compares those numbers with each command's saved values. The same deliberate break that passed the prior proof now fails the cap assertion with expected `1` and received `10` in `implementation/check-fix2-f6-red-1795235803460-92406.log`. The unchanged planned command passed 27 tests and 936 assertions on the reviewed head in `implementation/check-fix2-plan-audit-1795235804780-93028.log`.

The base is unchanged. The repair touches one test file, and the `Test-Change` trailer on `cacd62df62` cites the F6 counterexample. The configured `cheap` check has a green receipt for this exact head, `f9d1e790-2988-479e-a523-9aa632d7c306`, with output in `implementation/check-cheap-1795235836873-95300.log`. Earlier findings remain closed, and the worktree was clean.
