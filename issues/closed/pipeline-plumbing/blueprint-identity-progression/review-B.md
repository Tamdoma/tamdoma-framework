# Review B: blueprint-identity-progression

Initial check.review, 2026-10-29. Verdict: **ready**.

Base: `a61f027e07314309da5a2f4254ea571cad140dcc`.
Reviewed head: `41c9d14f84bb3d933efd1f56761c9ee46ba6d76f`.

## Findings

No Fixes, Nits, unresolved questions or operator actions. Reviewed the entire three-file diff against brief criteria 1–4, design exclusions and plan D1–D8. No code was changed or committed during review.

- C1: Qualified handoffs now enter the bare-name state's phase record set through the existing identity helper. The manifest-close test exercises `decide()` with real handoff files, workspace state and blueprint resolution.
- C2: Both supersede functions use identity in their live and preserved-attempt scans. Every entry comes from the guarded `blueprintPhaseRecords` selection, so the entry operand is a string. The live, attempt-history and residue cases prove the cross-form outcomes.
- C3: Different-blueprint selection, preserved-attempt supersession and residue replacement remain refused. The deliberate-break logs show the negative assertions becoming red when the corresponding comparison is removed or weakened.
- C4: Residue preserves both-absent equality, rejects one-sided absence and non-string fields, and guards both helper operands. Selection rejects missing/non-string fields before identity resolution. The absence, malformed-value and deliberate-crash cases cover these outcomes.

No write-time normalization, new identity resolver or changes to excluded checkpoint/posttool code. Existing test expectations were not changed or deleted. The workspace fixture and helper parameterization support the planned real-resolution tests.

## Documentation and live contracts

Read `docs/reference-index.md`, both relevant AREA entries, `.claude/docs/phase-lifecycle.md`, and orchestrator `parallel.md`, `state-and-modes.md` and `residue-triage.md`. No documented behavior changed: this restores the documented manifest-close and rerun behavior for equivalent blueprint references. No AREA file changed, so no changed-AREA path listing is required. The plan's workspace-resolution and trailer lesson claims agree with their cited history and the current resolver/trailer rules.

## Test-Change trailers

Range: `a61f027e07314309da5a2f4254ea571cad140dcc..HEAD`.

`6ededdd215f0157f3556c5465da1c9a18ffc7e4d`:

```text
Test-Change: .claude/hooks/tests/phase-advance-decisions.test.ts adds the blueprint-identity cases proving criteria 1-4; no existing expectation changed
```

Accepted against brief criteria 1–4. This is the only changed test path under `src/test-files.ts`'s rule. The trailer is a single final-block line. The product commit carries no test changes.

## Verification evidence

Read every cited proof log using `akrogon log`. Reused completed evidence because the reviewed head is unchanged.

- Planned command: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts`. `check criterion-proof: 0 implementation/check-criterion-proof-1793228296240-2037348.log` reports **109 pass, 0 fail**, including all 13 new identity cases. It ran after the final product change; the test file and its helper changes are unchanged since the preceding test commit. No planned case, runner configuration or test was skipped or disabled. No proof-command correction was made.
- Fail-before evidence: `check base2: 1 implementation/check-base2-1793228153455-1993503.log` shows the manifest-close and five cross-form supersede/replacement cases failing before the product fix. The deliberate-break evidence is `check v-select-any: 1 implementation/check-v-select-any-1793228167840-1999581.log`, `check v-sup-any: 1 implementation/check-v-sup-any-1793228176351-2003726.log`, `check v-sup-absent: 1 implementation/check-v-sup-absent-1793228182883-2006947.log`, `check v-residue-drop: 1 implementation/check-v-residue-drop-1793228198261-2012029.log`, `check v-residue-defined: 1 implementation/check-v-residue-defined-1793228203861-2014421.log` and `check v-crash: 1 implementation/check-v-crash-1793228214997-2020426.log`. Their failures match the criterion conditions recorded in the plan.
- Required checks: verify receipt `7dc4d070-c923-413b-9a2f-af7efad94f9c` records setup 0 and `cheap` exit 0 on the exact reviewed head. Read `check cheap: 0 implementation/check-cheap-1793228321238-2038004.log`. The receipt covers the configured cheap suite. Contrary to the report's final limitation wording, it does not run the entire `hooks:selftest` suite; that suite is not required by this leaf's plan or configured leaf checks.
- Review inspection: `check b-diff: 0 implementation/check-b-diff-1793228377221-2097580.log`, `check b-proof-freshness: 0 implementation/check-b-proof-freshness-1793228428994-2220798.log`, `check b-contract-docs: 0 implementation/check-b-contract-docs-1793228428994-2220796.log` and `check b-receipt: 0 implementation/check-b-receipt-1793228444764-2237992.log`. These confirm the diff, test trailer and freshness, documented contracts, clean whitespace, green receipt and clean worktree.

Two exploratory reads named nonexistent documentation paths and returned exit 2 (`b-doc-grounding`, `b-code-context`). These were file-location searches, not test/check failures. Subsequent reads opened the actual indexed documentation. No configured check failed and no retry or known-red disposition was needed.

## check.repair — 2026-10-29

Read both initial reviews for head `41c9d14f84bb3d933efd1f56761c9ee46ba6d76f`. Repaired A Fix 1 in commit `be43c02cb6c14231f8cc18003b13acb280732567`.

The existing residue branch test constructs phase-record handoffs directly, bypassing the production selector's string-blueprint invariant. Added `blueprint: 'residue'` to its two handoff literals, matching the existing handoff file on disk. No assertion, production behavior, locked decision or proof command changed. This is a fixture repair, so it needs no new reproduction test or handoff to A. The commit's single-line `Test-Change` trailer cites A Fix 1 and the selector invariant.

Before/after command: `bun test --timeout=30000 --isolate ./.claude/hooks/tests/residue-disposition-branches.test.ts`.

- `check b-fixture-before: 1 implementation/check-b-fixture-before-1793228545511-2303105.log`: 12 pass, 1 fail. The existing supersession case incorrectly retained `exec-problem-2` after the evaluator proved the unit complete.
- `check b-fixture-after: 0 implementation/check-b-fixture-after-1793228559178-2309741.log`: 13 pass, 0 fail, with every original assertion preserved.
- `check b-repair-criterion: 0 implementation/check-b-repair-criterion-1793228580153-2320823.log`: the unchanged planned command `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` passed all 109 tests on the committed repair head. B did not write this planned proof.
- `akrogon verify`: green on `be43c02cb6c14231f8cc18003b13acb280732567`, receipt `7ad32a17-d47e-4791-9c57-66d7d2a849ed`, setup 0 and cheap 0. Log: `check cheap: 0 implementation/check-cheap-1793228598114-2320942.log`.

Read the cited proof and check logs back with `akrogon log`. `check b-repair-head: 0 implementation/check-b-repair-head-1793228591332-2332677.log` confirms the single-file repair, valid trailer and clean whitespace/worktree. `check b-repair-receipt: 0 implementation/check-b-repair-receipt-1793228614301-2337218.log` confirms the committed-head verification receipt.

No Fix remains, no item is handed to A, and no operator action is open. A's malformed-value and hypothetical unfiltered-caller Nits do not require changes to the locked behavior. B retains no reusable Nit. No documented behavior changed. Ready for merge.

## merge — 2026-10-29, attempt 33e73784-ef08-4d61-8474-609986303f99

The command applied the rebase onto `97157ecc4c3e17a52fdd63bed96601767fa6e06b`, producing top `a5a3065aec8f1b39d0a1aaec0598b93070d42158`. Prior reviewed base/head: `a61f027e07314309da5a2f4254ea571cad140dcc` / `be43c02cb6c14231f8cc18003b13acb280732567`. B's `git range-diff` confirms all three leaf commits are unchanged by the rebase (`check b-merge-rebase: 0 implementation/check-b-merge-rebase-1793230057094-3399547.log`). Worktree clean. No fetch, manual rebase or code repair performed.

Initial merge verify run `0fd6f646-4451-4ce1-ac9d-a0eea9937247` ran `bun run framework:verify` on that top and exited 1. Read its kept log with `akrogon log`: `implementation/check-verify-1793230029364-3202343.log`. The enclosing invocation was `akrogon verify --attempt 33e73784-ef08-4d61-8474-609986303f99`.

- F1: `test:satellite-network`, `chain-capture-font-gate.test.ts`: the fallback-unused, valid-font and corrupt-font cases failed with closed browser, CDP connection refused and browser-already-running errors instead of completing the font assertions.
- F2: `test:cf-workers-deploy`, `deploy-core.test.ts`, `capture waits for the current document load after a previous document loads during goto`: expected the `/loaded.txt` response SHA, received `undefined`.
- F3: `test:variant-parity`: fixture `fail-fallback-never-runs` expected failure only on `forced-fallback:scenario:tail/reveal`, but also failed `native:scenario:tail/reveal`.

The leaf changes only phase-record identity comparisons and their fixtures; no browser capture, font, deployment, parity or runner file changed. These failures have no plausible cause in the leaf diff. The same run's `hooks:selftest` passed all 4657 tests. Per the merge retry rule, B started one unchanged-head retry with the same `akrogon verify --attempt 33e73784-ef08-4d61-8474-609986303f99` command, run `2daeb305-6f2a-4314-8ba1-a235f6e68a67`.

The unchanged-head retry passed: `verify merge a5a3065aec8f1b39d0a1aaec0598b93070d42158: green`. Its merge receipt records setup 0 and `bun run framework:verify` exit 0. Read `implementation/check-verify-1793230307535-3399957.log` with `akrogon log`: hooks 4657/4657, deployment 575/575 and satellite-network 185/185 passed; variant-parity's self-test completed successfully, including the expected planted-failure fixtures. Disposition for the first red run: **inconsistent**, with both original and retry logs retained above. No known-red waiver or product repair was needed.

`check b-merge-green: 0 implementation/check-b-merge-green-1793230343359-3669071.log` confirms the exact green receipt, unchanged tested head and clean worktree. `akrogon phase blueprint-identity-progression merged --slot B --check --attempt 33e73784-ef08-4d61-8474-609986303f99` returned `ok`, accepting the tested top and trailers. Gathered all six pipeline-plumbing leaf briefs for the completion owner before the final merge call. No advisory failure remains.
