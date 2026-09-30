# Repair2 R7b: merged font inventory for scoped runs (B-F3 continued)

## 1. Goal

Validate scoped font runs against the merged root + scoped note inventories so valid hub fonts are not reported undeclared, while undeclared families still fail.

## 2. Numbered acceptance criteria

1. With `offerSlug` set, `checkFontDeliveryEvidence` loads the project-root note AND `src/offers/<slug>/font-delivery.json` and validates dist coverage against the concatenated families. Missing scoped note still fails naming the scoped path; missing root note still fails as today.
2. Same family declared in both notes requires both declarations covered (concatenation, documented in a code comment).
3. A dist family in neither note still fails as undeclared (detection retained).
4. Unbound behavior byte-identical (root note only, same messages, same exit codes).
5. Tests: multi-font case (root HubFont + scoped OfferFont + both faces/files → pass), undeclared third family → fail, plus all existing font tests green (no weakened assertions).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/scripts/lib/architecture/css-checks.js` (`checkFontDeliveryEvidence` in full, including the undeclared-family loop past the faces loop)
- `bun run test:font-delivery` suite + `verify-astro-architecture.js` `--self-test-font-delivery` (existing tests, incl. R7's 3 scoped cases)
- Leaf `plan.md` check-fix notes round 2 B-F3 (binding rule copied into section 4)

## 4. Change list and needed interfaces

Prerequisites: none. Wave 1.
Owns: `css-checks.js` and the font-delivery test files (same set R7 touched). No other file (not the verify CLI — its flag threading already landed and is unchanged).
Consumes: R7's landed `{ offerSlug }` option. Produces: correct merged inventory.

## 5. Do-not, reasons and exceptions

- Do not change unbound behavior in any observable way. Reason: shared checkers serve all flows. Exception: none.
- Do not touch the verify CLI, docs, or other procedures. Reason: scope. Exception: none.
- Do not weaken existing tests. Reason: criteria must not weaken. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: stay in owned paths for the reasons above; any scope or interface change needs a revised brief from A.

## 6. Ordered steps

1. Read the full checker incl. the undeclared-family loop; reproduce B's HubFont/OfferFont failure red first.
2. Implement merged inventory for criteria 1-4.
3. Tests for criterion 5: multi-font pass, undeclared-third fail, full existing suite green.
4. Run section 7 command.

Advisory size: about 3 files and under 14 turns.

## 7. Commands

```bash
AKROGON_BASE=37ca7c8d231cb6d030451097d692de0b79b553c5 bun run hooks:parity && bun run contracts:verify
```

Run from the worker worktree root after `bun install` if needed. Only gate command.

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, section 7 passes, one commit holds only owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
