# Brief: extension-schema-reuse

## What
`readExtensionRegistry` in `.claude/hooks/infrastructure/extension-registry.ts` parses `.claude/schemas/extension.schema.yaml` at most once per registry read and shares it with every `validateExtensionManifest` call, loading it lazily on the first object manifest so a missing schema with zero extensions, a malformed manifest or a non-object manifest behave exactly as today.

## Why
Audit P3: the schema YAML is re-read and re-parsed for every extension directory.

## Done-criteria
1. A test with two valid extensions and an fs spy shows one schema read per `readExtensionRegistry` call.
2. Negative cases keep their current results: no extensions plus missing schema (no throw), non-object manifest plus missing schema, valid object plus missing schema (current error). Each is asserted in `.claude/hooks/tests/extension-verify-gates.test.ts`.
3. `validateExtensionManifest` remains exported with a compatible signature.
4. `bun run hooks:parity` and `bun run contracts:verify` pass.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after rebase; `.claude/hooks/checksums.json` matches the committed bytes of every touched file.

Credentials: none. This leaf reads no env value, key or login.
