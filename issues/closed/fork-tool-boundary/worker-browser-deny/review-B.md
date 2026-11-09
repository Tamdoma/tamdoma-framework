# Review B: worker-browser-deny

Date: 2026-11-08
Phase: check.review
Base: 5468ef7e2a28e215946b45bf2300dd1c35ae4d02
Reviewed head: bfcf2bbdde8489366d5d89617893def8edd168b8
Verdict: ready

## Findings

No Fixes, Nits, or operator actions. Reviewed the complete nine-file diff against brief.md, design.md, plan.md, implementation/report.md, the hooks area/index, and the live browser-policy documentation. No AREA.md or lesson changes occur in the diff.

- F1. Criteria 1–2: the configured command invokes the reviewed handler. Required input parsing and the PreToolUse event check precede the caller branch. A non-empty agent_id emits the documented deny JSON with the rule, tool, caller, and replacement. No agent_id silently exits 0. Parse/required-field/event errors exit 1, and registration sets onFailure to block. The real-handler subprocess tests cover these outcomes without mocking the handler.
- F2. Criterion 3: one added entry uses the exact anchored server namespace matcher. Existing matchers are unchanged. Registration tests read the actual settings and cover current fixture tools, a future operation, non-Chrome names, duplicate/absent entries, and onFailure. Source inspection confirms the command path and timeout match D3.
- F3. Criterion 4: browser-default.md narrows its carve-out to the main session and adds the subagent deny to runtime enforcement. Orchestrator Browser Access states both runtime subagent enforcement and instruction-only main-session Tier 4. The README names the existing new handler. The final policy scan reports zero violations across 3581 files.
- F4. Verification: all planned proof commands ran after the latest changes to the tests, handler, shared helper, settings, and docs. No planned test or runner was skipped, filtered, or disabled by this diff. The completed leaf verify receipt matches this exact head, with setup 0 and cheap exit 0. Existing current green evidence was reused, so no test rerun was needed.

The current [Claude Code hook reference](https://code.claude.com/docs/en/hooks) agrees with the agent_id attribution, deny output, and onFailure contract. The chart's enforcement-point.md p1/p1b/p1c records supply the adopted harness-side proof on Claude Code 2.1.319. The implementation preserves that matcher and protocol contract. Main-session pass-through is the adopted design, not a review defect.

## Verification evidence

These kept logs were read with akrogon log:

```text
check final-handler-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-tool-boundary/worker-browser-deny/implementation/check-final-handler-tests-1794178180084-342201.log
check final-registration-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-tool-boundary/worker-browser-deny/implementation/check-final-registration-tests-1794178182148-343968.log
check final-policy-scan: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-tool-boundary/worker-browser-deny/implementation/check-final-policy-scan-1794178186089-344115.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-tool-boundary/worker-browser-deny/implementation/check-cheap-1794178206045-348767.log
check review-b-receipt-confirm: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/fork-tool-boundary/worker-browser-deny/implementation/check-review-b-receipt-confirm-1794178308920-448883.log
```

The proof suites report 6/6, 2/2, and 14/14 passing. Verify run c5e376f4-2634-487c-ac33-d55791a85dd4 in issues/verify-runs.jsonl records the reviewed SHA and completed configured cheap command. git diff --check is clean and the worktree has no code changes.

Read the planned deliberate-break logs: red-c2-fail-open-2 makes the agent deny and malformed-input cases red, red-c1-deny-unconditional-2 makes main-session pass red, and red-c3-zero-entries/narrow-matcher/wide-matcher/dup-entries/no-onfailure make the corresponding registration properties red. Their final green counterparts exercise the current files. No proof-command correction was recorded or needed.

Two review inspection commands reported guessed source paths that did not exist. The actual installed akrogon src/test-files.ts and package.json runner definitions were subsequently read. These were read-only inspection errors, not test/check failures.

## Test-Change trailers

Target range: 5468ef7e2a28e215946b45bf2300dd1c35ae4d02..HEAD.

53d39399d7fe7b37ac4695e181c684fd8637e29c contains the only trailer:

```text
Test-Change: .claude/hooks/tests/browser-hook-registration.test.ts worker-browser-deny brief criterion 3: replace the retired no-hook expectation with the single mcp__claude-in-chrome__ matcher property; no existing expectation kept
```

Accepted: brief criterion 3 and the binding design explicitly replace this no-hook expectation. The installed src/test-files.ts rule matches this changed existing test. The other test file is new, so it needs no changed-existing-test trailer. Tests check decisions, exit status, registration, and fixed protocol references rather than prose wording.

## Grants audit

No covered operations launched during this review. Implementation logs and leaf timing rows record local subprocess proofs and verification, consistent with the report's zero new paid/live launches. The inherited grants and p1/p1b/p1c usage belong to completed charting proofs and were not reused here. No new live fixtures or retained resources were created.
