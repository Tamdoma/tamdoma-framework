# Design: lane-orphan-check

## Binding decisions, verbatim

### Tooling scope (issues/chart/skill-rewrite-tooling/forks/tooling-scope.md)
Operator 2026-10-05 (skill-model-rewrite round 8): "4a". Reason: none of these leaves depends on K5, K7 or K11, and five steps must run in a row before the pilot rewrite. Foreclosed: waiting for every fork in skill-model-rewrite.
Standing operator rule 2026-10-05: no personal operator approvals anywhere. Operator approval is standing.

### Protected text 2a (skill-model-rewrite forks/protected-text.md, Answer round 7)
- 2a: two code leaves, each with a failing test first, land before the skills they read are rewritten: `render-ready-core.ts:56-77` fails loudly on a missing marker, a malformed table or lost expected slugs, and the lane-verb skip at `scan-skill-shape.ts:594-595` fails loudly. Their consumed text stays protected after the fix. Existing silent failures in frontmatter readers (`skill-registry.ts`, `subroutine-registry.ts`, `context-build.ts`, `check-batch-reads.ts`) become separate seeds, outside this chart.

### K3 final-shape check, lane (forks/protected-text.md, both peers agree)
- Lane fix (2a): the scan records a blocking finding when a lane sentence (`scan-skill-shape.ts:155`) is not next to a recognised directive, so a reworded verb leaves an orphan sentence and fails (C). The register also holds each cross-skill call as a row (source, target, route), checked independently of the five-verb filter (B).
- Snapshot (3a) needs a code leaf first: narrow exports or root arguments for private readers (`render-ready-core.ts:24,56`, `hooks/infrastructure/pack-registry.ts:311`), a lane call list from the scanner, and a base checkout with working dependencies. It runs exactly the functions named by register rows (B,C).

Excluded: render-ready is leaf `render-ready-loud`. The register row format belongs to `rewrite-proof-harness`.

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- This is a bug fix in framework code. Each fixed behavior gets a test that fails before the fix and passes after it. No mutation score.
- Tests go under `.claude/hooks/tests/` so the blocking `hooks:selftest` check runs them. A later rewrite leaf cannot change tests, so the guard must be in a check every merge runs.
- No vanity tests. Each negative case proves a done-criterion or names the rewrite mistake it catches.
- No model call, no outside call, no auth, no secrets. Chain and live-run rules do not apply.

## Leaf architecture

Owned: `.claude/hooks/scripts/scan-skill-shape.ts` (`checkCrossSkillLane` near :585-610, the finding kind table near :150) and its tests in `.claude/hooks/tests/scan-skill-shape.test.ts` or a new file beside it.

Finding: either a new kind `cross_skill_lane_orphan` set to `blocking` in the severity table, or the existing `cross_skill_lane` kind with a distinct message. The implementer picks one and states it. Exit code follows the existing table (blocking means exit 1).

Orphan rule (C): an orphan is a lane sentence that lies inside no recognised directive's checked span, the span the existing rule already computes from `crossSkillAdjacentText` (`:565,598-607`). One span definition serves both rules. Like the existing rule, it reads SKILL.md only (`skill.content`, `:246-247`).

Interface: `export function crossSkillCalls(skill: string, root: string): CrossSkillCall[]` with `{ source: string; target: string; file: string; verb: string; args: string }` (`verb` is `orphan` when no recognised verb is found; `args` is the trimmed text between the backticked target and the lane sentence) (B). Name may change. Target comes from the backticked known skill name in the span. If an orphan lane sentence names no known skill, the call is still returned with `target: ''` and the scan finding fires.

Not owned: skill markdown, the five-verb list itself.
