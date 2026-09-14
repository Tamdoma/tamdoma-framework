# Brief: checksum-registry-io

## What
In `.claude/hooks/infrastructure/checksum-utils.ts` (the `.spec/checksums.json` runtime registry, not the hook-source manifest) `verifyAll` iterates the registry it already loaded through a shared `verifyAgainstEntry` helper also used by `verifyChecksum`, and `updateChecksum` and `updateContentChecksum` share one store helper for load, path normalization, timestamp and save.

## Why
Audit P4, S20: F+1 registry reads for F files and duplicated writer steps.

## Done-criteria
1. A test with three registered files and an fs spy shows one registry read per `verifyAll`.
2. `verifyAll` order, counters and read-error classification are unchanged; `updateChecksum` still removes old content metadata and `updateContentChecksum` still records type and sections; byte-versus-string length convention, return values and timestamp sequencing are asserted.
3. Exported signatures unchanged; the CLI branch still works.
4. `bun run hooks:parity` and `bun run contracts:verify` pass.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
