# Plan: extension-schema-reuse

Debate off (`debate: "no"`); synthesized directly from brief and locked design.

## Decisions

- D1 — Lazy per-read schema load. In `readExtensionRegistry`, hold `let schema: ExtensionSchema | undefined` and populate it with `schema ??= loadExtensionSchema(root)` guarded by `isRecord(parsed.data)`, immediately before the `validateExtensionManifest` call. One parse per registry read, loaded on the first object manifest only.
- D2 — `validateExtensionManifest` gains a trailing optional parameter `schema?: ExtensionSchema`. Body keeps the `!isRecord(raw)` early return first, then resolves `schema ?? loadExtensionSchema(root)`. Existing 4-arg callers behave exactly as today; export and arity are unchanged.
- D3 — Laziness preserves the three negative behaviors verbatim: zero extensions + missing schema → no throw; non-object manifest + missing schema → `manifest must be a YAML mapping` finding, no throw (schema never loaded); object manifest + missing schema → current `Could not load extension schema` throw.
- D4 — New tests go in `.claude/hooks/tests/extension-verify-gates.test.ts` using inline `mkdtempSync` fixture trees, not new files under `tests/fixtures/`. The leaf owns exactly two files; fixture trees would add unowned paths. Missing-schema cases are trivial inline: don't write the schema file. For the positive case, copy the real `.claude/schemas/extension.schema.yaml` into the temp root, matching `setupFixture`.
- D5 — Read counting uses `spyOn(fs, 'readFileSync')` (verified working under bun:test), filtering `spy.mock.calls` for paths ending in `extension.schema.yaml`. Restore the spy in a `finally` so a failed assertion cannot leak the mock into sibling tests.
- D6 — Prove criterion 3 directly: import `validateExtensionManifest` in the test file and call it with a non-record manifest, asserting the mapping finding.
- D7 — `bun .claude/hooks/scripts/generate-checksums.ts` is the last write before the final commit and is rerun after any rebase; checksums are generated from committed bytes, never hand-edited.

## Read-first

- `.claude/hooks/infrastructure/extension-registry.ts` — target; `loadExtensionSchema` at ~line 240, `validateExtensionManifest` export, `readExtensionRegistry` loop.
- `.claude/hooks/tests/extension-verify-gates.test.ts` — test home; `setupFixture`/`copyDir`/`cleanupPaths`/`afterAll` patterns to reuse.
- `.claude/schemas/extension.schema.yaml` — real schema copied into the positive temp fixture.
- `.claude/hooks/infrastructure/phase-actor.ts` — consumer of `readExtensionRegistry` (lines 449, 470); untouched, confirms no signature break.
- `.claude/hooks/scripts/generate-checksums.ts` — final write; hashes every `.ts` under `.claude/hooks/` except `scripts/`.

## Interfaces

No new exports. Changed signature:

```ts
export function validateExtensionManifest(
  raw: unknown,
  root: string,
  manifestPath: string,
  extensionId: string,
  schema?: ExtensionSchema
): ExtensionRegistryFinding[]
```

## Checklist (file → criterion)

1. `.claude/hooks/infrastructure/extension-registry.ts` — apply D1+D2. Criteria 1, 2, 3.
2. `.claude/hooks/tests/extension-verify-gates.test.ts` — add: (a) two-valid-extensions temp tree + fs spy asserting exactly one `extension.schema.yaml` read per `readExtensionRegistry` call (criterion 1); (b) three negative cases from D3 (criterion 2); (c) direct `validateExtensionManifest` call (criterion 3).
3. Run `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` and `bun test ./.claude/hooks/tests/phase-actor.test.ts` — `./` prefix required (lesson: bare path is a name filter that runs zero tests green).
4. Run `bun run hooks:parity` and `bun run contracts:verify` (criterion 4).
5. Run `bun .claude/hooks/scripts/generate-checksums.ts` as the last write; `.claude/hooks/checksums.json` must match committed bytes of both touched files (criterion 5).

## Acceptance criteria

1. Spy test: two valid extensions, one `readExtensionRegistry` call → exactly one schema-file read.
2. Negative cases asserted in `extension-verify-gates.test.ts`: no extensions + missing schema (no throw); non-object manifest + missing schema (mapping finding, no throw); valid object + missing schema (throws `Could not load extension schema`).
3. `validateExtensionManifest` exported, callable with the original four arguments.
4. `bun run hooks:parity` and `bun run contracts:verify` exit 0.
5. `checksums.json` regenerated last and matches committed bytes.

## Open limitation

The schema is still read and parsed once per `readExtensionRegistry` call; cross-call caching is explicitly excluded by the design. `phase-actor.ts` calls the registry twice (lines 449, 470), so a full phase-actor pass still parses the schema twice — out of scope here.
