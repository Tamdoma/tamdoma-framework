# Sub-brief 1: Biome setup

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/root-linter

## 1. Goal

Install Biome, write `biome.json`, wire the `lint` script into `framework:verify:core` (plan D1–D3, D6). Lint will still be red after this brief — the 44 fixes are brief-2.

## 2. Acceptance criteria

1. `package.json` devDependencies contains `"@biomejs/biome": "2.5.13"` (exact, no `^`).
2. `bun.lock` regenerated and contains the biome entries.
3. `biome.json` exists at root with exactly: `$schema` = `https://biomejs.dev/schemas/2.5.13/schema.json`; `linter.enabled: true`; `linter.rules.recommended: true`; `linter.rules.a11y: "off"`; `files.includes` = `[".claude/hooks/**/*.ts", ".claude/skills/**/*.ts", ".claude/workspaces/**/*.ts", ".claude/workflow/**/*.ts", ".claude/scripts/**/*.ts", "integrations/**/*.ts", "shared/**/*.ts", "!**/node_modules"]`. No other keys.
4. `package.json` scripts gains `"lint": "biome lint ."` placed alphabetically among the scripts.
5. `framework:verify:core` string ends with ` && bun run lint` (appended after `bun run test:token-contrast`).
6. `bun run lint` runs and reports 44 errors (fixes not yet applied) — proves the config covers the right files.

## 3. Read-first

- `package.json` (scripts block, devDependencies).
- Plan D3 for the config shape; it was verified against this base.

## 4. Change list

- `bun add --dev --exact @biomejs/biome@2.5.13` (updates package.json + bun.lock).
- Write `biome.json` per criterion 3.
- Edit `package.json` scripts: add `lint`, append to `framework:verify:core`.

## 5. Do-not

- Do NOT use `--error-on-warnings` anywhere: Biome 2.x rejects `=false` and the bare flag would make warnings fail. `biome lint .` alone gives errors-fail/warnings-pass.
- Do NOT add `"a11y": { "recommended": false }` — rejected by Biome 2.x; use `"a11y": "off"`.
- Do NOT add formatter, overrides, or per-rule settings.
- Do NOT fix lint errors — that is brief-2.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

## 6. Ordered steps

1. `bun add --dev --exact @biomejs/biome@2.5.13` → criteria 1, 2.
2. Write `biome.json` → criterion 3.
3. Edit `package.json` scripts → criteria 4, 5.
4. Run `bun run lint` → expect "Found 44 errors" (criterion 6). If the count differs, report the actual count and the rule breakdown — do not fix anything.

Advisory size: 3 files, under 12 turns.

## 7. Commands

`AKROGON_BASE=786aead6e0516fe5179605fb257bfde36dfab394` then:
`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`
plus `bun run lint` (expected red with 44 errors — that is the pass signal for criterion 6, not a failure).

## 8. Done-when, evidence and report

Criteria 1–6 verified with pasted output. `bun run lint` output tail pasted showing the error count.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
