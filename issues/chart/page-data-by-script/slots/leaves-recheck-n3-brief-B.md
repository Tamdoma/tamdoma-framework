# Post-N3 leaf recheck brief, slot B (page-data-by-script, 2026-11-24)

The operator supplied N3 on 2026-11-24: they accept the Buffalo walk's results on the Buffalo agent's work and asked that its code be copied ("that's why I told you to copy the code"). The six leaf drafts were reviewed by you on main cd021adb3d. Main is now 915c373d08, 236 commits later. Before handoff, check the drafts as the implementer who will build them, on main as it is now.

Drafts (read whole): /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves/ (ISSUE.md and six leaf folders: brief.md, design.md `## Leaf architecture`, state.draft.yaml, readiness.yaml).
Context you may read: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/forks/derivation-inputs.md (`## Taken` and its leaf review correction), forks/before-n3.md, forks/page-data-design.md, forks/signposts-2026-11-23.md, and your own earlier returns in /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves-review-2-<your slot>.md.

Files the drafts rest on that changed between cd021adb3d and 915c373d08 (`git diff cd021adb3d..HEAD -- <file>`):
.claude/skills/_shared/schemas/section-shape-contract.ts and .md; .claude/hooks/scripts/scan-section-shape-alignment.ts; .claude/skills/design-create-compositions/scripts/check-section-shape-membership.js, SKILL.md, kit/contracts.md, verify-composition-rules-fixtures.js; .claude/skills/_shared/scripts/unit-outcomes.ts and batch-lane.ts; .claude/workflow/scripts/advance-phase.ts; .claude/skills/dev-build-astro/subroutines/phases/content-extraction.md, image-prop-wiring.md, media-asset-integration.md, page-assembly.md, whole-skill-default.md; .claude/skills/dev-build-astro/scripts/lib/composition/image-prop-wiring.js; .claude/skills/dev-build-astro/kit/contracts.md; .claude/skills/design-create-components/kit/contracts.md and whole-skill-default.md; .claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts; .claude/hooks/tests/apply-change-routes.test.ts, section-shape-membership-gate.test.ts, unit-outcomes.test.ts.
`family-membership.ts`, `check-review-edit.ts` and `parallel.md` did not change in that range.

Return two parts:
1. Disagreements only: where a draft is now wrong on current main (a named file, function, step, contract or test moved, changed or is gone; a leaf no longer passes verify on main plus the leaves before it; a done-criterion no longer provable in ownership; a test the leaf must now delete under signpost 5a). Each with evidence (path and what it shows) and the concrete consequence if built as written, plus the smallest fix to the draft text. Nothing already settled in the forks unless main now contradicts it. No praise, no restating.
2. The probes assigned below, each with: the exact command or read, inputs (paths and the Buffalo HEAD), the observed result, and one line saying which leaf design it goes into and what it changes there. Write no file outside your return file. Do not edit the drafts.

Buffalo working tree: "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" (.spec/ is gitignored; writer pages and compositions under .spec/workspaces/website/deliverables). Read only.

Probes for B:
- B1 item census (forks/derivation-inputs.md Q2): over every collection-bound section in the template-family members and the six custom pages, list each distinct item line form found in the writer pages (bold lead, lone link, leading link with trailing text, `Label: value`, H3 unit, question pair, quote, office row, anything else), with a count and one example path:line per form. Name any form the Q2 list does not cover.
- B2 role census (Q1): for each `SECTION_SHAPE_VOCABULARY` role the snapshot binds, the prop and sub-field names the Buffalo walk's components read (Buffalo `website/src/components/**`, `website/src/utils/section-content.ts`), against the role's current `fields` and `component_props`. List the renames per role.
- B3 `location-sanborn`: does one ref fill both `items` and `groups`? Show the composition binding, the writer section and what the walk's reader does with it.

Reading rule: read process text by named section for the step you answer. Locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. Sections not yet read, content changed since you read it, and content lost to compaction stay readable; the full source is allowed when the source is the subject of the work. Name sections, never line ranges.

Return file: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves-recheck-n3-B.md

Report step: after writing the return file, run
hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/page-data-by-script/slots/leaves-recheck-n3-B.md"
