# Brief U3: variant-review otf-asset move (plan U3, criterion 5)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verify-pile-rules-u3
Leaf plan: /home/ivan/Work/infra/tamdoma/framework/issues/open/verify-speed/verify-pile-rules/plan.md

## 1. Goal

Plan D6-D8. Variant-review's browser self-test loses the `otf-asset` case; a filesystem-level test proves disallowed font extensions instead, reusing the extracted check both the script and the test import.

## 2. Numbered acceptance criteria

- AC1: `SELF_TEST_CASES` in `review-variants.mjs` has no `otf-asset` case, and `bun run test:variant-review` passes.
- AC2: New sibling module `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/disallowed-assets.mjs` exports `DISALLOWED_ASSET_EXT` and `disallowedFiles(variantsDir)` with unchanged behavior (sorted variant-relative paths of `.otf`/`.ttf`/`.eot` files under `assets/`); `review-variants.mjs` imports it and drops its local copies.
- AC3: New test `.claude/skills/test-audit-design-impeccable/test/disallowed-assets.test.ts` proves `.otf`, `.ttf`, `.eot` files anywhere under a variants dir's `assets/` subtree are reported as disallowed with variant-relative paths. Shown red on a planted break of the extension check, then green.
- AC4: Fixture dir `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/otf-asset/` is deleted, and `grep -rn otf-asset` over `.claude/skills/test-audit-design-impeccable/` finds nothing.
- AC5: `bun run test:audit-design-impeccable` passes (the new test is picked up by the existing `bun test` dir run with no script change).

## 3. Read-first list

- The leaf plan (U3 plus verification rows C5).
- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`: lines 1-100 (imports, `DISALLOWED_ASSET_EXT`, `disallowedFiles`), line 254 (`otf-asset` case), file end (CLI entry).
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/landing-measures.mjs` (copy the sibling-import pattern already used by `review-variants.mjs`).
- `.claude/skills/test-audit-design-impeccable/test/run-fixtures-aggregation.test.ts` (copy `bun:test` import and test shape).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

Owns: `review-variants.mjs` (import plus case removal), the new `lib/disallowed-assets.mjs`, the new `test/disallowed-assets.test.ts`, deletion of `test/variant-review-fixtures/otf-asset/`. Chunks landing first: none. Shared test resource: none.

Binding facts, copied not pointed at:

- Importing `review-variants.mjs` runs its CLI (argument parsing and `run`/`selfTest` dispatch at file end), so the check must live in the sibling module; copy `disallowedFiles` and `DISALLOWED_ASSET_EXT` verbatim, exporting both, with imports limited to what they use (`node:fs`, `node:path`).
- `test:audit-design-impeccable` is `bun .../run-fixtures.ts && bun test ./.claude/skills/test-audit-design-impeccable/test/`; a new `*.test.ts` directly in `test/` is picked up. `bun test` paths need a `./` prefix.
- The `otf-asset` fixture holds `assets/font.otf` plus `variant-01-otf.html`; no other case uses that dir (each non-setup case uses its own name dir). Re-grep before deleting.
- Build the new test's variants dirs in a temp dir (`node:os tmpdir`, unique prefix, recursive cleanup), covering nested `assets/` subpaths, uppercase extensions, allowed extensions ignored, and missing `assets/` dir returning `[]`.
- `AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e`.

## 5. Do-not, reasons and exceptions

- Do not change review measurement logic or any other self-test case: only the `otf-asset` entry and the moved check are in scope. Exception: none.
- Do not alter `disallowedFiles` behavior while moving it: byte-move, then import. Exception: none.
- Do not add or edit any core script: the existing dir run picks up the test. Exception: none.
- Do not change scope or an interface on conflict: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief correction. Exception: a revised brief from A authorizing that change.
- Restated: measurement untouched, byte-move, no script edits, mismatch on conflict unless A revises the brief.

## 6. Ordered steps

1. Read the section 3 files (all ACs).
2. Write the new test first; run it red against the missing module (AC3).
3. Extract the sibling module; run the new test green (AC2, AC3).
4. Plant a break in the extension set (e.g. drop `.otf`), capture the new test failing, revert to green (AC3).
5. Remove the `otf-asset` case from `review-variants.mjs`, delete the fixture dir, re-grep (AC1, AC4).
6. Run `bun run test:variant-review` and `bun run test:audit-design-impeccable`, then the section 7 commands, and commit (AC1, AC5).

Advisory size: 4 files, under 16 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root, in order:

```sh
export AKROGON_BASE=9a2eaadc195c06c31229ab4c9e572044fb8bf18e
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun test ./.claude/skills/test-audit-design-impeccable/test/disallowed-assets.test.ts
bun run test:variant-review
bun run test:audit-design-impeccable
grep -rn otf-asset .claude/skills/test-audit-design-impeccable/ || true
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC1-AC5 hold with pasted red then green output for AC3, the section 7 commands pass, and the chunk is committed. Link each criterion to its test or evidence. Name limitations and unverified criteria explicitly.

The commit message ends with one trailer line in the final trailer block (this commit deletes an existing test fixture):

```text
Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/otf-asset/variant-01-otf.html brief C5 removes otf-asset browser case; filesystem test now proves it
```

End the return with these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
