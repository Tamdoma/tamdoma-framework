# Q3 scaling, slot B

2026-12-05, framework `49106eb475`. "List 2" is the map in each skill header that says which libraries each step loads. Counts come from one script over all `SKILL.md` headers and step files (YAML parse, then a search for `libraries/<name>.md` paths in each step's text).

## 1. Is the hand-kept list the scaling problem?
Yes. It is wrong in most places, in every skill that has it.
- F1 · 20 skills carry list 2. It has 253 step entries and 301 step-library pairs. In 239 of the 301 pairs (79%) the step's text never names the library. 237 stay unnamed even when I search for the bare file name.
- F2 · The other direction: 81 libraries are named in a step's text and are not on its list. 60 of them are in `test-audit-journey-strategy`.
- F3 · A check for this list already runs at verify and did not stop the drift. `hooks/tests/scan-context-loading.ts` (263 lines, `package.json:210`) fails when a library sits on no step (`library-inventory-orphan`) or a step has no entry (`library-target-uncovered`). So authors add lines to pass it. 123 of 253 entries are empty. The guide says "the scanner blocks uncovered subroutines and orphan libraries" (`workflow/guides/skill-partitioning-migration.md:236`).
- F4 · Cost of adding one step today: the step file, `routes:`, a list 2 entry, the library inventory, and a regenerated `hooks/tests/context-loading-coverage.md` (`scan-context-loading.ts:243`). Five places.

## 2. A's proposal: the loader reads the libraries from the step's own text
- Loader change: `skills/_shared/scripts/context-build.ts:266-281` (16 lines that read list 2) becomes about 15 lines that collect library paths from the picked step files, which the loader already reads at `:337-341`. About 30 lines touched. The loader already does this once: a step that names `_shared/subroutines/targeted/apply-change.md` gets that file added (`:345-349`).
- How a reference is recognized: any path in the step file that contains `libraries/` and ends in `.md`. Today's forms: `libraries/X.md` 172, `../../libraries/X.md` 21, `../_shared/libraries/...` 38, `_shared/libraries/...` 2. A `#heading` suffix is dropped and the whole file loads (4 cases). A path with `_shared/libraries/` is the shared folder, anything else is the skill's own folder.
- Passing mentions load too. 2 of 240 references sit on a "do not" line. That costs bytes and breaks nothing.
- One level only. 13 of 234 library files name another library. Those do not chain.
- Batch skills need nothing extra. They already take the parent's step files (`context-build.ts:178-182`).
- Kit files and `always`: leave them fixed in this change. Only 49 of 253 steps name `kit/quickref.md` or `kit/contracts.md`, so "paste only when named" would drop the kit from 204 steps at once.
- What it changes today, before any text edit: over 120 routes the pasted library bytes go from 2,120,240 to 1,635,587 (minus 23%). Some routes grow, because F2 files start loading at start: `test-audit-journey-strategy` `reality-pr` 19,871 to 81,495. 36 of 240 references sit on an "if / when / only" line, so some were meant to be opened later.
- Deletable: `scan-context-loading.ts` and its coverage file, `hooks/tests/batch-library-map.test.ts` (261 lines), `getSkillContextLoadingContract` (`hooks/infrastructure/skill-registry.ts:526`, no caller outside its file), the finding at `workflow/scripts/contracts-verify.ts:312-318`, the second copy of the loader logic in `skills/_shared/scripts/replay-injection.sh:93`, and 1,051 header lines in the `libraries:` and `context_loading:` blocks.
- Migration: 20 skills, 253 steps. For each of the 239 pairs the author adds one sentence that names the library, or lets it go. For the 81, the author accepts the load or removes the path. This is the E1 work already planned, done once.

## 3. Pick
A's derive-at-load.
- O1 · Keep the list plus an agreement check: two copies of one fact and a guard between them. F3 shows what a guard on this list produced.
- O2 · Generate the list by script: a generated file plus a drift check. The repo has that pattern today (`coverage-drift`) inside the same failing setup.
- O3 · Derive at load (A): one copy. A new step is one file plus its `routes:` line. Drift cannot exist.
- O4 · Cleanup only: F1 comes back.
Why O3 for a growing framework: the step author writes "Read `libraries/x.md`" anyway. Making that sentence the only declaration removes a place to forget. The cost is one rule authors must know: a library path in a step means it is pasted at start.
Conditions: C1 the recognition rule of section 2, written once in the shape contract. C2 section 4. C3 migrate skill by skill, each with the route size table before and after, and a paired run on the heavy routes.

## 4. Fit with the deterministic-code rule
- It fits. "This path is in the text" and "this file exists" are yes or no facts.
- The failure that could block real work: a typo in a path inside a sentence. The loader fails the whole start text on a missing library file (`context-build.ts:241`), so a typo would refuse a dispatch in a client walk. Avoid it with one verify check that replaces the eight codes of the scan: every library path named in a step file exists. Today 1 such dead path is in the mapped steps and 2 in the 274 step files of skills without list 2.
- The quiet failure: an author deletes the sentence and the library stops loading. Nothing blocks. It shows in the route size record and in the worker opening the file itself.
- A consumer's own skill that still has `context_loading` after the removal: the loader names the key and the fix in one refusal line (the 7a pattern), not a silent ignore.

## 5. What else breaks at scale
- X1 · Catch-all steps. 5 `whole-skill-default.md` files hold 121,001 bytes and restate the phase steps, so every new step needs a second copy there. Blueprints name `route: default` 35 times (`grep -rn "route: default" .claude/workspaces/*/blueprints/*.md`).
- X2 · List 1 (`routes:`) stays hand-kept. That is right: it is the blueprint's contract, with one entry per step. Keep it.
- X3 · Ten loader lines per skill: 792 lines in 78 `SKILL.md` files (`grep -c inject-context`). Each new skill adds ten. Not fixed here.
- X4 · Copies of libraries across skills are not a problem: no two library files are identical (hash over 234 files).
- X5 · Shared libraries load only by the `_shared/libraries/` path form, so that form must stay exact in step text.

## 6. Authoring rule files that change under O3
- `workflow/skill-shape-contract.md` (Step 0 Library Discovery, line 74): replace the list 2 rule with C1 and the two author sentences from the split plan.
- `skills/_template/SKILL.md`, `skills/meta-create-skill/kit/{skill-template,partitioned-skill-template,quickref-template,contracts-template}.md`, `libraries/skill-quickref.md`, `subroutines/phases/whole-skill-default.md`, and the `SKILL.md` of `meta-create-skill`: remove the `context_loading` block and the library inventory, add "name the library path in the step that uses it".
- `skills/meta-update-skill-subroutines`: `kit/subroutine-spec-template.yaml`, `libraries/subroutine-spec-schema.md`, `subroutines/{spec/validate-schema,writer/subroutine-file,updater/skill-table,migration/legacy-structure}.md`, its `SKILL.md`: drop the steps that write or validate the map. `updater/skill-table` then edits `routes:` only.
- Not on A's list, found by `grep -rlI context_loading .`:
  - `schemas/skill.schema.yaml`: remove the key.
  - `guides/creating-skills.md:50,80`, `docs/creating-components.md:67,178`, `workflow/guides/skill-partitioning-migration.md:88,144,236`, `workflow/orchestrator/handoff-schema.md:310`: same text change.
  - `skills/_shared/subroutines/loading/kit-quickref.md:7,14,26`, `skills/_shared/libraries/r1-r7-execution-method.md:459`, `skills/write-content/kit/{quickref,contracts}.md`, `skills/test-audit-technical-seo/kit/quickref.md:46`: one line each.
  - `skills/meta-create-blueprint/SKILL.md:52`: this is the skill's own list 2 block, so it migrates like the other skills. No rule text there.
- Code and checks: the files listed as deletable in section 2, `package.json:210` (`hooks:verify-libraries` becomes the one existence check or goes into `contracts:verify`), and the tests that build fixtures with the map (`hooks/tests/{batch-size-fit,context-paging-walk,rule-pipeline-order,scan-skill-shape}.test.ts`, `hooks/tests/fixtures/size-fit/size-fit-parent/SKILL.md`). Recorded transcripts that contain the word stay as they are.

## Research
- agent-ecosystem `skill-validator` README, last changed 2026-10-18 (GitHub commits API), https://raw.githubusercontent.com/agent-ecosystem/skill-validator/main/README.md. "The checker walks a reachability graph starting from the SKILL.md body using string containment (not just markdown links). If the relative path `references/guide.md` appears anywhere in a file's text, it counts as referenced." The text is the declaration there, with no separate manifest.
