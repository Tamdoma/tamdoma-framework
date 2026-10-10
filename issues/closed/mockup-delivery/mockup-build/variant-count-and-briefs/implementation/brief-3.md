# Brief 3 — U4: Targeted edit contract (optional reference + post-edit obligations)

## 1. Goal

Implement plan.md U4 for leaf `variant-count-and-briefs`: operator edits of a built mockup run through `targeted/apply-change` without a mandatory external reference, and the post-edit obligations (selection-hash refresh, coverage/review rerun with the refine-round exemption kept) are written into the contract docs. Decisions D6, D7 of the leaf plan.

## 2. Acceptance criteria

1. `design-create-mockup/subroutines/targeted/apply-change.md` frontmatter: `one_of` changes `mode: exactly_one` to `mode: at_most_one` over `[reference_site_path, reference_url]`; description updated to "at most one reference source; a reference is required only when the change depends on it". `mockup_path` stays `type: path` required (a missing target is refused by the handoff validator — record this as the "missing-target edit stays a repair failure" mechanism; no code added).
2. `_shared/subroutines/targeted/apply-change.md`: Step 3 gains the reference rule (inspect the declared reference input only when the objective's change depends on it) and a new final-step line: after a successful edit of a recorded selection's artifact, the caller refreshes `selected_artifact_hash` by rerunning `bun .claude/workflow/scripts/select-mockup.ts select <artifact-path> --words "<verbatim edit note>"` (the writer is fork-refused; the orchestrator runs it), then reruns `test-verify/verify/mockup-content-coverage` on touched artifacts and the rendered-variant review unless the refine-round exemption applies (`check-refine-freshness.ts` reports `review: 'none (refine round)'` for `final.html`). Wording: obligations are stated once, as a short bullet block, not prose repeated.
3. `design-create-mockup/SKILL.md`: the Final Verification paragraph's last sentence ("When `targeted/apply-change` runs outside a blueprint phase...") is extended to name the selection-refresh obligation through `select-mockup.ts` and the review rerun with the refine-round exemption — one sentence, no duplication of the skeleton's rules.
4. Verify skill-level `one_of` in `design-create-mockup/SKILL.md` frontmatter is already `at_most_one` (lines ~74-79) — no change needed; confirm and record.

## 3. Read-first list

- `issues/open/mockup-delivery/mockup-build/variant-count-and-briefs/plan.md` (D6, D7) and `design.md` (Edits 3a bullet, S4 exemption)
- `.claude/skills/design-create-mockup/subroutines/targeted/apply-change.md`
- `.claude/skills/_shared/subroutines/targeted/apply-change.md`
- `.claude/skills/design-create-mockup/SKILL.md` — frontmatter one_of, catalog row :184, Final Verification :231
- `.claude/workflow/scripts/select-mockup.ts` header comment (usage line) — read-only
- `.claude/skills/design-create-mockup/scripts/check-refine-freshness.ts` header — the refine-round exemption mechanism, read-only
- ponytail.md from the implement-issue skill folder

## 4. Change list and needed interfaces

Three doc files only. The one_of change is validated by `contracts:verify` (manifest parse) and `hooks:parity`. No test fixture changes: search `.claude/hooks/tests/` for an existing targeted/apply-change `exactly_one` expectation before editing; if one exists, update it citing "design Edits 3a removes the mandatory reference" and include the `Test-Change:` trailer in your commit.

Paths this unit owns: the three files above. Shared test resource: none. Prerequisite: none.

## 5. Do-not

- Do not make `mockup_path` optional or touch `select-mockup.ts`, `check-refine-freshness.ts`, or `validate-selection-fields.ts` — D7 is documentation; sibling-owned surfaces stay untouched.
- Do not add fallback references or a new input key.
- Do not state that targeted edits require a reference anywhere — that is the defect being removed.
- Restated: conflicts with these boundaries return a mismatch with evidence to the seat, never a scope change.

## 6. Ordered steps

1. Grep `.claude/hooks/tests/` and `.claude/skills/design-create-mockup/test/` for `targeted` + `one_of`/`exactly_one` expectations.
2. Edit the subroutine frontmatter and skeleton doc.
3. Edit SKILL.md Final Verification sentence.
4. Run commands; paste results.

Advisory: 3 files, under 10 turns.

## 7. Commands

- `AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All criteria green; pasted command output; report notes whether an existing test expected `exactly_one` and what was done.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
