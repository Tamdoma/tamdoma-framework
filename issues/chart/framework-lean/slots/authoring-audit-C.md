# Authoring Rules & Templates Audit — Slot C

Base checked: `origin/main` (`49106eb475`: 100 real skills, 532 skill subroutines excl. `_template`/`_shared`). Read-only; no paid calls.

## 1. Duplicates Table

| Rule / Skeleton | Files stating it (`origin/main`) | Same or Different |
|---|---|---|
| Skill skeleton (4+ copies) | `_template/SKILL.md` (391L), `meta-create-skill/kit/skill-template.md` (251L), `kit/partitioned-skill-template.md` (319L), inline YAML in `whole-skill-default.md:115-155,352-382` | **Different** (`_template` vs `skill-template` differ in 384 lines; `kit/` templates drop `!` page lines and `routes:`) |
| Feature subroutine template (3 copies) | `meta-create-skill/kit/feature-subroutine-template.md` (82L), `meta-update-skill-subroutines/kit/feature-subroutine-template.md` (100L), `_template/subroutines/_example.md` (52L) | **Different** (59 diff lines: `meta-update` has YAML frontmatter and drops apply-change/metadata-boundary rules; `meta-create` & `_example` omit frontmatter) |
| Frontmatter & shape rules (6 copies) | `workflow/skill-shape-contract.md` (209L), `_shared/common-boilerplate.md` (309L), `guides/creating-skills.md` (132L), `docs/creating-components.md` (374L), `workflow/guides/skill-partitioning-migration.md` (237L), `meta-create-skill/subroutines/phases/whole-skill-default.md` (608L) | **Different** (conflicting rules on `kit/`, `routes:`, `context_loading`, `unit_execution:`) |
| Route & dispatch rules (4 copies) | `skill-shape-contract.md:85-160`, `common-boilerplate.md:84-114`, `workflow/orchestrator/handoff-schema.md:99-159`, `docs/creating-components.md:234` | Mostly same; older guides omit `routes:` |
| Parallel unit contract (3 copies) | `workflow/patterns.md:41`, `_template/SKILL.md:212-215`, `whole-skill-default.md:318,571` | Same concept, scattered across 3 files |

## 2. Conflicts (Docs vs Code Truth & Live Skill Counts)

1. **10 `!` page lines:** `skill-shape-contract.md:27,76` & `_template/SKILL.md:141-150` require 10 `inject-context.ts --page 1..10` lines for `handoff` skills. **Both `meta-create-skill/kit/{skill,partitioned-skill}-template.md`, `guides/creating-skills.md`, and `docs/creating-components.md` omit them completely.** *Code truth:* `context-pages.ts:7-8` (`PAGE_COUNT = 10`) & `context-paging-walk.test.ts` require 10 lines. *Live:* **77/100** skills have `--page 1..10`, **0** use single-line injection.
2. **`routes:` map & `default:` key:** `skill-shape-contract.md:148,159` & `_template/SKILL.md:68-69` require `routes:` + `default:` when `subroutines/` exists. **`meta-create-skill/kit/*-template.md`, `whole-skill-default.md:352-382`, `guides/creating-skills.md:108`, and `docs/creating-components.md` omit `routes:` (still referencing stale `unit_execution:`)**. *Code truth:* `context-build.ts:189` hard-fails if `subroutines/` lacks `routes:`; `scan-skill-shape.ts:474-478` (`routes_field`, report-only) checks `routes:` exists, not `default:`. *Live:* **47/47** skills with `subroutines/` declare `routes:` (48 routed total); **46/48** have `default:` (absent in `arch-plan-satellite-network`, `dev-cf-workers-deploy`).
3. **Subroutine YAML frontmatter:** `meta-update-skill-subroutines/subroutines/writer/subroutine-file.md:92,170` & its `kit/feature-subroutine-template.md` require YAML frontmatter (`inputs:`, `outputs:`); `meta-create-skill/kit/feature-subroutine-template.md` & `_template/subroutines/_example.md` omit it; `skill-shape-contract.md` is silent. *Code truth:* `scan-skill-shape.ts:581-582` skips subroutines without frontmatter; `context-build.ts` pastes plain text. *Live:* **378/532** skill subroutines (408/563 incl. `_shared`/`_template`) have frontmatter; **154** (155 total) do not.
4. **`kit/quickref.md` & `kit/contracts.md`:** `guides/creating-skills.md:64`, `docs/creating-components.md:31,65,162`, `whole-skill-default.md:88,272,566-570`, and `skill-partitioning-migration.md:233` call `kit/quickref.md` (and in `whole-skill-default.md:570`, `kit/contracts.md`) **required**; `_template/SKILL.md:46` marks `contracts:` optional. *Code truth:* `context-build.ts:261-268` makes **both optional**. *Live:* **42/100** have `kit.quickref`, **8/100** have `kit.contracts`.
5. **`context_loading` & `libraries.required`:** `skill-partitioning-migration.md:236` says *"Always include `context_loading`"*, `whole-skill-default.md:276-278` requires `libraries.required` + `context_loading` + `quickref` `bindings`, while `_template/SKILL.md:52` & `skill-template.md:24` leave it commented out. *Code truth:* `contracts-verify.ts:312-317` requires `context_loading.mode: conditional` only when `libraries.required` is present; `context-build.ts:273-286` falls back to `libraries.required` if `context_loading` is absent. *Live:* **20/100** have `context_loading`, **18/100** have `libraries.required`.
6. **Self-contradiction inside `meta-create-skill`:** `whole-skill-default.md:115` points to `_template/SKILL.md` while `:385` points to `kit/{skill,partitioned-skill}-template.md` (384 diff lines apart).

## 3. Roles & Ownership

- **Is `_template/` used by anything?** `git grep "skills/_template" origin/main` shows **0 runtime callers** — only doc links (`docs/creating-components.md:21`, `whole-skill-default.md:115`, `global/blueprints/_template.md:215`), `.gitignore:30-37`, and explicit skip filters (`skill-registry.ts:117`, `scan-skill-shape.ts:203`, `context-paging-walk.test.ts:164` noting unparseable placeholder YAML, `batch-scripts.test.ts:469`).
- **Single ownership:** `.claude/workflow/skill-shape-contract.md` should be the **one rulebook**; `.claude/skills/_template/` should hold the **one shared skeleton set** read by both meta skills. Neither meta skill should keep private template copies or restate rules.

## 4. Cleanup Proposal (Tied to Q3 Scaling)

- **Keep 3 canonical authoring files:**
  1. `.claude/workflow/skill-shape-contract.md`: single rulebook — updated **once** with Q3's subroutine-own YAML frontmatter `libraries:`, optional `kit/`, 10 `!` page lines for `handoff`, and `routes:`.
  2. `.claude/skills/_template/SKILL.md`: single parseable skill skeleton (10 `!` page lines, `routes:`, no `context_loading` list 2, optional `kit/`).
  3. `.claude/skills/_template/subroutines/_example.md`: single subroutine skeleton (YAML frontmatter with `inputs:` + `libraries:` per Q3, plus the apply-change/metadata-boundary rules).
- **Delete redundant/drifted files (~2,000+ lines):** `meta-create-skill/kit/{skill-template,partitioned-skill-template,feature-subroutine-template,unit-subroutine-template,quickref-template,contracts-template}.md`, `meta-create-skill/libraries/skill-quickref.md`, `meta-update-skill-subroutines/kit/feature-subroutine-template.md`, `.claude/guides/creating-skills.md` (132L), `.claude/workflow/guides/skill-partitioning-migration.md` (237L); trim duplicated skill-shape sections out of `.claude/docs/creating-components.md` and `_shared/common-boilerplate.md` to 1-line links to `skill-shape-contract.md`.
- **What each meta skill keeps:** `meta-create-skill` keeps only the short skill-creation workflow pointing to `skill-shape-contract.md` and `_template/`; `meta-update-skill-subroutines` keeps only the subroutine-add workflow + `subroutine-spec-template.yaml` pointing to `_template/subroutines/_example.md` (writing `libraries:` into the subroutine header and dropping `SKILL.md` list-2 edits).
- **Q3 tie-in:** Replacing list 2 with subroutine frontmatter `libraries:` edits **one rulebook + one skeleton** instead of 14 drifted copies.

## Research

- **`jordan-gibbs/hyperresearch` CHANGELOG** (**2026-11-16**, `https://github.com/jordan-gibbs/hyperresearch`):
  > "Agent descriptions and skill text no longer claim 'Runs on Sonnet/Opus' (or Sonnet-specific context-window sizes) — the rendered model: line is the single source of truth, so a model override can never be contradicted by stale prose... Drift-proofed by tests: any literal `model:` line in an agent template, or any 'Runs on ' claim in rendered output, fails the suite."
  - Confirms one structural source of truth beats duplicated prose across templates and rule docs.
