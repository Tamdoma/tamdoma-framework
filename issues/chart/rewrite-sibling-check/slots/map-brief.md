# Opening map brief: rewrite-sibling-check (#617)

You are one blind slot (A, B, C or D, named in your prompt) mapping this chart independently. Do not read any other `map-*.md` file in this folder, and do not read `/home/ivan/Work/infra/tamdoma/framework/issues/chart/mirrored-seeds-617-630/slots/` (earlier maps of the same report). Work read-only: write nothing except your return file.

## Task

Map the territory for fixing Tamdoma/tamdoma-framework#617: `batch-lane.ts rewrite` throws `SIBLING_HERO_MISSING` on ecommerce sites because product and category pages have no `hero` section, and a skip-or-substitute fallback blows the batch size limit on flat product routes (~140 siblings each).

Return, in plain compact notes:

1. State at HEAD: does it reproduce, what reads `sibling_heroes`, what the repeat-across-siblings protection actually is today on the create lane and on the rewrite lane, with path and function (no line numbers needed).
2. The material forks (decisions that change the outcome), each with options, your pick, its reason and cost, and what each option could break or invite later.
3. Practitioner questions and pitfalls over the work's lifetime, each with what removes it.
4. Every external operation or pre-existing key part a fix would rely on (existing checker verdicts, existing data shapes, existing tests), so the door can prove it before handoff.
5. Whether this is one outcome or more, and anything here another open chart or open leaf under `issues/open/` already covers.

## Intake

`/home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-sibling-check/INTAKE.md` (the full report, verbatim). The report was filed from a vendored consumer copy; check every claim at framework HEAD.

## Live surface (start here, follow what you need)

- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/batch-size-fit.ts` (`siblingHeroes`, `rewriteBatchItems`, `routeParent`)
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/scripts/batch-lane.ts` (rewrite command)
- `/home/ivan/Work/infra/tamdoma/framework/.claude/workflow/orchestrator/parallel.md` section Selected-page rewrite
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-batch/SKILL.md` (the `sibling_heroes` rule)
- `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/write-review-copy/SKILL.md` and `subroutines/lanes/website.md` (sibling-repeat pass by `page_type`)
- Tests: `/home/ivan/Work/infra/tamdoma/framework/.claude/hooks/tests/batch-lane-rewrite.test.ts`, `website-rewrite.test.ts`, `output-dir-identity.test.ts`, `client-voice-spine.test.ts` (each reads `sibling_heroes`)
- Blueprints that route Selected-page rewrite, and the wireframe section libraries under `.claude/skills/arch-create-wireframe/libraries/`

## Locks (binding for this session)

- Session signposts: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-sibling-check/forks/signposts.md`, section Taken. In short: remove a whole failure class first; one simpler part that does the same job beats a point fix; fix the producer before adding a check; every change to what blocks (adding or removing a refusal such as `SIBLING_HERO_MISSING`) is the operator's decision and goes to the needs sheet; fix forward, no migration of live sites.
- Operator, 2026-11-12, whole session: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- Do not read `.env` files (`.env.example` included) or any Formspark token.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once. A section you have not read, content changed since you read it, and content lost to compaction stay readable, and the full source is allowed when the source is the subject of the work (here: the files under Live surface). Name sections, never line ranges, when citing process text.

## Return

Write your notes to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/rewrite-sibling-check/slots/map-<your letter>.md` (for example `map-B.md`), then run:

`hc send t3k "done <your letter>: <return path>"`
