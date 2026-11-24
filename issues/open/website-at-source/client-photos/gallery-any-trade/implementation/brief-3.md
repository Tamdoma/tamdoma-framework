# Brief 3 — Step 2.6c per-section preconditions (U3)

## 1. Goal

`write-content/subroutines/prep/extract-unit-specs.md` Step 2.6c must tell the writer to emit `client-gallery` framing for every PLB/SAB site with a SERVICE page, while `service-area-grid` keeps its four-trade gate (seed #838, plan D9). One file, prose only.

## 2. Numbered acceptance criteria

1. Step 2.6c's single precondition sentence is split per section: `client-gallery` framing applies when `business.type` is `PLB` or `SAB` AND the IA carries at least one page with pageType `SERVICE`; `service-area-grid` applies when those two hold AND project industry is `plumbing`, `hvac`, `electrical`, or `roofing`.
2. The emitted YAML blocks and the "Do not include city, county…" paragraph stay verbatim.
3. The sentence "This is the writer-prep projection of the same local scope consumed later by component gap analysis as `business_scope`." is preserved (it still applies; place it after the rewritten precondition text).

## 3. Read-first list

- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` Step 2.6c (~line 256–290)
- `.claude/skills/design-create-components/kit/contracts.md` Local-Business Coverage Contract (the table this step projects; note: the gallery row is being made `Any`-industry by a sibling worker — mirror that meaning, do not copy the literal cell)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned path: `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` (this unit alone touches it).

Current text:

> When all Local-Business Coverage Contract trigger preconditions hold (`business.type` is `PLB` or `SAB`, project industry is `plumbing`, `hvac`, `electrical`, or `roofing`, and the IA carries at least one page with pageType `SERVICE`), add canonical section framing to affected unit specs.

Replace with a per-section precondition, e.g.:

> When `business.type` is `PLB` or `SAB` and the IA carries at least one page with pageType `SERVICE`, emit `client-gallery` framing on affected unit specs. When project industry is additionally `plumbing`, `hvac`, `electrical`, or `roofing`, also emit the `service-area-grid` named-prop block on those specs.

Then keep the existing "For `client-gallery`, emit framing…" / "For `service-area-grid`, emit…" blocks verbatim, and the preserved projection sentence. Exact wording is yours; the criterion is the split semantics above.

## 5. Do-not, reasons and exceptions

- Do not edit any other file — the verifier, contract tables and validator docs are owned by sibling workers; return a mismatch instead of crossing.
- Do not change the emitted YAML or the no-enumeration paragraph.
- This is prose instruction text, not a mechanical test target; no test exists for it (review reads the step).
- Never run `git stash` (shared across worktrees). To set work aside: WIP commit, then `git reset --soft 8d6a2ab0d1` and one final commit before returning.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps (1 file, ≈6 turns)

1. Read Step 2.6c and the neighboring steps for register.
2. Rewrite the precondition sentence per AC1/AC3. AC1–3.
3. Re-read the rendered diff: industry list must gate only the grid.

## 7. Commands

None — prose-only change; A runs the leaf proofs. Run `git diff` on the file before committing as your own review.

## 8. Done-when, evidence and report

Step 2.6c carries the split precondition; one commit on detached HEAD at 8d6a2ab0d1 (squash WIPs via `git reset --soft` first). No test files are touched, so no `Test-Change:` trailer.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
