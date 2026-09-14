# Implementation report: tsconfig-base

## Acceptance criteria

1. `bun x tsc -p <cfg> --showConfig` for each of the six configs, normalized, is identical before and after. Raw output differs only in key order — `extends` makes tsc 5.9.3 emit base options first — so normalization is recursive key sort; all six canonicalized diffs are empty. PASS.
2. `bun run hooks:typecheck`, `hooks:typecheck:state-fixtures`, `skills:typecheck`, `fingerprint:typecheck`, `ahrefs:typecheck`: all exit 0 with 0 `error TS` lines before and after (baseline captured at base 3d2c2b987). PASS.
3. `bun run hooks:parity` (13 pass, 0 fail) and `bun run contracts:verify` (ok; pre-existing `test-audit-backlink-portfolio` outputs_written warnings) exit 0. PASS.

## Evidence

- Baseline + after `--showConfig` captures and raw diffs: `.temp/tsconfig-base-baseline/` (`tsconfig.<name>.json`, `after-tsconfig.<name>.json`, `diff-tsconfig.<name>.txt` — reorder only, 690–820 bytes each)
- Canonicalized (sorted-keys) diffs, all empty: `.temp/tsconfig-base-baseline/semdiff-tsconfig.<name>.txt`; independently re-verified by B with a second canonicalizer — all six IDENTICAL
- Typecheck before/after logs: `.temp/tsconfig-base-baseline/typechecks.txt`, `typechecks-after.txt` (all exit=0 errorTS=0)
- Changed-test command (`AKROGON_BASE=3d2c2b9870c77b5b578c4bad92d54f17c8487d53 bun run hooks:parity && bun run contracts:verify`): exit 0
- Full suite as B: `bun run hooks:selftest` — 1373 pass, 0 fail across 94 files
- Blocking checks as B: `bun run hooks:parity` 13 pass 0 fail; `bun run contracts:verify` ok

## Nits

- Raw `--showConfig` is not byte-identical under `extends` (base options emit first). The done-criterion's "normalized" reading is satisfied; byte-identical is not achievable for any shared-base layout.

## Known limitations

- `tsconfig.base.json` is not in `admin-fetchmerge`'s `PROTECTED_ROOT_ARTIFACTS`, so a future framework update shipping it gets no provenance-resolved merge. Recorded in plan; outside this leaf's surface.
- `checksums.json` not regenerated: it covers only `.claude/hooks/**/*.ts`, untouched by this leaf.

## Unverified criteria

None.
