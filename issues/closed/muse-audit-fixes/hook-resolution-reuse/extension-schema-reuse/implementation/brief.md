# Implementation brief: extension-schema-reuse

## 1. Goal

`readExtensionRegistry` parses `.claude/schemas/extension.schema.yaml` at most once per call and shares it with every `validateExtensionManifest` call, loading lazily on the first object manifest. Plan decisions D1–D7.

## 2. Acceptance criteria

1. Spy test: two valid extensions, one `readExtensionRegistry` call → exactly one `extension.schema.yaml` file read.
2. Negative cases asserted in `extension-verify-gates.test.ts`: (a) no extensions + missing schema → no throw; (b) non-object manifest + missing schema → `manifest must be a YAML mapping` finding, no throw; (c) valid object manifest + missing schema → throws `Could not load extension schema`.
3. `validateExtensionManifest` exported, callable with the original four arguments.
4. `bun run hooks:parity` and `bun run contracts:verify` exit 0.
5. `bun .claude/hooks/scripts/generate-checksums.ts` is the last write; `.claude/hooks/checksums.json` matches committed bytes of both touched files.

## 3. Read-first

- `.claude/hooks/infrastructure/extension-registry.ts` — target; `loadExtensionSchema` ~line 240, `validateExtensionManifest`, `readExtensionRegistry` loop.
- `.claude/hooks/tests/extension-verify-gates.test.ts` — test home; reuse `mkdtempSync`/`copyDir`/`cleanupPaths`/`afterAll` patterns.
- `.claude/schemas/extension.schema.yaml` — real schema copied into the positive temp fixture.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

`.claude/hooks/infrastructure/extension-registry.ts`:
- `validateExtensionManifest` gains trailing optional param `schema?: ExtensionSchema`. Keep the `!isRecord(raw)` early return first, then `schema ??= loadExtensionSchema(root)`. Export and arity unchanged for existing 4-arg callers.
- `readExtensionRegistry`: hold `let schema: ExtensionSchema | undefined`; populate `schema ??= loadExtensionSchema(root)` guarded by `isRecord(parsed.data)` immediately before the `validateExtensionManifest` call; pass `schema` as the 5th arg.

`.claude/hooks/tests/extension-verify-gates.test.ts`: add tests per criteria 1–3 using inline `mkdtempSync` trees (no new files under `tests/fixtures/`). Positive case copies the real `.claude/schemas/extension.schema.yaml` into the temp root like `setupFixture` does. Read counting: `spyOn(fs, 'readFileSync')` from `bun:test`, filter `spy.mock.calls` for paths ending in `extension.schema.yaml`, restore in `finally`. Criterion 3: import `validateExtensionManifest`, call with a non-record manifest, assert the mapping finding.

Signature:

```ts
export function validateExtensionManifest(
  raw: unknown,
  root: string,
  manifestPath: string,
  extensionId: string,
  schema?: ExtensionSchema
): ExtensionRegistryFinding[]
```

## 5. Do-not, reasons and exceptions

- Do not touch `phase-actor.ts` or any other file — the leaf owns exactly the two files above; phase-actor confirms no signature break.
- Do not cache the schema across `readExtensionRegistry` calls — excluded by design; per-read only.
- Do not add fixture trees under `tests/fixtures/` — unowned paths; inline `mkdtempSync` only.
- Do not hand-edit `checksums.json` — generated from committed bytes only.
- Do not commit anything under `issues/` — leaf branches carry code only.
- Do not change scope or an interface — return a mismatch with evidence to B instead; the exception is a revised brief from B authorizing it.

Reasons restated: two owned files only, per-read laziness preserves the three negative behaviors verbatim, generated checksums must match committed bytes, and scope/interface changes require a revised brief from B.

## 6. Ordered steps

1. Write the new tests in `extension-verify-gates.test.ts` first (criteria 1–3). Run `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` — the spy test must be RED (2 schema reads today); negative/direct-call tests may pass already.
2. Apply the `extension-registry.ts` changes (criteria 1–3). Rerun the same test file — all green.
3. Run `bun test ./.claude/hooks/tests/phase-actor.test.ts` — green (untouched consumer).
4. Run the section-7 changed-test command (criterion 4).
5. Run `bun .claude/hooks/scripts/generate-checksums.ts` as the last write (criterion 5). Do not commit; B commits.

Advisory size: 2 files, under 15 turns.

## 7. Commands

```sh
AKROGON_BASE=e29d584ffbb395ad83ed6921bfbd87a60024363c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted module tests (run from the worktree root, `./` prefix required — a bare path is a name filter that runs zero tests green):

```sh
bun test ./.claude/hooks/tests/extension-verify-gates.test.ts
bun test ./.claude/hooks/tests/phase-actor.test.ts
```

## 8. Done-when, evidence and report

All five criteria verified with pasted command output: red-then-green spy test, three negative cases, direct 4-arg call, parity/contracts exit 0, checksums regenerated last.

Changed files and reasons: `.claude/hooks/infrastructure/extension-registry.ts` (lazy per-read schema, optional 5th param on `validateExtensionManifest`); `.claude/hooks/tests/extension-verify-gates.test.ts` (spy test + 3 negative cases + direct 4-arg call); `.claude/hooks/checksums.json` (regenerated last). Committed as `4db3111f3` on branch `extension-schema-reuse`.
Tests run: `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` — RED before fix (`Expected: 1 Received: 2`), 19 pass after; `bun test ./.claude/hooks/tests/phase-actor.test.ts` — 34 pass; `bun run hooks:parity` — 13 pass, exit 0; `bun run contracts:verify` — ok, exit 0; `bun .claude/hooks/scripts/generate-checksums.ts` — wrote 202 checksums, last write.
Known limitations: `bun run hooks:selftest` has one pre-existing failure on base commit `e29d584ff` — `write-lane-reachability.test.ts` "spawned Bash hook allows canonical assignment-prefixed writes" times out at 5s; verified failing on stashed base, unrelated to this change (the spawned hook never imports extension-registry). Schema still parses once per `readExtensionRegistry` call; cross-call caching excluded by design.
Unverified criteria: none
