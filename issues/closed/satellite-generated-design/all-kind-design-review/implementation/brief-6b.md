# U6 remainder — the two test-audit-satellite-network subroutine docs (plan D7)

## 1. Goal

Rewrite `rendered-review-prep.md` and `rendered-review-verify.md` to the landed contract. Plan D7 lines:

- `phases/rendered-review-verify.md`: rewritten for D5 halts/routes/acceptance/synthesized `p2_coverage`.
- `phases/rendered-review-prep.md`: variety unit unconditional, `network-variety` id, spec `page_kinds`, contract 6.

## 2. Numbered acceptance criteria

1. `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`: remove pinned_modules/renderer_version/module-plan/profile text; document `network-variety` unit id/type emitted whenever `allSites.length >= 2`; `CAPTURE_CONTRACT_VERSION` 6; spec `sites[].page_kinds`; package-drift peer recapture.
2. `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md`: P1-only site reviews; kinds `{page_content, photo, chrome, design}` with `design` routing to the request merge; kind/state variety lattice (shared kinds × default + desktop-chrome + phone-menu-open); staleness = capture-hash drift + `site_package_hash` drift; pooled sites (`sites.has` + allowance) produce blocked rows, no request; `p2_coverage` envelope synthesized from judged pairs (keep the field name, explain it's synthesized); `judged-repairs.json` references deleted.
3. Keep each file's frontmatter and section structure; rewrite content, keep it shorter than the current files.
4. No code changes. No other files.

## 3. Read-first list

- Both files listed above
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` and `prepare-rendered-review.ts` on this HEAD (landed W1/W2 contract is the source of truth)
- `.claude/skills/_shared/libraries/satellite-review-records.ts` (VarietyPair shape, DESIGN_REPAIR_ALLOWANCE)

## 4. Change list and needed interfaces

- Owns: the two `.md` files only. Lands on top of U6's commit in this worktree — commit as a second commit.

## 5. Do-not, reasons and exceptions

- Do not touch any `.ts`, schema, fixture, or other doc.
- Do not rename the files or change frontmatter keys.
- Restated: a mismatch returns to A with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Read both docs and the two landed scripts; rewrite.
2. Grep both docs for `p2|pinned|profile|module|repair` and remove/replace stale references.
3. Commit.

Advisory size: 2 files, under 12 turns.

## 7. Commands

None — doc-only unit.

## 8. Done-when, evidence and report

Both docs describe the landed contract; commit on the worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
