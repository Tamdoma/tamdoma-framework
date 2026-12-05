# Authoring rules audit, slot B

2026-12-05, framework `49106eb475`. All paths are under `.claude/`. "Step file" means a file in a skill's `subroutines/` folder. Counts over existing skills come from one script that parses the 100 `SKILL.md` headers.

Short answer: yes, there are duplicates, and some of them conflict. The skill that creates skills copies from templates that would produce a broken skill today.

## 1. Duplicates

| Code | Rule or skeleton | Files | Same? |
|---|---|---|---|
| D1 | Skill skeleton | `skills/_template/SKILL.md` (391 lines), `skills/meta-create-skill/kit/skill-template.md` (251), `kit/partitioned-skill-template.md` (319), inline in `skills/meta-create-skill/subroutines/phases/whole-skill-default.md:115-126`, `guides/creating-skills.md:50-80`, `docs/creating-components.md:48-178`, `workflow/guides/skill-partitioning-migration.md:144` | Different. `_template` and `skill-template` differ in 348 lines, the two kit templates in 262 (`diff`) |
| D2 | Step file skeleton | `skills/_template/subroutines/_example.md`, `_example-prep.md`, `_example-targeted-apply-change.md`, `skills/meta-create-skill/kit/unit-subroutine-template.md`, `skills/meta-create-skill/kit/feature-subroutine-template.md`, `skills/meta-update-skill-subroutines/kit/feature-subroutine-template.md` | Different. Five start with a header block, one does not. The two feature templates differ in 34 lines |
| D3 | The table of steps in a skill | `workflow/skill-shape-contract.md:16-23`, `skills/_template/SKILL.md:178`, `kit/partitioned-skill-template.md:93`, `skills/meta-update-skill-subroutines/subroutines/updater/skill-table.md:84`, `skills/_shared/common-boilerplate.md:97` | Same columns. The rulebook says "multi-subroutine fit", the others "multi-fit" |
| D4 | Dispatch and step execution rules | `workflow/skill-shape-contract.md:83-112`, `skills/_shared/common-boilerplate.md:61-96`, `skills/meta-update-skill-subroutines/libraries/dispatcher-contract.md` (208 lines), a `## Dispatch` section in all three skill skeletons | Not compared line by line |
| D5 | The library map (list 2) | The 20 files in `slots/q3-scale-B.md` section 6 | Same shape, stated 20 times |
| D6 | Model and effort | `skills/_template/SKILL.md:25-26`, `kit/skill-template.md:7-8`, `kit/partitioned-skill-template.md:7-8`, `whole-skill-default.md:125-126`, `docs/creating-components.md:48` | Four agree. The docs file says `model: sonnet` with no effort |
| D7 | The ten loader lines | `workflow/skill-shape-contract.md:27` and `:76`, `skills/_template/SKILL.md:141-150` | The two kit templates have none |

## 2. Conflicts
Code is the truth. Each row says which side the code is on and how many skills follow it.

- C1 · Which skeleton to copy. `whole-skill-default.md:115` says "Use the canonical template from `/.claude/skills/_template/SKILL.md`". The same file at `:195`, `:222` and `:385` says to generate from `kit/skill-template.md` or `kit/partitioned-skill-template.md`, and `skills/meta-create-skill/SKILL.md:38-42` loads the kit ones. `skills/AREA.md:12` names `_template`. Code checks only `_template` (`workflow/scripts/contracts-verify.ts:645-655`).
- C2 · Loader lines. The rulebook wants exactly ten (`workflow/skill-shape-contract.md:76`). `_template` has them. Both kit templates have zero (`grep -c inject-context`). Without them a worker starts with no instructions. All 77 skills that take a handoff have ten. The kit templates are wrong.
- C3 · Routes. The rulebook says a skill with step files declares `routes:` and "`default` is required" (`workflow/skill-shape-contract.md:159`). The kit templates have no `routes:` line at all, and `_template` has it only as a comment (`skills/_template/SKILL.md:68`). The loader refuses a skill with step files and no routes (`skills/_shared/scripts/context-build.ts:189`). All 47 skills with step files have `routes:`. 46 have `default`. Code does not require `default`, and the scan's routes check only reports (`hooks/scripts/scan-skill-shape.ts:170`).
- C4 · Header block on a step file. The rulebook does not say (`workflow/skill-shape-contract.md:46-68`). Five skeletons have one. `meta-create-skill/kit/feature-subroutine-template.md` does not. Code accepts both (`hooks/infrastructure/subroutine-registry.ts:133-135`), reads `outputs_written` from it when present (`:142-146`), and blocks a badly shaped `inputs` entry (`scan-skill-shape.ts:35`, `:174`). 406 of 561 step files have one, 155 do not. A's count is right.
- C5 · The orphan template. Nothing names `meta-create-skill/kit/feature-subroutine-template.md` (`grep -rn feature-subroutine-template .claude` finds only the other skill's own copy). It is the copy that holds the apply-change rule (`:7`) and the metadata boundary (`:51-54`). The copy in use lacks both.
- C6 · Quick reference "required". `docs/creating-components.md:31`, `:65` and `:162` say so. The loader treats it as optional (`context-build.ts:257`). 42 of 100 skills have one, 8 have a contracts file.
- C7 · Model. `docs/creating-components.md:48` shows `model: sonnet` and no effort. Code flags a forked skill with a model and no effort (`contracts-verify.ts:324`) and expects `claude-opus-5-5` (`:432`).
- C8 · Stale pointers. `workflow/patterns.md:123` sends the reader to a skill `meta-create-skill-from-source`. No such skill exists (`ls .claude/skills | grep -c meta-create-skill-from-source`: 0). `workflow/patterns.md:116` shows the output at `/.claude/[prefix]-[name]/`, outside `skills/`.
- C9 · Library map shape: no conflict between files. All skeletons show the same shape. The conflict is with reality (`slots/q3-scale-B.md` F1: 79% of pairs unnamed).

## 3. Roles today
- `_template/` is used by people and by one text: `skills/AREA.md:12`, `whole-skill-default.md:115`, `workspaces/global/blueprints/_template.md:215`, and the model pin check in code. No script copies it. `skills/meta-create-skill/scripts/` holds only `.gitkeep`.
- `meta-create-skill` loads its own five kit templates (`SKILL.md:38-42`). `meta-update-skill-subroutines` loads its own feature template and spec template (`SKILL.md:34-35`). The two skills share no file.
- The rulebook owns the shape rules. `skills/_shared/common-boilerplate.md` owns text blocks that 30 skills point to. The templates and three guides restate parts of both.
- The two meta skills do not each need templates. They need the same ones.

## 4. Proposal: the smallest set

Keep three files as owners:
- K1 · One rulebook: `workflow/skill-shape-contract.md`. Every shape rule lives here once. It gains the missing line on step file headers (C4) and the Q3 rule.
- K2 · One skill skeleton: `skills/_template/SKILL.md`. It is the one code checks and the one with the loader lines. Its `routes:` comment at `:68` becomes a real block.
- K3 · One step skeleton set: `skills/_template/subroutines/` (three examples, all with a header block). The apply-change line and the metadata boundary from the orphan move in first.

Delete:
- `meta-create-skill/kit/skill-template.md`, `kit/partitioned-skill-template.md`, `kit/feature-subroutine-template.md`, and `meta-update-skill-subroutines/kit/feature-subroutine-template.md`.
- `meta-create-skill/kit/unit-subroutine-template.md`, after a line compare with `_example-prep.md`. I did not do that compare.
- The inline skeleton in `whole-skill-default.md` and its mixed pointers (C1). One pointer to K2 stays.
- `guides/creating-skills.md`, `docs/creating-components.md` (skill part) and `workflow/guides/skill-partitioning-migration.md`: cut each to one pointer line, or delete if nothing links to it.
- The two stale lines in `workflow/patterns.md` (C8).

What each meta skill keeps: its procedure only. That is the questions to ask, where files go, and what to check at the end, plus pointers to K1, K2 and K3. `meta-update-skill-subroutines` also keeps its spec file format (`kit/subroutine-spec-template.yaml`, `libraries/subroutine-spec-schema.md`), because that is its own input.

Not decided here: whether `common-boilerplate.md` and `dispatcher-contract.md` fold into the rulebook (D4). That needs the line compare.

No new check. A bad skeleton is already caught by the loader refusal (C3) and the pin check (C1).

Tie to Q3: with this set, whatever replaces list 2 is written in three places (K1 Step 0, K2, K3) instead of 20. Do this cleanup in the same leaf as the loader change or just before it, so the map text is removed once.

## Research
- fagerbergj `dotagents`, `skills/agent-skill-authoring/SKILL.md`, last changed 2026-11-26 (GitHub commits API), https://raw.githubusercontent.com/fagerbergj/dotagents/main/skills/agent-skill-authoring/SKILL.md. Its table of faults lists "Duplicate rules | Maintenance debt and contradiction risk | Single source of truth per rule", and the skill points to one template file: "Use `assets/skill-template.md` - it contains the full pre-submission checklist."
