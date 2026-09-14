# Review: extension-schema-reuse (slot B)

Base: `e29d584ffbb395ad83ed6921bfbd87a60024363c`
Reviewed head: `4db3111f3` — `extension-schema-reuse: load extension schema once per registry read`

## Scope inspected

Full diff base→head: `extension-registry.ts` (+17/−2), `extension-verify-gates.test.ts` (+82/−2), `checksums.json` (regenerated). No `AREA.md` files in the diff; no docs/index pointers affected.

## Criteria check

1. One schema read per `readExtensionRegistry` call — spy test present, filters `readFileSync` calls ending in `extension.schema.yaml`, asserts exactly 1 with two valid extensions. Verified green at head (19 pass). Red evidence recorded in brief (2 reads before fix).
2. Three negative behaviors preserved — tests assert: empty root + missing schema → no throw, 0 findings; non-object manifest + missing schema → `manifest must be a YAML mapping` finding; valid object + missing schema → throws `Could not load extension schema`. Implementation keeps the `!isRecord` early return before any schema load, and `readExtensionRegistry` only loads when `isRecord(parsed.data)`. Correct.
3. `validateExtensionManifest` exported, 4-arg compatible — trailing optional `schema?: ExtensionSchema`; direct 4-arg call tested. Only other caller is `readExtensionRegistry` itself; `phase-actor.ts` uses `readExtensionRegistry` only, untouched.
4. `hooks:parity` 13 pass exit 0; `contracts:verify` ok exit 0 (worker evidence, re-verified parity earlier this session).
5. `checksums.json` regenerated last — re-ran `generate-checksums.ts` at head; only `_generated` timestamp differs, all file hashes match committed bytes.

## Findings

None. No Fix, no Nit.

- Laziness is per-call as designed; `??=` inside `validateExtensionManifest` preserves the standalone-call path.
- Spy restored in `finally`; temp roots registered in `cleanupPaths`.
- No mocks of the unit under test; tests exercise real fs trees.
- Known pre-existing failure (not a finding): `write-lane-reachability.test.ts` "spawned Bash hook allows canonical assignment-prefixed writes" times out at 5s on base `e29d584ff` with the change stashed — environmental, unrelated (spawned hook does not import extension-registry).

## Verification evidence

- `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` at head: 19 pass, 0 fail.
- `bun test ./.claude/hooks/tests/phase-actor.test.ts`: 34 pass, 0 fail (worker + B).
- `bun run hooks:parity`: 13 pass, exit 0. `bun run contracts:verify`: contracts ok, exit 0.
- `bun .claude/hooks/scripts/generate-checksums.ts` at head: hashes identical to committed `checksums.json`.

## Verdict

ready
