# Brief 3: Operator import instruction and boundary note

## 1. Goal

Tell the operator how to load `gtm-container-import.json` (Merge, never
Overwrite) and record the serializer's boundary role in `write-deliverables.md`.
Plan decision D11. Leaf: `gtm-import-boundary`.

## 2. Acceptance criteria

1. `kit/templates/implementation-guide.md.j2` gains a "Loading
   gtm-container-import.json" section: the file's path in the deliverable
   directory, the target container public id, and the steps — GTM Admin →
   Import Container → choose the generated file → select the existing
   workspace → **Merge** → on the conflict prompt choose "Overwrite conflicting
   tags, triggers and variables" → review the preview before confirming. State
   that a **Deleted** row in the preview means the wrong import option was
   selected, and that **Overwrite** (the workspace-level option) is never used
   because it replaces the container's built-in variable set and removes
   resources the file does not declare.
2. Any stale instruction telling the operator to manually enable built-in
   variables is removed wherever it exists in the template (the import now
   carries `builtInVariable` itself).
3. `subroutines/output/write-deliverables.md` Step 4 note updated: the
   serializer rewrites every enum-valued field to the export dialect, emits
   `builtInVariable` and the container descriptor, and the file must never be
   hand-written or hand-edited.
4. `bun run test:gtm-import-gate` and `test_changed` pass.

## 3. Read-first

- `.claude/skills/arch-create-analytics-config/kit/templates/implementation-guide.md.j2`
- `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md`
  (Step 4 ~:79-100)
- `issues/seeds/20-*.md` in the registered checkout — the "Update: import
  confirmed" section documents the Merge-vs-Overwrite evidence
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `implementation-guide.md.j2`: new section placed near the GTM Installation
  section; uses the template's existing `{container_id}`-style placeholders for
  the public id and the deliverable path. Keep the template's prose style.
- `write-deliverables.md` Step 4: extend the existing "The model must not
  hand-author" paragraph with the enum/descriptor/builtInVariable facts.

## 5. Do-not, reasons and exceptions

- Do not add a second serialization call site — Step 4 stays the only one.
- Do not instruct Overwrite or "rename conflicting" options — Merge +
  overwrite-conflicting is the verified path.
- Do not document fields the file does not carry — the guide names the file
  path and container public id only.
- Return a mismatch with evidence instead of changing scope; the exception is a
  revised brief from B authorizing it.

## 6. Ordered steps

1. `implementation-guide.md.j2` (criteria 1, 2).
2. `write-deliverables.md` (criterion 3).
3. `bun run test:gtm-import-gate` then `test_changed` (criterion 4).

Advisory size: 2 files, under 12 turns.

## 7. Commands

```
AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity && bun run contracts:verify
```

Plus the leaf's targeted check:

```
bun run test:gtm-import-gate
```

## 8. Done-when, evidence and report

Guide carries the Merge instruction and no stale built-in step; deliverables
doc names the boundary facts; gates green. Paste command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
