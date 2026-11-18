# Design: client-skill-verify

## Binding decisions, verbatim

From issues/chart/test-proof-integrity/forks/verify-relief.md, `## Taken` (A's pick under full autopilot):

1. Leaf `client-skill-verify`: skill text a client run follows names no framework self-test command. Removed: `write-satellite-content/SKILL.md` `## Verification` lines running `content-weaver-contract.test.ts`, `skills:scan`, `hooks:typecheck`, `framework:verify`; the same commands in `design-bootstrap-image-slots/kit/quickref.md` and `dev-cf-pages-deploy/kit/quickref.md` (including its bare `bun test .claude/...` line). Text already scoped "from the framework repository" stays. What still catches framework defects: merge verify on every framework commit; the skill keeps its gates step.

Leaf-review correction (E, adopted as a restatement of "names no framework self-test command"): a skill's own `test:*` script or test-file line in skill text a run follows is a framework self-test command, so the four further skill files listed in the brief are in scope. (A,E)

Reason: signpost 2a (a check that cannot judge client output is removed, naming what still catches the failure). Foreclosed: sequential core, computed memory cap, pins-only (see the fork).

Exclusions: the runner setting and pin rewrite belong to `verify-lane-limit`. `bun-test-path-args` does not touch `dev-cf-pages-deploy/kit/quickref.md`.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: no new test; this is text removal whose proof is a grep in the leaf report, a reading by the reviewing seat and the existing `skills:scan` shape check. No committed test asserting absent strings.

## Leaf architecture

- Owned: `.claude/skills/write-satellite-content/SKILL.md`, `.claude/skills/design-bootstrap-image-slots/kit/quickref.md`, `.claude/skills/dev-cf-pages-deploy/kit/quickref.md`, `.claude/skills/cast-satellite-status-report/SKILL.md`, `.claude/skills/cast-draft-changelog/SKILL.md`, `.claude/skills/test-audit-satellite-network/SKILL.md` and `kit/quickref.md`, `.claude/skills/arch-define-entity/kit/quickref.md`. (A,E)
- Consumers of the changed text: sessions dispatched for these skills; `scan-skill-shape.ts` (`skills:scan`) reads SKILL.md shape. Open for the plan: whether any test or contract pins a removed line (grep at base); if so it is updated in this leaf.
- A removed section heading left empty is removed with its lines, or keeps a pointer to the gates step; the plan picks per file.
- Unchanged: `meta-create-skill`, `test-audit-technical-seo` (framework-scoped), `design-create-components`, `design-create-mockup`, `dev-build-astro` (they name validation subroutines, not test commands).
- `blind-capture-consumer` depends on this leaf.
