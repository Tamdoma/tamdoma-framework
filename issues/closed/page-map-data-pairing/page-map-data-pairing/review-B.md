# Review B: page-map-data-pairing

Date: 2026-11-18. Phase: initial check.review.
Base: `def6a2465a33cdb69451fb8209fbc2a269073b07`.
Reviewed head: `53cb11c3bf721c019a6013b21774cba150b35ea6`.
Verdict: **ready**.

## Findings

No blocking findings or held Nits. No operator actions. Reviewed the complete initial diff against brief criteria C1–C5, plan D1–D8, locked design, implementation report and live consumers. No peer review was read and no peer was contacted. No code was changed or committed.

## Behavior and scope

The extractor inventories only non-skipped resolved page-map claims. The directory walk and analytics constant are removed. Resolution, duplicate ownership, spelling skips and missing-file refusal share one resolver between extraction and pairing. Built-page lookup retains route normalization and the unmatched-page halt. Existing `src/data` presence precedence, composition classification and paragraph matching remain intact.

C1: the mirror-boundary fixture carries two mapped page files plus unmapped analytics and UI files. The full fixture runner passes with both routes checked and zero skipped files.

C2: unit cases and runner fixtures cover a missing mapped JSON and an existing file with no built route. The resolver refuses the former before extraction, and pairing refuses the latter with `PAIRING_UNMATCHED_FILE`.

C3: plain and explicit mirror spellings select the approved file. The real `approved-page-data.js save` integration passes both spellings. The absent-mirror-file case refuses without falling back to working data, and two routes resolving to one file refuse as ambiguous.

C4: null contributes no file, missing or present mapped TypeScript contributes a skipped file, and skipped files need no built route. The existing preserved null branch is also exercised without a built thank-you page.

C5: the readFileSync spy observes the actual extractor and proves unclaimed root JSON, analytics and UI files are not opened. The fixture exercises the same behavior under an approved mirror.

Live producer review: `pattern-page-map-writer.cjs` publishes the bindings unchanged apart from sorting. `page-assembly.md` records imported page data as `data_file`, with shared route projections imported separately. `approved-page-data.js` is unchanged and its fixture suite remains green. No changes to excluded image-slot logic, paid stages, recordings or client repositories.

## Verification evidence

Read back the kept logs through `akrogon log` and checked matching `issues/timings.jsonl` records. Current green runs follow the final fixture/test edits. These existing complete runs supply the planned evidence, so no review rerun was needed.

- `check pairing-tests: 0 implementation/check-pairing-tests-1794989594201-1509533.log` — exact planned two-file `bun test` command, 10 pass, 0 fail, 35 assertions.
- `check fixtures-suite: 0 implementation/check-fixtures-suite-1794989596200-1509766.log` — exact planned `bun run validators:verify-render-coverage-fixtures`, all fixtures pass, including the three new fixtures.
- `check approved-data: 0 implementation/check-approved-data-1794989598601-1510227.log` — planned `bun run test:approved-page-data`, all fixture groups pass.
- `check cheap: 0 implementation/check-cheap-1794989643566-1516885.log` — required `bun run framework:verify:cheap` through `akrogon verify`. Verify record `/home/ivan/.akrogon/verify-passes/4de00e44-dc14-4ce1-8894-db1c372f223a/record.yaml` binds the run to the reviewed head and base. `hooks:typecheck` and `skills:typecheck` finish green within it.

Read the planning red logs for pairing, fixture behavior and deliberate breaks. Natural failures establish the old census's missing-file, plain-mirror, duplicate-resolved-file, absent-TypeScript and unmapped-read failures. The no-built-page deliberate break fails its halt assertion. The TypeScript break fails the reason assertion. C4's null behavior remains an unchanged branch, with its no-break trace recorded in the plan. No planned test or runner configuration is skipped, filtered or disabled in the final diff. No proof-command correction was made. The filtered planning runs are deliberate breaks, not replacements for the full final commands.

The two implementation expectation corrections are supported by actual kept failures: `check-pairing-tests-1794989422017-1384274.log` shows the transposed no-fallback setup halting on home, and `check-fixtures-suite-1794989481078-1432267.log` shows `/about/` derived from `dist/about/index.html`. The corrected setup preserves the no-fallback assertion and the expected-route correction agrees with unchanged `routeFromFile`. Both complete suites ran green after the corrections.

No covered launches occurred in review. Earlier artifacts and local check logs contain no paid or live stages requiring grant counts. No incomplete capture recovery or known-red disposition is needed.

## Documentation and lesson claims

Opened `docs/reference-index.md`, `.claude/skills/AREA.md` and the affected library's `INDEX.md`, including its unchanged contract sections, before tracing implementation. The INDEX now describes claim-driven extraction, mirror resolution, missing claims and duplicate resolved files. No AREA.md changes or deletions occur in the diff, and affected index pointers remain valid. No other documented behavior changes.

The plan's cited fs-spy mechanism is exercised through the real cross-module read path. Bun test commands use the required explicit `./` file paths. No lesson lines are removed or transferred. No reusable Nit remains to record.

## Test-Change trailer audit

Path classification was checked against installed `src/test-files.ts`: changed hook tests and fixture-tree files are test paths. Below are every `Test-Change:` trailer in `def6a2465a33cdb69451fb8209fbc2a269073b07..53cb11c3bf721c019a6013b21774cba150b35ea6`, grouped by commit. Each is accepted against its cited brief/design outcome or actual failing output. New-test additions require no prior-source citation.

The deleted sink test and two halt fixtures enforce behavior explicitly removed by the brief and design. The retained fixture count changes reflect unclaimed files no longer being inventoried. The saved-revision test keeps its existing assertion and adds the alternate spelling. The final two corrections are justified by the kept failures described above. The metadata-only citation commit changes no test content. Directory-level citations in the original planning commit are expanded to per-file citations in that subsequent commit.

### fb620a1dc1

- Test-Change: .claude/hooks/tests/analytics-sink-skip.test.ts deleted; its sink skip, unmapped-file halt and same-name cases are obsolete under map-driven pairing, replaced by page-map-data-pairing.test.ts (design: rewritten to the page-map property or deleted with its reason)
- Test-Change: .claude/hooks/tests/approved-render-coverage.test.ts adds a case resolving a data_file without the _approved segment to the same saved revision once; no existing expectation changed
- Test-Change: .claude/hooks/tests/page-map-data-pairing.test.ts new file covering mapped-missing halt, route-without-page halt, _approved resolution both spellings, no-fallback halt, spelling ambiguity, null and .ts skips, unmapped never read
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-nested-same-name/ deleted; asserted a same-name file demands a map claim, moot when unmapped files are never walked (design deletion)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-unmapped-json/ deleted; asserted an unmapped file halts, the bug this leaf removes (design deletion)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-analytics-sink-skipped/expected.json skipped_files 1 -> 0; the sink file is unmapped now, not skipped (design update)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-restored/expected.json skipped_files 2 -> 0; shared/nav.json and _draft.ts are unmapped files, no longer discovered (design update)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/ new fixture: _approved/ holds analytics.public.json and ui/menu.json beside page data, map entries with and without the _approved segment both resolve (#651)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-missing-file/ new fixture: a mapped data_file that does not exist halts PAIRING_UNMATCHED_FILE
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-no-built-page/ new fixture: a mapped data_file whose route has no built page halts PAIRING_UNMATCHED_FILE

### 7ef8e6f20a

- Test-Change: .claude/hooks/tests/analytics-sink-skip.test.ts deleted; sink skip, unmapped-file halt and same-name cases obsolete under map-driven pairing, replaced by page-map-data-pairing.test.ts
- Test-Change: .claude/hooks/tests/approved-render-coverage.test.ts adds the plain-spelling _approved resolution case; no existing expectation changed
- Test-Change: .claude/hooks/tests/page-map-data-pairing.test.ts new file: mapped-missing halt, no-built-page halt, _approved resolution both spellings, no-fallback halt, spelling ambiguity, null and .ts skips, unmapped never read
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-nested-same-name/composition-maps/templates/home.json deleted with its fixture; asserted a same-name file demands a map claim, moot under map-driven pairing
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-nested-same-name/expected.json deleted with its fixture; asserted a same-name file demands a map claim, moot under map-driven pairing
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-nested-same-name/project/.page-bindings.json deleted with its fixture; asserted a same-name file demands a map claim, moot under map-driven pairing
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-nested-same-name/project/dist/index.html deleted with its fixture; asserted a same-name file demands a map claim, moot under map-driven pairing
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-nested-same-name/project/src/data/analytics.public.json deleted with its fixture; asserted a same-name file demands a map claim, moot under map-driven pairing
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-nested-same-name/project/src/data/pages/analytics.public.json deleted with its fixture; asserted a same-name file demands a map claim, moot under map-driven pairing
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-nested-same-name/project/src/data/pages/home.json deleted with its fixture; asserted a same-name file demands a map claim, moot under map-driven pairing
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-unmapped-json/composition-maps/templates/home.json deleted with its fixture; asserted an unmapped file halts, the #651 bug this leaf removes
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-unmapped-json/expected.json deleted with its fixture; asserted an unmapped file halts, the #651 bug this leaf removes
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-unmapped-json/project/.page-bindings.json deleted with its fixture; asserted an unmapped file halts, the #651 bug this leaf removes
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-unmapped-json/project/dist/index.html deleted with its fixture; asserted an unmapped file halts, the #651 bug this leaf removes
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-unmapped-json/project/src/data/a-unmapped.json deleted with its fixture; asserted an unmapped file halts, the #651 bug this leaf removes
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-unmapped-json/project/src/data/analytics.public.json deleted with its fixture; asserted an unmapped file halts, the #651 bug this leaf removes
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-analytics-sink-unmapped-json/project/src/data/pages/home.json deleted with its fixture; asserted an unmapped file halts, the #651 bug this leaf removes
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-analytics-sink-skipped/expected.json skipped_files 1 -> 0; the sink file is unmapped now, not skipped
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-restored/expected.json skipped_files 2 -> 0; shared/nav.json and _draft.ts are unmapped files, no longer discovered
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/composition-maps/templates/family.json new fixture file: _approved/ holds analytics.public.json and ui/menu.json beside page data (#651)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/expected.json new fixture file: _approved/ holds analytics.public.json and ui/menu.json beside page data (#651)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/project/.page-bindings.json new fixture file: map entries with and without the _approved segment both resolve (#651)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/project/dist/about/index.html new fixture file: second mapped route for the mirror boundary (#651)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/project/dist/index.html new fixture file: mapped home route for the mirror boundary (#651)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/project/src/data/_approved/analytics.public.json new fixture file: mirrored analytics sink no longer skipped or halted (#651)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/project/src/data/_approved/pages/about.json new fixture file: mirrored page data claimed with the _approved segment (#651)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/project/src/data/_approved/pages/home.json new fixture file: mirrored page data claimed without the _approved segment (#651)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/project/src/data/_approved/ui/menu.json new fixture file: mirrored ui JSON no longer walked (#651)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/project/src/data/pages/about.json new fixture file: working copy beside the mirror (#651)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/project/src/data/pages/home.json new fixture file: working copy beside the mirror (#651)
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-missing-file/composition-maps/templates/home.json new fixture file: mapped missing data_file halts PAIRING_UNMATCHED_FILE
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-missing-file/expected.json new fixture file: mapped missing data_file halts PAIRING_UNMATCHED_FILE
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-missing-file/project/.page-bindings.json new fixture file: mapped missing data_file halts PAIRING_UNMATCHED_FILE
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-missing-file/project/dist/index.html new fixture file: mapped missing data_file halts PAIRING_UNMATCHED_FILE
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-missing-file/project/src/data/pages/home.json new fixture file: mapped missing data_file halts PAIRING_UNMATCHED_FILE
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-no-built-page/composition-maps/templates/family.json new fixture file: mapped route without built page halts PAIRING_UNMATCHED_FILE
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-no-built-page/expected.json new fixture file: mapped route without built page halts PAIRING_UNMATCHED_FILE
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-no-built-page/project/.page-bindings.json new fixture file: mapped route without built page halts PAIRING_UNMATCHED_FILE
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-no-built-page/project/dist/index.html new fixture file: mapped route without built page halts PAIRING_UNMATCHED_FILE
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-no-built-page/project/src/data/pages/ghost.json new fixture file: mapped route without built page halts PAIRING_UNMATCHED_FILE
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/halt-pairing-no-built-page/project/src/data/pages/home.json new fixture file: mapped route without built page halts PAIRING_UNMATCHED_FILE

### 53cb11c3bf

- Test-Change: .claude/hooks/tests/page-map-data-pairing.test.ts — real output on new code `PAIRING_UNMATCHED_FILE ... src/data/_approved/pages/home.json ... does not exist`: files transposed so / resolves and /about halts naming its mirror path; assertion text unchanged
- Test-Change: .claude/skills/_shared/libraries/render-paragraph-coverage/kit/fixtures/pass-approved-mirror-boundary/expected.json — real output `expected checked_routes ["/", "/about"], got ["/", "/about/"]`: routeFromFile yields a trailing slash for dist/about/index.html
