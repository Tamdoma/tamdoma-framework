# Implementation brief: tsconfig-base

## 1. Goal

Extract the five compiler options shared by all six tsconfigs into a new `tsconfig.base.json` and make five configs extend it, with zero observable change. Plan decisions D1–D4.

## 2. Acceptance criteria

1. `bun x tsc -p <cfg> --showConfig` for each of the six configs is byte-identical before and after the change (diffs saved under `.temp/tsconfig-base-baseline/diff-<name>.txt`, all empty).
2. `bun run hooks:typecheck`, `bun run hooks:typecheck:state-fixtures`, `bun run skills:typecheck`, `bun run fingerprint:typecheck`, `bun run ahrefs:typecheck` produce the same exit codes and `error TS` counts as baseline (all exit 0, 0 errors at base 3d2c2b987).
3. `git status` shows exactly one new file (`tsconfig.base.json`) and five modified files; `tsconfig.tests.json` and `package.json` untouched.

## 3. Read-first list

- `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.ahrefs.json`, `tsconfig.fingerprint.json`, `tsconfig.hooks-tests-fixtures.json`, `tsconfig.tests.json` — the six files
- `package.json` — the five typecheck script definitions
- `issues/open/muse-audit-fixes/verify-toolchain/tsconfig-base/plan.md` in the registered checkout (read-only context)
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

New file `tsconfig.base.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "noEmit": true
  }
}
```

In each of `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.ahrefs.json`, `tsconfig.fingerprint.json`, `tsconfig.hooks-tests-fixtures.json`: add `"extends": "./tsconfig.base.json"` as the first top-level key and delete the five shared options from `compilerOptions`. Everything else stays verbatim, including `forceConsistentCasingInFileNames` (absent from fixtures config, so not shared), `lib`, `module`, `moduleResolution`, `isolatedModules`, `resolveJsonModule`, `types`, `include`, `exclude`.

`tsconfig.tests.json`: no edit.

## 5. Do-not, reasons and exceptions

- Do not edit `tsconfig.tests.json`, `package.json`, or any other file — the plan owns exactly seven file outcomes; more is scope creep.
- Do not move `forceConsistentCasingInFileNames` into the base — it is absent from the fixtures config, so moving it would change that config's resolved options and fail criterion 1.
- Do not add `include`/`exclude`/`files` to the base — every config keeps its own; a base include is dead config.
- Do not change any option value — criterion 1 is byte-identical resolved config.
- Do not write anything under `issues/` in the worktree — the branch must carry code only.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B authorizing the change. These exclusions exist because the leaf's only proof is zero observable diff; violating any of them breaks that proof.

## 6. Ordered steps

1. `mkdir -p .temp/tsconfig-base-baseline` (`.temp/` is gitignored). For each of the six configs: `bun x tsc -p <cfg> --showConfig > .temp/tsconfig-base-baseline/<name>.json`. Run the five typecheck scripts, recording exit code and `grep -c 'error TS'` per script into `.temp/tsconfig-base-baseline/typechecks.txt`. (Criterion 1, 2 baseline.)
2. Write `tsconfig.base.json` per section 4.
3. Edit the five extending configs per section 4.
4. Re-run `--showConfig` for all six into `.temp/tsconfig-base-baseline/after-<name>.json`; `diff` each pair, saving to `diff-<name>.txt`. All six diffs must be empty. (Criterion 1.)
5. Re-run the five typecheck scripts; compare exit codes and error counts to baseline. (Criterion 2.)
6. `git status --short` — confirm criterion 3.

Advisory size: 7 files, under 30 turns.

## 7. Commands

Changed-test command (run after edits land):

```sh
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

with `AKROGON_BASE=3d2c2b9870c77b5b578c4bad92d54f17c8487d53`.

## 8. Done-when, evidence and report

All three criteria verified with pasted command output; the six empty showConfig diffs are the required evidence artifact (record their directory path).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
