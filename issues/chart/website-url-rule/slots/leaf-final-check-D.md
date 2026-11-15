# Leaf final check (slot D)

LR-1, LR-2, LR-5, LR-8, LR-9 and LR-11: sound, and the drafts carry them. Checked against code:

- LR-5: `.claude/skills/_shared/scripts/family-membership.ts` `loadCompositions` lowercases `templateType`. The stage-10 fixture's `composition.json` has `"templateType": "service"`.
- LR-9: `family/assembly/manifest.yaml` is read only by the stage-10 block of `composition-spine/scripts/capture.ts`, so changing it reaches no other recording.
- LR-11: `capture.ts` `skillPin` reads the child pin from the skill, and `.claude/skills/dev-assemble-batch/SKILL.md` frontmatter says `model: claude-opus-5-5`, `effort: medium`.

One disagreement.

## LR-14: the list of kept recordings misses composition-spine stage-6

- The design's line (build-routes `design.md`, Standing design, "client-voice-spine website prep and write, composition-spine stage-2, landing compose, page-planner and write-content") does not name stage-6.
- The stage-6 recorded session loaded at least one of the two files this leaf edits under criteria 2 and 6: `dev-build-astro/libraries/content-separation-patterns.md` and `subroutines/prep/shared-data-prepass.md`. Command: `grep -lE 'shared-data-prepass|content-separation-patterns' .claude/hooks/tests/fixtures/composition-spine/recordings/*/transcript-child.jsonl` returns the stage-6 and stage-10 transcripts.
- Stage-6 output is also stage-10's input (page data), so a silent reuse matters more here than for the others.
- Fix: add stage-6 to that line with its own reason (it extracts page data from its inputs and writes no route), or state what differs. LR-14's reading likely holds for it too. It just has to be written down, since standing-design says an input with unknown effect is investigated, never silently reused.

Minor, not a disagreement: build-routes `design.md` Exclusions still says "Breadcrumb trail sources beyond the schema template's BreadcrumbList parent placeholder". After LR-8 the schema template is out of this leaf, and C found it has no such placeholder. The line should read "Breadcrumb trail sources".
