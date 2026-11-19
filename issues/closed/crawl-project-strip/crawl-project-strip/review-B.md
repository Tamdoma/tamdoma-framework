# Review B: crawl-project-strip

Date: 2026-11-18. Phase: check.review. Verdict: **ready**.

Base: `0b8ae046ae8be815e8fdb85345c837b95f0be1b0`.
Reviewed head: `286d6d7fdc94b5f9d450f21bf6c91c15f0ae2600`.

## Findings

No Fixes, Nits, unresolved questions or operator actions. Reviewed independently without reading the peer's review. Worktree clean and head unchanged at completion. No code edited or committed.

## Contract review

- C1: Fresh downloads stage crawl and provenance beneath a private `mkdtemp` parent. Recursive stripping removes both project suffixes before publication. The rename preserves other files and nested evidence. Manifest collection remains top-level, and `.crawl`/`.srp` remain reports.
- C2: Reuse retains its `.staging-<runId>` basename and compares provenance before touching the existing run. Matching downloads use the same stripping and publication helper. The refusal test preserves prior project bytes and checks scratch cleanup.
- C3: The enclosing `finally` covers both paths, remote failures, provenance parsing, publication and manifest generation. Existing raw is renamed to a private backup before publication and restored if the staged move fails. An actual cross-device backup rename fails before moving prior raw. Download failures never publish staged bytes. The injected EXDEV test covers the post-backup failure and restoration.
- C4: CSVs and all other non-project entries survive. Existing fresh/reuse cases and manifest assertions pass. The Screaming Frog command, `--save-crawl`, and remote PowerShell script are unchanged.
- C5: Read `integrations/docs/README.md` and the full `integrations/seo-spider/README.md`, following `docs/reference-index.md`. The changed results section accurately describes project-file exclusion from local `seo/`, moving earlier untracked files outside the repo, and operator choice for unpushed history. No AREA.md or index pointer changed.

## Verification evidence

Reused current evidence rather than rerunning unchanged checks. Read the following kept logs through `akrogon log`; exit statuses also match `issues/timings.jsonl`.

```text
check u2-landed-tests: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-u2-landed-tests-1795036873997-143821.log
check c1-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-c1-final-1795036885047-146219.log
check c2-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-c2-final-1795036886754-146456.log
check c3-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-c3-final-1795036888879-147298.log
check c4-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-c4-final-1795036889043-147370.log
check c5-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-c5-final-1795036891707-147574.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-cheap-1795036917470-147941.log
```

The landed command is the planned isolated Bun runner over both SEO Spider test files: 52 pass, 0 fail. C1 runs one fresh-strip case. C2's broader filter runs all ten reuse cases, including strip and mismatch. C3 runs all four planned failure/cleanup cases. C4 runs both unchanged no-project cases. C5 uses the planned section command; the section was also reviewed directly. These filters preserve every planned case and do not disable a runner or test. No proof-command correction was needed. The final proof runs follow the last changes to product code, tests and helpers.

Verification run `44bb7001-6ce7-41a4-beb8-47a2372c1da5` in `issues/verify-runs.jsonl` records setup 0 and cheap 0 on the exact reviewed SHA and tree `7b25758c2b6c54cab60d175b5e0e49a78550dddd`. Read its record and the cheap log's completion summaries. No blocked or known-red check is claimed as passing.

Read the planning red logs `check-c1-head-red-1795036324708-3960961.log`, `check-c2-head-red-1795036332700-3961940.log`, `check-c3-reuse-download-fail-1795036189303-3939263.log`, `check-c3-fresh-download-fail-1795036191886-3941157.log`, and `check-c3-move-fail-1795036193808-3942437.log` under `implementation/`. They show the project manifest row, published project files, abandoned reuse staging, fresh failure residue, and unwired failure hook respectively. Also read `check-success-cleanup-violation-1795036316765-3958536.log`, where a deliberately introduced scratch marker makes the cleanup assertion fail. The final current tests pass after those temporary edits were reverted.

No grants or paid/live operations are needed. The artifacts and timing entries describe synthetic fake-runtime checks only. This review launched no covered operation. No lesson was retired or reusable Nit retained.

## Test-Change trailers

One trailer in base..HEAD, on `841a46fa34da4e8c538e9ca952d88987f335780b`:

```text
Test-Change: integrations/tests/seo-spider.test.ts adds RemoteCrawlEntry/writeRemoteCrawlEntries, a fakeRunDownload entries param, scratchResidue and findProjectFiles helpers, six new pull cases and extends the provenance-mismatch case; no existing expectation changed
```

Accepted against brief criteria 1–4 and the design's owned-test and mismatch-assertion requirements, tracing the original problem to Tamdoma/tamdoma-framework#698. The path matches `src/test-files.ts` in the installed command's source repository. The diff adds assertions and helpers without changing or removing an old expectation. Runtime hooks replace the external SSH/SCP boundary and inject a filesystem failure; the pull and publication implementation itself runs. No other existing test file changed.

## Merge attempt, 2026-11-18

Attempt: `f730ed66-b7f0-4193-9f40-9a68a51c4640`. Command-applied rebase target: `1f1bd84c6ed4d605cc2a6739c75af7f0b271c4c8`. Prior reviewed base/head: `0b8ae046ae8be815e8fdb85345c837b95f0be1b0` / `286d6d7fdc94b5f9d450f21bf6c91c15f0ae2600`. Rejected tested head: `31cd44aa1a97c0426593317dd3180ae5a4d2111d`, tree `e51d1bbe34ca0be3d56d5961274ba462f0ff5baa`. Worktree clean. Independently computed `git range-diff` over those ranges: all three commits equal, with no changed patch or conflict resolution.

### F1: merge verification rejects the required production scratch root

The command's completed verification run `036056d7-075e-479f-bff2-0e9fa3172558` ran `akrogon verify --attempt f730ed66-b7f0-4193-9f40-9a68a51c4640`; its configured failing command was exactly `bun run framework:verify` (no arguments). Setup exited 0, verification exited 1. Receipt: `issues/verify-runs.jsonl`, matching the run record under `/home/ivan/.akrogon/verify-passes/036056d7-075e-479f-bff2-0e9fa3172558/record.yaml`.

Read the kept failing output with `akrogon log`:

```text
check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-verify-1795041010924-1933491.log
checkout-write integrations/seo-spider/shared.ts:1018 | await fsp.mkdir(scratchRoot, { recursive: true });
checkout-write integrations/seo-spider/shared.ts:1019 | const scratchParent = await fsp.mkdtemp(path.join(scratchRoot, 'pull-'));
checkout-write integrations/seo-spider/shared.ts:1101 | await fsp.rm(scratchParent, { recursive: true, force: true });
(fail) scratch-root inventory > no scratch root reachable from framework:verify:core or hooks:selftest is anchored inside the checkout
5573 pass / 8 skip / 1 fail
```

Real source and consequence: the configured full merge verification imports the SEO Spider module through the integration tests, and `.claude/hooks/tests/scratch-root-inventory.test.ts:390–426` statically scans those imports. Its `CHECKOUT_BASE` classifies every `repoRoot()` expression as checkout-anchored, so this leaf's three newly added production scratch operations fail the required check. This is causally in the leaf diff, so no unrelated-red retry or known-red claim applies.

The runtime test boundary already uses `os.tmpdir()`: `integrations/tests/seo-spider.test.ts:98–101` creates `projectRoot` there and pins `CLAUDE_PROJECT_DIR` before invoking pull. Production `repoRoot()` in `integrations/seo-spider/shared.ts:375` honors that pin. The scanner does not account for it. Moving production scratch to the OS temp root would violate the locked brief/design, which explicitly require `repoRoot()/.temp/integrations/seo-spider`.

Handed to A: correct the inventory's rejection of this isolated test execution while preserving its protection against actual checkout writes and preserving the locked production scratch location. This requires a test correction, which the merge skill excludes from B's repairs. The narrow reproducing command for A is `bun test --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts -t 'no scratch root reachable'`, through `akrogon run-check`; it is not a configured merge-check command. A must retain red-on-rejected-head and green-on-repaired-head evidence, then rerun the required checks under the lifecycle rules. No code changed, no additional verification launched, and no push attempted in this merge pass.

## Repair re-check, 2026-11-18

Verdict: **ready**. F1 resolved. No new Fixes, Nits or operator actions.

Base remains `1f1bd84c6ed4d605cc2a6739c75af7f0b271c4c8`. Prior rejected/reviewed top: `31cd44aa1a97c0426593317dd3180ae5a4d2111d`. Reviewed repair head: `667950ab9aba8625cb5a11612c2285fa644a4cce`. Scope is that one repair commit, changing only `.claude/hooks/tests/scratch-root-inventory.test.ts`; no branch refresh or main commits entered this repair. Worktree clean.

The correction treats a locally defined environment-dependent `repoRoot()` as an unresolved runtime anchor rather than a fixed checkout anchor. Imported resolvers and locally defined resolvers without an environment read retain the previous behavior. Reviewed the actual SEO Spider resolver and the integration tests' `CLAUDE_PROJECT_DIR` pin to their OS temporary project. Existing direct checkout-write, scope-resolution and fixture-isolation cases remain active. The new case exercises both the environment-dependent resolver and the unpinned checkout resolver. No production path or test runner changed, so the original criterion evidence remains applicable.

Read `.claude/hooks/AREA.md` for the affected test surface. No documented product behavior changed, no AREA.md changed, and no lesson was retired. No proof-command correction was made: the same narrow inventory test failed before the repair and passed afterward.

The implementation report records the rejected merge command and violations, its base/head, and the exact narrow reproducer and rerun with base/head and results. Read these complete kept logs through `akrogon log`, and checked their exit entries in `issues/timings.jsonl`:

```text
check merge-gate-repro: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-merge-gate-repro-1795041315981-2568578.log
check merge-gate-rerun: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-merge-gate-rerun-1795041418914-2602954.log
check gate-file: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-gate-file-1795041426641-2605288.log
check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-cheap-1795041474630-2622763.log
```

The reproducer is `bun test --isolate ./.claude/hooks/tests/scratch-root-inventory.test.ts -t 'no scratch root reachable'`: the rejected head reports the same three production scratch sites, and the repaired head passes. The complete repaired inventory file reports 8 pass, 0 fail, including the new case. Both green runs follow the committed repair. Verification receipt `a756e302-f1fd-4c42-b414-318adcf4e7a8` in `issues/verify-runs.jsonl` records setup 0 and cheap 0 on the exact reviewed head and tree `0afd0335ff8e5ffd3f783c6286ae19cbf296675e`. Read the cheap log's completion summaries. The full merge suite awaits the merge turn and is not claimed green here. No additional run was needed for this re-check.

New Test-Change trailer in the repair range:

```text
Test-Change: .claude/hooks/tests/scratch-root-inventory.test.ts adds envPinnedRoot detection (a file-declared function repoRoot whose body reads process.env) classified review for repoRoot() calls, plus a scanSource case covering pinned vs unpinned declarations; merge F1 / review-B.md is the source
```

Accepted against the recorded real merge failure F1 and the locked production scratch requirement. This corrects the false positive and adds a case without deleting an existing assertion. The earlier integration-test trailer remains unchanged and accepted. No paid/live operation or grant use occurred, and no reusable Nit is retained.

## Merge attempt c9ae8e3c, 2026-11-19

Attempt `c9ae8e3c-21f3-4cb0-8b82-bc3544610325`; applied rebase target `72531bad67356d4d8d3dd9ce361041b9d779d9c5`; tested head `1c72dc2e36899442897e4fb1ba9fd2104765189f`, tree `255c5a46f86d3fbc4f7197c105d3ed98f80a806f`. Worktree clean. Independently computed `git range-diff 1f1bd84c6ed4d605cc2a6739c75af7f0b271c4c8..667950ab9aba8625cb5a11612c2285fa644a4cce 72531bad67356d4d8d3dd9ce361041b9d779d9c5..1c72dc2e36899442897e4fb1ba9fd2104765189f`: all four patches equal.

Initial merge verification run `c9730897-9920-47e7-a28e-24ca88e87d6a` ran configured command `bun run framework:verify` (no arguments), exit 1, setup 0. Read the failure and runner summary through `akrogon log`:

```text
check verify: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-verify-1795043997579-3627081.log
(fail) design-prep attempt identities > a DONE plan-1 log raises the generation and legacy DONE site logs get cycle+revision ids pretool accepts [5068.77ms]
this test timed out after 5000ms.
design-prep.test.ts:1192: Expected: 0; Received: 1
244 pass / 1 fail / Ran 245 tests across 15 files.
```

Cause judgment: this is the homepage-design test's own 5000 ms timeout, reported by the runner's completed summary, with no plausible cause in this leaf's four changed files. The test executes homepage-design prep/admission commands in its own temporary network. No homepage-design source, test, runner or timing configuration changed in the leaf. The earlier scratch inventory failure is absent. Applying the unrelated-red rule: one unchanged-head retry with `akrogon verify --attempt c9ae8e3c-21f3-4cb0-8b82-bc3544610325`; outcome pending. No product repair, grant use or paid/live launch.

Retry outcome: **inconsistent**, cleared by the one green unchanged-head retry. Run `c13e9da1-b901-4d8d-9418-bb49a675fcba` completed with setup 0 and `bun run framework:verify` exit 0, confirmed by `issues/verify-runs.jsonl` on the same SHA/tree. Read the kept log through `akrogon log`:

```text
verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/crawl-project-strip/crawl-project-strip/implementation/check-verify-1795044769160-4012680.log
verify merge 1c72dc2e36899442897e4fb1ba9fd2104765189f: green
```

The previously timed-out homepage-design case passed in 1431.94 ms. The scratch inventory check and SEO Spider strip/reuse/failed-move cases also passed in this run. No known-red cover or filing is needed for a green retry. No source changes or commits were made. Proceeding with the final merge gate under the same attempt.
