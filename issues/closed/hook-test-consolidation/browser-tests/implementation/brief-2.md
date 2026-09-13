# Sub-brief 2: pack-registry owner fold

## 1. Goal

Create `.claude/hooks/tests/pack-registry.test.ts` holding all 63 cases from `browser-pack-schema.test.ts`, verbatim (plan D2, D4). Delete the input file.

## 2. Acceptance criteria

1. `pack-registry.test.ts` exists with all 63 `test()` cases from `browser-pack-schema.test.ts`, including the fixture-pack round-trip block with its `beforeAll`/`afterAll` and `invalidateCache()` calls intact.
2. `browser-pack-schema.test.ts` is deleted.
3. `bun test .claude/hooks/tests/pack-registry.test.ts` passes from repo root.

## 3. Read-first list

- `issues/open/hook-test-consolidation/browser-tests/{plan.md,implementation/brief.md}`
- `.claude/hooks/tests/browser-pack-schema.test.ts` (673 lines, the whole file moves)
- `.claude/hooks/infrastructure/pack-registry.ts` (import surface only)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- The file is effectively a rename plus header comment update: keep every import, helper, fixture constant, `beforeAll`/`afterAll`, and `test()` body verbatim; drop only `console.log` banner lines.
- `FIXTURE_PACK_DIR` writes under `process.cwd()/.claude/browser-packs/` — keep verbatim (recorded open limitation in the plan).
- `git rm` the input.

## 5. Do-not, reasons and exceptions

- Do not touch `blueprint-pack-refs.test.ts`, `registry-path-normalization.test.ts`, `browser-packs-phase-field.test.ts` or any other file — sibling-leaf inputs; shared-owner folding happens at merge.
- Do not change the fixture-pack write location or add `resetHookState` — semantics preserved verbatim.
- Return a mismatch with evidence instead of changing scope; exception is a revised brief from B.

Restated: sibling files are out of scope because their leaves own them; the only authorized deviation is a revised brief.

## 6. Ordered steps

1. Create `pack-registry.test.ts` from `browser-pack-schema.test.ts` per section 4; `git rm` input (criteria 1–2).
2. Run `bun test .claude/hooks/tests/pack-registry.test.ts` from repo root (criterion 3).
3. Run the changed-test command below once.

Advisory: ~2 files, under 15 turns.

## 7. Commands

`AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775 bun run hooks:parity && bun run contracts:verify` from repo root, plus `bun test .claude/hooks/tests/pack-registry.test.ts`.

## 8. Done-when, evidence and report

All three criteria green with pasted `bun test` output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
