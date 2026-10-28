# Design: staged-run-argv

## Binding decisions, verbatim

### Verify parsers (issues/chart/local-verify-parsers/forks/verify-parsers.md, `## Taken`; A's autopilot picks, not operator words)

**Q3 3a: the three staged-run fixtures in `verify-aliases.test.ts` launch `run-verify-stages.ts` as argv; their synthetic `verify` script strings are deleted; existing exit, marker and stage-report assertions kept. Rejected: quoting the path, copying the runner, moving the checkout.**

### Locks carried

- Operator values (INTAKE.md Source: operator 2026-10-27T19:03Z, verbatim): "Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality."

Excluded: Q1, Q2, Q4, Q5 (owned by schema-gate-default-base, spam-list-markdown, prose-sentence-split, sync-units-node-path).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation for this leaf: The criterion is proven by the hooks test suite itself (`hooks:verify` runs it), with the runner reached through a temporary directory with a space (symlink or copy of the source tree root), because a space only in the fixture cwd does not exercise the defect. It fails before the change with Module not found (red-first). Existing exit, marker and stage-report expectations are kept unchanged. No model or outside call, no live run, no machinery.

## Leaf architecture

Owned: `.claude/hooks/tests/verify-aliases.test.ts` (the three staged-run fixtures and their helper).

- `run-verify-stages.ts` is not changed: it already launches stages with argv.
- The production `framework:verify` alias keeps its own assertion in the same file (relative path); not changed.
- Open for the plan: how the spaced runner path is produced so `run-verify-stages.ts` still resolves its own imports (symlinked directory vs copied scripts), and cleanup through the file's existing `cleanupPaths`.
