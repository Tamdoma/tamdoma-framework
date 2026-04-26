# Position

Codex's planning position is that the size scanner should be baseline-aware enforcement, not a blunt line-count hammer.

The purpose is to stop regressions and guide migration, not to fail the repo because existing known skills are large today. The live inventory currently includes several skills above the Claude Code documentation recommendation to keep `SKILL.md` under 500 lines:

```text
dev-build-astro                  2136 lines
design-create-components          769 lines
design-create-mockup              667 lines
test-audit-technical-seo          639 lines
meta-create-skill                 612 lines
arch-design-landing-wireframe     533 lines
```

Those are migration targets, but they cannot all be fixed in the scanner issue. The scanner should make them visible and prevent them from growing or multiplying while later issues migrate them deliberately.

The scanner should enforce two ideas:

```text
known oversized skill
  allowed temporarily only if listed in the migration baseline
  should not grow without being called out

new oversized skill
  fail verification
  must be slimmed or explicitly added to a migration issue
```

This issue should not rewrite any skill. It should produce measurement, exception policy, and verification hooks that later migration issues can use as objective evidence.

# Recommended Direction

The implementation should add a scanner under `.claude/hooks/tests/`, likely named something like `scan-skill-shape.ts` or `scan-skill-size.ts`. It should be run from the existing verification path if that path already collects hook tests. If the repo has a standard `hooks:verify` or `framework:verify` route, the scanner should be included there.

The scanner should collect every real skill `SKILL.md` under `.claude/skills`, excluding templates and test fixtures by explicit path rules. It should report:

- skill name;
- SKILL.md path;
- line count;
- threshold;
- whether the skill has subroutines;
- whether it is in the migration exception baseline;
- owning migration issue if excepted;
- pass/fail/warn status.

The baseline should be stored as a framework-owned artifact, for example:

```text
.claude/hooks/tests/skill-shape-baseline.json
```

The exact path can change, but the baseline should be machine-readable. Avoid hiding exceptions in prose.

The baseline entries should look conceptually like:

```json
{
  "skill": "dev-build-astro",
  "max_current_lines": 2136,
  "target_issue": "05-dev-build-astro-migration",
  "reason": "proof-case migration target"
}
```

The scanner should fail when:

- a non-baselined `SKILL.md` exceeds the threshold;
- a baselined skill grows beyond its recorded maximum without updating the baseline intentionally;
- a baseline entry points to a missing skill;
- a baseline entry has no owning migration issue;
- a migrated skill remains in the baseline after it falls below threshold, unless explicitly justified.

The scanner may warn, rather than fail, when a baselined skill is still oversized but has not grown. That keeps the repo honest without blocking every interim step.

The scanner should also perform lightweight shape checks where practical. It should not parse every obligation semantically, but it can check for obvious markers:

- presence of `## Subroutines` when subroutine files exist;
- presence of purpose/use-when detail in the advertised subroutine catalog when subroutine files exist;
- presence of Direct Mode local planning guidance that tells the worker to consider helpful advertised subroutine(s) when `handoff.subroutine` is omitted;
- subroutine files under `subroutines/[partition]/[name].md`;
- absence of broken subroutine table links if links are explicit;
- overly large SKILL.md files with no subroutines.

Do not make this scanner responsible for runtime target validation. Issue 03 owns selected-target correctness.

# Risks

The main risk is blocking the migration before the migration can happen. If existing oversized skills fail immediately, the scanner will be disabled or ignored. Baseline-aware enforcement avoids that.

The second risk is making the threshold feel arbitrary. The threshold should be tied to the official Claude Code skill guidance, but the framework should still treat behavior preservation as more important than line count. A threshold is a trigger for review, not permission to delete rules.

The third risk is exception rot. If the baseline has no owner issue and no cleanup rule, it becomes permanent technical debt. Every exception needs a migration issue and eventual removal criteria.

The fourth risk is overbuilding shape detection. The scanner should catch objective file-shape problems. It should not try to judge whether prose is "too procedural" through brittle text heuristics.

The Direct Mode routing risk is making the scanner semantic. It should not decide whether the catalog descriptions are excellent. It should only check that partitioned skills expose a catalog and Direct Mode local planning section that issue 03 can validate structurally.

The fifth risk is duplicate scanner logic. If there are existing verification helpers for walking skill files or parsing frontmatter, the implementation should reuse them instead of writing a parallel crawler.

# Simpler Alternative

The simpler alternative is a report-only script that prints line counts.

That is useful but insufficient. The user asked for enforceable framework change. A report-only script would not stop new oversized skills.

The smallest acceptable version is:

```text
line-count scanner
machine-readable baseline
fail new oversized skills
warn known oversized skills
fail stale baseline entries
```

Shape checks can be added if simple, but line-count enforcement with explicit exceptions is the core.

# Checklist

- [ ] Choose scanner file path under `.claude/hooks/tests/`.
- [ ] Reuse existing skill discovery/frontmatter helpers where practical.
- [ ] Exclude `_template` explicitly.
- [ ] Exclude test fixtures explicitly.
- [ ] Count lines for every real `SKILL.md`.
- [ ] Set the default threshold at 500 lines unless the contract issue chooses otherwise.
- [ ] Create a machine-readable baseline file.
- [ ] Add current oversized skills to the baseline with owner issues.
- [ ] Include `dev-build-astro` owned by issue 05.
- [ ] Include design skills owned by issue 06.
- [ ] Include `test-audit-technical-seo` and `meta-create-skill` owned by issue 07.
- [ ] Include `arch-design-landing-wireframe` or other remaining entries owned by issue 08.
- [ ] Fail non-baselined oversized skills.
- [ ] Warn baselined oversized skills that have not grown.
- [ ] Fail baselined skills that grow beyond recorded max without baseline update.
- [ ] Fail baseline entries for missing skills.
- [ ] Warn or fail baseline entries that are now under threshold and should be removed.
- [ ] Add lightweight subroutine shape checks only if objective and low-risk.
- [ ] Check partitioned skills for an advertised subroutine catalog.
- [ ] Check partitioned skills for Direct Mode local planning guidance in `SKILL.md`.
- [ ] Keep Direct Mode checks structural; do not attempt semantic route quality scoring.
- [ ] Do not rewrite any skills.
- [ ] Do not add runtime target validation here.
- [ ] Wire scanner into the appropriate verification command.
- [ ] Document output enough that later issues know which exceptions to remove.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum

Pending peer planning position.

## Addendum Log

- Rewritten as a detailed independent planning position for the skill size scanner subissue.
- 2026-04-25: Updated Codex position for Direct Mode local subroutine planning. Scanner should structurally check that partitioned `SKILL.md` files expose an advertised catalog and Direct Mode local planning guidance.
- 2026-04-25 [Contract reversal notice — preserves position above unchanged]: Issue 01 planning synthesis reversed the singular-handoff decision. The handoff field is now `subroutines` (optional ordered array, 0..N). Scanner shape checks should look for SKILL.md local-planning instructions that reference the plural field name. No change to line-count behavior. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
