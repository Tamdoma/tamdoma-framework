# Brief U1: config + babel types + verify-secret-env

## 1. Goal

Plan decisions D1, D2, D3. Rewrite `tsconfig.skills.json` to the settled whole-tree shape, install `@types/babel__traverse` with a deduped `@babel/types`, and fix `verify-secret-env-index-shared.ts` so the program's real babel types work.

## 2. Acceptance criteria

1. `tsconfig.skills.json` is byte-equal to the D1 JSON below.
2. `package.json` devDependencies holds `@types/babel__traverse`; `bun.lock` resolves exactly one `@babel/types` (`bun pm ls @babel/types` lists one version).
3. `node_modules/.bin/tsc --noEmit -p tsconfig.skills.json` reports no error in `verify-secret-env-index-shared.ts` (errors in other files are other units' work; run the grep check below).
4. The file has no ambient `declare module` for `@babel/traverse` (it never had one).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `tsconfig.base.json`, `tsconfig.skills.json` (current shape)
- `.claude/skills/_shared/libraries/secret-env/scripts/verify-secret-env-index-shared.ts` (lines 1–20 types, 44 unwrap, 117–127 visitor)

## 4. Change list and interfaces

- `tsconfig.skills.json` — write EXACTLY:

```json
{
  "extends": "./tsconfig.base.json",
  "compilerOptions": {
    "lib": ["ES2023", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "forceConsistentCasingInFileNames": true,
    "isolatedModules": true,
    "allowJs": true,
    "allowImportingTsExtensions": true,
    "types": ["bun"]
  },
  "include": [
    ".claude/skills/**/*.ts",
    ".claude/shared/**/*.ts"
  ],
  "exclude": [
    "node_modules",
    ".claude/**/*.test.ts",
    ".claude/**/test/**",
    ".claude/**/tests/**",
    ".claude/**/fixtures/**",
    ".claude/skills/dev-build-astro/kit/**"
  ]
}
```

- Install, in this order: `bun add -d @types/babel__traverse` then `bun update @babel/types`. The second step dedupes the transitive copy (without it `tsc` reports TS2345 at verify-secret-env-index-shared.ts:118 on `ParseResult<File>` vs `Node`). Do NOT run `bun update` on any other package.
- `verify-secret-env-index-shared.ts`: delete the `BabelNode` and `BabelPath` type aliases (lines ~6–16) and the `: BabelPath` annotation in `CallExpression(pathRef: BabelPath)` → `CallExpression(pathRef)`. Remove `?? ""` and `as string` in `names.add(firstArgument.value as string)` → `names.add(firstArgument.value)` (StringLiteral.value is already `string`). Keep the line-44 `(traverseModule as { default?: typeof traverseModule }).default ?? traverseModule` unwrap unchanged.

## 5. Do-not, reasons and exceptions

- No `@ts-ignore`/`@ts-expect-error`/`@ts-nocheck`/`as unknown as`/non-null `!`/`any` anywhere in changed files — brief criterion 4. No exceptions; return a mismatch if you think one is needed.
- Do not touch `package.json` scripts or other tsconfig files — the skills-typecheck-switch leaf owns wiring/deletions.
- Do not edit any test file; write no test — A owns tests.
- Mismatch: if the program reports an error in this unit's files not covered by D3, or `bun update @babel/types` fails to dedupe, return a mismatch with output instead of inventing a fix.
- Restating: return a mismatch with evidence rather than changing scope; exception is a revised brief from A.

## 6. Ordered steps

1. `bun add -d @types/babel__traverse`; `bun update @babel/types`; verify `bun pm ls @babel/types` shows one version (criterion 2).
2. Write `tsconfig.skills.json` per D1 (criterion 1).
3. Edit `verify-secret-env-index-shared.ts` per D3 (criterion 3/4).
4. Run the commands in §7; fix only this unit's files if errors appear there.
5. Commit everything on the branch: `git add -A && git commit -m "U1: skills tsconfig settled shape, @types/babel__traverse, real babel path types"`.

Advisory: 3 files + install, under 20 turns.

## 7. Commands

- `bun pm ls @babel/types` — one version.
- `node_modules/.bin/tsc --noEmit -p tsconfig.skills.json 2>&1 | grep -c 'error TS'` — informational.
- `node_modules/.bin/tsc --noEmit -p tsconfig.skills.json 2>&1 | grep 'verify-secret-env'` — must print nothing.
- Keep output via `akrogon run-check --name u1-verify -- <cmd>` for the tsc grep (cite the printed `check u1-verify:` line in your report).

## 8. Done-when, evidence and report

tsconfig matches D1 exactly, one `@babel/types`, zero errors in the edited file, commit on the worktree HEAD. Report the commit ID and the run-check lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
