# Leaf log: forward-path-exemption

## Outcome

The forward-path exemption in `validateManifestInput` now matches `handoff-schema.md:178`: a required `type: path` input skips the existence check only when a strictly earlier route subroutine declares that exact file-shaped `outputs_written` path, the key is in `absentByDecision`, or the input's normalized value equals the normalized `outputs.deliverable_dir`. Directory-shaped earlier producers and `deliverable_dir` descendants no longer qualify.

## Changed files and reasons

- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveInPhaseInputProvenance` requires `candidate.shape === 'file'` before `outputPathSatisfiesDeclaredPath` can grant provenance (D1); `validateManifestInput` replaces the `deliverable_dir` directory-descendant check with `normalizeRepoRelativePath(value) === normalizeRepoRelativePath(deliverableDir)` (D2). Parity check, registry helpers, pretool mkdir, `absentByDecision` and `validateForwardPathInput` untouched (D3-D5).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — inverted the directory-provenance test (D6); added `provenance-consumer-only` route; added five tests covering brief criteria 1, 3, 4, 5, 6 (criterion 2 is the inverted directory test).

## Corrected shipped-flow fixtures

None needed. `blueprint-output-declarations` passed unchanged: `earlierDeclaredOutput` already returns only file-shaped declared outputs and `fixturePath` materializes directories on disk. The seo-analysis honest-dispatch test passed unchanged: `validation/spider-findings-ingest` declares the exact file `[deliverable_dir]/findings.json` strictly before `validation/spider-findings-triage` consumes `findings_path`, and its `deliverable_dir` input equals `outputs.deliverable_dir` under normalized equality.

## Tests run

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — red before edits (3 fail: directory-provenance inversion, no-producer-inside-deliverable_dir, deliverable_dir-equality spellings), green after: 273 pass, 0 fail.
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings on test-audit-backlink-portfolio outputs_written shapes; untouched).
- `bun run hooks:selftest` — 1334 pass, 0 fail across 91 files.
- `bun run hooks:typecheck` — exit 0.

## Known limitations

- A required path input produced but never declared as an exact file-shaped `outputs_written` now fails at dispatch even inside `deliverable_dir`. Intended per plan open limitation; the fix is declaring the producer.

## Unverified criteria

None.
