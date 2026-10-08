# Slot B review

Date: 2026-10-07
Phase: check.review (initial, blind)
Base: 09f8b8047c826a5cc98d1d02b925427b3afcc062
Reviewed head: 5159ac9a9af38a2ea2b7b164dbcbf11c94e841b7
Verdict: fix

## Fixes

### F1: Criterion 3 has no Sonnet child proof

Source/criterion: brief done-criterion 3 explicitly requires a child model that writes effort (Sonnet 5.5). Plan D7 specifies meta-batch-slot-6, sonnet/high, with a test batch worker. This is an outcome requirement, not a required test filename.

Trace: run-lookup-tools-proof.ts:41 pins only the parent launch. Lines 42-47 select dev-assemble-batch and meta-batch-slot-1, whose actual frontmatter pins opus/medium. The preserved arch-child-transcript.jsonl has 20 assistant messages at claude-opus-5-5 and 20 effort: medium records. batch-child-transcript.jsonl has 11 assistant messages at claude-opus-5-5 and 11 effort: medium records. Neither child is Sonnet. The arch skill's unchanged frontmatter also pins opus/medium. The report's parent argv therefore does not establish the required child model.

Consequence today: the proof labels criterion 3 complete without exercising either required Sonnet child context. The implementation report's reinterpretation of “child” as the parent session does not satisfy the brief or plan.

Repair: retain the production worker pins. Add or use the planned proof worker matching the sonnet slot and arrange the arch proof to exercise the required Sonnet child without bypassing pin enforcement. Run the required live proof and preserve child model/effort evidence. This required live run belongs to A under check.repair handoff rules.

### F2: Missing subject facts do not return a question to the owner

Source/criterion: brief done-criterion 4 explicitly requires “A missing fact returns the question to its owner.” Design worker identity permits unavailable metadata. Plan Interface permits missing facts via unavailable entries and requires unresolved boundary questions to return to the owner.

Trace: prep's new compute-batch-assignments.md:145 carries unavailable metadata into the manifest; batch-lane.ts passes it into both creation and repair handoffs; context-build.ts:268 prints version even when neither version nor api_revision exists. dev-assemble-batch/SKILL.md:59 instructs lookup with a resolved version but provides no missing-fact/owner-return behavior. The new handoff-schema.md row documents rendering only. Searches of these runtime surfaces found no instruction to return unresolved subject facts to the owner.

Representative criterion scenario: an installed Astro subject with links and unavailable: [version], omitting version/api_revision, goes through the real inject-context CLI. Exit 0, rendered output:

```yaml
- name: astro
  resolution: installed
  version: undefined
  links: [https://docs.astro.build]
  unavailable: [version]
```

Consequence today: this explicitly supported missing-fact state acquires a bogus version label in the worker context and no owner-return instruction. The worker is instructed to use a resolved version that it does not have. No new test exercises unavailable version/API revision or owner-return behavior. Existing cases always supply one of those values and use unavailable only for unrelated metadata.

Repair: preserve absence honestly in the rendered section and instruct the worker to return an unresolved boundary question to its owner through its existing log/reply outcome. Keep missing docs nonblocking as the design requires. Verify the permitted missing-version/API-revision scenario at the injector boundary.

## Verification

- Read brief, plan, design, implementation/report.md, ponytail.md, reference-index.md and the affected area entry points. Debate is off, so positions-B.md/rebuttal-B.md are absent as expected. Did not read the peer review or learning files.
- Inspected the complete 32-file diff and current runtime surfaces. No AREA.md changed, so the changed-area path-listing rule is not applicable.
- Opened the browser policy document and affected worker/parallel/handoff/prep guidance. Browser guidance correctly permits WebFetch while preserving DOM/browser, personal-MCP, UA-spoof and engine restrictions. The subject missing-fact contract is the documented behavior gap in F2.
- Ran `bun test ./.claude/hooks/tests/default-browser-policy.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts`: exit 0, 113 pass, 0 fail, 573 assertions, 5.13 seconds. Browser scan: 0 violations across 2220 files. No implementation edits.
- Ran real inject-context CLI against a temporary handoff carrying unavailable: [version]. Exit 0 and output above. Temporary handoff directory removed.
- Examined preserved live proof tool results: real WebSearch and WebFetch returned content in both contexts under skipPermissions:false. Parent argv has --allowedTools Skill and no permission-skip flag. Consumer revision matches reviewed head. The worker log has Turns: 3, lookup metadata, and Coverage: complete. This supports the lookup and turn outcomes, but not the child-model outcome in F1. No new live run needed to confirm this mismatch.
- All listed skill declarations, all ten slots, generator and template include both lookup tools. Creation and repair transport share batchHandoffJson and the fit probes include subject_identity. Renderer is covered at the injector boundary for complete identities.
- Reported parity, contracts, selftest and typecheck evidence is present at this head. Did not repeat those checks without a specific concern, and did not run merge checks.
- checksums.json updates the four touched hook/test hashes. Its deleted validate-handoff-schema entry was a duplicate, with the same entry retained at line 254.

## Test-Change trailers

Applied `/home/ivan/Work/infra/akrogon/src/test-files.ts` path rule to base..HEAD.

- fde05c44a: `Test-Change: .claude/hooks/tests/default-browser-policy.test.ts brief-1 unban: prescription fixture becomes allowed-case, drops expected-path entry` — justified by brief criterion 1. Other scanner bans remain covered.
- fde05c44a: `Test-Change: .claude/hooks/tests/fixtures/browser-policy/scan-snapshot.json brief-1 unban: re-record without the two webfetch-prescription violations` — justified by criterion 1.
- fde05c44a: `Test-Change: .claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/docs/webfetch-guidance.md brief-1 unban: delete stale WebFetch prohibition line` — justified by criterion 1.
- b5f98357f: `Test-Change: .claude/hooks/tests/inject-context.test.ts <added subject_identity render case; no existing expectation changed>` — addition for criterion 4, no prior regression expectation removed.
- 83c0fa269: `Test-Change: .claude/hooks/tests/batch-scripts.test.ts <added subject_identity emit case; no existing expectation changed>` — additions for criterion 4, no prior expectation removed.

No unsupported changes/deletions of existing test expectations found. The missing-fact outcome remains untested as described in F2.

## Nits

None.

## Operator actions

None. Both findings are within the authorized implementation/proof scope.

## check.repair — 2026-10-07, slot B

Prior reviewed head: 5159ac9a9af38a2ea2b7b164dbcbf11c94e841b7
Repair head: 0f2973c02 (full SHA recorded by phase command)

### F2 repaired

- Test commit: b50c426ea, `test: reproduce unavailable subject version rendering`. Its Test-Change trailer cites brief criterion 4 and adds a regression without changing existing expectations.
- Fix commit: 0f2973c02, `fix: preserve unavailable subject facts and return unresolved questions`.
- Added a real injector-boundary test for installed Astro with unavailable version and planned GA4 with unavailable API revision. The test parses the rendered identity YAML and compares facts with the handoff. This checks the data, not wording or ordering.
- Before fix: `bun test ./.claude/hooks/tests/inject-context.test.ts --test-name-pattern 'batch subject identity preserves unavailable'` exited 1. Result: 0 pass, 1 fail, 38 filtered. Both rendered objects had an extra `version: "undefined"` field.
- After fix: same command exited 0. Result: 1 pass, 0 fail, 38 filtered, 2 assertions.
- context-build.ts now emits an API revision when available, otherwise an available version, otherwise neither field. `unavailable` metadata remains intact.
- Before guidance: the lookup paragraph required a resolved version, without a missing-fact return path. After guidance: the worker uses handoff facts, keeps unavailable facts honest, returns unresolved subject/fact/question obligations to the owning parent through its log/reply `Coverage: residue`, and continues independent work. Missing documentation alone does not block the batch.
- Surgically refreshed only the changed injector test checksum. Verified the stored checksum matches the saved file. No plan/design edits, unrelated changes, or temporary helper files.

### Handed to A

- F1: required live runs and their proof-driver/fixture changes belong to A under check.repair rules. Both preserved child transcripts are opus/medium, so neither proves the required Sonnet child. Keep production pins and enforcement intact. Use the planned sonnet-compatible proof worker through the matching batch slot and provide an arch context with the required child pin. Preserve actual child model/effort and WebSearch/WebFetch results for both contexts at the repair head. B did not rerun the known nonconforming driver or claim criterion 3 passed.

### Verification at repair head

- Focused scanner/injector/create/repair/fit suite: `bun test ./.claude/hooks/tests/default-browser-policy.test.ts ./.claude/hooks/tests/inject-context.test.ts ./.claude/hooks/tests/batch-scripts.test.ts ./.claude/hooks/tests/batch-size-fit.test.ts`: exit 0, 114 pass, 0 fail, 575 assertions, 5.22 seconds.
- Criterion 1: scanner suite green, 0 violations across 2220 files, preserved browser/MCP/UA/engine cases still tested.
- Criterion 2: checked all 14 named skills/slots, every tools/allowed-tools declaration includes WebSearch and WebFetch. Generator emits `allowed-tools: [Read, Write, Bash, WebSearch, WebFetch]`.
- Criterion 3: unresolved F1, handed to A for the required live proof.
- Criterion 4: creation/repair transport tests and injector complete/unavailable identity tests pass. Owner-return guidance verified by reading the saved worker instructions above.
- Criterion 5: worker guidance still records 2 plus lookup rounds with no fixed cap. Prior preserved worker log has `Turns: 3` and lookup metadata; F2 adds missing-fact handling without changing turn shape. The fresh live log is part of A's F1 proof.
- `bun run hooks:typecheck`: exit 0.
- `git diff --check 5159ac9a9..HEAD`: exit 0. Worktree clean after both commits.
- No operator actions. No reusable Nits held by B. Merge checks not run.

### Configured checks completed

- `contracts`: exit 0. Saved log: `implementation/repair-B-0f2973c02/contracts.log`.
- `parity`: exit 0. Saved log: `implementation/repair-B-0f2973c02/parity.log`.
- `selftest`: exit 0. Saved log: `implementation/repair-B-0f2973c02/selftest.log`.
- `test`: exit 0. Saved log: `implementation/repair-B-0f2973c02/test.log`.
- `test_changed`: exit 0. Saved log: `implementation/repair-B-0f2973c02/test_changed.log`.

Commands: parity = `bun run hooks:parity`; contracts = `bun run contracts:verify`; test = `bun run hooks:parity && bun run contracts:verify`; test_changed = `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`; selftest = `bun run hooks:selftest`. AKROGON_BASE was the full reviewed base SHA. Parity: 17 pass, 0 fail on each invocation. Contracts: ok with pre-existing backlink-portfolio warnings. Selftest: 2209 pass, 0 fail, 17912 assertions, 146 files, 116.82 seconds.

Disposition: F2 repaired, F1 handed to A. Request check.fix.

## check.review re-check — 2026-10-07, slot B

Prior reviewed head: 5159ac9a9af38a2ea2b7b164dbcbf11c94e841b7
B repair head: 0f2973c02db624e9f0ff3ad52d3790977308578e
Reviewed head: b1cc8fe49c14852e3cd05ed3bed8293a2c53f7d0
A repair range: 0f2973c02..b1cc8fe49 (three commits, seven files).
Verdict: ready

### Earlier findings

- F1 resolved. Inspected `implementation/proof-b1cc8fe/report.md` and independently counted every assistant entry in its preserved child transcripts. Arch: 19 messages, all claude-sonnet-5-5/high. Batch: 11 messages, all claude-sonnet-5-5/high. Matched WebSearch and WebFetch tool-use IDs to successful, nonempty results in both transcripts. Arch results contain 2466 and 1059 characters, batch results contain 2764 and 783 characters. Both WebFetch calls target the GA4 Admin API dataStreams documentation page. Parent argv includes --allowedTools Skill, without a permission-skip flag. The live report's consumer revision is b1cc8fe49, matching reviewed head (the report addendum's earlier 283c167 reference is superseded by this run's receipt).
- F2 remains resolved. The injector unavailable-version/API-revision regression passes. dev-assemble-batch still instructs owner return via Coverage residue and continuation of independent work. The repaired test batch worker now carries the same missing-fact behavior.

### Repair inspection and evidence

- arch-create-analytics-config's pin now makes the actual direct-dispatch child Sonnet/high. Its nonempty paired_check pin record and oracle entry cite the child outcome in brief criterion 3. Unlike the former parent-only pin, this exercises the required skill context. dev-assemble-batch's production pin remains unchanged.
- The batch proof uses the existing sonnet/high test-meta-tag-batch worker through meta-batch-slot-6. Lookup declarations and work/log guidance support this context. The extra blueprint phase is written only into the rebuilt proof consumer, leaving production blueprints untouched. Slot/worker pin enforcement remains intact.
- The proof driver now uses the existing checkChildTier helper, which verifies child transcript identity, requires assistant requests and explicit effort, and rejects model/effort mismatches. Its result participates in both half verdicts. Both live child-tier results pass.
- Worker log records Turns: 3, two successful lookup metadata records, one written unit, and Coverage: complete. This proves the new test worker's read/lookup/write path. The earlier dev-assemble-batch turn proof remains applicable because A's repair does not change that worker.
- No AREA.md changed. Read affected skill guidance, pin record and proof-driver contract. No new documented-behavior defect or dead pointer found.
- Ran `bun test ./.claude/hooks/tests/skill-effort-pins.test.ts ./.claude/hooks/tests/contracts-verify.test.ts ./.claude/hooks/tests/inject-context.test.ts`: exit 0, 105 pass, 0 fail, 356 assertions. Includes live pin design table, regenerated slot equivalence, paired-check records, slot mismatch enforcement, and complete/unavailable subject injection.
- `git diff --check 0f2973c02..HEAD`: exit 0. Worktree clean. A reports parity 17/0, contracts ok, typecheck exit 0, full selftest 2209/0 at this repair head. Existing evidence is sufficient, so no second live session or full-suite rerun was needed.

### Test-Change trailers in the repair

- b1cc8fe49: `Test-Change: .claude/hooks/tests/skill-effort-pins.test.ts brief criterion 3 requires the arch dispatch child at claude-sonnet-5-5/high; the design table's opus/medium expectation contradicted that outcome, so the table moves the skill to SONNET_HIGH and recounts`.
- Accepted: the cited brief outcome requires the changed arch child pin. The prior table expectation and aggregate effort counts contradict the required outcome once that pin is corrected. Other pin assertions remain intact. No other A repair commit changes an existing file matched by the test-file path rule.

No new Fixes, reusable Nits or operator actions. Both earlier Fixes are closed. Requested destination: merge.

## merge — 2026-10-07, solo attempt 295532cc-e141-4e41-b40a-effc01a386b6

Prior reviewed head: b1cc8fe49c14852e3cd05ed3bed8293a2c53f7d0
Old base: 09f8b8047c826a5cc98d1d02b925427b3afcc062
Rebase target / refreshed AKROGON_BASE: 3e9545c2c2aece124e3846e211c80678564a7557
Resolved head: ba896a2fe4cbb4f0ad3350ff1eecd994881f5882

Conflicts resolved keeping both true sides: browser-default.md retains main consumer ownership/migration policy and this leaf’s WebFetch choice; skill-effort-pins.test.ts retains main’s dev-extract-batch sonnet pin and this leaf’s analytics sonnet pin. The aggregate-count test failed (20 high/60 medium expected versus 21 high/59 medium actual), then passed after reconciling the count. Scoped merge commit cites the live merged pins in its Test-Change trailer. Refreshed only changed hook/test hashes affected by the rebase.

Full `git range-diff 09f8b8047..b1cc8fe49 3e9545c2c..ba896a2fe4cbb4f0ad3350ff1eecd994881f5882` is saved in `merge-range-diff.txt`. Checks follow at the resolved head.

### Merge checks completed at ba896a2fe4cbb4f0ad3350ff1eecd994881f5882

- contracts: exit 0, log `merge-evidence-295532cc/contracts.log`.
- parity: exit 0, log `merge-evidence-295532cc/parity.log`.
- selftest: exit 0, log `merge-evidence-295532cc/selftest.log`.
- test: exit 0, log `merge-evidence-295532cc/test.log`.
- test_changed: exit 0, log `merge-evidence-295532cc/test_changed.log`.
- verify: exit 0, log `merge-evidence-295532cc/verify.log`.

Every configured checks command and merge_checks.verify ran with AKROGON_BASE=3e9545c2c2aece124e3846e211c80678564a7557. Parity: 17 pass, 0 fail. Contracts: ok (pre-existing backlink-portfolio warnings). Selftest: 2225 pass, 0 fail, 18004 assertions, 148 files. `bun run framework:verify`: exit 0, core duration 1801.39 seconds. The FAQ opacity failure in its logs is an intentional negative fixture: variant-parity explicitly reports `fixture fail-end-state` passed with the expected scenario:faq/open failure. It is not a failed check.

Read analytics-setup/ISSUE.md and the owner’s leaf briefs (lookup-tools-webfetch, docs-source-identity, privacy-context-record) before completion. Both review findings remain resolved. No operator actions or advisory failures.

Initial merge --check refused because framework verification generated an untracked scripts/__pycache__ under test-audit-backlink-portfolio. Removed only that generated cache (worktree was clean before checks). No code or integration changed, so green checks remain applicable.

`akrogon phase lookup-tools-webfetch merged --slot B --check --attempt 295532cc-e141-4e41-b40a-effc01a386b6`: ok.
`akrogon phase lookup-tools-webfetch merged --slot B --attempt 295532cc-e141-4e41-b40a-effc01a386b6`: exit 0, `moved merged`. The command pushed the tested head and moved this leaf. No issue complete or epic complete line was printed, so no completion broadcast was due.
