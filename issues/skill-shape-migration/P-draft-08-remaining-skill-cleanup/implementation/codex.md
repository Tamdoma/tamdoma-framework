# Position

Codex recommends making `08-remaining-skill-cleanup` entirely scanner-driven. By the time this issue runs, the framework should already have a contract, meta-skill enforcement, runtime validation, scanner baseline, and several major migrations. The final cleanup should not rely on memory or aesthetics. It should run the scanner, inspect exactly what remains, and close or justify each exception.

This issue is not a broad refactor pass. It is the closing gate for the umbrella.

# Recommended Direction

Execute in three passes.

Pass 1: Scanner closure

- Run the scanner from issue `04`.
- Export or copy the remaining exception list into the issue log.
- For each exception, record:
  - current line count;
  - reason still oversized;
  - action: migrate, justify, or defer;
  - owner issue or final rationale.

Pass 2: Remaining migrations

Likely first target:

- `arch-design-landing-wireframe` if still over threshold.

Process for each remaining skill:

- inventory headings;
- identify universal rules versus procedures;
- move procedures into subroutines or kit;
- preserve output/log/HALT contracts;
- run skill-specific verification;
- remove scanner exception if under threshold.

Do not touch already compliant skills unless the scanner or docs search shows a real problem.

Pass 3: Stale guidance cleanup

Search for old-shape guidance:

```text
rg -n "default_load: true|SKILL.md|subroutine|Subroutines" .claude/skills .claude/docs .claude/workflow
```

This search is broad, so do not blindly edit every match. Fix only stale guidance that contradicts the new contract.

Final close should require:

- no unowned scanner exceptions;
- no stale meta-skill guidance;
- Direct Mode still documented as whole-skill capable;
- all verification passing.

# Risks

1. Cleanup becomes a broad refactor.

This issue should not "improve" compliant skills. It should close scanner and documentation gaps.

2. Permanent exceptions without rationale.

If any skill remains over threshold, it must have an explicit reason. Otherwise the umbrella never actually finished.

3. Stale docs regenerate old patterns.

Meta-skill and guide text can reintroduce old-shape behavior even after migrations. Search and fix contradictions.

4. Reopening proven migrations.

Do not churn `dev-build-astro` or design skills unless verification catches a real issue.

5. Scanner baseline lies.

If the baseline still includes skills that are now compliant, remove those entries. A stale baseline weakens future enforcement.

# Simpler Alternative

Close after major migrations and keep remaining scanner exceptions. Codex only accepts this if every remaining exception has an explicit rationale, owner, and low-risk reason. The preferred path is to remove all avoidable exceptions.

# Checklist

- [ ] Run skill shape scanner.
- [ ] Capture remaining exception list.
- [ ] For each exception, choose migrate/justify/defer.
- [ ] Migrate `arch-design-landing-wireframe` if still over threshold and not justified.
- [ ] Migrate any other unowned oversized skill.
- [ ] Remove resolved scanner baseline entries.
- [ ] Document any permanent exception with reason.
- [ ] Search docs and skills for stale old-shape language.
- [ ] Update only contradictory guidance.
- [ ] Update `.claude/docs/reference-index.md` if new docs or moved surfaces require it.
- [ ] Confirm Direct Mode whole-skill language still exists.
- [ ] Run scanner again.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run contracts:verify`.
- [ ] Run `bun run framework:verify`.
- [ ] Update umbrella tracker/status to complete.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer implementation position.

## Addendum Log

- Initial Codex implementation position created with the umbrella.
