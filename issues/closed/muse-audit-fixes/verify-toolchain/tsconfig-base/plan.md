# Plan: tsconfig-base

Synthesis (debate: no). Sources: brief.md, design.md, live configs at base 3d2c2b987.

## Decisions

- **D1 — Base contents.** New `tsconfig.base.json` holds exactly the five options shared by all six configs: `target: "ES2022"`, `strict: true`, `esModuleInterop: true`, `skipLibCheck: true`, `noEmit: true`. No `include`/`exclude`/`files` in the base: every config keeps its own, and a base-level include would be overridden anyway. No other option moves: `forceConsistentCasingInFileNames` is absent from `tsconfig.hooks-tests-fixtures.json`, so it is not shared and stays inline in the four files that declare it.
- **D2 — Extending files.** `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.ahrefs.json`, `tsconfig.fingerprint.json`, `tsconfig.hooks-tests-fixtures.json` each get `"extends": "./tsconfig.base.json"` as the first key and drop the five shared options, restating their differing `module`, `moduleResolution`, `lib`, `isolatedModules`, `resolveJsonModule`, `types`, `forceConsistentCasingInFileNames`. `tsconfig.tests.json` is untouched: it already extends `tsconfig.hooks.json`, and its `strict: false`/`noImplicitAny: false` overrides keep working through the chain.
- **D3 — No other edits.** `package.json` is a sibling leaf's surface; the `tsc -p` script names stay valid because the config filenames are unchanged. `checksums.json` covers only `.claude/hooks/**/*.ts`, so no regeneration is needed.
- **D4 — Baseline capture first.** Before editing, record `bun x tsc -p <cfg> --showConfig` for all six configs and the exit code + `error TS` count of all five typecheck scripts into `.temp/tsconfig-base-baseline/` (gitignored). Baselines measured at base: all five typechecks exit 0 with 0 errors. `skills:typecheck` uses inline flags, not a tsconfig file, so it is a control: any change in its output means environment drift, not this leaf.

## Read-first paths

- `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.ahrefs.json`, `tsconfig.fingerprint.json`, `tsconfig.hooks-tests-fixtures.json`, `tsconfig.tests.json` — the six owned files
- `package.json` — `hooks:typecheck`, `hooks:typecheck:state-fixtures`, `skills:typecheck`, `fingerprint:typecheck`, `ahrefs:typecheck` script definitions
- `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` — `PROTECTED_ROOT_ARTIFACTS` (context for the open limitation only; not edited)

## Interfaces

- `tsconfig.base.json`:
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
- Each extending file: `"extends": "./tsconfig.base.json"` plus its remaining `compilerOptions`, `include`, `exclude` unchanged.

## Ordered checklist

1. Capture baselines: `bun x tsc -p <each of six> --showConfig > .temp/tsconfig-base-baseline/<name>.json`; run the five typecheck scripts, record exit code and `error TS` count per script.
2. Write `tsconfig.base.json` per D1.
3. Edit the five extending configs per D2. `tsconfig.tests.json` untouched.
4. Re-run `bun x tsc -p <cfg> --showConfig` for all six; diff each against its baseline. Criterion: identical output for all six.
5. Re-run the five typecheck scripts. Criterion: same exit code and `error TS` count as baseline (all 0/0 at base).
6. `bun run hooks:parity` and `bun run contracts:verify` exit 0.
7. Attach the six showConfig diffs (empty) to the implementation report.

## Verification

- `git status` shows exactly: new `tsconfig.base.json`, modified five tsconfigs; `tsconfig.tests.json` and `package.json` untouched.
- Six `--showConfig` outputs byte-identical to baseline (diff empty).
- Five typecheck scripts: exit 0, 0 `error TS` lines, matching baseline.
- `bun run hooks:parity` and `bun run contracts:verify` exit 0.

## Open limitation

`tsconfig.base.json` is not in `admin-fetchmerge`'s `PROTECTED_ROOT_ARTIFACTS`, so a future framework update shipping this file will not get provenance-resolved merge treatment. Accepted: adding it is outside this leaf's owned surface (no option value changes, no script edits).
