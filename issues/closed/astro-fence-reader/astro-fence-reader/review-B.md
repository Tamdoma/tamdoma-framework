# Review B: astro-fence-reader

Date: 2026-11-18. Phase: check.review (initial, independent).

Base: `def6a2465a33cdb69451fb8209fbc2a269073b07`.
Reviewed head: `4f9cde78f1605646bb854942b758ef60019e55f5`.
Verdict: **ready**. No Fixes, Nits or operator actions.

## Scope and contracts

Read the brief, design, complete plan, implementation report, reference index, skills area entry and affected gate documentation. Reviewed the whole base-to-head diff and traced all callers of the architecture splitter: structure-checks, css-checks, generate-status-pages, href-gate and composition-checks. The similarly named hook YAML splitter is unrelated and unchanged.

The implementation follows D1-D6 without widening scope. Both readers use the shared splitter. EOF closes and empty blocks are accepted. No-fence and unclosed-fence inputs retain the whole source as body. Non-Astro prerender parsing is unchanged. The excluded template-literal fence case remains excluded. No dependency, runner filter, disabled test or existing assertion changed.

No documented behavior changed: `subroutines/phases/post-build-gate.md:118,146-150` already requires href checks, server-route reporting and real rendered composition order. `subroutines/phases/fidelity-gate.md:88` remains consistent. No AREA.md or lesson file appears in the diff.

## Criterion evidence

All cited logs were read through `akrogon log`. Paths below are relative to this leaf's `implementation/` directory.

| Criterion | Evidence and judgment |
| --- | --- |
| C1 | `check-c1-fence-string-1794988868825-1115222.log` shows the pre-fix Babel unterminated-string crash. `check-final-c1-fence-string-1794989157767-1223178.log` shows missing `/gone`, its grouped finding and both unproven dynamic links. Parsing completes and the link loop runs. The current full href suite passes too. |
| C2 | `check-c3-frontmatter-unit-1794988866974-1114551.log` shows the EOF split failing before the fix. `check-final-c2-fence-eof-1794989157766-1223180.log` shows the server route reported unproven. The current full suites retain both assertions. |
| C3 | The pre-fix unit log also shows empty-block failure. Current scan-helper suite: 23 pass, 0 fail, including empty block and no fence. The return shape and every caller's use remain compatible. |
| C4 | Current unit case confirms the unclosed fence returns the original source as body without throwing. |
| C5 | `check-c5-decoy-order-1794988872689-1117081.log` shows Check 16 falsely passing before the fix. The current composition suite passes all 11 cases, including the declared-but-unrendered Decoy case. The CLI reaches the actual parity implementation, with no mocked unit. |

Read `check-deliberate-break-c3-1794989167825-1227105.log`: rejecting EOF and empty-block handling makes those two contract cases fail. B reran all three planned suites after restoration to establish current green evidence.

## Verification

Implementation's configured `akrogon verify` ran on `207814ba15237736ee7dd722b9642fe01c231d0d`, with green cheap-check output in `check-cheap-1794989196171-1228541.log` and exit 0 in `issues/timings.jsonl`. `git diff 207814ba15 HEAD` is empty. The later commit contains trailers only. No failed configured check or known-red disposition applies.

B's current-head rerun used the configured setup under the install lock, followed by the exact planned commands `bun run test:sb-scan-helpers`, `bun run test:sb-composition-page-map` and `bun run test:href-gate`. Reason: confirm green results after the deliberate break was reverted. Result: 23 scan-helper tests pass, 11 composition tests pass, and all href self-tests pass.

`check review-b-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/astro-fence-reader/astro-fence-reader/implementation/check-review-b-proofs-1794989351607-1286883.log`

All planned proof commands are represented in the retained runs. Tests, helpers and fixtures are current. No proof-command correction was made. B ran no merge checks and made no code changes or commits. Worktree remains clean at the reviewed head.

## Test-Change trailers

Listed from `def6a2465a33cdb69451fb8209fbc2a269073b07..HEAD` and judged against the diff and cited criteria:

- T1, `07f6b09148`: `Test-Change: .claude/skills/dev-build-astro/test/composition-page-map.test.ts — new '#654: a decoy component tag inside frontmatter is not counted in render order' case appended for brief criterion 5, shown red on the pre-fix extractor`. Valid: adds the C5 regression case without changing existing expectations.
- T2, `07f6b09148`: `Test-Change: .claude/skills/dev-build-astro/scripts/verify-href-gate.js — two SELF_TEST_CASES rows (fence-string, fence-eof) added to the embedded self-test list for brief criteria 1 and 2, fence-string shown red on the pre-fix reader`. Valid: adds C1/C2 cases and retains every prior case.
- T3, `4f9cde78f1`: `Test-Change: .claude/skills/dev-build-astro/scripts/verify-href-gate.js fence-string and fence-eof self-test rows plus their fixtures added for #654 in 07f6b09148; the product frontmatterPrerendered fix landed in 05354d6d6c, no existing expectation changed`. Accurate: this commit has no tree change and the cited product commit changes the reader only.

The `src/test-files.ts` path rule matches the changed existing composition test. Its required source is recorded. All fixture paths and the splitter test are new. The href script additionally carries explicit trailers for its embedded self-tests. No test expectation was corrected or deleted.

## Grants and findings

No covered operations, paid calls or live mutations were launched. The plan records no grants and requires none. Retained check logs and timing rows describe local proof/setup/check processes. There is no paid count to reconcile or abandoned B run. No reusable Nit requires a lesson entry.

Ready for aggregation and merge.

Phase result: `akrogon phase astro-fence-reader merge --slot B --verdict ready` returned `recorded` (exit 0). B's verdict is recorded, awaiting the other initial review. No phase movement is claimed.
