# Position

Codex recommends treating `dev-build-astro` as the proof case for the whole migration, but only after issues `01` through `04` are complete. It is the largest skill and likely the highest payoff, but that also makes it the highest regression risk. Do not use this issue to discover the contract. Use it to prove the contract works on a real, complex skill.

The migration should be an extraction, not a rewrite. The current skill contains working obligations. The job is to relocate those obligations into the right surfaces:

```text
Universal rule?
  keep in SKILL.md

Specific procedure?
  move to subroutine

Reference methodology?
  keep or move to libraries/

Quick operational reminder?
  move to kit/quickref.md or kit/contracts.md
```

Behavior must remain stable. A narrower `SKILL.md` is not success if Direct Mode targeted changes, Blueprint page assembly, logging, or verification drift.

# Recommended Direction

Execute the migration in five passes.

Pass 1: Inventory

- Read `.claude/skills/dev-build-astro/SKILL.md`.
- List every heading and its line range.
- List existing files under `.claude/skills/dev-build-astro/subroutines/`.
- List existing kit and library files.
- Build a migration table in a temporary issue note or in the implementation log:

```text
Current section | Destination | Reason | Verification
```

Pass 2: Decide final dispatcher shape

`SKILL.md` should keep:

- frontmatter and input manifest;
- purpose;
- universal architecture rules;
- handoff startup rules;
- Direct Mode targeted-change rule;
- logging/return contract;
- HALT contract;
- subroutine dispatch table;
- high-level verification expectations.

It should not keep:

- full step-by-step procedure for each phase;
- long Astro methodology that already belongs in libraries;
- page assembly details;
- analytics apply details;
- repeated boilerplate already in shared subroutines.

Pass 3: Move procedures

Candidate targets, to be confirmed from existing files:

- `phases/environment-check`
- `phases/mockup-analysis`
- `phases/component-library-analysis`
- `phases/content-extraction`
- `phases/page-assembly`
- `analytics/apply-config`
- `targeted/apply-change`
- `finalize/build-verification`

Each subroutine should include:

- purpose;
- required handoff inputs;
- procedure;
- HALT conditions;
- outputs written;
- verification checklist;
- whether it is safe for Direct Mode or Blueprint Mode.

Pass 4: Reconnect contracts

- Update any subroutine table in `SKILL.md`.
- Update docs/examples that name dev-build subroutines.
- Ensure input manifest variants still match actual subroutine names.
- Keep existing default library injection unchanged unless conditional context loading has already been separately implemented.

Pass 5: Verify parity

- Registry manifest still parses.
- Handoff schema still accepts current dev-build handoffs.
- Targeted apply-change remains usable.
- Blueprint phase examples can target exact subroutines.
- Scanner reports `dev-build-astro` as migrated or reduced.

# Risks

1. Text relocation changes behavior.

The model may interpret reorganized instructions differently. Mitigate by preserving wording for moved procedure blocks unless there is a clear duplicate or contradiction.

2. Universal rules get buried.

Architecture boundaries, data separation, logging, HALT, and verification should stay visible in `SKILL.md`. Do not hide universal obligations in one subroutine.

3. Input manifest mismatch.

`dev-build-astro` already has variants keyed by subroutine. If subroutine names change, validation will drift. Prefer keeping existing names whenever possible.

4. Direct Mode targeted change regression.

The current `targeted/apply-change` flow treats `objective` as authoritative. This must survive exactly.

5. Conditional context loading creep.

Do not combine this migration with progressive context loading unless that separate issue is already implemented and verified. Otherwise there will be two regression axes.

6. Scanner threshold pressure.

Getting below 500 lines is a goal, but not at the cost of deleting obligations. If the first pass lands slightly over threshold, record a temporary exception and finish the extraction correctly.

# Simpler Alternative

Move only reference material into libraries and leave procedures in `SKILL.md`. This reduces size but does not prove the universal-plus-subroutine shape. Codex recommends full extraction after prerequisites, with a temporary scanner exception only if needed.

# Checklist

- [ ] Confirm issues `01` through `04` are complete.
- [ ] Inventory all `dev-build-astro/SKILL.md` headings and line ranges.
- [ ] Inventory existing dev-build subroutines.
- [ ] Build migration table with destination for every major section.
- [ ] Keep frontmatter and input manifest intact unless a name must be corrected.
- [ ] Keep universal rules in SKILL.md.
- [ ] Move environment-check details to subroutine.
- [ ] Move mockup-analysis details to subroutine.
- [ ] Move component-library-analysis details to subroutine.
- [ ] Move content-extraction details to subroutine.
- [ ] Move page-assembly details to subroutine.
- [ ] Move analytics apply details to subroutine.
- [ ] Preserve `targeted/apply-change` objective behavior.
- [ ] Add/update finalize/build-verification subroutine if needed.
- [ ] Update dispatcher table.
- [ ] Confirm input manifest variants match subroutine names.
- [ ] Confirm output/log instructions remain.
- [ ] Run `bun .claude/hooks/infrastructure/skill-registry.ts manifest dev-build-astro`.
- [ ] Run scanner from issue `04`.
- [ ] Run handoff/subroutine validation tests from issue `03`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer implementation position.

## Addendum Log

- Initial Codex implementation position created with the umbrella.
