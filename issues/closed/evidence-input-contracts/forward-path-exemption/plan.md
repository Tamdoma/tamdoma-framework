# Plan: forward-path-exemption

Debate off (`debate: "no"`); synthesized directly from brief.md and design.md.

## Decisions

- D1: In `resolveInPhaseInputProvenance` (`validate-handoff-schema.ts:357-362`), a candidate grants provenance only when `candidate.shape === 'file'` and `outputPathSatisfiesDeclaredPath(candidate.substitutedPath, candidate.shape, value)` holds. File shape already means exact normalized equality inside the helper; the added shape check removes the directory-descendant exemption. The producer-precondition exclusion (`requiredInputs.slice(0, producerIndex + 1)`) stays unchanged.
- D2: In `validateManifestInput` (`:866-870`), the `deliverableDir` branch becomes normalized equality: `normalizeRepoRelativePath(value) === normalizeRepoRelativePath(deliverableDir)`. This helper strips leading and trailing slashes, so `/.spec/x/`, `.spec/x/`, and `.spec/x` spellings compare equal. Descendants of `deliverable_dir` no longer qualify.
- D3: `absentByDecision` branch and `consideredOutputs` diagnostics are unchanged; `consideredOutputs` still lists every earlier candidate for the error message.
- D4: `validateForwardPathInput` is unchanged; forward-path inputs still skip existence. Only membership in the forward set narrows.
- D5: `validateSubroutineOutputParity` (`:298`) keeps `outputPathSatisfiesDeclaredPath(deliverableDir, 'directory', ...)` — that is coverage of declared outputs, not the input exemption. `subroutine-registry.ts` helpers and `pretool-skill.ts` mkdir are untouched.
- D6: The test at `validate-handoff-schema.test.ts:3933` (`directory-shaped earlier declaration grants provenance`) inverts: a directory-shaped earlier declaration must not grant provenance, and the consumer's nonexistent `findings_path` must fail validation.
- D7: Shipped-flow fixtures that relied on the exemption are fixed by correcting declarations (exact file-shaped `outputs_written` on a strictly earlier subroutine, or a corrected input value), never by creating the required file. Each corrected fixture and its declaration change is listed in the leaf report (done-criterion 3).

## Read-first

- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveInPhaseInputProvenance` :337-362, `validateManifestInput` :841-874, `validateForwardPathInput` :776-782
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `declaredOutputShape`/`normalizeDeclaredOutputPath`/`outputPathSatisfiesDeclaredPath` :74-97
- `.claude/hooks/infrastructure/path-security.ts` — `normalizeRepoRelativePath` :11-13 (already imported)
- `.claude/workflow/orchestrator/handoff-schema.md` — blocking-error row :178 and Input Verification rules :196-204 (the contract being matched)
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — provenance fixtures/tests :3868-4028, `blueprint-output-declarations` shipped-flow suite :5040-5350
- `brief.md`, `design.md` in this leaf

## Interfaces

No new interfaces. Reuse `normalizeRepoRelativePath` (imported at :24), `DeclaredOutputShape`, `outputPathSatisfiesDeclaredPath`.

## Ordered checklist

1. Edit `resolveInPhaseInputProvenance`: add the `candidate.shape === 'file'` guard to the provenance match.
2. Edit `validateManifestInput`: replace the `outputPathSatisfiesDeclaredPath(deliverableDir, 'directory', value)` descendant check with the normalized-equality check.
3. Update tests: invert the directory-provenance test (D6); add the six brief cases —
   a. nonexistent required file inside `deliverable_dir`, no producer → fails naming the file;
   b. nonexistent file under a directory-shaped earlier producer → fails;
   c. exact file declared only by a later producer → fails;
   d. sibling file of an exact earlier file producer → fails;
   e. exact earlier file producer → passes;
   f. input equal to `deliverable_dir` in both spellings (trailing slash, leading-slash framework form) → passes.
4. Run `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` (the `./` prefix is required; bare path is a name filter that runs zero tests green). For each shipped-flow fixture newly failing, apply D7 and record it.
5. Run `bun run hooks:selftest` and `bun run hooks:typecheck`; both must exit 0.

## Acceptance criteria

1. All six cases in checklist item 3 pass with the stated outcomes.
2. A shipped multi-entry route with an exact earlier file producer still validates without the file existing (covered by the `blueprint-output-declarations` suite and the seo-analysis honest-dispatch test, whose `deliverable_dir` input exercises case f).
3. The leaf report lists every corrected shipped-flow fixture with the declaration change made.
4. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0.

## Open limitation

A required path input that a subroutine produces but never declares as an exact file-shaped `outputs_written` now fails at dispatch even when it sits inside `deliverable_dir`. That is the intended behavior change: the fix is declaring the producer, not recreating the exemption.

## Dependencies

None.
