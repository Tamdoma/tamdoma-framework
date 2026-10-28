# Review B: schema-gate-default-base

Date: 2026-10-27. Phase: `check.review`. Verdict: **ready**.

Base: `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`.
Reviewed head: `9c7220ed822225c20ee7769cf3684cfefa7f51d0`.

Reviewed the whole two-file diff against the brief, design, plan, implementation report and live callers. No Fixes, retained Nits or operator actions. No code changes or commits made during review.

## Contract review

- F1. Selection follows D1–D2: `--base` returns before the environment is read, non-empty trimmed `AKROGON_BASE` returns before the origin probe, and malformed argv throws before either. Supplied refs reach `resolveCommit` without a catch or alternate selection. The origin probe preserves launch errors while recognizing an unavailable ref as the criterion-4 UsageError.
- F2. Evidence follows D3: `base_input` remains the compared ref and `base_source` records its source. Base SHA, HEAD and merge base remain present. The existing staged, unstaged, committed, renamed, untracked, version and environment cases remain intact.
- F3. The package script remains argument-free and no runner, filter, configuration or planned check was removed or disabled. The exported `runProducerGate` has no other repository callers, so its planned parameter change leaves no stale call site. No AREA.md or lesson file changed.

No documented behavior changed in existing Markdown: the unchanged admin-factory-update SKILL.md describes the updater, not gate base selection. The gate's CLI usage text now names all three sources. Opened `docs/reference-index.md`, `.claude/skills/AREA.md` and the owning SKILL.md before tracing the affected scripts.

## Test-Change trailers

One trailer exists in `origin/main..HEAD`, on `8ea7c255defd3593d2d7708d5a812866fcfad82e`:

> Test-Change: .claude/skills/admin-factory-update/test/schema-gate.fixtures.ts added repoWithOrigin helper and cases for brief criteria 1-4; extended schema-gate-missing-base to assert origin/HEAD is named and schema-gate-baseline-fields to assert base_source, per the binding Q1 decision and A's 2026-10-27 evidence correction

Accepted. The path matches `src/test-files.ts` through its `test` segment. The two moved existing cases retain their old assertions and add the brief's source/usage assertions. No existing expected behavior was weakened or deleted. The cited brief criteria and design correction authorize those additions.

## Verification

- V1. Current-head CLI fixture suite: `check review-b-schema-fixtures: 0 implementation/check-review-b-schema-fixtures-1793138220679-2586181.log`. All 20 cases pass after locked setup. Criterion 1 checks clean origin/HEAD selection and every baseline field. Criterion 2 checks an unbumped commit ahead of origin/HEAD. Criterion 3 checks both precedence edges and both invalid supplied refs. Criterion 4 checks absent sources and malformed arguments. This review run follows the latest test, helper and product changes. Its isolated temporary root was removed on exit.
- V2. Read back the implementation's passing fixture log `implementation/check-schema-gate-fixtures-1793138110662-2572545.log` and the criterion-1 red log `implementation/check-schema-gate-red-c1-1793137915328-2554792.log`. The latter fails at the new clean-origin case with the old UsageError. Also read the deliberate-break logs `implementation/check-schema-gate-breakA-badenv-1793137969481-2561022.log` and `implementation/check-schema-gate-breakB-malformed-1793138008118-2564931.log`, which show the intended negative assertions turning red.
- V3. Reused the implementation's green `akrogon verify` receipt for the reviewed head. Read back its configured cheap log `implementation/check-cheap-1793138147033-2574251.log`: the schema gate reports HEAD `9c7220ed822225c20ee7769cf3684cfefa7f51d0`, and the run includes `skills:typecheck`. No code changed afterward. The direct no-env log `implementation/check-gate-origin-head-direct-1793138120754-2573553.log` demonstrates origin/HEAD selection, although its HEAD predates the final commit, so the current fixture run supplies current proof. No full suite rerun was needed.
- V4. `check review-b-final-state: 0 implementation/check-review-b-final-state-1793138240816-2589806.log` confirms the reviewed head, unchanged origin/main base, clean worktree and unique authoritative leaf path. `check review-b-scope: 0 implementation/check-review-b-scope-1793138181794-2584137.log` preserves the commit trailers and changed-file inventory. `check review-b-contracts: 0 implementation/check-review-b-contracts-1793138209617-2585576.log` preserves the caller search.

All cited logs were read with `akrogon log`. No proof-command correction, known-red disposition, live dependency or grant is needed.

## 2026-10-27 check.repair

Prior reviewed head: `9c7220ed822225c20ee7769cf3684cfefa7f51d0`.
Repaired head: `09f0518b176decc87357a9437892c28c88c45582`.
Base remains `1fc2ba495eded9333c488c4b4f2565cd29bd8fa0`; no refresh or rebase.

Read both initial reviews. **Review-A F1 is repaired.** The implicit selection now probes and compares `refs/remotes/origin/HEAD`, preventing Git's local branch/tag name precedence from changing the comparison target. `base_input` and `base_source` still report `origin/HEAD`. Explicit flag and environment refs retain their existing meaning. This implements the design's remote-default requirement without changing a locked decision.

- R1. Reproduction commit `e451c14156612186b14dc110418a35797d7b4449` adds one CLI regression scenario using the reported user action `git checkout -b origin/HEAD`, followed by an unbumped schema commit. It also removes the remote and requires UsageError despite the surviving local branch. Before repair: `check repair-b-shadow-red: 1 implementation/check-repair-b-shadow-red-1793138316403-2595964.log`, with `expected exit 1, got 0` and identical base/HEAD SHAs. No existing test expectation changed, so this is B's permitted red-first reproduction, not an expectation correction or a missing-proof handoff.
- R2. Product commit `09f0518b176decc87357a9437892c28c88c45582` changes three lines in the gate. After repair: `check schema-gate-fixtures: 0 implementation/check-schema-gate-fixtures-1793138327780-2598524.log`. All 21 scenarios pass, including the unchanged planned proofs authored by A for criteria 1–4. Setup ran under the install lock, and an isolated TMPDIR with an exit trap cleaned proof fixtures on both red and green runs. No tests or helpers changed after this green run.
- R3. `akrogon verify` completed successfully on the committed repaired head: `verify leaf 09f0518b176decc87357a9437892c28c88c45582: green`. The configured cheap run is preserved in `implementation/check-cheap-1793138350745-2600575.log`; it reports the repaired HEAD and includes the argument-free schema gate and typechecks. No merge checks ran.
- R4. `check repair-b-final: 0 implementation/check-repair-b-final-1793138362718-2605893.log` confirms a clean worktree, clean repair whitespace check, the two repair commits, their minimal two-file scope, and the reproduction's `Test-Change` trailer citing review-A F1. The trailer is accepted because it adds the reported bug's reproduction and preserves all existing assertions.

Read every log cited in this repair entry with `akrogon log`. No operator actions, remaining Fixes, retained reusable Nits or items handed to A. Ready for merge.
