# Plan: safe-require-removal

Debate is off (`debate: "no"`); synthesized directly from brief and design. Brief and design agree: three owned files, no conflicts to note.

## Decisions

- D1: Delete `.claude/hooks/infrastructure/safe-require.ts` with `git rm`. Verified zero callers: the only live references are its own file, two rows in `hook-syntax.test.ts`, one README line, and the generated `checksums.json` row. `validateModuleSyntax` runs `vm.Script` over TypeScript source, which cannot validate TS — dead and broken code.
- D2: In `.claude/hooks/tests/hook-syntax.test.ts` remove exactly two rows: the `'infrastructure/safe-require.ts',` entry in `CRITICAL_HOOKS` (line 26) and the `'infrastructure/safe-require.ts': [...]` row in `EXPECTED_EXPORTS` (line 128). No other test edits; the remaining entries are unaffected.
- D3: In `.claude/hooks/README.md` remove line 28 (`│   ├── safe-require.ts      # Error-classified module loading`). It is a middle `├──` entry under `infrastructure/`; deleting the whole line leaves the tree connectors valid. No other README edits (design exclusion).
- D4: Do not touch `.claude/hooks/types/index.ts`. Its `SafeRequireErrorType`/`SafeRequireResult`/`SafeRequireOptions` exports (lines ~258-280) are outside the owned surface, and the brief's case-sensitive grep terms (`safe-require`, `safeRequire`, `safeRequireAll`, `validateModuleSyntax`) do not match them. Recorded as open limitation below.
- D5: Regenerate `.claude/hooks/checksums.json` via `bun .claude/hooks/scripts/generate-checksums.ts` as the last write before the final commit, and rerun it after any rebase (lessons 2026-09-12 checksums-after-rebase, 2026-09-13 checksums-after-post-generation-edits). Never hand-edit checksums.json.
- D6: Add no tests. This leaf is a pure deletion; the negative coverage is done-criterion 1's grep. A test asserting a file's absence would be a vanity test.

## Read-first paths

- `.claude/hooks/infrastructure/safe-require.ts` — file being deleted; confirms exports named in the test row.
- `.claude/hooks/tests/hook-syntax.test.ts` — lines 26 and 128 are the only edits.
- `.claude/hooks/README.md` — line 28 is the only edit.
- `.claude/hooks/scripts/generate-checksums.ts` — regenerates `checksums.json` over all hook `.ts` files; deleting the source drops its row automatically.
- `.claude/hooks/types/index.ts` — read only to confirm the type exports have no inbound dependency on the deleted file (import direction is safe-require → types, never the reverse).

## Needed interfaces

None. Pure deletion; no new or changed signatures.

## Ordered checklist

1. `git rm .claude/hooks/infrastructure/safe-require.ts`.
2. Edit `hook-syntax.test.ts`: delete the two rows named in D2.
3. Edit `README.md`: delete the line named in D3.
4. Run `bun test ./.claude/hooks/tests/hook-syntax.test.ts` (the `./` prefix is required — bare path is a name filter that runs zero tests green, lesson 2026-09-13).
5. Run the criterion-1 grep; expect zero hits outside immutable records.
6. Run `bun .claude/hooks/scripts/generate-checksums.ts` — last write to the hook tree.
7. Run `bun run hooks:parity` and `bun run contracts:verify`.

## Verification

- `grep -rn "safe-require\|safeRequire\|safeRequireAll\|validateModuleSyntax" .claude/ integrations/ shared/ package.json` → no live hits (chart, intake, issue records and `muse-audit.md` excluded as immutable).
- `bun test ./.claude/hooks/tests/hook-syntax.test.ts` → exit 0.
- `grep safe-require .claude/hooks/checksums.json` → empty.
- `bun run hooks:parity && bun run contracts:verify` → exit 0.
- `git status` shows only: deleted `safe-require.ts`, modified `hook-syntax.test.ts`, `README.md`, `checksums.json`. No paths under `issues/` on the leaf branch.

## Acceptance criteria

Mirrors the brief's done-criteria 1-5 verbatim; the checklist above satisfies each in order.

## Open limitation

`SafeRequireErrorType`, `SafeRequireResult`, and `SafeRequireOptions` in `.claude/hooks/types/index.ts` become dead type exports after this leaf. Removing them is out of scope (design owns three files; the brief's grep terms don't flag them). A follow-up leaf can prune the block.

## Dependencies

None.
