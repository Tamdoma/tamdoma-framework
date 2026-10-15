# Intake: spec-path-categories

## Scope
Agent writes to the deliverable folders that shipped workspaces and skills use are accepted by the spec-path hook, and a newly used category cannot silently become unwritable again.

Reproduced by A 2026-10-13 with `decideSpecPath` on main 92b9f3131: blocked `.spec/shared/deliverables/seo/...` (as unknown agent "shared"), `.spec/shared/deliverables/design/...`, `.spec/shared/deliverables/voice/...`, `.spec/workspaces/seo/deliverables/seo/...` and `.spec/workspaces/strategy/deliverables/audit/...` (unknown "seo", "audit"). Allowed: `.spec/workspaces/website/deliverables/writing/...`.

Operator 2026-10-13 Q4 4a (backlink-audit-run handoff): #231 charted separately.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#231
- Operator: 2026-10-13 chart-issues door

## Source: Tamdoma/tamdoma-framework#231
# validate-spec-path rejects the seo deliverable category that the shipped seo workspace writes to

Source: Tamdoma/tamdoma-framework#231
URL: https://github.com/Tamdoma/tamdoma-framework/issues/231

Unverified intake.

## Observation
`.claude/hooks/validation/validate-spec-path.ts` blocks writes to `deliverables/seo/...` paths. `loadKnownAgents` (lines ~120-134, in both the main list and the catch fallback) only lists administration, architecture, broadcasting, design, development, meta, testing, writing, orchestrator and user. The check near line ~623 rejects any deliverable whose category is not in that list. The release ships `.claude/workspaces/seo`, and `.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md:16-18` writes `.spec/shared/deliverables/seo/backlink-portfolio-audit/<site-slug>/...`.

## Location
Release `tamdomasource/release`. Hook `.claude/hooks/validation/validate-spec-path.ts`. Seen while running seo-workspace work in a client repo.

## Reproduction
Run seo-workspace work that writes to `.spec/.../deliverables/seo/...`. The spec-path hook rejects the write. Happens on every such write.

## Expected behavior
Deliverable paths that the shipped seo workspace and its skills write are accepted by the spec-path hook.

## Urgency
Blocks seo-workspace deliverables. The client repo worked around it by adding `'seo'` to both category lists locally. A framework update overwrites that local edit.

## Settled without a fork
- Shared lane (A,B,C): an explicit `.spec/shared/deliverables/<category>/<name>/...` lane is matched before the root category-first pattern, so `shared` is never read as a category. Direct writes of that shape are allowed. Shared infrastructure and business rules stay unchanged.
- Root category-first lanes (`.spec/<category>/deliverables/...`) stay; retiring them is out of scope (B,C).
- Messages say "category", not "agent" (C, A).
- The writer of `.spec/shared/deliverables/voice/` stays unknown (only a pitch reader found). No decision depends on it: the shared lane accepts that shape for any writer (2026-10-13).
