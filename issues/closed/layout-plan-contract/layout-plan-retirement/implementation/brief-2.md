# Brief 2: Audit inputs, reference files, counts, checksums

## 1. Goal

Finish criterion 1 outside the writer, satisfy criterion 3, and regenerate hooks checksums last. Plan decisions D6-D10, D13, D15. Depends on brief 1 (picker deleted, goldens at `/tmp/layout-plan-retirement/canonical-goldens.json`).

## 2. Numbered acceptance criteria

1. `test-audit-satellite-network` SKILL.md check-lighthouse row and subroutine list no layout-plan input.
2. `validate-handoff-schema.test.ts` has zero `design-pick-from-pool` / `layout_plan_path` hits and its three live-scan lists match the new reality.
3. `canonical-json-parity.test.ts` has no picker import and asserts the same 11 outputs from inline goldens; halt test unchanged.
4. `context-loading-coverage.md` and `cross-leaf-enum-inventory.json` have no picker entries.
5. `docs/reference-index.md` skill count equals the live recount; AREA.md untouched.
6. The section grep returns only the 4 `write-draft-landing-copy` lines.
7. `checksums.json` regenerated after the last hooks-tree write; the touched test file hash changed.
8. Changed-test command passes.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/layout-plan-contract/layout-plan-retirement/plan.md` (D6-D10, D13, D15).
- `/tmp/layout-plan-retirement/canonical-goldens.json` (brief-1 output; inputs plus peer outputs for the 11 cases).
- Live assertion sites before editing: `validate-handoff-schema.test.ts` around :1535, :1788, :2359, :4397, :4509, :4513; `run-fixtures.ts:155-180` (inventory exact-match consumer).
- Copy pattern: line/block deletion only, no reformatting of surrounding lists.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

In worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/layout-plan-retirement`, repo root is cwd:

1. `.claude/skills/test-audit-satellite-network/SKILL.md:45`: row key inputs `layout-plan.json, dist` becomes `dist`.
2. `.claude/skills/test-audit-satellite-network/subroutines/validation/check-lighthouse.md:26`: delete the `` - `05-design-system/layout-plan.json` `` line.
3. `.claude/hooks/tests/validate-handoff-schema.test.ts`: delete 8 `KNOWN_OBJECT_INPUT_DEFECTS` picker lines (:1535-1542); delete 2 `EXPECTED_WORKSPACE_ARTIFACT_ROOT_BINDINGS` picker lines (:1788-1789); delete the picker `LEAF_DECLARED_INPUTS` row (:4397) and change the `168 rows` comment above the table to `167 rows`; remove `, 'layout_plan_path'` from rows :4509 and :4513 keeping array order.
4. `.claude/skills/admin-bootstrap-operator-ds/test/canonical-json-parity.test.ts`: rewrite the first test to `import { canonicalJson }` from the bootstrap core only and `expect(canonicalJson(input)).toBe(golden)` for the 11 pairs from the goldens file, inlining both sides as literals. Rename test to drop `design-pick-from-pool` (e.g. `canonicalJson matches golden representative outputs`). Keep the halt test byte-identical.
5. `.claude/hooks/tests/context-loading-coverage.md:46`: delete the `design-pick-from-pool` table row.
6. `.claude/skills/test-audit-satellite-network/test/fixtures/cross-leaf-enum-inventory.json`: delete the surface object whose path is `.claude/skills/design-pick-from-pool/data/page-kind-layout-rules.json` (~:190-197), keeping JSON valid.
7. `docs/reference-index.md:5`: run the recount loop `for d in .claude/skills/*/; do n=$(basename $d); case $n in _*) continue;; esac; [ -f $d/SKILL.md ] && echo $n; done | wc -l` (expect 81), write the exact result over `79`.
8. After all edits above: `bun .claude/hooks/scripts/generate-checksums.ts`.

## 5. Do-not, reasons and exceptions

- Do not edit the writer skill, deleted picker paths, or `check-lighthouse.ts` (no refs there; brief 1 owns the writer). Exception: none.
- Do not edit AREA.md (verified count-free, D10). Exception: a live picker row or count appears, then fix that only and report it.
- Do not invent golden values; they come from the goldens file (D8; byte-stability claim must trace to the peer run). Exception: goldens file missing, then return a mismatch with evidence instead of guessing.
- Do not reformat JSON lists or test tables beyond the deletions (clean diffs for review). Exception: JSON validity requires a comma fix on an adjacent line.
- Do not run the full criterion-4 suite; B runs it. Exception: none.
- If any step conflicts with the plan or live code differs from the cited lines, return a mismatch with evidence instead of changing scope. Exception: a revised brief from B authorizing the change.
- Restated: exclusions hold because goldens must trace to evidence and diffs must stay remove-only; the only way past one is a revised brief from B.

## 6. Ordered steps

1. Audit edits (criterion 1): SKILL.md row, check-lighthouse.md line.
2. Hooks test edits (criterion 2): the 8 + 2 + 1-row + comment + 2 key drops; verify zero remaining hits for both terms in the file.
3. Parity rewrite (criterion 3): read goldens file, rewrite first test with inline literals, keep halt test.
4. Coverage + inventory (criterion 4): delete row and surface entry; validate JSON parses.
5. Count (criterion 5): recount loop, update reference-index, confirm AREA.md untouched.
6. Grep verify (criterion 6): `grep -rn "layout_plan\|layout-plan\|section_sequence\|design-pick-from-pool\|section-catalogs" .claude package.json docs` returns only the 4 write-draft-landing-copy lines.
7. Checksums (criterion 7): run generator; confirm `git diff --stat .claude/hooks/checksums.json` shows the file and the touched test hash differs (ignore reorder noise in untouched entries).
8. Run section 7 command (criterion 8); repair failures inside this brief only.

Advisory size: about 7 files, under 30 turns.

## 7. Commands

Run from the worktree root only:

```bash
AKROGON_BASE=e75bc9a6147f0e7624f1b2f78bb826083c2672b3
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-8 hold: audit clean, four reference files picker-free, count correct, grep shows only the 4 allowed lines, checksums regenerated, changed-test command green. Paste the grep output, recount number, checksums diff stat, and command result. Reread this section and fill the report below before returning.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
