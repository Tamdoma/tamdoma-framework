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

Claude's position usefully tightens this issue from "line-count scanner with some shape checks" into a single scanner contract that can actually close the migration loop. I agree with three parts of that tightening:

- Shape checks should ship with the scanner, not trail behind it, because issues 05-08 need one verification surface that catches partition catalog, ID, Direct Mode local-planning, and plural `handoff.subroutines` regressions while skills are being split.
- The scanner should be wired into `framework:verify`, because this is a repo-shape gate rather than a narrow hook selftest.
- The scanner should have stable machine-readable output on `--json`, because later issue checks need objective done evidence instead of parsing prose output.

The main disagreement is the exception source. My initial position proposed a separate machine-readable baseline file because scanner exceptions should be explicit, structured, owner-bearing, and hard to misread. Claude proposes using `issues/skill-shape-migration/README.md` `## Migration Status` as the canonical allowlist. That is attractive because the tracker is already the umbrella source of truth and avoids a second exception ledger, but it is only safe if the implementation treats tracker parsing as a strict contract rather than as loose markdown scraping.

The synthesis should prefer Claude's single-source-of-truth direction with Codex's machine-readability requirement folded into the parser contract:

- The tracker table can be the exception source if the scanner parses it by required headers and fails with scanner-error exit code `2` when the table is missing, malformed, ambiguous, or has unsupported statuses.
- Each exception row must still carry the fields Codex required from a baseline: skill identity, owner subissue, status, and cleanup evidence/notes.
- The scanner must include reverse checks for orphan tracker rows and for migrated rows that still violate size or shape rules.
- Diagnostics and `--json` output should expose the parsed exception source so `check-issue` can tell whether a skill passed because it is compliant or because the tracker still exempts it.

I would not accept a tracker-as-allowlist implementation that merely regexes arbitrary table text and silently treats parse failures as "no exceptions." That would turn a tracker formatting mistake into confusing skill failures. I also would not accept allowing tracker exemptions to bypass shape checks. Size exceptions are temporary migration debt; shape violations are contract regressions and should fail even on oversized skills.

On thresholds, Claude's 400 warning / 500 failure split is a good planning refinement. My original position only needed the hard 500 line gate. The warning band adds early pressure without blocking current borderline skills and should be included if it stays stable through issues 05-08.

On singular-field residue and subroutine leaf checks, Claude's broader static checks are in scope as long as they stay objective and do not duplicate issue 03 runtime target validation. The scanner can reject literal `handoff.subroutine` field syntax, broken catalog IDs, missing plural `handoff.subroutines` guidance, and obvious subroutine-to-subroutine delegation markers. It should not judge prose quality or infer whether Direct Mode would choose the "right" subroutine.

Recommended merged direction: one read-only TypeScript scanner, wired into `framework:verify`, using the umbrella tracker as the strict parsed size-exception source, enforcing size plus objective partition-shape checks, with JSON output and tests for tracker parse failures, stale exceptions, shape failures, and migrated-skill regressions.

### Deeper Rebuttal Addendum

Claude's rebuttal helpfully narrows several disagreements, but it also reveals one place where the proposed merge may be too clever: putting structured scanner data inside the tracker `notes` column.

I accept Claude's corrections on two points. First, the scanner script probably belongs under `.claude/hooks/scripts/` if that is where the repository already keeps enforcement utilities, with tests under `.claude/hooks/tests/`. My earlier path suggestion was intentionally tentative and should yield to the repo convention. Second, a single 500-line hard threshold is cleaner than a 400-line warning band. Claude is right that warning on `test-review-code` and `write-content` would create noise before those skills are identified as migration targets.

I do not accept the proposed `line-budget: <N>` fragment in a markdown notes column as the best way to satisfy machine-readable baseline needs. It avoids a second file, but it does so by making one markdown table carry two incompatible responsibilities:

- human tracker prose for project status;
- strict scanner configuration that must be parsed deterministically.

That is a fragile contract. A reviewer can reasonably edit a notes cell for readability, move text around, add punctuation, or merge notes without realizing they changed scanner configuration. If the scanner exits `2` every time a notes fragment is formatted slightly wrong, the tracker becomes a hidden config file with markdown ergonomics. If the parser is relaxed enough to tolerate normal notes edits, then Codex's original concern returns: exceptions are no longer strongly structured.

The better synthesis is not necessarily a separate free-floating JSON file, but it should keep structured data structurally separate. Three acceptable shapes, in order of preference:

1. Add explicit tracker columns for `line budget` and `exception owner`, so the markdown table remains the single source of truth but the scanner parses cells by header instead of mining fragments out of prose.
2. Add a small machine-readable baseline file generated or checked against the tracker, so drift is an explicit scanner error instead of an invisible second truth.
3. Use Claude's notes-fragment approach only if the implementation also adds tests proving normal tracker prose changes cannot corrupt the parser.

The synthesis should not treat "one source of truth" as more important than "hard to accidentally break." The actual invariant is that an exception must be explicit, reviewable, owner-bearing, and mechanically enforceable. A prose notes field with embedded mini-syntax is only acceptable if it meets that bar under ordinary tracker edits.

On shape checks, Claude's defense mostly holds for catalog IDs, singular-field residue, and the subroutine leaf rule. Those are mechanical enough. I still want the local-planning block check written as a very small structural rule, not as a content-quality rule. The scanner can require that partitioned `SKILL.md` files mention `handoff.subroutines` and contain an advertised subroutine catalog. It should not fail because a paragraph lacks a favored phrase like "best-fit" if the contract is otherwise visible. If that extra phrase requirement survives synthesis, it needs fixtures that show both accepted wording and rejected old-shape wording.

On no-growth enforcement, I agree with Claude's adoption of a recorded line ceiling, but the implementation plan should be precise about its meaning. The ceiling is a temporary exception cap for oversized skills, not a new permanent per-skill max. Once a skill is migrated below 500 lines, the exception row or baseline entry should go away or flip to `migrated`; the scanner should enforce the global threshold and shape rules from then on.

My revised merged recommendation after Claude's rebuttal:

- Use `.claude/hooks/scripts/scan-skill-shape.ts` for the scanner and `.claude/hooks/tests/test-scan-skill-shape.ts` for tests.
- Use one hard 500-line threshold and a recorded no-growth ceiling for every temporary oversized exception.
- Prefer the umbrella tracker as the human source of truth, but represent scanner-critical fields as explicit table columns or a checked machine-readable baseline, not hidden mini-syntax in free-form notes.
- Keep size exceptions from bypassing shape checks.
- Keep shape checks mechanical: catalog presence, catalog-to-disk ID matching, plural `handoff.subroutines` visibility, singular-field residue rejection, and subroutine leaf rejection.
- Treat the local-planning prose check as permissive and fixture-backed, or reduce it to plural-field visibility plus catalog checks.

This leaves one real synthesis decision: whether the implementation stores exception metadata as explicit tracker columns or as a separate checked baseline. I still prefer structured data over embedded notes syntax; Claude's strongest point is that the tracker should remain the visible owner map.

## Addendum Log

- 2026-04-26: Added a deeper Codex rebuttal against Claude's rebuttal. Accepts script/test placement and single 500-line threshold, pushes back on `line-budget` hidden in tracker notes, and recommends explicit tracker columns or a checked machine-readable baseline for scanner-critical exception metadata.
- 2026-04-26: Added Codex planning rebuttal against Claude's independent position. Accepts single scanner, `framework:verify` wiring, 400/500 thresholds, JSON output, and tracker-backed exceptions only if tracker parsing is strict and shape checks still fail for exempt oversized skills.
- Rewritten as a detailed independent planning position for the skill size scanner subissue.
- 2026-04-25: Updated Codex position for Direct Mode local subroutine planning. Scanner should structurally check that partitioned `SKILL.md` files expose an advertised catalog and Direct Mode local planning guidance.
- 2026-04-25 [Contract reversal notice — preserves position above unchanged]: Issue 01 planning synthesis reversed the singular-handoff decision. The handoff field is now `subroutines` (optional ordered array, 0..N). Scanner shape checks should look for SKILL.md local-planning instructions that reference the plural field name. No change to line-count behavior. See `P-synth-01-skill-shape-contract/planning/plan.md` decision 8.
