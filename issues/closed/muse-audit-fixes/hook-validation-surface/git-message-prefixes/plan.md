# Plan: git-message-prefixes

Collapse the two `startsWith` chains in `git-messages.ts` into one prefix classifier plus two lookup tables. Pure refactor: no signature, export, or message-template changes.

## Decisions

- D1: Add `type SkillPrefixKind = 'fix' | 'dev' | 'arch-design' | 'write' | 'test' | 'admin-meta' | 'cast' | 'unknown'` and one private `classifySkillPrefix(skillName: string): SkillPrefixKind`. It lowercases the input once, then matches against a single ordered `PREFIX_RULES: ReadonlyArray<readonly [string, SkillPrefixKind]>` table via `find` on `startsWith`, falling back to `'unknown'`.
- D2: Rule order preserves current semantics exactly: `dev-fix-` before `dev-`; then `arch-`, `design-`, `write-`, `test-`, `admin-`, `meta-`, `cast-`. Nine rows total; multi-prefix kinds (`arch-design`, `admin-meta`) get one row per prefix.
- D3: Replace both chains with `const` lookup tables `BRANCH_TYPE_BY_KIND: Record<SkillPrefixKind, ...>` and `COMMIT_TYPE_BY_KIND: Record<SkillPrefixKind, ...>`. `resolveBranchType` and `resolveCommitType` become one-line table reads. `unknown` maps to `feature/`/`feat`, matching the current fallthrough.
- D4: Keep `resolveCommitType` private. The new table test asserts commit type through `buildTaskCommitMessage({ skill })` output (`<type>:` prefix), which is the only consumer path, so no API surface widens.
- D5: Add one table test in `git-messages.test.ts`: rows of `{ skill, branch, commit }` covering all seven kinds plus `dev-fix-` ordering, `write-` (feature/ + docs split), and an unknown prefix. Existing tests stay untouched.
- D6: `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after any rebase. `checksums.json` covers both touched files (`infrastructure/git-messages.ts`, `tests/git-messages.test.ts`).

## Read-first

- `.claude/hooks/infrastructure/git-messages.ts` — target module; both chains at top and bottom.
- `.claude/hooks/tests/git-messages.test.ts` — existing suite; `bun:test`, `require` import style.
- `.claude/hooks/AREA.md` — test conventions: run `bun test` from repo root, `./` path prefix required.
- `.claude/hooks/scripts/generate-checksums.ts` — regenerates `checksums.json` over all hook `.ts` files.
- `.claude/workflow/scripts/git-executor.ts` — sole consumer; confirms no signature changes needed.
- `learnings/LESSONS.md` — applied: `bun test` needs `./` prefix; checksums regen is last write and post-rebase; leaf artifacts live in the registered checkout.

## Interfaces

None new. Internal additions only: `SkillPrefixKind`, `PREFIX_RULES`, `BRANCH_TYPE_BY_KIND`, `COMMIT_TYPE_BY_KIND`, `classifySkillPrefix`. Exported surface unchanged.

## Checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `.claude/hooks/infrastructure/git-messages.ts` | One classifier + two tables; both resolvers are table reads; no template or export changes |
| 2 | `.claude/hooks/tests/git-messages.test.ts` | Table test asserts every prefix maps to the same branch and commit type as before, incl. `dev-fix-`, `write-`, unknown |
| 3 | `.claude/hooks/checksums.json` | Regenerated last; entries match committed bytes of both touched files |

## Verification

1. `bun test ./.claude/hooks/tests/git-messages.test.ts` — green, including the new table test.
2. `bun run hooks:parity` — green.
3. `bun run contracts:verify` — green.
4. `bun .claude/hooks/scripts/generate-checksums.ts` as the final write; `git diff` on `checksums.json` shows only the two touched files' hashes changed.

## Open limitation

Prefix matching stays order-dependent: any future kind whose prefix contains an existing one (e.g. `test-fix-` under `test-`) must be placed earlier in `PREFIX_RULES`. The ordered table makes the hazard visible but does not remove it.
