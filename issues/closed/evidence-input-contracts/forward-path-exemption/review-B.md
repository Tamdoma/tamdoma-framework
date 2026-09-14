# Review B: forward-path-exemption

Base: 1b033431059ad5a9fb4ff483c9bf68164ba5acec
Reviewed head: 8953dc757 (leaf branch `forward-path-exemption`)

## Scope reviewed

- `.claude/hooks/validation/validate-handoff-schema.ts` — 2-line behavioral change: `candidate.shape === 'file'` guard in `resolveInPhaseInputProvenance`; `normalizeRepoRelativePath` equality replacing the `deliverable_dir` descendant check in `validateManifestInput`.
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — inverted directory-provenance test, new `provenance-consumer-only` route, five new tests.

## Verification evidence

- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 273 pass, 0 fail (red before edits: 3 fail).
- `bun run hooks:selftest` — 1334 pass, 0 fail across 91 files.
- `bun run hooks:typecheck` — exit 0.
- `AKROGON_BASE=1b033431059ad5a9fb4ff483c9bf68164ba5acec bun run hooks:parity` — 13 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).

## Criteria check

- Six validation cases (brief done-criterion 1): all present as tests with stated outcomes — no-producer-inside-deliverable_dir fails naming the file, directory-shaped producer fails, later producer fails, sibling file fails, exact earlier file producer passes, deliverable_dir equality passes in both spellings.
- Multi-entry route with exact earlier file producer (criterion 2): covered by `blueprint-output-declarations` suite and the seo-analysis honest-dispatch test, both green.
- Corrected shipped-flow fixtures (criterion 3): none needed; verified `earlierDeclaredOutput` already returns file-shaped outputs only and `fixturePath` materializes directories, so no fixture relied on the exemption. Recorded in leaf-log.
- selftest/typecheck (criterion 4): exit 0, evidence above.
- No AREA.md in the diff; no doc/index updates owed. `handoff-schema.md:178` already states the narrowed contract — code now matches it.

## Findings

None. The change is the minimal expression of the locked design: file-shape guard reuses the existing helper's exact-equality semantics, and `normalizeRepoRelativePath` (already imported) covers trailing-slash and leading-slash spellings without new code. Parity check, registry helpers, pretool mkdir, `absentByDecision` and `validateForwardPathInput` correctly untouched.

## Verdict

ready
