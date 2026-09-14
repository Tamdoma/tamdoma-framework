# Review A: extension-schema-reuse

Base: e29d584ffbb395ad83ed6921bfbd87a60024363c
Head: 4db3111f3 (branch extension-schema-reuse)
Debate: off (`debate: "no"`), no positions/rebuttals expected.

## Verified

- Criterion 1: `extension schema loads once per registry read` builds a two-extension temp tree, spies `fs.readFileSync`, filters calls ending `extension.schema.yaml`, asserts exactly 1. Spy restored in `finally`. Pass.
- Criterion 2: three negative tests present and pass — empty root + missing schema (no throw), list manifest + missing schema (mapping finding, no throw), valid manifest + missing schema (throws `Could not load extension schema`).
- Criterion 3: `validateExtensionManifest` still exported; optional 5th param keeps 4-arg calls working; direct-call test passes.
- Criterion 4: `bun run hooks:parity` 13 pass exit 0; `bun run contracts:verify` ok exit 0 (warnings pre-existing, unrelated files).
- Criterion 5: `checksums.json` hashes match committed bytes of both touched files (sha256 recomputed). Not self-listed; generator excludes it.

## Live-surface check

- `readExtensionRegistry` loads schema behind `isRecord(parsed.data)` guard, so non-object manifests never trigger a schema read — laziness preserved exactly as the brief requires.
- `schema ??= loadExtensionSchema(root)` inside `validateExtensionManifest` preserves standalone 4-arg behavior including the throw on missing schema.
- `phase-actor.ts` (lines 449, 470) calls `readExtensionRegistry` with no signature change needed; its test file passes 34/34.
- No AREA.md files in the diff; no fixture trees added (inline `mkdtempSync` per plan D4). Diff touches only the two owned files plus generated `checksums.json`.
- fs spy counts reads only; the unit under test is not mocked.

## Findings

None.

## Verdict

ready

## Merge evidence (slot A)

Rebased onto origin/main `0d213d631` (state-core-trims). Conflict: `.claude/hooks/checksums.json` only — resolved by taking the upstream file, then regenerating with `generate-checksums.ts` post-rebase and amending; hashes verified to match committed bytes of both touched files. New head `726d22144`.

Post-rebase checks (AKROGON_BASE=0d213d6311610e380aa54142e96f39080f03858a):
- `bun run hooks:parity` — 13 pass, 0 fail, exit 0
- `bun run contracts:verify` — ok, exit 0 (warnings pre-existing, unrelated files)
- `bun run hooks:selftest` — 1355 pass, 0 fail (the write-lane timeout noted in the implementation report does not reproduce on this base)

Second push attempt: first push rejected non-fast-forward (gate-surface-prune landed `5b3e0df22`). Rebased again — same checksums.json-only conflict, same resolution (upstream file + post-rebase regeneration + amend). New head `62a3773f3`. Checks rerun on AKROGON_BASE=5b3e0df2: parity 13/13, contracts ok, selftest 1344/1344. Push `5b3e0df22..62a3773f3` fast-forward succeeded.
