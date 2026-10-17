# Review B: prep-docs

Date: 2026-10-16. Phase: check.review. Verdict: **fix**.
Base: `7190ac4b681c13d86036d33056f646adc3eabf22`.
Reviewed head: `9e3f1a9ded0e67940453dfcd345275c5df52b50b`.

## Fixes

### F1: New examples break three subroutine YAML contracts

Locations: `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md:88`, `subroutines/prep/resolve-deploy-target.md:81`, and `subroutines/validation/preflight.md:81`.

The new plain YAML description scalars contain `repo_subdirectory: website` and `output_dir: website/dist`. Markdown backticks do not quote YAML. The colon followed by a space terminates the scalar and causes `bad indentation of a mapping entry` in all three files.

Real source and consequence: normal Workers deploy handoffs select these route subroutines. `readSubroutineFrontmatter` and `loadSubroutineOutputsWrittenResult` now return `frontmatter-unparseable` for the actual checked-in documents. `validateSubroutineOutputParity` in `.claude/hooks/validation/validate-handoff-schema.ts:311` turns that result into `subroutine-outputs-written-unparseable`, rejecting those handoffs. Input manifest loading also returns null. This breaks the existing machine-readable contract while delivering criterion 2's input descriptions.

Evidence:
- `check review-b-frontmatter: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-deploy-run/prep-outputs/prep-docs/implementation/check-review-b-frontmatter-1792131665631-156762.log` uses the framework's actual `extractFrontmatter` on the three HEAD files. All three fail at the newly added colon. Setup ran under the install lock first.
- `check review-b-live-contract: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-deploy-run/prep-outputs/prep-docs/implementation/check-review-b-live-contract-1792131679401-163172.log` calls the live registry on those real files and prints the validator branch consuming the failure. Each loader reports `frontmatter-unparseable`.
- `check review-b-base-frontmatter: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-deploy-run/prep-outputs/prep-docs/implementation/check-review-b-base-frontmatter-1792131686447-166455.log` parses the same three files from the recorded base successfully. This is introduced by this diff.

Repair: quote the descriptions, as SKILL.md already does, or use folded YAML block scalars. Keep the intended wording. Prove all three real documents parse and their manifests load after the repair. No prose wording test is needed.

## Acceptance and verification

- Criterion 1: implementation keeps the halt condition/code/phase, names the repo clone root, suggests `website/dist` for `dist`, and omits a suggestion for `../shared-dist`. Read back both recorded logs: `check criterion1-red: 1` at `implementation/check-criterion1-red-1792131331669-4189379.log` and `check criterion1: 0` at `implementation/check-criterion1-1792131535127-91867.log`. The planned command is unchanged: `bun test --timeout=30000 -t escape ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`. Green proof covers the latest test/helper changes and reports 4 pass, 0 fail.
- Criterion 2: all six requested documentation surfaces contain the intended base and example. F1 prevents three input descriptions from being valid machine-readable contracts. Quickref pairs `website/dist` with `website`, and the blueprint placeholder names the base and prefix. No output_dir meaning or assets.directory derivation change.
- Criterion 3: both requested pages say prep and later deploy actions rewrite deploy.yaml whole, comments are not kept, and notes belong in workspace docs.
- Required checks: implementation's `akrogon verify` is green at the reviewed head. Read back `implementation/check-cheap-1792131574885-98533.log`, including `contracts: ok` and successful scans. The current cheap checks do not reject these invalid subroutine frontmatters. No planned command, runner, fixture or test was skipped, filtered further or disabled by this diff. No full-check rerun was needed for this unchanged head.

Opened `docs/reference-index.md`, `.claude/skills/AREA.md`, the changed behavior's input docs, the implementation and its real contract consumers. No AREA.md changes or deletions occur in this diff. No live mutation, credential or operator action is needed. No lessons were removed. No nits held.

## Test-Change trailers

`3f257929d56b2961cdb781cb3dca329b6274f057`:

> Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts Tamdoma/tamdoma-framework#176: the INVALID_CONFIG escape halt named no base and no expected value; assert the repo-clone-root base, the joined website/dist suggestion, the persisted error record, and the no-suggestion case for ../shared-dist

Accepted. This file matches `src/test-files.ts` through both the test directory and .test.ts basename. The changed existing case preserves the previous code/phase checks and strengthens them for the brief's #176 outcome. The added case covers the explicit ../shared-dist criterion. No other old test files changed and no existing expectation was removed without a source.


## check.repair — 2026-10-16

Read both initial reviews. A reported ready with no Fixes. B's F1 was the only Fix. Repaired F1 in commit `6badb4648009d28db14060a8f86d898fa77c3bfe`, based on reviewed head `9e3f1a9ded0e67940453dfcd345275c5df52b50b`.

Quoted the three output_dir YAML description scalars without changing their contents. The emit-deploy-config description retains its existing multiline layout. The live registry now returns `ok` and non-null input manifests for all three actual documents. This is a docs/contract quoting repair, so no test file or test expectation was changed.

Before/after proof (same registry assertions, setup under install lock):
- `check repair-b-frontmatter-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-deploy-run/prep-outputs/prep-docs/implementation/check-repair-b-frontmatter-red-1792131750857-197018.log` — before repair, actual `frontmatter-unparseable`, expected `ok`.
- `check repair-b-frontmatter-green: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-deploy-run/prep-outputs/prep-docs/implementation/check-repair-b-frontmatter-green-1792131761635-201908.log` — after repair, all three documents parse and input manifests load.

Planned proof acceptance:
- `check repair-b-doc-proofs: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-deploy-run/prep-outputs/prep-docs/implementation/check-repair-b-doc-proofs-1792131761781-202047.log` reruns the plan's six-file repo-clone-root observation and reads both machine-written notes. Criteria 2 and 3 remain satisfied: the four descriptions, quickref example, blueprint seed, and both machine-written notes have the same text as the implementation report quotes, with YAML quoting added to the three repaired descriptions. Diff whitespace check also passes.
- Criterion 1's existing green proof remains current: only subroutine Markdown quoting changed, with no changes to its test, helpers, fixtures, runPrep, assetsDirectoryFor, writeFailure, schema, config or lockfile. Retained `implementation/check-criterion1-1792131535127-91867.log`.
- `akrogon verify` on committed head `6badb4648009d28db14060a8f86d898fa77c3bfe`: green. `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-deploy-run/prep-outputs/prep-docs/implementation/check-cheap-1792131794773-204468.log`.

No Handed to A items, operator actions or remaining Nits. All Fixes repaired. Ready for merge.


## merge — 2026-10-16

Attempt: `0fab18c8-5056-412f-801c-34f37d8a4b0e`. Memberless applied top: `6badb4648009d28db14060a8f86d898fa77c3bfe`, on base `7190ac4b681c13d86036d33056f646adc3eabf22`. Worktree clean, HEAD equals recorded top. No fetch, rebase or code change required.

`akrogon verify --attempt 0fab18c8-5056-412f-801c-34f37d8a4b0e` completed green on the recorded top. `verify verify: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/workers-deploy-run/prep-outputs/prep-docs/implementation/check-verify-1792132146658-247025.log`. Read back the kept log. Required full merge checks passed. No advisory commands configured.

Gathered the prep-outputs issue, workers-deploy-run epic and every current leaf brief under that epic before completion. No open review finding or operator action remains.
