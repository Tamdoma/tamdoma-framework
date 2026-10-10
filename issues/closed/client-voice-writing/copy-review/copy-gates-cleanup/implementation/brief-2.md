# Brief 2: remove the paragraph-rhythm hook (U2)

## 1. Goal
Delete the paragraph-rhythm validation hook and every live registration of it (plan D7). The checks fork retired page-copy rhythm rules ("Humanizer and paragraph families leave writing lanes").

## 2. Acceptance criteria
1. `.claude/hooks/validation/validate-paragraph-rhythm.ts` and `.claude/hooks/tests/validate-paragraph-rhythm.test.ts` are deleted.
2. `.claude/hooks/index.ts` has no import (:42) and no registration entry (:135) for it.
3. `.claude/hooks/infrastructure/validation-profile.ts` has no `paragraph-rhythm` key (:36, :51, :56, :68) and its types still compile.
4. `validation-profile.test.ts`, `hook-syntax.test.ts` and `content-path-matching.test.ts` drop only their paragraph-rhythm entries or cases. Every other assertion stays.
5. `rg --hidden -n -i 'paragraph-rhythm|ParagraphRhythm' .claude -g '!*.jsonl' -g '!**/fixtures/**'` lists only `client-voice-spine.test.ts:906-909` (owned by U6) and `humanizer-validator/kit/rules/paragraph-structure.yaml` (deleted by U3).
6. `bun run hooks:typecheck` passes. The four touched test files pass, and so does `bun run hooks:parity`.

## 3. Read-first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- the files listed in section 4

## 4. Changes
Owned paths:
- `.claude/hooks/validation/validate-paragraph-rhythm.ts` (delete)
- `.claude/hooks/index.ts`
- `.claude/hooks/infrastructure/validation-profile.ts`
- `.claude/hooks/tests/validate-paragraph-rhythm.test.ts` (delete)
- `.claude/hooks/tests/validation-profile.test.ts`
- `.claude/hooks/tests/hook-syntax.test.ts`
- `.claude/hooks/tests/content-path-matching.test.ts`

Nothing must land first. No shared resource. If a helper used only by the deleted hook (for example a `shouldValidate` path matcher) becomes unused, delete it only if it lives in the deleted file.

## 5. Do-not
- Do not edit `client-voice-spine.test.ts`. U6 owns it.
- Do not touch the humanizer-validator library. U3 owns it.
- Do not edit other validators or profile levels.
- Return a mismatch with evidence if another live reader of the profile key exists. The exception is a revised brief.

Reasons and exceptions, restated: the spine and the humanizer belong to other units. Other validators are out of scope. A new reader needs A's decision.

## 6. Steps
1. Delete the hook and its test file.
2. Edit `index.ts` and `validation-profile.ts`.
3. Trim the three test files.
4. Run the commands below.

Advisory size: 7 files, under 25 turns.

## 7. Commands
```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
bun run hooks:typecheck
bun test --isolate ./.claude/hooks/tests/validation-profile.test.ts ./.claude/hooks/tests/hook-syntax.test.ts ./.claude/hooks/tests/content-path-matching.test.ts
AKROGON_BASE=e8b66d89ce39562fb855543292d026f2d3cce298 sh -c 'bun run hooks:parity && bun run contracts:verify'
```

## 8. Done-when and report
Commit on your worktree's detached HEAD. Never add a co-author line. The commit message ends with one trailer per changed or deleted old test file, for example:
`Test-Change: .claude/hooks/tests/validate-paragraph-rhythm.test.ts deleted with the hook; paragraph rhythm retired by checks fork "Agreed without a question"`
Add the same kind of trailer for `validation-profile.test.ts`, `hook-syntax.test.ts` and `content-path-matching.test.ts`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
