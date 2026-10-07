# Slot B review

Date: 2026-10-07
Phase: check.review (initial, blind)
Base: ba896a2fe4cbb4f0ad3350ff1eecd994881f5882
Reviewed head: 5f3a9d928595ed391155875714a8eb0ba9dede0c
Verdict: fix

Read brief.md, design.md, plan.md and implementation/report.md before reviewing the diff. Debate is off, so positions-B.md and rebuttal-B.md do not exist. No peer review was read. The report's older base/head labels do not define this review's range.

## Fixes

### F1: WebFetch alone replaces the required normal web search

Locations: `.claude/skills/_shared/subroutines/connectors/context7.md:93`, `.claude/workflow/scripts/run-docs-identity-proof.ts:349`, `:402`, `:432`.

Real source: the committed proof seeds an uninstalled `tailwindcss ^3.4.0` dependency, so its exact requested version is unestablished. In the recorded real skill run, the child invokes WebFetch directly against `https://v3.tailwindcss.com/docs/plugins` and invokes WebSearch zero times. Counting actual tool_use blocks in the copied `child-transcript.jsonl` gives `{WebSearch: 0, WebFetch: 1}`. The WebFetch ID is `toolu_01Ur5Ysrq7Tj2vUrdpL23Wa4`.

Consequence today: this lookup skips the required discovery step, and the driver nevertheless reports `c3c4-tailwind-resolution: PASS`. The shared contract says WebSearch **or** WebFetch, the handoff says **and/or**, and the evaluator accepts either. An unavailable row can also satisfy that combined check without establishing the required search attempt. The implementation report claims criterion 3 passed despite the recorded omission.

Hits: brief criterion 3, design Version (2), plan D1 and the criterion-3 proof mapping. These require a normal web search when the requested version is not established. WebFetch retrieves a known URL and does not perform that search.

Repair: require the normal search in the agent contract and proof objective, verify its actual attempt separately from whether acceptable content is found, and rerun the real lookup proof. Keep final URL and honest served-version recording. The current live evidence already demonstrates fail-before at the required outcome. Do not add tests that enforce prose wording.

### F2: Analytics lookup loses accepted web evidence and still requires a Context7 ID

Location: `.claude/skills/arch-create-analytics-config/subroutines/api/fetch-docs.md:82-135`.

Real source: `arch-create-analytics-config/SKILL.md` declares `ga4`, query `property and data stream admin API`, subject `Google Analytics 4 — GA4 Admin API v1beta`. An anonymous live search with those exact library/query inputs returned these candidates on 2026-10-07:

- `/jeffersongoncalves/laravel-ga4`: third-party Laravel client, versions [].
- `/codler/react-ga4`: React integration, versions [].
- `/websites/developers_google_analytics_devguides_collection_protocol_ga4`: Measurement Protocol, versions [].
- `/googleanalytics/ga4-tutorials`: tutorial series, versions [].
- `/google-marketing-solutions/ga4_dataform`: BigQuery/Dataform models, versions [].

Probe: `curl -sS -G https://context7.com/api/v2/libs/search --data-urlencode 'libraryName=ga4' --data-urlencode 'query=property and data stream admin API'`, inspected with jq. These are not the declared publisher's Admin v1beta reference, so rejecting all is a realistic path for this existing caller.

Trace: after `IF no acceptable candidate`, the web step can find acceptable publisher content. That branch never appends the accepted web evidence to `fetched_docs` or finishes the lookup. It falls through to the unconditional Context7 fetch at line 117 using `{picked LIBRARY_ID}`, although no Context7 candidate was accepted. Only the Context7 result is appended at lines 131-135. Separately, a search `DOCS_UNAVAILABLE` (including empty results) immediately continues at line 89, bypassing the required web step altogether.

Consequence today: the analytics preload's prescribed process cannot preserve a successful web lookup for its declared GA4 reference. It can instead attempt a fetch without an accepted Context7 ID, or stop at unavailable before trying the web. Its implementation guide receives missing evidence despite acceptable publisher docs being found.

Hits: design Wrong match (3a) and Evidence tables, plan D1/D5, brief criteria 4 and 5. Accepted web content must use the canonical evidence row and remain available to the caller. No acceptable Context7 candidate must lead through the web step before final unavailability.

Repair: make accepted Context7 content and accepted web content distinct outcomes of the same lookup. Append the accepted web row and finish that entry. Route no-result searches through the web step. Invoke Context7 fetch only for an accepted Context7 candidate. Verify the no-match/accepted-web path against the real declared analytics lookup, without a prose-format assertion.

## Verification

- `bun test --isolate ./.claude/hooks/tests/context7-connector.test.ts ./.claude/hooks/tests/skill-registry.test.ts`: 16 pass, 0 fail, exit 0. Log: `/tmp/akrogon-1000/docs-source-identity-37c89ae2f890/tmp.Ct09018upo`.
- `AKROGON_BASE=ba896a2fe4cbb4f0ad3350ff1eecd994881f5882 bun run hooks:parity && bun run contracts:verify`: parity 17 pass, 0 fail, contracts ok, exit 0. Contract warnings concern unchanged test-audit-backlink-portfolio output declarations. Contracts log: `/tmp/akrogon-1000/docs-source-identity-37c89ae2f890/tmp.SVfF6nykSB`. Parity terminal output was retained in the tool result.
- `AKROGON_BASE=ba896a2fe4cbb4f0ad3350ff1eecd994881f5882 bun run hooks:selftest`: 2226 pass, 0 fail, 148 files, exit 0 (120.64s). Log: `/tmp/akrogon-1000/docs-source-identity-37c89ae2f890/tmp.WZjhImHNp5`.
- `git diff --check ba896a2...HEAD`: exit 0. Worktree remains clean.
- Existing live proof inspected at `.temp/docs-identity-proof/8f19295-20261007T171236Z/`: report, handoff, child transcript and worker log. It establishes anonymous Context7 search and retrieval, installed Astro 5.13.0, fetched `/withastro/astro/astro_6.3.1`, honest served label, `proof: no`, canonical rows, rejection diagnostics and no excerpts in the worker log. It does not establish criterion 3, as F1 shows. No repeated live session was needed to establish this recorded failure.
- `whole-skill-default.md:225-230` now resolves installed Astro before the declared spec and baseline. Connector tests cover pinned, mismatched and unversioned labels, retry and unavailable outcomes.
- Reviewed all changed caller docs and the unchanged analytics `output/write-deliverables.md` consumer. Canonical row and diagnostics instructions are present. Shared documentation behavior changed, and the changed connector page was reviewed. No AREA.md is in the diff, so the AREA path-listing rule has no affected file. Reference-index pointers are unchanged. No lesson claim is added by this diff.
- Registry subject parsing and context rendering carry the optional identity literal without changing batch transport. Removed automatic selection, primary-URL and login rules agree with the design. The existing test changes follow that removal and the subject field addition.

## Nits and operator actions

None. No code was edited or committed during review.

## Test-Change trailers

All trailers in `ba896a2fe4cbb4f0ad3350ff1eecd994881f5882..HEAD` are listed below. The path rule was read from `/home/ivan/Work/infra/akrogon/src/test-files.ts` and includes fixtures as well as test files.

Judgment: the connector rewrite and deleted selection/primary-page fixtures are justified by design Identity (1a), Version (2), Wrong match (3a) and plan D1/D7. Single-request fixture changes follow the two-mode fetch contract. Body-file renames preserve their content under the replacement scenarios. The registry fixture/assertion addition is justified by plan D6's subject literals and their runtime carry. The trailer's reference to criterion 4 is imprecise, but the cited field-carry source and reason are clear. No removed regression expectation contradicts the retained contract.

```text
Test-Change: .claude/hooks/tests/context7-connector.test.ts rewritten for the two-mode agent-driven contract per plan D1/D7 — old selection assertions contradicted the locked design (issue #150 removed first-result/nearest-lower/primary-URL/sign-in machinery)
Test-Change: .claude/hooks/tests/fixtures/context7-connector/error-body/login.html deleted — login-heuristic primary-URL path removed by locked design (fork docs-identity 3a)
Test-Change: .claude/hooks/tests/fixtures/context7-connector/error-body/requests.json reworked to single-request scenario for the two-mode contract
Test-Change: .claude/hooks/tests/fixtures/context7-connector/error-body/search.json deleted — fetch mode is one /context request, no preceding search
Test-Change: .claude/hooks/tests/fixtures/context7-connector/exact-version/context.txt renamed to fetch-pinned/context.txt — same body under new scenario name
Test-Change: .claude/hooks/tests/fixtures/context7-connector/exact-version/requests.json deleted — replaced by fetch-pinned/requests.json (single /context request)
Test-Change: .claude/hooks/tests/fixtures/context7-connector/exact-version/search.json deleted — agent picks candidates, not the script
Test-Change: .claude/hooks/tests/fixtures/context7-connector/nearest-version/context.txt deleted — nearest-lower fallback removed by locked design
Test-Change: .claude/hooks/tests/fixtures/context7-connector/nearest-version/requests.json deleted — same
Test-Change: .claude/hooks/tests/fixtures/context7-connector/nearest-version/search.json deleted — same
Test-Change: .claude/hooks/tests/fixtures/context7-connector/network-failure/requests.json reworked to single-request scenario
Test-Change: .claude/hooks/tests/fixtures/context7-connector/primary-url/guide.html deleted — primary-URL path removed by locked design (fork docs-identity 3a)
Test-Change: .claude/hooks/tests/fixtures/context7-connector/primary-url/requests.json deleted — same
Test-Change: .claude/hooks/tests/fixtures/context7-connector/primary-url/search.json deleted — same
Test-Change: .claude/hooks/tests/fixtures/context7-connector/rate-limit/requests.json reworked to fetch-mode retry scenario
Test-Change: .claude/hooks/tests/fixtures/context7-connector/rate-limit/search.json deleted — rate-limit scenario now fetches context only
Test-Change: .claude/hooks/tests/fixtures/context7-connector/unversioned-no-source/context.txt renamed to fetch-unversioned/context.txt
Test-Change: .claude/hooks/tests/fixtures/context7-connector/unversioned-no-source/requests.json deleted — replaced by fetch-unversioned
Test-Change: .claude/hooks/tests/fixtures/context7-connector/unversioned-no-source/search.json deleted — same
Test-Change: .claude/hooks/tests/skill-registry.test.ts docs-entry fixture gains optional subject field and assertion (registry carry for criterion 4); context-build.ts subject render has no dedicated test
```

## Phase result

`akrogon phase docs-source-identity check.repair --slot B --verdict fix` returned `moved check.repair` (exit 0).

## 2026-10-07 check.repair

Repair base: `5f3a9d928595ed391155875714a8eb0ba9dede0c`.
Repair head: `2d10e773c`.
Read both initial reviews. A has no Fixes. B repaired the local portions of F1 and F2 in separate commits. No plan/design files were edited, and no operator action is open.

### F1 local repair

- Test commit `c1045a179`: adds the recorded WebFetch tool_use/tool_result and full worker log from the initial real run, exposes the existing proof parser/evaluator for testing, and guards CLI execution with `import.meta.main`. The fixture records source/date/capture command in the test. No old test file changed.
- Fail-before: `bun test --isolate ./.claude/hooks/tests/docs-identity-proof.test.ts` returned exit 1, 0 pass / 1 fail. The existing `c3c4-tailwind-resolution` check returned `true` for the real fetch-only transcript, while the test expected `false`.
- Fix commit `988ea7649`: contract and proof objective now require WebSearch followed by consulting acceptable results with WebFetch. The evaluator records a separate `c3-websearch-attempt` outcome and requires that attempt even when the final result is unavailable. Nonblocking search failures still allow an honest unavailable outcome, but skipping search cannot pass.
- Pass-after: the same command returned exit 0, 1 pass / 0 fail. This is a function test of the proof result using captured real input, not a test of instruction wording.
- Before contract: “normal web search with WebSearch or WebFetch”. After: “runs WebSearch for the publisher's versioned docs, release notes, changelog, or API reference, then uses WebFetch to consult acceptable results”.

### F2 local repair

Docs commit `2d10e773c` repairs the analytics preload flow.

Before: search unavailable immediately `CONTINUE`d. Accepted web results had no `fetched_docs.push` and fell through to `connectors/context7 in fetch mode` with `{picked LIBRARY_ID}`.

After: search unavailable supplies an empty candidate set with its cause logged, leading to web search. An unestablished revision or no acceptable candidate runs WebSearch and consults acceptable results with WebFetch. Accepted web content is appended directly with subject, source identity, final URL, requested/served labels, fetch time, identity/topic reason and proof marking. The web branch finishes the entry with `CONTINUE` whether accepted or unavailable. Only an accepted Context7 candidate reaches Context7 fetch. Excerpts remain in context and Step 4 writes only metadata.

Manual trace against the real GA4 candidate set recorded in F2: reject the wrapper/protocol/tutorial/Dataform candidates, enter the web branch, append an accepted publisher Admin reference row, and finish the entry without any Context7 fetch. Empty-result/search-unavailable also enters that branch. No acceptable web content records final unavailable with cause. An established revision and accepted Context7 candidate still reach the original fetch branch. No prose-format test was added.

### Verification and criterion coverage

- All configured `checks` were executed with `AKROGON_BASE=ba896a2fe4cbb4f0ad3350ff1eecd994881f5882`: `parity`, `contracts`, `test`, `test_changed`; all exited 0. Each parity run reports 17 pass / 0 fail, contracts reports ok. Log: `/tmp/akrogon-1000/docs-source-identity-37c89ae2f890/tmp.1qmFwKxmGT`. Existing test-audit-backlink-portfolio declaration warnings remain.
- `bun run hooks:typecheck`: exit 0. Log: `/tmp/akrogon-1000/docs-source-identity-37c89ae2f890/tmp.fiBA9GFThg`.
- `bun run hooks:selftest`: 2227 pass, 0 fail, 149 files, exit 0 (115.30s). Log: `/tmp/akrogon-1000/docs-source-identity-37c89ae2f890/tmp.jaIO0evIku`. Includes the new recorded-input regression.
- `git diff --check 5f3a9d928...HEAD`: exit 0. No temporary helpers or scripts were created in the repository. Recorded test fixtures are intentional persistent test inputs.
- Criteria 1, 2, 7, 8, 9: the prior real run records installed Astro resolution, picked/fetched ID, nonempty content, honest mismatch marking, anonymous calls and trusted skill dispatch. Contract/proof changes trigger a fresh live run, handed to A below. Installed-first resolution remains unchanged in both lookup sites.
- Criterion 3: fail-before/pass-after proof-evaluator regression verified. Successful required WebSearch plus final URL/served label still needs fresh live evidence.
- Criterion 4: connector unavailable tests remain covered by selftest. The repaired analytics no-match/web-accepted and no-match/web-unavailable flows were manually traced above. The actual analytics skill path still needs live evidence.
- Criterion 5: canonical fields and excerpt restrictions inspected in connector, analytics output, all affected Astro/deployment/batch callers and shared principles. Only accepted consulted content enters the repaired analytics evidence branch.
- Criterion 6: the connector contains no first-result, nearest-lower, sign-in heuristic, primary-URL branch or authentication remnants. Static search returned zero matches.
- No `merge_checks` were run. No existing test file changed in these repair commits, so no Test-Change trailer is required.

## Handed to A

- F1: rerun `bun .claude/workflow/scripts/run-docs-identity-proof.ts` from the committed repaired head and record actual WebSearch plus WebFetch and outcomes for criteria 1-4 and 7-9. Reason: check-issue explicitly assigns required live runs to A. The old report cannot establish criterion 3 or the repaired contract.
- F2: verify the real `arch-create-analytics-config` GA4 docs preload's no-acceptable-Context7/accepted-web path, showing the accepted publisher row reaches fetched_docs/output without an invalid Context7 fetch, and record it in the implementation report. Reason: required live run. The docs repair and manual before/after trace are complete.

No reusable Nit is held by B, and no operator-only action remains.

Repair phase result: `akrogon phase docs-source-identity check.fix --slot B` returned `moved check.fix` (exit 0). Local repair worktree is clean. Required live proofs remain handed to A.

## 2026-10-07 check.review after check.fix

Prior reviewed head: `5f3a9d928595ed391155875714a8eb0ba9dede0c`.
B repair head: `2d10e773c0732158e27338f925e4de1d68e29a1c`.
Rechecked head: `42b489a99a6ccdebd734ae1945dc9efd5960e467`.
Scope: repair diff only, including B's recorded repairs and A's new analytics live-proof driver. Read the updated implementation report and both new live reports, handoffs, copied child transcripts and worker logs. No plan/design changes or AREA.md changes occurred. No new Test-Change trailer appears in `5f3a9d928..42b489a99`, and no existing test file was changed by these repairs.

### Earlier findings

- **F1 resolved.** `.temp/docs-identity-proof/2d10e77-20261007T173620Z/report.md` and its actual child tool_use/tool_result records show WebSearch `tailwindcss v3 docs plugins registering plugins` (`toolu_01T9tfHgiG2f3WHu76Pf1Fjq`) followed by WebFetch `https://v3.tailwindcss.com/docs/plugins` (`toolu_019GKo3CwwH45rhuN61bGfrt`), both non-error. Installed Astro remains 5.13.0, fetched `/withastro/astro/astro_6.3.1`, served label `astro_6.3.1`, proof no. The worker log retains accepted rows and rejected-candidate diagnostics without excerpts. The recorded-input regression establishes fail-before/pass-after for the proof evaluator. The new real run establishes the required successful search outcome, anonymous Context7 search/fetch, versioned-library labels and trusted skill dispatch.
- **F2 resolved.** `.temp/analytics-docs-proof/42b489a-20261007T180024Z/report.md` and actual child records show anonymous searches for both declared entries, all GA4 candidates rejected, WebSearch of the Admin v1beta reference (`toolu_01CkbGqMLKp1H9mMRk3cpKqM`), and successful WebFetch of the publisher's v1beta properties.dataStreams page (`toolu_01SvhDyUdi5L7VSrwMJigWX4`). The worker log's FETCHED_DOCS block contains the accepted Google web row, requested/served v1beta, proof yes, source identity, final URL, fetch-time field and identity/topic reason. Rejected ids remain only in diagnostics, with no fetch errors. The GTM entry independently reaches the analogous v2 web row. The repaired branch preserves accepted web evidence and finishes the entry before Context7 fetch. This proof intentionally stops after fetch-docs, so no implementation guide was generated or claimed to have been inspected.

The analytics transcript includes a rejected Bash write containing lookup descriptions inside its heredoc. Those strings are not executed Context7 requests. The hook required Write, and the child then used Write for inputs-derived.json and the worker log. The denial is recorded verbatim in the report and does not gate the lookup result. No rejected Context7 library was fetched.

### New repair diff and verification

- Reviewed the full new `run-analytics-docs-proof.ts`: consumer trust, real skill dispatch at skipPermissions false, declared tier check, seeded route inputs, anonymous lookup, transcript/result pairing, accepted evidence/diagnostics parsing and GA4 proof checks. Its objective and fetched-docs output match the changed caller page. No new blocking defect was established by this repair.
- Replayed the actual analytics transcript and worker log through its exported parser/evaluator: all 8 lookup/log checks passed (dispatch metadata is independently established by the live report). A deliberate break removing actual WebSearch calls makes `c3-websearch-ran` fail. No handcrafted candidate set or prose-wording test was used.
- `AKROGON_BASE=ba896a2fe4cbb4f0ad3350ff1eecd994881f5882 bun run hooks:parity && bun run contracts:verify && bun run hooks:typecheck`: exit 0. Parity 17 pass / 0 fail, contracts ok, typecheck clean. Existing unrelated contract warnings remain. Log: `/tmp/akrogon-1000/docs-source-identity-37c89ae2f890/tmp.jaKFUmBBYy`.
- `AKROGON_BASE=ba896a2fe4cbb4f0ad3350ff1eecd994881f5882 bun run hooks:selftest`: 2227 pass, 0 fail, 149 files, exit 0 (121.06s). Log: `/tmp/akrogon-1000/docs-source-identity-37c89ae2f890/tmp.c7GuMGpOHQ`. Rerun justified by the new proof-driver code.
- `git diff --check 5f3a9d928...HEAD`: exit 0. Worktree clean. No live-session rerun was needed because the fresh recorded runs establish the repaired outcomes.
- Both Handed to A items are discharged. No operator action or reusable Nit is held by B. No code was edited or committed during re-check.

Re-check verdict: `ready`. F1 and F2 are resolved, with no new blocking finding.

Re-check phase result: `akrogon phase docs-source-identity merge --slot B --verdict ready` returned `moved merge` (exit 0).
