# Unit 1 — gather-network-state.ts validator caching

## 1. Goal

Compile each JSON schema validator once per module lifetime in `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts`. Plan decisions D1, D2.

## 2. Acceptance criteria

1. The four module-literal schemas (`personaSchema`, `deploySchema`, `auditSchema`, `dripSchema`, defined at lines ~53-112) are compiled exactly once at module scope; `validateArtifact` uses the already-compiled validator and never constructs `new Ajv2020` or calls `.compile` per call.
2. `validateState` caches the validator for `network-state.schema.json` keyed by resolved file path plus `statSync(path).mtimeMs` and `statSync(path).size`; a file mutation at the same path recompiles.
3. Behavior identical: `ARTIFACT_VALIDATION_FAILED` still carries `${path}:${ajv.errorsText(validate.errors)}`; `validateState` still throws `StatusHalt(haltCodes.networkStateModelVersionDrift, ajv.errorsText(validate.errors))`. Error text unchanged for valid and invalid inputs.
4. A missing `network-state.schema.json` still raises the same error class as today (`StatusHalt` via `skillDataPath`, which throws before stat is consulted — keep `skillDataPath` as the path resolver).
5. Planned test `VALIDATOR_COMPILE_ONCE` in `test/run-fixtures.ts` counts `Ajv2020.prototype.compile` calls across one `runDryRun`; it needs zero compiles for the whole dry run, which also requires the sibling file `preflight.ts` (unit 2, separate worker). In your isolated worktree the case may still report fail because preflight is uncached there — that is expected, record it; everything else must pass.

## 3. Read-first

- `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` — full file, especially :282-286 (`validateArtifact`), :311-316 (`validateState`), the literal schemas :53-112, imports :1-16.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` :182-195 — the existing module-scope cache pattern to mirror.
- `.claude/skills/cast-satellite-status-report/test/run-fixtures.ts` :585-592 (`VALIDATOR_COMPILE_ONCE`), :597-618 (drift block with the warm-cache call).
- `.claude/skills/implement-issue/ponytail.md` if accessible; otherwise: smallest diff, no new helpers, no new files.

## 4. Change list and needed interfaces

Owned paths: `.claude/skills/cast-satellite-status-report/scripts/gather-network-state.ts` only.
Must land first: nothing. Shared test resource: none (fixture network builds under `tmpdir()` per run).
Changes:
- Add one module-scope `const ajv = new Ajv2020({ strict: false, allErrors: true })` (name it following file convention).
- Compile the four literals once at module scope: `const personaValidator = ajv.compile(personaSchema)` etc., or a `Map` keyed by the schema object — pick whichever is the smaller readable diff; the `validateArtifact(path, artifact, schema)` signature stays unchanged, so dispatch the cached validator by schema identity inside it (the four literals are the only callers: `readArtifact`/`readOptionalArtifact` pass them).
- `validateState`: keep `skillDataPath('network-state.schema.json')` as the path source (it throws `StatusHalt(missingInput)` when absent — preserve that). Add a module-scope `Map<string, { mtimeMs: number; size: number; validate: ValidateFunction }>`; on each call `statSync` the path, return the cached validator when mtimeMs and size match, else `readJson`/compile/store. Import `ValidateFunction` type from `ajv/dist/2020` as needed; `statSync` from `node:fs` (already partially imported — extend the existing import).

## 5. Do-not, reasons and exceptions

- Do not touch `preflight.ts` or any other file — unit 2 owns it; same reason the drift harness copies a whole skill dir.
- Do not create a shared helper module — the locked design requires per-call-site caching (no `_shared` helper exists).
- Do not write or edit tests; `VALIDATOR_COMPILE_ONCE` staying red in your worktree because `preflight.ts` still recompiles is expected evidence, not a defect — record the compile counts.
- Do not change error paths, halt codes, or schema contents.
- If anything forces a wider change, return a mismatch with evidence instead of widening scope.

## 6. Ordered steps

Advisory size: 1 file, under 8 turns.
1. Read the file sections listed above.
2. Apply the edits.
3. Run `bun install --frozen-lockfile --backend=copyfile` in your worktree (first command; deps are not installed).
4. Run the targeted command in section 7.
5. Commit only this file's diff.

## 7. Commands

- `bun .claude/skills/cast-satellite-status-report/test/run-fixtures.ts` — all cases green except possibly `VALIDATOR_COMPILE_ONCE` (sibling file still uncached); paste the result lines including the final failure line.

## 8. Done-when, evidence and report

Commit hash, changed files/reasons, tests run with pasted results, limitations, unverified criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
