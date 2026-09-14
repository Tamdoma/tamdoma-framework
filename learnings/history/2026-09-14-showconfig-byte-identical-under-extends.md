# 2026-09-14 tsconfig-base: byte-identical showConfig criterion vs extends reordering

## Case

Brief acceptance criterion 1 required `bun x tsc -p <cfg> --showConfig` to be byte-identical before and after extracting five shared options into `tsconfig.base.json`. Under `"extends": "./tsconfig.base.json"`, tsc 5.9.3 emits inherited options first in `compilerOptions`, so every extending config's raw output reorders (690–820 byte diffs) even though the resolved values are unchanged.

## Evidence

Raw diffs in `.temp/tsconfig-base-baseline/diff-tsconfig.*.txt` show pure key reordering; recursive key-sort canonicalization of all six before/after captures produced empty diffs (verified independently by both reviewers). No shared-base layout can satisfy the literal criterion.

## Learning

When a done-criterion pins tool output verbatim, check whether the change itself alters that tool's emission order or formatting. For resolved-config comparisons under `extends`, write the criterion as "identical after canonicalization (recursive key sort)" — the semantic claim is what matters, and a literal byte criterion forces every reviewer to re-derive that byte equality was never achievable.
