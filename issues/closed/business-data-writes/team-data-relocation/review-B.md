# Review B: team-data-relocation

Verdict: nits

Base: `e9b0104bd61490c3cbe5abf4145e93412c3bdc58`
Reviewed head: `92b92733402a87e2264c7ab171d8349deda3a9db`

Initial blind review. Debate is off, so no positions/rebuttal artifacts were expected. Reviewed the plan, design, implementation report, full five-file diff, affected agent docs, reference index and area entry points, and the live resolver, generator, output-window and write-validator contracts. No blocking findings.

## Verification

- AC1/AC2: Both live YAML fields use the workspace deliverable pattern, retain `producer_skill: null`, and omit `shared_business_mode`. The resolver interpolates the workspace and deduplicates canonical/output candidates. The new acme test asserts the resolved handoff path and status. Generator code preserves manual-only entries.
- AC3/AC4: New tests exercise the actual validator with active workspace acme, an open directory window and agent identity, then verify main-session and undeclared-subagent denial. This matches the existing caller-matrix tests and the live validator contract.
- AC5/AC7: Review-time `rg -n -F 'business/team/team-data.json' .claude` with fixture and secret-file exclusions produced no hits. The Astro reader consumes the handoff path without an old-path literal.
- AC6/AC8: CSV, source and photo examples remain in the business team directory. The base-to-head diff for hook validation, infrastructure and pretool source directories is empty. Worktree status is clean.
- Existing evidence applies to the exact reviewed head: implementation report records 2000 passing selftests, zero failures, passing parity and contracts verification. Checks were not repeated because there is no later code change, missing execution evidence or current correctness concern requiring a rerun.
- Documented behavior changes are confined to the new artifact location and declared Skill-subagent invocation. Opened the parser, schema, Astro integration page, orchestrator contract, handoff output contract and validation page. No AREA.md changed, and no new index pointer was introduced.

## Nit

N1: The old-reference scan only reads `.md`, `.yaml`, `.yml`, `.ts` and `.json`, although AC5/D7 describe all references under `.claude/` outside fixtures. Existing `.mjs`, `.html` and `.txt` files are outside its coverage. A reference added in one of those formats would escape this test. Deferred as a coverage gap because the broader live scan found no current old-path reference or broken consumer. An actual non-fixture old-path reference in an excluded format, traced to a reader or invocation, would promote this to a Fix.

Request merge with verdict `nits`.

## Merge verification

Rebased without conflicts onto origin/main `27827b928e2781cbdd8afd4a8c354464123a72a9`. Prior reviewed head: `92b92733402a87e2264c7ab171d8349deda3a9db`. Rebased head: `ce510619ff4267ba5f398b04a8288aeec22f6210`. Refreshed AKROGON_BASE: `27827b928e2781cbdd8afd4a8c354464123a72a9`.

Range-diff reports all three patch commits unchanged (`=`): 107668e9f → 2240f8d10, 02c7cb00c → 4bac25c80, 92b927334 → ce510619f. No conflict resolution or new implementation diff.

N1 was recorded as a reusable reference-scan coverage lesson in the registered checkout’s learnings/history/2026-10-01-reference-scan-extension-coverage.md and appended to learnings/LESSONS.md, left uncommitted for the operator.

All configured checks passed at the rebased head: parity (17/0), contracts, test (parity + contracts), test_changed (with refreshed AKROGON_BASE), and selftest (2000 pass, 0 fail, 11616 assertions, 128 files, 88.56s). merge_checks and advisory lists are empty. Contracts emitted the same pre-existing test-audit-backlink-portfolio outputs_written warnings reported before merge; no verification failure. Worktree remains clean.

Push succeeded: origin main advanced fast-forward from 27827b928 to ce510619f. Completion-owner briefs for all four business-data-writes leaves were gathered before the completion command.
