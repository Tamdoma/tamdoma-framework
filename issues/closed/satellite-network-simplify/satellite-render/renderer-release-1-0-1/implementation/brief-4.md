# Brief-4: variant-test triage + enum inventory entry

## 1. Goal

Move variant tests that assert the running renderer to 1.0.1, keep explicit old-pin proof, and register the new frozen asset surface. Plan decisions: D5-move, D6 (old-pin parse case), D7 (inventory entry).

## 2. Numbered acceptance criteria

- C1: `test/variant-assignment.test.ts`: `loadVariantModuleTable`, `seededAssignment`, and every fixture file flowing through `resolveVariantAssignment` use `"1.0.1"`. The "unknown slot module" case stays `"1.0.0"` through `parseVariantAssignment` only (old-pin proof); the `0.9.0` unavailable case and every `_schema_version` stay untouched.
- C2: `bun test` on `variant-assignment.test.ts` passes fully.
- C3: `cross-leaf-enum-inventory.json` lists both `renderers/1.0.0/.../schema.schema.json` and `renderers/1.0.1/.../schema.schema.json` surfaces with identical location and enum. A temp discovery script replicating `discoveredClosedSetSurfacePaths` (walk `.claude/skills` + `.claude/workspaces/seo/satellite-network`, skip `/test/` `/examples/` `/fixtures/`, require all four site types) outputs a set equal to the manifest paths. Paste the output; delete the script.
- C4: `git diff` shows only intended literals plus the one inventory entry.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/variant-assignment.test.ts` — per-case version literals (~lines 51-185); note which cases call `resolveVariantAssignment` (must be 1.0.1) vs `parseVariantAssignment` only.
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` — `ownModulesPath` (running renderer is 1.0.1 once brief-1 lands) and the frozen-table rule.
- `.claude/skills/test-audit-satellite-network/test/fixtures/cross-leaf-enum-inventory.json` — the 1.0.0 surface entry (~line 221); copy it verbatim with the 1.0.1 path.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `discoveredClosedSetSurfacePaths` + `isClosedSetSurface`; copy the filter for the C3 script.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — shortest working diff wins.
- Open the index only on a gap in this list.

## 4. Change list and needed interfaces

- `test/variant-assignment.test.ts`: move running-renderer literals to `1.0.1` per C1 (about 7 spots: table load, two seeded calls, one `toBe`, three resolve-path fixtures); keep the unknown-slot fixture at `1.0.0`; keep `0.9.0` and all `_schema_version` lines.
- `test/fixtures/cross-leaf-enum-inventory.json` (audit skill): add one surface object identical to the 1.0.0 schema entry except the `renderers/1.0.1/` path.
- Chunks that must land first: brief-1 (frozen 1.0.1 table exists; `VARIANT_MODULES` resolves to 1.0.1). Paths this unit owns: the two files. Shared test resource: none. Consumed output: frozen 1.0.1 from brief-1.

## 5. Do-not, reasons and exceptions

- Do not change module ids in `TABLE`/`validSlots`, `_schema_version` literals, or the `0.9.0` pin; they are not the current version. Exception: revised brief from B.
- Do not touch other render tests, scripts, or fixtures; units 1-3 own them. Exception: revised brief from B.
- Do not add any other inventory entry; only the frozen schema asset is a new closed-set surface (verified at plan time). Exception: a mismatch with walk evidence.
- Do not call the paid Anthropic API (subscription only). Exception: none.
- Restated: scope and the current-vs-release triage are locked; the way past one is a mismatch return with evidence, and the only exception is a revised brief from B authorizing the change.

## 6. Ordered steps

1. `bun install` in the worktree, then read the test file case by case. (Setup.)
2. Edit `variant-assignment.test.ts` per C1, keeping the unknown-slot case on `1.0.0`. (File: variant test; criterion C1.)
3. Run the test file to green. (Criterion C2.)
4. Add the inventory entry, then write and run the temp C3 discovery script; paste output, delete the script. (File: inventory; criterion C3.)
5. Review `git diff` for C4, run the section-7 gate, `git add` only the two files, commit, return the commit ID with the section-8 report.

Advisory size: about 2 files, under 12 turns.

## 7. Commands

Changed-test gate (run before returning, with this exact base):

```bash
AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175 bun run hooks:parity && bun run contracts:verify
```

Targeted iteration (run in the worktree; do not run the whole `test:render-satellite` or `test:audit-satellite-network` suites, sibling files land separately and B runs the full suite):

```bash
bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts
```

## 8. Done-when, evidence and report

Done when C1–C4 hold, the gate passes, and only the two files are committed. Paste the test run, the discovery output, the gate result, and a one-line-per-file diff summary.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Mismatch resolution (B, 2026-09-28, no worker rerun)

Worker returned commit 89c2b740 plus a count mismatch: section 4 said "three resolve-path fixtures" but only two carry a `renderer_version` literal (the seeded-write resolve path has none), so 6 literal spots moved, not 7. B accepts with that correction. The three parse-only invalid cases (missing-slot, site_id drift, old-source) stay at `1.0.0`: each halts before the table load, so the literal is inert and keeping it preserves old-pin structural coverage. Consistent with D6 (nothing there asserts the running renderer). No rerun: the file is fully green (11 pass) as returned.
