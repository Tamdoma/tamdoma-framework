# Lesson: regenerate generated files after rebase

Date: 2026-09-12
Leaf: skill-frontmatter-sweep

## Case

`checksums.json` was regenerated per plan before a rebase pulled in `c7959ead0` (selftest fixture alignment). The rebase changed `tests/test-input-manifest-vocabulary.ts`; the committed checksums.json kept the pre-rebase hash (`510eb98d…` vs actual `b264641f…`).

## Evidence

- `git show HEAD:.claude/hooks/checksums.json` → `510eb98d…`
- `sha256sum .claude/hooks/tests/test-input-manifest-vocabulary.ts` → `b264641f…`
- Regenerating after rebase produced the correct hash.

## Learning

Any generated artifact (checksums, lockfiles, coverage reports) must be regenerated after a rebase, not before. The rebase can change inputs the generator reads. Add a post-rebase regeneration step to the merge checklist, or generate as the last step before commit.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/981
