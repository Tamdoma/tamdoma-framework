# Brief-2: landing skill inputs and preview-route deletion

## 1. Goal

Declare the `landing` input at the skill boundary and planner, and delete the preview-validator route. Plan D6, D7, D9, D10. Criteria C5, C7 (planner docs), C9, C10 (browser-pack half).

## 2. Numbered acceptance criteria

1. `design-create-mockup/SKILL.md` optional inputs gain `landing` (boolean) immediately after the `reference_url` entry: "True for landing jobs; planner writes meta.landing and the landing data block."
2. The `landing-variants:` route (3 entries), the `context_loading.targets.subroutines` entries `validation/above-the-fold` and `validation/mobile-first`, and the two catalog table rows for those subroutines are deleted from SKILL.md.
3. `subroutines/validation/above-the-fold.md` and `subroutines/validation/mobile-first.md` are deleted.
4. `grep -rn "landing-variants\\|validation/above-the-fold\\|validation/mobile-first"` over SKILL.md, `subroutines/`, the landing blueprint, `parallel-execution-mandate.test.ts`, and `browser-pack-candidates.md` returns nothing.
5. `subroutines/prep/variant-planner.md` gains optional `landing` (boolean), an Input-table row, and planner rules: copy handoff `landing` to `_variant-assignments.yaml` `meta.landing`; when true write `landing: {audience, offer, conversion_action, approved_copy_path, form_intent}` (all non-empty, one repo-relative `landing-page.md` shared by all 3 variants); every brief covers the five facts in free prose with no fixed headings; all 3 variants use the same approved primary copy and CTA wording; the copy-prep recommended section order may be used for one variant while the other two commit to different orders.
6. `browser-pack-candidates.md` rows 67-68 (above-the-fold, mobile-first) are deleted and the remaining rows renumbered 1-5.

## 3. Read-first list

- `.claude/skills/design-create-mockup/SKILL.md` lines 50-75 (optional inputs), 95-145 (context_loading + routes), 165-180 (catalog rows)
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` (inputs frontmatter, Input table, Steps 6 and 11)
- `.claude/docs/browser-pack-candidates.md` lines 65-73
- This skill folder's `ponytail.md` (at `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Pattern to copy: the existing `reskin` optional-boolean declaration style in both manifests. Open the grounding index only on a gap.

## 4. Change list and needed interfaces

- Edit `SKILL.md` (criteria 1, 2). Delete the two validation subroutine files (criterion 3). Edit `variant-planner.md` (criterion 5). Edit `browser-pack-candidates.md` (criterion 6).
- Dual declaration is load-bearing: `resolveEffectiveInputManifest` replaces the skill manifest with routed subroutine manifests, so `landing` must exist in both or the `variant-planner` route rejects it.
- `_variant-assignments.yaml` shape this worker documents (brief-3 enforces): `meta.landing` boolean; top-level `landing` mapping with the five keys.

## 5. Do-not, reasons and exceptions

- Do not change any other route or input (Direct Mode dispatch depends on them). Exception: none.
- Do not touch `_shared/subroutines/validation/no-navigation.md` (criterion C13 keeps it). Exception: none.
- Do not regenerate `context-loading-coverage.md` (B runs `hooks:verify` after the last worker). Exception: none.
- Do not touch hook tests (brief-4 owns them) or the blueprint (brief-1 landed it). Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: reasons are locked scope and worker ownership boundaries; the only exception path is a revised brief from B.

## 6. Ordered steps

1. Add `landing` to SKILL.md optional inputs after `reference_url` (criterion 1).
2. Delete the route, context_loading entries, and catalog rows in SKILL.md (criterion 2); run `bun run skills:scan` for fast shape feedback, then fix if red.
3. Delete the two subroutine files (criterion 3); run the criterion 4 grep (must be empty).
4. Edit `variant-planner.md` inputs + rules (criterion 5).
5. Edit `browser-pack-candidates.md` and renumber (criterion 6).
6. Run the section 7 command.
- Advisory size: about 3 edited files plus 2 deletions, under 12 turns.

## 7. Commands

Run from the worktree root with this base:

```bash
export AKROGON_BASE=e82caed8ab25b47f5f0ffed1c72ed1cf130934ce
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-6 hold, `bun run skills:scan` exits 0, and the section 7 command exits 0. Paste the grep output (empty), both command results. No E2E artifact for this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
