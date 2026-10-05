# Territory map request: skill-model-rewrite (2026-10-05)

Blind round. Do not read any other `map-*.md` in this folder until told.

## Read
- Chart: `issues/chart/skill-model-rewrite/CHART.md` (destination, two taken forks, contradiction list C1-C9).
- Intake: `issues/chart/skill-model-rewrite/INTAKE.md` (verbatim operator sources).
- Prototype evidence: `slots/proto-arch-create-ia/report.md`, `tables.md`, `ledger.md`, `rewrite.patch`.
- Door rules for a map and rounds: `/home/ivan/.claude/skills/chart-issues/assets/questions.md` (research tiers, pitfalls, what a map covers).

## Locks (operator 2026-10-04)
- Target: 20-30% smaller, no information loss, modernised for Opus 5.5 and Sonnet 5.5, skill by skill, each rewritten skill passes all existing tests.
- Every contradiction found inside a skill is fixed, not kept. Each needs the correct side chosen.
- Operator 2026-10-05: "We need to be super detailed about it, so make sure all the forks make sense and anticipate potential pitfalls. This is something we have to do."

## Live surface (framework HEAD 89714d0ae)
- `.claude/skills/` (92 skills plus `_shared` 1.0 MB, `_principles`, `_template`, `_fixtures`). About 5.3 MB of markdown in total.
- Injector: `.claude/skills/_shared/scripts/inject-context.ts` and what it pulls (handoff, principles, kit, contracts, libraries, docs, unit briefs, subroutines).
- Shape and parse checks: `package.json` scripts (`hooks:selftest`, `hooks:parity`, `contracts:verify`, `skills:scan`, `sections:scan`, the many `test:*` fixture suites), `.claude/hooks/`, any script that parses skill markdown.
- Skill authoring skills: `meta-create-skill`, `meta-update-skill-subroutines`, `_template`.
- Blueprints and orchestrator: `.claude/workspaces/website/blueprints/`, `.claude/workflow/`.

## Related, already handed off (do not re-decide)
- fork-context-size (#122): `issues/open/fork-context-size/` (10 leaves). They change routes, split dev-build-astro's component-build, require routes, page injection up to 280,000 characters, and analytics install. Route fixes belong there, not here.

## Task 1: territory map
Write exactly `/home/ivan/Work/infra/tamdoma/framework/issues/chart/skill-model-rewrite/slots/map-<SLOT>.md`.
Cover, with file:line evidence and research tier per claim:
1. Material forks: each decision that changes the outcome, with options. Name which fork reshapes the most others.
2. Practitioner questions: what someone who has rewritten large prompt/skill libraries for newer models would ask. Name practitioner or primary sources (Anthropic docs for Opus 5.5 and Sonnet 5.5, skill best practices), date read.
3. Pitfalls over the work's lifetime: what the rewrite could break now or invite later, and what would remove each.
4. Inventory facts the forks need: what text is parsed or byte-checked by code, what the existing tests do and do not prove about behaviour, sizes, overlap with fork-context-size leaves.
5. Your proposed order of forks.

## Task 2 (slot B only): information-loss audit
Audit `slots/proto-arch-create-ia/ledger.md` against `slots/proto-arch-create-ia/rewrite.patch`. For every removed or reworded fact, check it still exists with the same meaning in the after-state. List each loss or meaning change with the patch hunk. Also say whether the ledger method itself would scale to 92 skills and what it misses. Write exactly `/home/ivan/Work/infra/tamdoma/framework/issues/chart/skill-model-rewrite/slots/ledger-audit-B.md`.

Write only your output files. Edit nothing else.
