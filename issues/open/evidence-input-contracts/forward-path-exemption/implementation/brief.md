# Implementation brief: forward-path-exemption

## 1. Goal

Narrow the forward-path exemption in `validateManifestInput` so a required `type: path` input skips the existence check only when (a) a strictly earlier route subroutine declares that exact file-shaped `outputs_written` path, (b) the key is in `absentByDecision`, or (c) the input's normalized value equals the normalized declared `outputs.deliverable_dir`. Implements plan decisions D1-D7. Outcome: code matches `handoff-schema.md:178`.

## 2. Acceptance criteria

1. Nonexistent required file inside `deliverable_dir` with no producer → validation fails naming the file.
2. Nonexistent file under a directory-shaped earlier producer → fails.
3. Exact file declared only by a later producer → fails.
4. Sibling file of an exact earlier file producer → fails.
5. Exact earlier file producer → passes without the file existing.
6. Input equal to `deliverable_dir` in either spelling (trailing slash, leading-slash framework form) → passes.
7. A shipped multi-entry route with an exact earlier file producer still validates without the file existing.
8. Every shipped-flow fixture that relied on the directory exemption is corrected by declaration change (never by creating the required file) and listed in the report.
9. `bun run hooks:selftest` and `bun run hooks:typecheck` exit 0 (B runs these; worker runs section 7 commands).

## 3. Read-first list

- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveInPhaseInputProvenance` :337-362, `validateManifestInput` :841-874, `validateForwardPathInput` :776-782
- `.claude/hooks/infrastructure/subroutine-registry.ts` — `declaredOutputShape`/`normalizeDeclaredOutputPath`/`outputPathSatisfiesDeclaredPath` :74-97
- `.claude/hooks/infrastructure/path-security.ts` — `normalizeRepoRelativePath` :11-13 (already imported in the validator)
- `.claude/workflow/orchestrator/handoff-schema.md` :178 and :196-204 — the contract being matched
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — provenance fixtures/tests :3868-4028, `blueprint-output-declarations` shipped suite :5040-5350
- Leaf `plan.md` and this skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- `validate-handoff-schema.ts` `resolveInPhaseInputProvenance`: add `candidate.shape === 'file'` to the provenance match (file shape already means exact normalized equality inside `outputPathSatisfiesDeclaredPath`).
- `validate-handoff-schema.ts` `validateManifestInput`: replace `outputPathSatisfiesDeclaredPath(deliverableDir, 'directory', value)` with `normalizeRepoRelativePath(value) === normalizeRepoRelativePath(deliverableDir)`.
- `validate-handoff-schema.test.ts`: invert the directory-provenance test at :3933; add the six cases from criteria 1-6; correct any shipped-flow fixtures that relied on the exemption.

Interfaces: reuse `normalizeRepoRelativePath` (imported at validator :24), `DeclaredOutputShape`, `outputPathSatisfiesDeclaredPath`. No new interfaces.

## 5. Do-not, reasons and exceptions

- Do not touch `validateSubroutineOutputParity` (:298) — its `deliverableDir` descendant check is output coverage, not the input exemption.
- Do not touch `subroutine-registry.ts` helpers or `pretool-skill.ts` — the mkdir owner stays as designed.
- Do not change `absentByDecision`, `consideredOutputs` diagnostics, or `validateForwardPathInput`.
- Do not fix a failing shipped-flow fixture by creating the required file — correct the declaration (exact file-shaped `outputs_written` on a strictly earlier subroutine, or a corrected input value).
- Do not write any file under `issues/` in the worktree — leaf artifacts live only in the registered checkout.
- If a shipped fixture cannot be corrected by declaration change, return a mismatch with evidence instead of widening scope; the exception is a revised brief from B.

Restated: the parity check, registry helpers, pretool mkdir, absentByDecision and forward-path validator are out of scope; fixture fixes are declaration-only; worktree `issues/` writes are forbidden; scope conflicts return as mismatches pending a revised brief.

## 6. Ordered steps

1. Write the failing tests first: update the directory-provenance test at :3933 to assert no provenance and a validation failure; add cases for criteria 1-6 using the existing `writeProvenanceSubroutine`/`makeProvenanceHandoff`/`routeFixtureContext` fixtures (add a route entry to `writeRouteFixtureSkill` only if a case needs a new producer/consumer arrangement). Run `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` and record red output. Note: the `./` prefix is required — a bare path is a name filter that runs zero tests green.
2. Apply the two code edits in section 4.
3. Rerun the validator test file; record green output.
4. For each shipped-flow fixture newly failing (likely inside `blueprint-output-declarations` or the seo-analysis honest-dispatch test), correct the declaration per section 5 and rerun until green. Record each corrected fixture and its declaration change.
5. Run the section 7 command; record output.

Advisory size: 2 files, under 30 turns.

## 7. Commands

```
bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts
AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All criteria 1-8 verified with pasted command output; corrected shipped-flow fixtures listed with their declaration changes; limitations explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
