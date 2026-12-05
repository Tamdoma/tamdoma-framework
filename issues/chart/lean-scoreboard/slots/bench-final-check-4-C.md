# Fourth focused check: loaded-files rerun rule (slot C)

**Disagree with B's `Read + Skill` rule as written.** Tested directly on two real baseline captures, it misses almost every framework file a job actually loads or runs, which breaks signposts 3a.

## Evidence (tested on real `akrogon run-check` captures)

- **`seo-planning-national`** (`~/.claude/projects/-tmp-akr-run-run-4RhhqN-ia-spine-seo-planning-...`): **`Read` paths = 0**. Only `Skill: test-audit-technical-seo` appears under B's rule. Yet the run executed **10 `!` `inject-context.ts` lines**, **10 `.claude/` Bash scripts** (`inject-schema-facts.ts`, `read-wireframes.ts`, `check-seo-plan.ts`, `_shared/libraries/schema-plan/index.js`, `meta-plan-summary.js`), and **2 hooks** (`pretool-skill.ts`, `posttool-skill.ts`).
- **`unique-pages` / `write-content`** (`~/.claude/projects/-tmp-akr-run-run-6fiEDG-website-writing-brief-...`): **all 9 `Read` paths are `.spec/` consumer files**; **0 `.claude/` files appear in `Read`**. Yet the run executed **10 `!` `inject-context.ts` lines per skill**, **20 `.claude/` Bash scripts** (`batch-lane.ts`, `gate-repairs.ts`, `allocate-area-facts.ts`, `carry-page-reviews.ts`, `log-facts.ts`, etc.), and **3 hooks** (`index.ts`, `pretool-skill.ts`, `posttool-skill.ts`).

## Four classes missed & signposts conflict

1. **Injected model-read text (conflicts with 3a)**: `.claude/skills/_shared/scripts/inject-context.ts` injects each route's subroutines, mapped `_shared/libraries/*`, principles, and kit quickrefs before the turn starts — none appear in `Read`. Under B's rule, charts 9 (`lean-batch-context`), 10 (`lean-skill-text` editing subroutines), and 11 (`lean-shared-libraries`) would falsely skip their 3a paired proof.
2. **Executed scripts & gates**: `Bash`-invoked `.claude/` scripts and `verification-gates.json` scripts never appear in `Read`.
3. **Hooks & host config**: `.claude/hooks/*`, `.claude/settings.json`, and `CLAUDE.md` fire without `Read` (invisible for charts 4 and 5).
4. **Signposts 4a**: An objective file-closure rule **does** fit 4a (yes/no reachability) — only the `Read + Skill` source set is wrong.

## Fix

1. **Build each job's deterministic file closure from 4 objective sources** (not `Read + Skill` alone):
   - **Injected-context closure**: resolve each baseline `Skill` + handoff through `.claude/skills/_shared/scripts/context-build.ts` (`SKILL.md`, subroutines, mapped `_shared/libraries/*`, principles, kit files) plus `inject-context.ts`/`context-build.ts`/`context-pages.ts`.
   - **Executed scripts**: `.claude/` paths parsed from baseline `Bash` commands + `verification-gates.json` of invoked skills.
   - **Fired hooks & host config**: hook entrypoints recorded in baseline `attachment` hook events (+ their `.claude/hooks/` imports), `.claude/settings.json`, and `CLAUDE.md`.
   - **Non-`.spec/` `Read` paths** (e.g., blueprints in the walk slice).
2. **Keep the 70-run cap honestly when a shared file hits all 5 jobs** (e.g., `inject-context.ts` in `lean-batch-context`): explicitly cap shared-mechanism charts to the representative jobs that exercise the change (1 single step + the 3-page parallel job + walk slice = 15 runs instead of 25), rather than letting an incomplete `Read` filter drop jobs silently.
