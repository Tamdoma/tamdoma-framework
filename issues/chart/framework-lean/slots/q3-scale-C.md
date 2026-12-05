# Q3 Scaling: How New Skills & Subroutines Load Libraries — Slot C

Base checked: `origin/main` (`49106eb475`). Read-only; no paid calls.

## 1. Is Hand-Kept List 2 the Scaling Problem? Yes — Repo-Wide Drift

- Python scan over all 101 skills on `origin/main`: **20 skills** have `context_loading` (`253` subroutines in `targets.subroutines`, `301` listed `(subroutine, library)` pairs):
  - **239 of 301 (79.4%)** listed pairs are **never named** in the subroutine's own text (`dev-build-astro` 77/96, `test-audit-technical-seo` 42/56, `test-audit-backlink-portfolio` 32/50, `design-create-components` 16/17, `arch-create-ia` 11/11).
  - **98 existing library files** are **named in subroutine text** (`libraries/*.md` / `_shared/libraries/*.md`) **but missing from list 2** (`test-audit-journey-strategy` 59, `write-content` 19, `dev-build-astro` 8, `arch-create-ia` 7).
- Keeping a separate list in `SKILL.md` far from the subroutine files guarantees drift as skills grow.

## 2. Judging A's Prose-Scraping Proposal

- **Loader diff:** ~35 lines in `.claude/skills/_shared/scripts/context-build.ts:251-330` (read selected subroutines first — already works for `batch.parent` because `:180-185` points `emitDir` at `batch.parent` — parse paths, strip `#anchor`, normalize `../_shared/libraries/`, dedupe, paste).
- **Real traps found on `origin/main`:**
  - Subroutines contain **0** markdown links `[...](libraries/...)` vs **259** bare/backtick paths, so prose scraping must regex English sentences.
  - **6 passing negative mentions** (`do not`, `instead of`, `superseded`) would falsely load forbidden libraries; **4** `#anchor` refs, **44** `_shared/libraries/` refs, and **11** library->library cross-refs exist (never recurse library->library or packet size becomes unpredictable).
  - **Big cutover hazard:** 239/301 currently-loaded libraries are unnamed in prose, and only **49/253** subroutines name `kit/quickref.md` or `kit/contracts.md`, so scraping prose today silently drops ~80% of loaded docs until ~239 files are manually rewritten (and misses references living only in `SKILL.md` or kit files).
- **Deletable validators once `SKILL.md` list 2 goes:** `.claude/hooks/tests/scan-context-loading.ts` (263 lines) + `.claude/hooks/tests/context-loading-coverage.md` + `package.json:210` (`hooks:verify-libraries`), `.claude/workflow/scripts/contracts-verify.ts:258,312-317`, `.claude/schemas/skill.schema.yaml:134-195`, `meta-update-skill-subroutines` list-2 sync; `batch-library-map.test.ts` simplifies.

## 3. Simpler & More Scalable Pick: Subroutine-Own Frontmatter `libraries:`

- **Options compared:**
  - *Keep list 2 + verify-time text-agreement check:* **Reject** — forces double edits on every new step and adds a blocking prose-form check (`signposts 4a`).
  - *Generate list 2 by script:* **Reject** — keeps a redundant generated table in `SKILL.md` that fails verify whenever someone forgets to regenerate (same friction as `scan-context-loading.ts:243`).
  - *Do nothing beyond cleanup:* **Reject** — 79.4% drift proves manual review decays as skills grow.
  - *A's prose-scraping:* Eliminates list 2, but fragile on negative mentions and needs a 239-file manual rewrite.
- **Pick: Put `libraries:` directly inside each subroutine's own YAML frontmatter, and delete `SKILL.md` list 2.**
  - **408 of 563** subroutines on `origin/main` already have YAML frontmatter (`name`, `parent_skill`, `inputs`, e.g., `dev-build-astro/subroutines/phases/font-setup.md:1-12`). Putting `libraries: [libraries/foo.md, ../_shared/libraries/bar.md, kit/contracts.md]` right there means **adding a new subroutine touches ONE file** (zero edits to `SKILL.md` list 2).
  - **Smaller loader diff (~25 lines in `context-build.ts:251-330`):** Read selected subroutines, collect each file's YAML `libraries:` array (plus `SKILL.md` `always` only when truly universal), resolve relative to `emitDir` (handles `batch.parent` automatically), dedupe, paste. Zero regex over prose; immune to `"do not use X"` and `#anchors`.
  - **Lossless migration:** One mechanical script copies the 301 existing list-2 entries into their own subroutine headers (0 silent drops at cutover), deletes `context_loading` in all 20 `SKILL.md` files plus `scan-context-loading.ts`/`hooks:verify-libraries`, and lets lean leaves trim unused entries in the single subroutine file.

## 4. Fit With Deterministic-Code Rule & Failure Mode

- **Fits `signposts 4a`:** Reading a YAML list and checking that each listed file exists is an objective yes/no fact — never guessing intent from English prose.
- **Failure mode & fix:** A typo in a path or broken YAML header could fail mid-walk or silently drop a required library. *Avoidance:* Verify runs `context-build.ts` dry-run over every declared route before merge (failing loudly on invalid YAML or missing files at build time, never silently falling back or waiting for a live client walk), and forbids recursive library->library loading.

## 5. What Else Breaks at Scale That A Missed

- **List 1 (`routes:` in `SKILL.md`) sprawl:** **48 skills** already hold **238 routes** (`origin/main` scan) — adding new steps still requires keeping blueprint `route:` names synced with `SKILL.md` `routes:`.
- **`_shared/libraries/` growth (`98` entries) & per-skill copies (`76` files):** Without one clear home per topic, authors keep cloning shared rules into new skills (e.g., `aesthetic-doctrine.md` duplicated across 2 skills).
- **Batch writer cloning (`11` `batch.parent` skills; 50–71% identical prose per `framework-lean/slots/map-merged.md`):** New batch skills still copy whole subroutine trees unless `lean-batch-context` + `lean-shared-libraries` consolidate shared templates.

## Research

- **Safeguard.sh**, *"Claude Code Rules: Path-Scoped Instructions"*, **2026-10-18**, `https://safeguard.sh/blog/claude-code-rules-path-scoped-instructions`:
  > "If the YAML does not parse, Claude Code ignores the frontmatter and loads the rule as though it had no `paths`, which means a typo can quietly turn a scoped rule into an always-on one."
  - Confirms colocated YAML frontmatter on the rule/step file is the clean scaling pattern, while proving our loader must fail verify on malformed YAML instead of silently falling back.

## 6. Authoring Rules, Templates & Scripts That Change Under This Pick

- **Rulebook & templates (remove `context_loading` list 2; document subroutine frontmatter `libraries:`):**
  - `.claude/workflow/skill-shape-contract.md:159` + `.claude/skills/_template/SKILL.md:52`: drop `context_loading`, state that each subroutine declares `libraries:` in its own YAML frontmatter (including `kit/quickref.md` / `kit/contracts.md` if needed).
  - `meta-create-skill/kit/{skill-template,partitioned-skill-template,quickref-template,contracts-template}.md`, `libraries/skill-quickref.md`, `subroutines/phases/whole-skill-default.md`: remove `context_loading` blocks/examples; show `libraries:` in subroutine templates instead.
  - `meta-update-skill-subroutines/kit/subroutine-spec-template.yaml`, `libraries/subroutine-spec-schema.md`, `subroutines/{spec/validate-schema,writer/subroutine-file,updater/skill-table,migration/legacy-structure}.md`: write `libraries:` into the generated subroutine frontmatter (`writer/subroutine-file.md`) and stop editing `SKILL.md` list 2 in `updater/skill-table.md`.
- **Extra authoring guides missed in the list (`git grep context_loading origin/main`):**
  - `.claude/docs/creating-components.md`, `.claude/guides/creating-skills.md`, `.claude/workflow/guides/skill-partitioning-migration.md:88,144,236`, `.claude/workflow/orchestrator/handoff-schema.md:99,159,310`, `.claude/skills/_shared/libraries/r1-r7-execution-method.md:459`, `.claude/skills/_shared/subroutines/loading/kit-quickref.md:7-97`, and `.claude/skills/meta-create-blueprint/SKILL.md:278` (drop `context-loading-coverage.md` check).
- **Validators, schemas & scripts (`git grep context_loading origin/main`):**
  - **Update:** `.claude/skills/_shared/scripts/context-build.ts:49-55,273-286` (read subroutine frontmatter `libraries:`), `.claude/skills/_shared/scripts/replay-injection.sh:93` (same), `.claude/hooks/infrastructure/skill-registry.ts:536` (remove `context_loading` reader), `.claude/schemas/skill.schema.yaml:134,195` (drop `context_loading`), `.claude/hooks/tests/{batch-library-map,batch-size-fit,context-paging-walk,scan-skill-shape}.test.ts`.
  - **Delete:** `.claude/hooks/tests/scan-context-loading.ts`, `.claude/hooks/tests/context-loading-coverage.md`, `package.json:210` (`hooks:verify-libraries`), `.claude/workflow/scripts/contracts-verify.ts:258,312-317`.
