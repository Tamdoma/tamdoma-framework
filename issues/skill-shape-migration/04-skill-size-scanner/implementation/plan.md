# 04 Skill Size Scanner

## Inherited Intent Snapshot

**Requested change:** Add verification that keeps `SKILL.md` files slim and TOC-like without immediately blocking all current oversized skills.

**Execution outcome sought:** A scanner that reports current oversized skills, blocks new uncontrolled growth, and supports staged migration exceptions.

**Why this implementation matters now:** The framework needs an objective guardrail so future skill generation and edits do not keep expanding `SKILL.md` files.

**Constraints and exclusions:** Do not rewrite skills in this issue. Do not fail all current oversized skills on day one. Do not enforce a line count without an exception path for staged migration.

**Complexity posture:** Prefer a simple line-count and section-shape scanner before deeper semantic validation.

**Execution trigger:** Execute after the skill shape contract exists; can run before or after runtime validation.

## Scope

- Add a scanner for `SKILL.md` line counts and shape markers.
- Add a baseline/exception mechanism for current oversized skills.
- Integrate scanner into verification at an appropriate strictness level.
- Report migration candidates.

## Non-Goals

- Do not migrate oversized skills.
- Do not parse all markdown semantics.
- Do not block generated templates unless they violate the new rule.

## Target Surfaces

- New test or script under `.claude/hooks/tests/` or `.claude/workflow/scripts/`
- `package.json` verification script if appropriate
- `.claude/skills/_template/SKILL.md`
- Possibly a baseline file under `.claude/workflow/` or `.claude/hooks/tests/fixtures/`

## Proposed Rule

- Target: `SKILL.md` under 500 lines, following Anthropic guidance.
- Current oversized skills: allowed only through explicit migration baseline.
- New skills: should fail over 500 lines unless explicitly marked as an approved temporary exception.
- Existing oversized skill edits: should not grow line count unless exception is updated with a reason.

## Known Initial Candidates

- `dev-build-astro` around 2134 lines.
- `design-create-components` around 770 lines.
- `design-create-mockup` around 665 lines.
- `test-audit-technical-seo` around 637 lines.
- `meta-create-skill` around 606 lines.
- `arch-design-landing-wireframe` around 531 lines.

## Ordered Execution Plan

1. Write scanner that walks `.claude/skills/*/SKILL.md`, excluding `_template` if appropriate.
2. Count lines using real file contents.
3. Detect basic shape markers:
   - `## Subroutines` table for partitioned skills.
   - startup/handoff/logging sections.
   - suspiciously large process sections.
4. Add baseline list for current oversized skills with owner issue references.
5. Scanner output should include skill name, line count, threshold, and migration issue.
6. Decide verification mode:
   - warn/report for baseline skills;
   - fail for new non-baselined oversized skills.
7. Add script to `hooks:verify` or a dedicated verification command.
8. Add tests/fixtures for below threshold, above threshold with baseline, and above threshold without baseline.

## Regression Checklist

- [ ] Current oversized skills do not fail solely because they are pre-existing and baselined.
- [ ] New oversized skill fails.
- [ ] `_template` handling is intentional.
- [ ] Scanner output is actionable.
- [ ] Verification does not require internet or external dependencies.

## Verification

- [ ] Run scanner directly.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.

## Done Means

The framework has an objective guardrail that prevents new oversized `SKILL.md` growth while allowing current migrations to proceed in numbered issues.

## Tracker Update Imperative

Any `consult-issue`, `implement-issue`, or `check-issue` pass for this issue must update `issues/skill-shape-migration/README.md` in the same change whenever it changes this issue's durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Before finishing the pass, verify this issue's `## Subissue Status` row has the current folder link, `state-prefix`, dependencies, blocks, and done-evidence; verify any owned rows in `## Migration Status` changed by the pass. Treat a stale tracker row as a contract failure.

## Addendum Log
- Created as the objective size/shape enforcement issue for skill migration.
