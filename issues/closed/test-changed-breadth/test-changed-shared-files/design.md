# Design: test-changed-shared-files

## Binding decisions, verbatim

### test:changed breadth (/home/ivan/Work/infra/tamdoma/framework/issues/chart/leaf-speed/forks/test-changed-breadth.md)

Operator 2026-10-12: `1a | 2a | 3a` (2a for this fork).

Skip list for paths no test reads, plus mappings from shared files to the scripts that use them. Anything unmapped still selects all. Binding (C): entries for shared code are file-level, and a check recomputes each script's actual references so a changed file a script reads but no entry maps selects that script or all; folder entries alone do not meet the "cannot silently hide a test" promise. Merge keeps one full `framework:verify`. Reason: 87% of leaves run all 138 today. Foreclosed: 2b skip at leaf, 2c keep.

### Fix order: loop first or leaves-as-chunks (/home/ivan/Work/infra/akrogon/issues/chart/leaf-speed/forks/fix-order.md)

Operator 2026-10-12: `1a`

Fix the loop first: remove duplicate checks, keep #87, cut merge-time failures that are not the leaf's fault, log when passes start. One agent builds the whole leaf only where its chunks must run one after another. Measure 20 leaves, then decide leaves-as-chunks with real numbers.

Reason: logs put the lost hours after implement, and leaves-as-chunks would multiply per-leaf overhead while it is high.

Foreclosed: 1b leaves-as-chunks now. 1c removing chunks only.

### Exclusions
- [flaky-tests](/home/ivan/Work/infra/tamdoma/framework/issues/chart/leaf-speed/forks/flaky-tests.md): not this leaf.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: proof sits in `.claude/workflow/scripts/run-test-changed.test.ts` with temporary repos as it does today; criterion 6 runs the selector over the frozen commit pairs in the brief, not a new runner (C). Each new behavior shows one deliberate break turning its test red.

## Leaf architecture
Owned: `.claude/workflow/scripts/run-test-changed.ts`, `.claude/workflow/scripts/test-changed-ownership.json` (or a sibling mapping file), `.claude/workflow/scripts/run-test-changed.test.ts`, one new `package.json` script for the reference check and its entry in `framework:verify:cheap` (C). Excluded: other `framework:verify` composition, akrogon config, `merge_checks`.
