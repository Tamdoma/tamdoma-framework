# Brief-1: landing blueprint phases and prose

## 1. Goal

Move `advertising-landing-page.md` onto the shared variant process. Plan D1, D2, D3, D4, D5 plus implementation notes N1. Criteria C1, C2, C3, C4, C13.

## 2. Numbered acceptance criteria

1. Frontmatter `phases:` (lines 40-57) use the website triple verbatim: `mockups-prep` (design-create-mockup, scope prep, route variant-planner), `mockups` (design-variant-batch, scope execution, parallelizable true), `mockups-finalize` (design-create-mockup, scope finalize, route variant-finalize), then `mockups-content-verify` (test-verify, route mockup-content), `mockups-impeccable-audit` (test-audit-design-impeccable, route rendered-variants, repairs_with design-variant-batch), `lens-client-review` (dev-lens-connector, checkpoint true), `mockups-refine` (design-create-mockup, checkpoint true, route mockup-refine).
2. Phase Contracts `PCC-LAND-007` reads `design-system-impeccable-audit -> mockups-prep` and `PCC-LAND-008` reads `mockups-finalize -> mockups-content-verify`; No Blocking table gains `mockups | Batch exec phase; its contract boundaries are carried by mockups-prep (consumes) and mockups-finalize (produces)`.
3. Phase 3b (486-515) Input drops `landing-page-variants.md`; Output lists `variant-01` through `variant-03` only plus `_variant-notes.md` and `_mockup-notes.md` (no `variant-07`, no `_preview-links.md`); Subroutines keep only `prep/variant-planner.md` plus a Sub-phases line for the triple; Actions state the prep handoff passes `landing: true`, `client_direction`, and `landing-page.md` as the content file and that `landing-page-variants.md` never reaches variant workers; no 7-10 count, no fold/mobile steps; re-run note names `mockups-prep`, `mockups-finalize`, `mockups-refine` with `phase` + `scope` discriminator.
4. Line 480 action 1 drops spacing/form/button tokens. Line 989 drops fold/mobile results and names rendered-review evidence. Tier 2 rows for `validation/above-the-fold` and `validation/mobile-first` are deleted. Handoff note 1344 points at the `rendered-variants` review.
5. Lines 782/789/793: the `no-navigation.md` check line is deleted; Action 2 verifies the build keeps the approved mockup navigation and its single conversion intent; Action 6 blocks on the remaining checks with no no-navigation mention.
6. Same-file tables stay consistent (N1): Phase Index rows 7-11 mirror the new YAML triple with following rows renumbered; Prerequisites `design-create-mockup` row drops "plus validation subroutines" and lists the three phases.

## 3. Read-first list

- `.claude/workspaces/website/blueprints/local-business-website.md:63-90` (exact YAML to copy), `:755-777` (Sub-phases + re-run note shape), `:1472-1475` (contracts rows), `:1542` (no-blocking row)
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` regions: 40-57, 285-310, 478-515, 775-795, 980-995, 1166-1174, 1194-1200, 1238-1245, 1305-1315, 1340-1345
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Pattern to copy: the website blueprint triple wording. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- One file: `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`. Six edit regions: frontmatter phases; Phase Contracts + No Blocking; Phase 3b block; 480/989/Tier2/1344; 782/789/793; Phase Index + Prerequisites.
- Phase Index new rows: `| 7 | mockups-prep | design-create-mockup | prep | No | No |`, `| 8 | mockups | design-variant-batch | execution | No | Yes |`, `| 9 | mockups-finalize | design-create-mockup | finalize | No | No |`, old rows 8+ renumbered +2 by script.
- Route names consumed here (`variant-planner`, `variant-finalize`, `rendered-variants`) already exist in their skills; no interface change.

## 5. Do-not, reasons and exceptions

- Do not touch lines 1150-1151 or Tier 3 row 1180 (plan open limitation; a follow-up owns them). Exception: none.
- Do not touch any other blueprint or any skill file (brief-2 owns skills). Exception: none.
- Do not change `test-verify` phases or the `mockup-content` route (criterion C15). Exception: none.
- Do not widen into copy-prep or development phases. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: reasons are locked scope and the recorded open limitation; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Rewrite frontmatter phases 40-57 from the website YAML (criterion 1).
2. Update PCC-LAND-007/008 + No Blocking row (criterion 2).
3. Rewrite the Phase 3b block (criterion 3).
4. Apply the 480/989/Tier2/1344 edits (criterion 4).
5. Apply the 782/789/793 edits (criterion 5).
6. Update Phase Index + Prerequisites rows (criterion 6); renumber with a script, then eyeball the diff.
7. Verify: `grep -n "landing-variants\|7-10\|_preview-links" <blueprint>` returns nothing; `grep -n "no-navigation" <blueprint>` shows only 1150/1151/1180; run section 7 command.
- Advisory size: about 1 file, under 8 turns.

## 7. Commands

Run from the worktree root with this base:

```bash
export AKROGON_BASE=e82caed8ab25b47f5f0ffed1c72ed1cf130934ce
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold and the section 7 command exits 0. Paste the grep outputs and command result. No E2E artifact for this unit. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
