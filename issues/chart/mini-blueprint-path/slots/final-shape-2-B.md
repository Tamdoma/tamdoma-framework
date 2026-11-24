# Final-shape check 2, slot B: mini-blueprint-path

Slot B, 2026-11-22, framework main 79ddb36cf2. Paths are under `.claude/`. Read: the two "correction after the leaf review" sections and both corrected `brief.md` and `design.md`. Three defects, one minor note. All ten of my review findings (W1 to W5, H1 to H5) are answered.

## Y1. walk-gates: a derived handoff gets a design input the site does not have

- Evidence: `workspaces/website/blueprints/local-business-website.md` `development-render-verify` declares `page_mockups_path` under `inputs`. `hooks/infrastructure/handoff-resolver.ts` `createDraftHandoff` merges phase inputs under the existing ones.
- Ran main's `draft test-verify --mode blueprint --phase development-render-verify --existing-handoff <83a62e88>` with cwd Buffalo, read only, status unchanged. Result: `RESOLVED`, with `page_mockups_path: /.spec/workspaces/website/deliverables/design/page-mockups/buffalo-exterminators/`. That directory does not exist on Buffalo.
- The direct walk handoff `83a62e88` carries no such key. Neither do the 7 blueprint-mode test-verify handoffs of that phase from the original build.
- Consequence: the derived gate declares a page-level design authority that is missing. `skills/test-verify/subroutines/verify/finished-site-review.md` reads it "when declared", and `skills/test-verify/scripts/run-site-capture.ts` adds it to `designInputs`. Whether the review halts or judges against nothing is unverified. Criterion 1 checks only for `[project]`, so it passes.
- Fix: derivation writes identity only (`mode`, `blueprint`, `phase`, `scope`) and injects no phase inputs. Gate-route 1a names exactly those four. Criterion 1 then asserts the walk's own inputs are unchanged.

## Y2. walk-gates: the `effectiveProject` change widens a rule a closed leaf fixed

- Evidence: `workflow/orchestrator/handoff-drafting.md` "Resolver Command" says `[project]` interpolates "only from a real project source: `--project`, the blueprint's `project_binding`, or the existing handoff's `inputs.project_name`". Closed leaf `issues/closed/pipeline-plumbing/draft-handoff-identity` (#450, #451) set that list.
- Consequence: the change applies to every draft in both modes, and the doc line becomes false. The doc is not in Owned. Fix: Y1's fix removes the need, because nothing injected means no `[project]` to resolve. Otherwise add the doc line to Owned and name the closed leaf in the design.

## Y3. handoff-inputs: "Test-verify and audit inputs are filled by 'Verify-Phase Handoffs'" misses one audit

- Evidence: `workflow/orchestrator/mini-blueprint-plan.md` "Verify-Phase Handoffs" has rules for `test-verify` and `test-audit-deliverable` only. `skills/admin-design-mini-blueprint/SKILL.md` "Design Request Walk" `rendered-review` is `test-audit-design-impeccable`, whose manifest requires `phase_handoff_path`.
- Consequence: with the placeholder deleted, no text says what to put there. Each design walk gets "Missing required input: phase_handoff_path" at its fifth phase. It is loud, so the cost is one refused dispatch per walk. Fix: one line for `test-audit-design-impeccable` in "Verify-Phase Handoffs", which walk-gates owns, or record it as an accepted cost.

## Minor note

- `skills/admin-mini-blueprint/SKILL.md` has one mode line. It governs the planner's own handoff (`draft admin-design-mini-blueprint --mode <blueprint|direct> --existing-handoff <file>`), not walk phase handoffs. The brief's "loses any line that leaves the walk handoff mode to the drafting steps" has no target. Say whether that line changes.

## Checked and clean

- No committed handoff under `hooks/tests/fixtures`, `workflow/scripts/recordings` or `skills/*/fixtures` holds a whole-value no-fill token in `inputs` (3792 JSON files scanned), so criterion 3 of handoff-inputs should list nothing. No existing caller drafts `--mode direct` for a repairs (skill, route). Both seeds' expected behaviors are met. No lock is contradicted.
