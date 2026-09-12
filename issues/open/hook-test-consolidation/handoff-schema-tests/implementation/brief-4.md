# Brief 4: delete inputs, regenerate checksums, leaf-log mapping, verify

## 1. Goal

Delete the 13 folded input files, regenerate `.claude/hooks/checksums.json`, write the input→owner mapping with case counts into the leaf log, and run full verification. Plan D5/D8.

## 2. Acceptance criteria

1. None of the 13 input file names remain under `.claude/hooks/tests/`: `handoff-schema-conformance`, `handoff-schema-delta`, `handoff-schema-ownership`, `handoff-schema-subroutine-contracts`, `handoff-schema-verified-inputs`, `handoff-schema-when-mode`, `validate-handoff-schema-invariants`, `input-manifest-vocabulary`, `fixture-consumer-state-isolation`, `blueprint-output-declarations`, `effective-phases`, `workspace-pathing-migration`, `workspace-state-scoping` (all `.test.ts`).
2. `bun run hooks:selftest` exits 0 — every case now runs inside its owner file.
3. `.claude/hooks/checksums.json` regenerated via `bun .claude/hooks/scripts/generate-checksums.ts`; `bun run hooks:verify` passes.
4. The leaf log records the input-file → owner-file mapping with the per-file case count before and after (done-criterion 2).
5. `bun run hooks:parity`, `bun run contracts:verify` exit 0.

## 3. Read-first list

- `issues/open/hook-test-consolidation/handoff-schema-tests/plan.md` D5/D8
- `.claude/hooks/scripts/generate-checksums.ts`
- The owner files produced by briefs 1–3
- `ponytail.md`

## 4. Change list and needed interfaces

- `git rm` the 13 input files.
- Regenerate `checksums.json` (it pins hook file hashes; test files are included).
- Leaf log at `issues/open/hook-test-consolidation/handoff-schema-tests/implementation/leaf-log.md` in the registered checkout — one line per input: `<input> → <owner>(s): N cases before → M after` plus any dropped-duplicate note.

## 5. Do-not

- Do not delete an input whose cases are not all landed in owners — verify the mapping first; a missing case returns a mismatch.
- Do not commit under `issues/`; the leaf log is written in the registered checkout, not the worktree branch.
- Do not regenerate checksums before the deletions — it must reflect the final tree.

## 6. Ordered steps

1. Verify every input's cases are present in owner files (spot-check counts against the mapping).
2. `git rm` the 13 input files.
3. Run `bun .claude/hooks/scripts/generate-checksums.ts`.
4. Run `bun run hooks:selftest`, `bun run hooks:parity`, `bun run contracts:verify`, `bun run hooks:verify`.
5. Write the leaf-log mapping.

Advisory size: 13 deletions, 1 regen, 1 log, under 20 turns.

## 7. Commands

```
AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775 bun run hooks:parity && bun run contracts:verify
bun run hooks:selftest
bun run hooks:verify
```

## 8. Done-when, evidence and report

All inputs deleted, checksums regenerated, full suite + verify green, leaf-log mapping written.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
