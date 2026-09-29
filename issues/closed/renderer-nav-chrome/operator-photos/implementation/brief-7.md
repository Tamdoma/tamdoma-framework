# Brief-7: blueprint, runbook, and skill docs (U7)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/operator-photos-u7`

## 1. Goal

Implement the plan's doc checklist except the photo-gate subroutine and `dev-render-satellite` SKILL route row (U5) and the review docs (U4, landed): blueprint phase, runbook operator section, bootstrap SKILL note, audit check doc, and render run-note.

## 2. Numbered acceptance criteria

1. `satellite-network-v2.md` declares phase `network-photo-gate` (skill `dev-render-satellite`, route `photo-gate`) between `content-verify` and `network-build`, and the contract table replaces `satellite-v2-verify-build-handoff` with `satellite-v2-verify-photo-handoff` and `satellite-v2-photo-build-handoff`. Verified by the blueprint fixture runner passing.
2. The runbook v2 section documents the operator photo step: drop folders, one message with the layouts warning, done/skip replies, skip-is-valid. Verified by inspection plus contracts check.
3. `design-bootstrap-image-slots/SKILL.md` documents the `svg_only` v2 path (SVGs only, no manifest or page folders). Verified by inspection plus contracts check.
4. `check-image-slots-and-exif.md` documents the `photos.json` source, missing-file-means-pass, and `IMAGE_SLOT_MISSING` halt. Verified by inspection plus contracts check.
5. `dev-render-satellite/subroutines/phases/run.md` notes photo inputs and reuse of fresh tokens/assignment (confirm the exact file name in that directory first; adapt within the same directory if it differs). Verified by inspection plus contracts check.
6. Every edited doc is grepped for all claims describing its changed surface so no second stale claim survives. Verified by pasting the grep commands and results.

## 3. Read-first list

- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (phase list and contract table)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (fixture validations the edit must satisfy)
- `.claude/workspaces/seo/satellite-network/runbook.md` (v2 route section)
- `.claude/skills/design-bootstrap-image-slots/scripts/run-bootstrap.mjs` header (landed `svg_only` behavior to describe)
- This skill folder's `ponytail.md` (in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` (edit)
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (edit only if it pins the exact phase list)
- `.claude/workspaces/seo/satellite-network/runbook.md` (edit: v2 section only)
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` (edit)
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-image-slots-and-exif.md` (edit)
- `.claude/skills/dev-render-satellite/subroutines/phases/run.md` or its actual name in that directory (edit)
- `.claude/workspaces/seo/satellite-network/test/v2-close-order.test.ts` (edit: insert the `network-photo-gate` advance into the asserted order; authorized 2026-09-28)
- `.claude/workspaces/seo/satellite-network/test/v2-bindings.test.ts` (edit: add the `SKILL_PHASES` row for the new phase; authorized 2026-09-28)

Binding facts to state: gate order content-verify then network-photo-gate then network-build; U3 `svg_only` writes three SVGs only; U6 audit reads `photos.json`, missing file passes. Prerequisites landed: U1, U3, U4 (behavior to describe). Shared resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit any code file. This unit is docs plus at most the blueprint fixture. Exception: none.
- Do not touch `dev-render-satellite/SKILL.md`. U5 owns the route row; same-file parallel edits conflict at pick time. Exception: none.
- Do not touch review docs. U4 landed them. Exception: none.
- Do not invent gate behavior beyond the binding facts. The gate subroutine (U5) is the behavior owner. Exception: none.
- Do not write files under `issues/`. Leaf artifacts live only in the registered checkout or the pick fails. Exception: none.
- Do not widen scope on a conflict; return a mismatch with evidence naming the conflicting requirement and smallest brief correction. Exception: a revised brief from B authorizing the change.
- Reasons restated: code belongs to sibling units, U5 owns the SKILL route row, U4 owns review docs, behavior invention drifts from U5, `issues/` files break the pick, and scope changes need a revised brief.

## 6. Ordered steps

1. Edit the blueprint manifest (criterion 1), updating the pinned fixture only if it asserts the exact list; run the blueprint fixture.
2. Edit the runbook, bootstrap SKILL, audit check doc, and render run-note (criteria 2-5), one file at a time.
3. Grep every edited doc for related claims (criterion 6) and fix stragglers.
4. Run section 7 commands.

Advisory size: about 6 files, under 24 turns (at least four turns per file). Work clearly beyond that returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Setup once: `bun install` in the worktree. Then only:

```bash
export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; bun run hooks:parity && bun run contracts:verify
```

Targeted check: the blueprint fixture command from the runbook (`bun run test:satellite-network-blueprint` or the script path the fixture file declares).

## 8. Done-when, evidence and report

Done when criteria 1-6 pass, the section 7 suite is green, and no file outside section 4 changed. Paste command results. Name limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
