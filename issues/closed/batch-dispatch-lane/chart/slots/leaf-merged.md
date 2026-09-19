# Leaf merge — batch-dispatch-lane (2026-09-18)

Drafts by A in scratch; B review in `leaf-review-B.md`. Resolution per point, carried into the leaf files under `issues/open/batch-dispatch-lane/`.

## batch-log-contract
- R1 (B) accepted: only a Read that satisfies the existing coverage rule (`posttool-read.ts:34-57`) records an acknowledgment hash. Partial, offset, unreadable and changed-file reads are negative tests.
- R2 (both): acknowledgment check and pending registration happen in one `mutateHookStateStrict` call. (A) held: the acknowledgment hashes the disk bytes read by the PostToolUse hook, the same source the coverage rule already reads at `posttool-read.ts:37`; a rewrite between the tool returning and the hook firing is not tested as a separate case. Interleaving tests: Read then completion, completion then Read, completion after the file changed.
- R3 (B) accepted: log frontmatter uses `.claude/workflow/templates/skill-log-template.md:2-10` field names and result/status semantics; fixtures for complete, partial and failed batches.
- R4 (B) accepted: test command is `bun test --isolate .claude/hooks/tests/batch-scripts.test.ts`; the empty-id example is dropped (the `-r…-b…` suffix at `make-batch-handoffs.sh:90` makes it impossible); lane failure is tested through an invalid log directory; collision tests cover differently spelled prefixes that normalize alike and duplicate batch ids.
- R8 (B) accepted: `make-repair-handoffs.sh:97-101` log naming moves into this leaf.
- R9 (B) accepted: this leaf owns the generator-wide separation of validation from publication in both generators, with a final-batch failure test proving no earlier handoff file exists.

## batch-read-inputs
- R5 (B) accepted: per-unit read sets are concrete files, including multiple sample pages and conditional inputs; the leaf owns the batch-injected subroutine text and the worker prohibitions so no discovery read is needed.
- R6 (B) accepted: creation, review and repair read sets are validated separately; `path` is emitted repo-rooted for all modes; missing review and repair inputs are negative tests.
- R7 (B) accepted: `batch.reads` is read through the existing frontmatter parser, not `yaml2json` on the whole SKILL.md; the three real SKILL.md files are parsed in a test.
- R8 (B) accepted: `make-repair-handoffs.sh:75-82` preserves and validates read fields under this leaf.
- R9 (both): this leaf is `blocked-by: [batch-log-contract]` and validates inside the preflight stage that leaf introduces.

## batch-startup-permissions
- none.
