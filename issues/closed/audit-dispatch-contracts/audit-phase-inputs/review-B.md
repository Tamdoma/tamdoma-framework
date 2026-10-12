# Review B: audit-phase-inputs

Date: 2026-10-12
Phase: check.review
Base: `23cd3d8c949af473e4149891b251131ce530754b`
Reviewed head: `2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9`
Verdict: ready

## Scope and findings

Reviewed the entire base-to-head diff against brief.md, plan.md and design.md, the implementation report, the live route maps and handoff validator, and the contracts checker. Debate is disabled, so no positions-B.md or rebuttal-B.md is expected. No peer review was read.

No Fixes, Nits or operator actions.

All nine declarations are removed. Each inputs block remains present, preventing the resolver from substituting the skill manifest. Other input declarations and output paths are preserved. Only the four backlink Required Inputs table rows are removed from bodies. Envelope reads remain valid: the dispatch rule passes invocation.handoff to validateHandoffSchema, while validateManifestInput reads inputs[input.key].

The collector checks required, optional and variants[].required, excludes the template tree consistently with the existing collector, and records file, key, section and reason. Both verifyContracts return paths include the findings. toExitCode blocks and the CLI prints them. Existing outputs_written warnings remain warnings. contracts:verify is already run by checks through contracts, test, test_changed and cheap, so this check is not restricted to merge.

Documentation checked: .claude/workflow/orchestrator/handoff-schema.md, the three affected SKILL.md route maps and catalogs, and the changed phase bodies. Envelope ownership and flat inputs remain consistent. The backlink catalog's handoff parameter describes the envelope passed to inline execution, not a nested inputs.handoff declaration. No other documented behavior changed. No AREA.md files changed, and no lesson lines were removed.

## Verification evidence

- Criterion 1: implementation/check-selftest-1791794669459-700076.log records all five admission cases passing. The cases use real resolveRouteEntries and validateHandoffSchema, select the live setup/crawl/default routes, include the committed IA fixture, and omit nested inputs.handoff. plan.md records the same cases failing on the base with Missing required input: handoff.
- Criterion 2: the same selftest log records required and optional handoff declarations refused and a clean subroutine accepted. The tests invoke the real verifyContracts and toExitCode with deliberately invalid declarations. The implementation report records the checker failing on the nine live declarations before their removal. The final test log records contracts: ok on the live tree after removal.
- Current full selftest evidence: implementation/check-selftest-1791794669459-700076.log ends with 3680 pass, 0 fail, 23916 assertions across 252 files. This final run follows the last test correction in 2e5b2aaf3. No planned tests or runner configuration were disabled, filtered or skipped.
- implementation/check-test-1791794674643-763701.log records passing parity and contracts through the configured test check. implementation/check-cheap-1791794680751-763702.log records the cheap check, including contracts and typechecks. The report records exit 0 for both. Earlier standalone parity and contracts logs and the test_changed logs are also present. No missing current proof or specific correctness concern requires rerunning these checks.
- Live review: git diff --check passes, rg for key: handoff declarations across .claude returns no matches, the worktree is clean, and HEAD still equals the reviewed head.

## Test-Change trailers

One trailer in base..HEAD, commit 2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9:

> Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts source: audit-phase-inputs design 1a removes the nine phase subroutines' handoff input declarations; KNOWN_OBJECT_INPUT_DEFECTS no longer observes the nine :handoff entries (stale list fails its own rule) and LEAF_DECLARED_INPUTS rows for whole-skill-planning/validation must not require 'handoff'

Accepted. The path matches src/test-files.ts in the installed akrogon repository. Design 1a explicitly removes these declarations. The removed known-defect entries would otherwise fail the stale-entry assertion, and the two updated declared-input expectations contradict the new manifests. The assertions and remaining known defects stay intact. All other changed test paths are new files.

## Merge verification: 2026-10-12

Attempt: `b3a10e16-69d2-4512-9a6d-35c6a97838f3`
Batch base: `23cd3d8c949af473e4149891b251131ce530754b`
Tested top: `2e5b2aaf3a374db74f89e0a20e6792f50fbbf2b9`
No carried members. Applied top matches HEAD. No fetch, rebase or code commits performed.

Configured merge_covers includes every checks command. Ran the remaining merge_checks command exactly:

```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```

Result: exit 0. Log: `implementation/check-verify-1791795204843-771020.log`. Fast verification stage exit 0, core integration suites completed successfully. No retries or base comparisons needed. Removed the untracked Python __pycache__ directory generated by verification. HEAD remains the tested top. The first merged --check call refused this generated directory before cleanup, without changing the phase.

Completion context: audit-dispatch-contracts/ISSUE.md lists this leaf and backlink-run-identity, which remains open. This batch therefore finishes no issue or epic owner, so no completion broadcast is expected.
