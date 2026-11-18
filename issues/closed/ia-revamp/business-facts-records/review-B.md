# Review B: business-facts-records

Date: 2026-11-15. Phase: check.review. Verdict: **fix**.

- Base: `a6069248b019a5f95627b83e8aa8f7b494926c7a`.
- Reviewed head: `d7ddcff88efda4010812eb5210c7c104b870d5a6`.
- Reviewed the whole base-to-head diff, including planning tests and fixtures, against brief.md, design.md, plan.md and implementation/report.md. Initial review was blind. No peer review was read or requested.
- Code worktree stayed clean. This pass changes no product code, tests or locked decisions.

## Fixes

### F1: The unconfirmed build hides the facts needed by the confirmation step

Location: `.claude/skills/admin-add-business-records/scripts/build-gbp-profiles.ts:225-229`, consumed by `.claude/workspaces/website/blueprints/local-business-website.md:683-685` and the retrofit instructions in `.claude/workflow/orchestrator/halt.md:128`.

Realistic source: the committed Buffalo recordings and offices input, without the hand-written confirmation. Buffalo and Sanborn share their real phone, so the normal first build reaches the confirmation stop. Sanborn's real secondary category is `Service establishment`.

Trace: the blueprint tells the main session to run the build without confirmation, show its summary, warn about nonsense categories, then ask the operator to confirm the proposed facts. The CLI exits at line 228 before printing any office summary at line 229. Its only output names place ids and identity reasons. It shows no listing title, categories, office type or proposed read_place, including for the unambiguous Niagara Falls office. The category appears only after the confirmation has already been supplied.

Consequence today: following the new procedure on the required Buffalo fixture cannot perform its prescribed pre-confirmation category review. The step that explicitly asks for the warning has no category to judge, and the next steps confirm and save without repeating that warning step. This hits brief criterion 4 and design C1's warning at confirmation before the first save, as well as plan D11 steps 4-5.

Evidence: ran the exact first-build CLI with the committed offices input and both committed location lists. `check review-b-unconfirmed: 1 implementation/check-review-b-unconfirmed-1794772832001-2705457.log`. Read back with `akrogon log`. Stdout is empty. Stderr contains exactly the two `CONFIRMATION_REQUIRED` lines and no category summary. Exit 1 is the intended identity refusal, not an unrelated failing check.

Required repair: expose the proposed office facts to the main session before operator confirmation while preserving the refusal to emit savable YAML until identity and location checks pass. Leave the nonsense judgment with the main session and keep the category unchanged when accepted. The existing C4 assertion checks only the confirmed build, so it misses this defect.

### F2: The new market retrofit route sends valid facts through a Markdown writer

Location: `.claude/workflow/orchestrator/halt.md:129` and `.claude/skills/admin-add-business-records/SKILL.md:74-93`.

Realistic source: the new documented `MISSING_BUSINESS_DATA: facts/market.yaml` recovery when an operator supplies an unresolved model's value, for example `business_model: B2B`, with its source. The live handoff contract at halt.md:112-117 explicitly permits `{path, facts: [{fact, source}], content?}` and reserves `content` for verbatim text supplied by the operator. The new market recovery asks for values and does not require rendered content.

Trace: this valid facts-only handoff reaches SKILL.md Step 2, which explicitly requires a Markdown heading, a `## Facts` section and sourced bullet items when content is absent. The new record-shape list does not replace that instruction. Step 3 then parses the already-written `.yaml` file as a market mapping and refuses it. Step 1 and the existing create-only write gate prevent a second dispatch from replacing that file.

Consequence today: the newly advertised market recovery can turn valid operator data into an invalid saved record and require an operator edit or deletion before the lane can proceed. This breaks plan D12 and the leaf's new market record-lane contract. The local GBP route supplies build stdout explicitly, so the existing C7 test does not catch this route.

Evidence: `check review-b-market-rendering: 1 implementation/check-review-b-market-rendering-1794772891377-2715630.log`, read back with `akrogon log`. The diagnostic renders the exact Step 2 layout for the documented facts-only operator input and runs the real `loadYaml`/`parseMarketFacts` reader. It refuses with `YAML_INVALID: facts/market.yaml`. This diagnostic is not a recorded model run. The source is the reachable operator recovery and its explicit rendering instruction, not the diagnostic alone.

Required repair: make the market recovery and the lane's facts-record rendering agree on valid YAML before the create-only write. Preserve sourced facts and the create-only rule. Do not change the validator to accept Markdown.

## Verification evidence

Read the implementation's kept output with `akrogon log`:

| Planned command | Current-head evidence | Result |
| --- | --- | --- |
| `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` | `check proof-ia-spine: 0 implementation/check-proof-ia-spine-1794772631621-2641365.log` | 10 pass |
| `bun test --isolate ./.claude/hooks/tests/business-facts-check.test.ts` | `check proof-business-facts-check: 0 implementation/check-proof-business-facts-check-1794772632254-2641700.log` | 29 pass |
| `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts` | `check proof-business-record-lane: 0 implementation/check-proof-business-record-lane-1794772633415-2642162.log` | 11 pass |
| `bun test --isolate ./integrations/tests/dataforseo.test.ts` | `check proof-dataforseo: 0 implementation/check-proof-dataforseo-1794772633714-2642750.log` | 50 pass |
| Configured cheap check through `akrogon verify` | `check cheap: 0 implementation/check-cheap-1794772662019-2643582.log` | Green, corroborated by its `check_end` timing row |

The report uses the commands planned for each criterion, with no proof-command correction. No test file, test helper or fixture changed after the planning commit `ace728b738f8a58d66dec9f7fecc1d66a5331d75`, and the final proofs postdate all three implementation commits. No planned test or runner was skipped, filtered or disabled. The planning missing-behavior red runs are recorded beside each criterion. The two defects above are gaps in what those green proofs exercise, not stale proof.

Before the review diagnostic using installed dependencies, ran the configured setup under its install lock: `check review-b-setup: 0 implementation/check-review-b-setup-1794772815304-2700763.log`, read back with `akrogon log`. No full-suite rerun was needed for this unchanged head. No unrelated red check or known-red disposition arose.

## Test-Change trailers

Target is the recorded base on origin/main. Exactly one trailer exists in `a6069248b019a5f95627b83e8aa8f7b494926c7a..HEAD`, in `ace728b738f8a58d66dec9f7fecc1d66a5331d75`:

> Test-Change: .claude/hooks/tests/business-record-lane.test.ts added case "past info-gathering, a missing gbp-profiles.yaml halts and the lane creates it through the same check" for business-facts-records criterion 7; no existing expectation changed

Accepted: criterion 7 is the cited source, and the diff adds that case without modifying any old assertion or fixture. Applied the installed akrogon `src/test-files.ts` path rule. All other matching paths are newly added files and require no old-file trailer.

## Docs and path audit

Opened the changed behavior's live docs: admin-add-business-records, Missing Business Records in halt.md, all three info-gathering blueprint sections and the DataForSEO README. Followed reference-index.md and AREA.md pointers. F1 and F2 are the documentation/implementation disagreements found.

For the changed `.claude/skills/AREA.md`, one repository-root listing resolves its concrete paths, contextual relative script names and fixture patterns: `check review-b-area-resolved: 0 implementation/check-review-b-area-resolved-1794772891537-2715774.log`, read back with `akrogon log`. All concrete paths exist. The two fixture patterns have 8 and 10 matches. Client-output placeholders are patterns, not promised checkout files. The two new IA reference-index targets also exist.

The earlier `review-b-area-paths` command received no stdin and printed no listing. The subsequent `review-b-area-listing` diagnostic misresolved contextual script names against the admin skill. Both are superseded by the resolved listing above and establish no missing-path finding.

No lesson lines changed in the reviewed diff. No reusable Nit is held.

## Grant audit

This review launched no live or paid operation. It only replayed committed inputs and ran local diagnostics, so there is no review grant consumption or fixture cleanup obligation.

Compared the prior count lines, the four capture `check-*.log` files and their matching `issues/timings.jsonl` start/end rows. They account for the initial three business-info requests, one failed Buffalo retry, one successful Buffalo read and one free Ads-list GET. The recorded paid total is 5 requests and $0.027, with the free GET separately identified. The plan warns about the strict six-request reading before the free GET. The implementation adds no provider call. No unexplained paid activity, abandoned capture without a completed check line, retained resource or blocked next launch was found.

## Operator actions

None.

## Disposition

Verdict: **fix**, requesting `check.repair` for F1 and F2. `akrogon phase business-facts-records check.repair --slot B --verdict fix` exited 0 and returned `moved check.repair`.

## check.repair — 2026-11-15

Repair start: `d7ddcff88efda4010812eb5210c7c104b870d5a6`. Repaired head: `303b970015b9f1edc86451865bd38c5eba428f74`. Read both initial reviews and repaired A-F1, B-F1 and B-F2. No branch refresh or rebase occurred.

### B-F1 repaired: office facts before confirmation

- Reproduction commit: `6d459cdae349ac596851c70fb6b59446f9ca7654`.
- Product repair commit: `252b2c74de4d49c6de29ab98322a930e87165550`.
- The added CLI case uses the real Buffalo recordings and saved expected record. It checks that each office's proposed categories, place id, office type and read_place appear while exit 1 and empty stdout still prevent an unconfirmed save. No old assertion or fixture changed.
- Before the fix: `check repair-b-f1-red: 1 implementation/check-repair-b-f1-red-1794773107834-2879296.log` (10 pass, the new case fails because no category summary exists).
- After the fix: `check repair-b-f1-green: 0 implementation/check-repair-b-f1-green-1794773130068-2905508.log` (11 pass).
- Both runs use `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` and were read back with `akrogon log`. The original ten planned cases remain unchanged and pass alongside the reproduction.
- Moved the shared summary output before the identity exit, after the existing location/schema check. Unresolved identity now says it requires confirmation, rather than claiming the identifiers match. The same CLI serves the blueprint and retrofit callers. Stdout remains gated by confirmation.
- The test commit's final trailer cites review-B F1 and the real shared-phone source: `Test-Change: .claude/hooks/tests/ia-spine.test.ts review-B F1: add a reproduction using the real Buffalo business-info recordings whose shared phone stops the first build before category review`.

### B-F2 repaired: facts-only handoffs render YAML

Commit: `a7132a2dcf59e7fcba3420885d4a021c82637b23`.

Before, the lane instructed every item without content to render “the standard record layout” with Markdown headings and sourced bullets. The market recovery only said “the operator gives the values.”

After, Step 2 explicitly renders the three named YAML records in their declared shapes when content is absent, keeping sources in YAML comments. Other records retain the existing Markdown procedure. halt.md now gathers market values and sources as `records[].facts` and names the YAML rendering. The checker and allowed values are unchanged.

Inspected both final instructions together and confirmed they agree with the existing three parsers. This is a model-executed procedure repair, reviewed as text under the plan's L2 limitation, not a claimed model run. No prose-matching test was added. The planned facts-check and record-lane proofs pass on the repaired head as recorded below.

### A-F1 repaired: recovery after a saved record is refused

Commit: `303b970015b9f1edc86451865bd38c5eba428f74`.

Before, halt.md only said `BUSINESS_FACTS_INVALID` “names the file, office or key, and field to fix.” After, it says the refused file remains saved, directs the operator to correct it or remove it for corrected lane creation, and requires the same check to print `ok` before prep resumes. This follows design C1's operator-owned edits after the first save and keeps the lane create-only. Inspected the final recovery against Step 1's refusal and Step 3's check command.

Added only two dated Implementation notes to plan.md, naming B-F2's required YAML record format and A-F1's operator recovery step with their design sources. No other plan text or design decision changed.

### Final-head proofs

Configured setup ran under its install lock: `check repair-b-setup: 0 implementation/check-repair-b-setup-1794773067808-2841824.log`.

| Criteria | Planned command | Evidence on `303b970015b9f1edc86451865bd38c5eba428f74` |
| --- | --- | --- |
| C1, C3, C4, C8, C9 | `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` | `check repair-proof-ia-spine: 0 implementation/check-repair-proof-ia-spine-1794773210524-2935856.log` (11 pass) |
| C2, C5, C6 | `bun test --isolate ./.claude/hooks/tests/business-facts-check.test.ts` | `check repair-proof-business-facts: 0 implementation/check-repair-proof-business-facts-1794773210405-2935855.log` (29 pass) |
| C7 | `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts` | `check repair-proof-record-lane: 0 implementation/check-repair-proof-record-lane-1794773211179-2935858.log` (11 pass) |

Read all four logs back with `akrogon log`. The planned proofs were written by A and still pass without changing their expectations. The added B-F1 reproduction is the only test B wrote in this repair. The supporting DataForSEO command/test inputs did not change, so its earlier 50-pass evidence stands. Recordings remain unchanged and are replayed through the real build/check commands. No proof command was replaced, skipped or filtered.

All Fixes are repaired. Nothing is handed to A and no operator action remains. No reusable Nit is held by B. This pass used no live or paid operation, created no live fixture and adds $0 to the prior grant count. Full verification and the actual phase result follow below.

`akrogon verify` completed with exit 0 on `303b970015b9f1edc86451865bd38c5eba428f74`: `verify leaf 303b970015b9f1edc86451865bd38c5eba428f74: green`. Its configured-check evidence is `check cheap: 0 implementation/check-cheap-1794773253512-2939819.log`, read back with `akrogon log` and corroborated by the completed timing row. No merge_checks command ran. The worktree is clean and the repair diff passes `git diff --check`. The temporary verification terminal exited and was removed.

Repair disposition: ready for merge. All three initial Fixes are resolved, with no handoff or operator action.

`akrogon phase business-facts-records merge --slot B` exited 0 and returned `moved merge`.

## merge — 2026-11-15

Attempt: `c2267faa-ba13-47a2-9c24-872a40505f50` (solo).

- Old base: `a6069248b019a5f95627b83e8aa8f7b494926c7a`.
- Prior reviewed/repaired head: `303b970015b9f1edc86451865bd38c5eba428f74`.
- Fetched rebase target: `9c12e042cd7493573f3732d12daa9b715d48342d` (`origin/main`).
- Resolved head: `8939bc99800a5b121807dd8ad3bf1de520bb266d`.

The worktree was clean. Fetched origin and rebased this leaf onto origin/main. The sole conflict was the DataForSEO README command list. Retained main's keyword-ideas and search-volume entries and their input constraints, together with this leaf's SERP/Ads locations documentation and Ads example. No product code, assertion or fixture needed conflict resolution.

Rebase evidence: `check merge-solo-rebase: 1 implementation/check-merge-solo-rebase-1794773751349-3062676.log` records the expected README conflict. After resolution, `check merge-rebase-continue: 0 implementation/check-merge-rebase-continue-1794773769350-3063678.log` completes all eight commits.

Before merge verification, ran `git range-diff a6069248b019a5f95627b83e8aa8f7b494926c7a..303b970015b9f1edc86451865bd38c5eba428f74 9c12e042cd7493573f3732d12daa9b715d48342d..8939bc99800a5b121807dd8ad3bf1de520bb266d`. `check merge-range-diff: 0 implementation/check-merge-range-diff-1794773782847-3064324.log` shows seven equivalent commits and only the README context changed in U2. Inspected that resolution against both command implementations. The repair commits and regression test are unchanged by the rebase.

The installed retired-lesson helper returned `none`: `check merge-remove-retired: 0 implementation/check-merge-remove-retired-1794773782634-3064254.log`. No retirement commit was needed. Configured setup ran under its install lock: `check merge-setup: 0 implementation/check-merge-setup-1794773769514-3063900.log`. Read these logs and the rebase logs back with `akrogon log`. The rebased diff passes `git diff --check` and the worktree is clean.

Gathered the completion owner's `issues/open/ia-revamp/ISSUE.md` and all five leaf briefs: business-facts-records, dataforseo-keyword-commands, keyword-research-skill, competition-read-skill and ia-skill-revamp. Any completion broadcast will follow the lifecycle command's actual `issue complete` or `epic complete` output.

Merge verification runs `akrogon verify --attempt c2267faa-ba13-47a2-9c24-872a40505f50` on the resolved head. Baseline flip inventory: `check merge-flaky-before: 0 implementation/check-merge-flaky-before-1794773814663-3065475.log`, read back with `akrogon log`. The inventory's newest entry predates this leaf (2026-11-14). No live provider call or paid model launch was added by the merge work.

### First merge verify: unrelated red, unchanged-head retry required

`akrogon verify --attempt c2267faa-ba13-47a2-9c24-872a40505f50` returned red on target `9c12e042cd7493573f3732d12daa9b715d48342d`, head `8939bc99800a5b121807dd8ad3bf1de520bb266d`. Evidence: `verify verify: 1 implementation/check-verify-1794774493660-3065720.log`, read back with `akrogon log`. The command ended with its own test summaries and exit 1 after 677.454 seconds, not a kill, timeout or crash.

The configured merge-check entry is `akrogon verify --attempt <id>`; it invokes the repository's `bun run framework:verify`. Two real test titles failed:

- `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`: `LESSONS.md must no longer name the fixed-list history file`, expected false, received true, at `.claude/hooks/tests/skills-typecheck-switch.test.ts:63`.
- `c3: WebSockets are blocked and listed without contacting their server`: expected `requests: 0`, received `requests: 2`, at `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts:294`.

The leaf diff changes neither those tests, their implementations, the lesson records, package.json nor bun.lock, and has no plausible causal path to either failure. The WebSocket test is already in the pre-run flaky inventory. All new business-facts cases pass in the full run, including B-F1 at 42.39ms. Taking the required unchanged-head retry through the same attempt before any known-red judgment or phase move.

Prepared the lifecycle intake lookup using seed-issue. Read the failing retirement test and its referenced history; the history ends with Applied. Root akrogon.yaml routes to `Tamdoma/tamdoma-framework`. Both `gh issue list` lookups (own reports since 2026-11-13, all states, limit 30; `skills-typecheck lesson`, all states, limit 15) returned HTTP 401, including one warned retry each. Evidence: `check merge-seed-recent: 1 implementation/check-merge-seed-recent-1794774772961-3575882.log`, `check merge-seed-keyword: 1 implementation/check-merge-seed-keyword-1794774772979-3575883.log`, `check merge-seed-recent-retry: 1 implementation/check-merge-seed-recent-retry-1794774789405-3581268.log`, and `check merge-seed-keyword-retry: 1 implementation/check-merge-seed-keyword-retry-1794774789403-3581269.log`.

The connected GitHub tool succeeded with the equivalent two lookups for account `ivanjuras` and a direct read of #640. Inspected the candidate bodies: open https://github.com/Tamdoma/tamdoma-framework/issues/640 covers the same resurrected fixed-list lesson and exact retirement assertion. #621 concerns the original fixed-list typechecking defect, rather than this recurrence. No duplicate, comment or issue-state change was posted. The known-red judgment remains pending until the full retry and comparison finish.

### Unchanged-head retry: one persistent base-candidate failure

The same `akrogon verify --attempt c2267faa-ba13-47a2-9c24-872a40505f50` command completed red on the unchanged head/tree `8939bc99800a5b121807dd8ad3bf1de520bb266d`. Evidence: `verify verify: 1 implementation/check-verify-1794775230881-3376543.log`, read back with `akrogon log`. It ended by its own runner summaries after 686.408 seconds. Its only failed test is the same real retirement title at `.claude/hooks/tests/skills-typecheck-switch.test.ts:63`, with the same expected false / received true assertion. The WebSocket case now passes, so that initial failure is an observed intermittent result rather than a persistent head failure. No code changed or tests were narrowed between the runs.

Taking `akrogon verify --attempt c2267faa-ba13-47a2-9c24-872a40505f50 --known-red` to compare the same configured command against base `9c12e042cd7493573f3732d12daa9b715d48342d`. The completed red retry is the head evidence for that judgment.

### Known-red comparison accepted and merge gate passed

The known-red invocation exited 0: `verify known-red 8939bc99800a5b121807dd8ad3bf1de520bb266d: pass`. It reused the completed red head retry and ran the same configured command on base `9c12e042cd7493573f3732d12daa9b715d48342d`, comparison run `9c8d9558-5fdc-488d-9cc2-cbb62a33d4b9`. Base evidence: `verify verify: 1 implementation/check-verify-1794775930206-3685615.log`, read back with `akrogon log`. The base finished by its runner's own summary after 668.674 seconds, with setup 0.

B agrees with the known-red judgment. The complete head retry failure list contains one real test title, and that exact title fails on the compared base with the same expected false / received true retirement assertion. Both runner summaries are complete, neither command was killed, timed out or crashed, and the leaf diff has no plausible cause. No head retry failure is absent from the base. No configured command was blocked. The leaf's business-facts proofs pass independently, including the new confirmation reproduction. This accepts an existing base failure rather than claiming an entirely green full suite.

Lifecycle filing through seed-issue reuses the open covering report found through the successful connected-GitHub lookups. The CLI lookup errors above were resolved by that read path and are not an operator blocker.

Last operation: found https://github.com/Tamdoma/tamdoma-framework/issues/640
Next: none existing report found

`akrogon phase business-facts-records merged --slot B --check --attempt c2267faa-ba13-47a2-9c24-872a40505f50` exited 0 with `ok`, accepting the known-red receipt, trailers and tested top. No trailer repair was needed. HEAD remains `8939bc99800a5b121807dd8ad3bf1de520bb266d` and the worktree is clean.

### Merge cost and flip audit

Read the completed retry's sorted timings. Slowest actual scripts: factory-update 447.56s, audit-satellite-network 371.06s, satellite-network 326.67s, cf-workers-deploy 299.09s, emdash-kit 205.03s and version-migration 152.83s. The slowest aggregate group is rest-b at 664.35s. Evidence: `implementation/check-verify-1794775230881-3376543.log`. Full command times were 677.454s for the first head run, 686.408s for its retry and 668.674s for the base. The extra B-F1 case took 42.39ms in the first full run. These three runs do not isolate a leaf-caused cost increase from normal runtime variation.

After-run inventory: `check merge-flaky-after: 0 implementation/check-merge-flaky-after-1794775967227-3987607.log`, read back with `akrogon log`. It matches the before-run inventory, with no new entries. The observed WebSocket fail-to-pass change is recorded above even though the inventory did not add an entry. No live fixture or paid operation was created. All temporary verification terminals exited and were removed.

### Observed merge result

`akrogon phase business-facts-records merged --slot B --attempt c2267faa-ba13-47a2-9c24-872a40505f50` exited 0 and printed `moved merged` and `deployed 9c12e042cd74..8939bc99800a`. The command owns the push and the phase transition. It emitted no `issue complete` or `epic complete` line, so this leaf merge requires no completion broadcast. No branch or worktree cleanup was run by this seat.

Last operation: pushed the accepted tested head `8939bc99800a5b121807dd8ad3bf1de520bb266d`; observed phase merged.
Next: none merged
