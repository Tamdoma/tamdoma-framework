# Review B: checksum-registry-io

Base: e29d584ffbb395ad83ed6921bfbd87a60024363c
Reviewed head: 3206a221c (checksum-utils: share verify/store helpers, single registry read in verifyAll)
Diff: `.claude/hooks/infrastructure/checksum-utils.ts` (+66/-36 region), new `.claude/hooks/tests/checksum-utils.test.ts` (265 lines), regenerated `.claude/hooks/checksums.json`.

## Verification evidence

- `bun test ./.claude/hooks/tests/checksum-utils.test.ts`: red before refactor (Expected 1, Received 4 registry reads), 12 pass after — worker report pasted in `implementation/brief.md` workflow, confirmed by full-suite rerun including this file.
- `bun run hooks:parity`: 13 pass. `bun run contracts:verify`: ok (2 pre-existing warnings in an unrelated skill). `bun run hooks:selftest`: 1362 pass on rerun; first run had one 5s timeout in `write-lane-reachability.test.ts` (a spawned-Bash-hook test that imports nothing from checksum-utils and passes standalone in 19.5s — load flake, not a regression).
- Diff read in full; `grep` confirms no production importer of checksum-utils (CLI + tests only), so unchanged exported signatures are trivially satisfied and verified by the signature test.

## Criteria check

1. One registry read per `verifyAll`: met — `verifyAll` calls `loadRegistry()` once and delegates per-entry work to `verifyAgainstEntry`; fs-spy test asserts exactly 1 `checksums.json` read over three files.
2. Order/counters/classification unchanged: met — same `Object.keys` iteration, same MATCH/MODIFIED/MISSING-ERROR mapping; the normalized-key lookup (`registry.files[key.replace(/\\/g,'/')]`) preserves the old `verifyChecksum` lookup semantics for backslash keys while still reading the raw key from disk. Writer semantics met — fresh literal in `storeEntry` drops `type`/`sections` on `updateChecksum`; `updateContentChecksum` stores and returns the same `sections` object; `size` stays `content.length` (multibyte test); `entry.updated` stamped before `saveRegistry` stamps `registry.updated`.
3. Signatures unchanged, CLI works: met — signature arity test plus spawned `bun checksum-utils.ts verify` against a fixture `.spec` exits 0 with correct counts.
4. Blocking checks pass: met (above).
5. Manifest regenerated as last write: met — `checksums.json` diff is only the touched-file hash, the new test entry, and `_generated`.

## Findings

- Nit: `countRegistryReads` in the test carries a manual-patch fallback for `spyOn` that is dead code in this environment (spyOn demonstrably wraps `fs.readFileSync`), and its `return` inside `finally` would swallow an exception thrown by the function under test, reporting a count instead of failing. Harmless here because `verifyAll` does not throw and the brief authorized the fallback; noted for future test authors.

No Fix findings: no wrong behavior, broken contract, or concrete maintainability defect found.

## Verdict

nits
