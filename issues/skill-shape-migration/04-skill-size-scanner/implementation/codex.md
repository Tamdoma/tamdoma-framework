# Position

Codex recommends a baseline-aware scanner with fail-for-new behavior. The scanner should make size/shape debt visible and prevent new debt, but it should not break the repo just because existing large skills have not been migrated yet.

The scanner should enforce a simple rule:

```text
Known oversized skill listed in baseline:
  report, do not fail, unless it grows beyond baseline without reason

New or unbaselined oversized skill:
  fail verification

Compliant skill:
  pass
```

This approach turns the scanner into a migration ratchet. Existing debt can only shrink or remain explicitly tracked; new debt cannot enter quietly.

# Recommended Direction

Add a dedicated script under `.claude/hooks/tests/` so it can plug into `hooks:verify` consistently with the existing scans.

Recommended files:

- `.claude/hooks/tests/scan-skill-shape.ts`
- `.claude/hooks/tests/fixtures/skill-shape-baseline.json` or `.claude/workflow/skill-shape-baseline.json`
- `package.json`

Baseline shape:

```json
{
  "threshold_lines": 500,
  "skills": {
    "dev-build-astro": {
      "max_lines": 2134,
      "issue": "05-dev-build-astro-migration",
      "reason": "pre-existing oversized proof-case skill"
    }
  }
}
```

Scanner behavior:

- Walk `.claude/skills/**/SKILL.md`.
- Exclude `_template` only if the plan explicitly treats templates separately. Codex prefers scanning templates too, but with a lower severity at first.
- Count physical lines.
- Extract skill name from frontmatter or folder name.
- If line count <= threshold, pass.
- If line count > threshold and not in baseline, fail.
- If line count > baseline `max_lines`, fail.
- If line count <= baseline `max_lines`, report as tracked debt.
- If baseline contains a skill that no longer exceeds threshold, warn that baseline entry should be removed.

Add basic shape diagnostics:

- Does a large skill have `## Subroutines`?
- Does a large skill have `subroutines/` folder?
- Does a large skill have obvious huge procedure sections?

Do not make shape diagnostics blocking in the first implementation unless they are trivial and objective. Line count is objective; "too much procedure" is not.

# Risks

1. Breaking verification on existing debt.

This would make the scanner politically and practically unusable. Baseline existing oversized skills.

2. Warn-only scanner being ignored.

A scanner that never fails will not protect the framework. Fail on new unbaselined oversized skills.

3. Baseline becoming a graveyard.

Every baseline entry must name an owner issue. Issue `08` must remove or justify leftovers.

4. Overcomplicated markdown parsing.

Do not attempt semantic understanding in version one. Start with line counts, known sections, and actionable reporting.

5. Generated templates failing unexpectedly.

If templates are scanned, make sure `_template` and meta templates are either compliant or intentionally baselined. The scanner should not surprise unrelated framework checks.

# Simpler Alternative

Add a report-only script outside `hooks:verify`. This is safe but weak. Codex only accepts this as a temporary first commit if the same issue then wires fail-for-new behavior before completion.

# Checklist

- [ ] Add `scan-skill-shape.ts`.
- [ ] Add baseline JSON with threshold and known oversized skills.
- [ ] Include current known candidates:
  - `dev-build-astro`
  - `design-create-components`
  - `design-create-mockup`
  - `test-audit-technical-seo`
  - `meta-create-skill`
  - `arch-design-landing-wireframe`
- [ ] Make each baseline entry name the owning migration issue.
- [ ] Count physical lines from file contents.
- [ ] Fail if unbaselined file exceeds threshold.
- [ ] Fail if baselined file grows beyond recorded max.
- [ ] Warn if baselined file is now below threshold.
- [ ] Report shape diagnostics without making them noisy.
- [ ] Add direct script command or wire into `hooks:verify`.
- [ ] Add tests or fixture mode for:
  - compliant skill;
  - baselined oversized skill;
  - new oversized skill;
  - baseline entry that should be removed.
- [ ] Run scanner directly.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.

# Tracker Update Imperative

Codex's position includes the umbrella tracker as a required touched surface whenever this issue changes durable state or folder prefix, migration status, guardrail ownership, dependency edges, or done evidence. Every future pass must keep `issues/skill-shape-migration/README.md` current before finishing, and a stale tracker row should be treated as a contract failure during `check-issue`.

## Rebuttal Addendum
Pending peer implementation position.

## Addendum Log

- Initial Codex implementation position created with the umbrella.
