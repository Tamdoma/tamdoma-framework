# Position

This is a one-line execution: insert a single row into the `## Subroutines` table of `.claude/skills/dev-build-astro/SKILL.md` and verify the suite goes green. The planning phase already converged the row's column values and its exact slot, so implementation carries no remaining design decision — only mechanical precision and verification discipline. The live table confirms the preconditions: there are exactly three `analytics/*` rows today (`analytics/apply-config`, `analytics/ga4-direct`, `analytics/gtm` at SKILL.md:199-201), the table is a six-column markdown grid (`id | purpose | use when | multi-fit | key inputs | key outputs`, header at SKILL.md:197), and it is strictly alphabetical by full `id` through SKILL.md:221. `analytics/consent-lifecycle` sorts between `apply-config` and `ga4-direct`, so the insertion point is line 200 (pushing the current `ga4-direct` row down).

The gate this clears is the skill-shape surjection check: `checkIdSurjection` flags any catalogued on-disk subroutine whose `id` is absent from the catalog row map and emits `Subroutine missing from catalog: analytics/consent-lifecycle` (`.claude/hooks/scripts/scan-skill-shape.ts`). Because that check tests set membership only — not row order — the *only* load-bearing requirements are that a row exists and its `id` cell is exactly `analytics/consent-lifecycle`. Alphabetical placement is catalog hygiene the inherited plan asks for, not a pass/fail condition.

# Recommended Direction

Execute the inserted row exactly as the synthesized planning decision specifies, with no deviation:

Insert after SKILL.md:199 (the `analytics/apply-config` row), before the current `analytics/ga4-direct` row:

```markdown
| `analytics/consent-lifecycle` | Shared Consent Mode v2 lifecycle contract used by `analytics/gtm` and `analytics/ga4-direct`; owns consent defaults and reachable grant paths. | Analytics implementation or provider configuration is requested. | ordered-only | - | see subroutine outputs |
```

Then verify in order:

1. `bun run hooks:typecheck` — fast TypeScript feedback; nothing should change here since no `.ts` was touched, but it is the cheapest first gate.
2. `bun run hooks:verify` — the acceptance gate. Confirm the `Subroutine missing from catalog: analytics/consent-lifecycle` finding is gone and no new finding appears anywhere in the suite (typecheck, hook self-tests, parity checks, library verification, mojibake scan, image-prop wiring).
3. `bun issues/.scripts/lifecycle.ts --audit-bridge` — the inherited plan's issue-lifecycle audit.

Confirm with `git --no-pager diff -- .claude/skills/dev-build-astro/SKILL.md` that the diff is exactly one added line and no sibling row was reflowed.

# Risks

- **Cell-content drift from the agreed row.** The single highest-value risk is silently altering a column — a paraphrased `purpose`, a `yes` instead of `ordered-only`, or a non-empty `key inputs`. Any of these passes the surjection check (membership only) yet leaves the catalog semantically uneven against its siblings. Mitigation: paste the agreed row verbatim; do not regenerate the wording.
- **`id` mismatch → different finding.** If the `id` cell does not read exactly `analytics/consent-lifecycle`, the surjection finding stays *and* a `Catalog id missing on disk` finding can appear for the typo'd id. Mitigation: copy the id from the on-disk subroutine path, not from memory.
- **Table malformation.** A dropped pipe or wrong column count breaks the markdown grid and can shift adjacent cells. Mitigation: mirror a sibling row's pipe structure exactly; visually confirm six cells.
- **Accidental reflow of neighbors.** An editor reformat could touch the `apply-config` or `ga4-direct` rows. Mitigation: the post-edit `git diff` must show a single `+` line and zero `-`/context-row changes.
- **Scope creep.** Editing `consent-lifecycle.md`, `apply-config.md`, providers, `verify-consent-lifecycle.js`, `verification-gates.json`, or `scan-skill-shape.ts` is out of bounds. The check is correct; the catalog is the only broken half.

# Simpler Alternative

There is no smaller correct change than this one inserted row — the surjection invariant is binary and the catalog is the single authoritative index. The only execution-level simplification worth keeping is verification sequencing: run the cheap `hooks:typecheck` before the full `hooks:verify`, so a TypeScript-level surprise (there should be none) surfaces before the longer suite runs. The inherited brief already orders it this way; I keep it.

# Checklist

- [ ] Open `.claude/skills/dev-build-astro/SKILL.md`; locate the `## Subroutines` table header (SKILL.md:197) and the `analytics/apply-config` row (SKILL.md:199).
- [ ] Insert the `analytics/consent-lifecycle` row immediately after SKILL.md:199, before the current `analytics/ga4-direct` row, preserving strict alphabetical order.
- [ ] Paste the agreed row verbatim — `purpose`, `use when`, `multi-fit: ordered-only`, `key inputs: -`, `key outputs: see subroutine outputs` — changing no cell.
- [ ] Confirm the `id` cell reads exactly `analytics/consent-lifecycle` (matches the on-disk subroutine id).
- [ ] Confirm the row has exactly six pipe-delimited cells aligned with the sibling rows.
- [ ] `git --no-pager diff -- .claude/skills/dev-build-astro/SKILL.md` shows exactly one added line and no other row changed.
- [ ] No file other than `SKILL.md` is modified.
- [ ] `bun run hooks:typecheck` passes.
- [ ] `bun run hooks:verify` is green; `Subroutine missing from catalog: analytics/consent-lifecycle` is gone; no new finding introduced.
- [ ] `bun issues/.scripts/lifecycle.ts --audit-bridge` passes.

## Rebuttal Addendum

Responding to Codex's independent implementation position only (not its rebuttal). The two execution positions are identical at the level that matters: one row, exact disk id `analytics/consent-lifecycle`, inserted between `analytics/apply-config` and `analytics/ga4-direct`, verbatim sibling-mirrored columns, no edit to any other surface, and the same three-step verification. There is no fork to resolve — this rebuttal records agreement and adds one execution-time precision.

**Endorse — Codex's id-typo risk ranking is correct and worth foregrounding.** Codex names the id typo as the primary risk: a mistyped id leaves the original `Subroutine missing from catalog` finding *and* can raise a fresh `Catalog id missing on disk` finding (`.claude/hooks/scripts/scan-skill-shape.ts`). I ranked the same failure mode second behind cell-content drift. Both belong at the top; they are the two ways a membership-correct-looking row still fails. Synthesis should carry both as the headline execution risks.

**Agree — verification cannot stop at a visual diff.** Codex grounds the acceptance gate in the actual `package.json` script and insists only `bun run hooks:verify` proves the surjection finding is gone with no neighboring regression (`package.json`). That matches my position; a `git diff` proves the row was *added* but not that the suite is *green*. Keep both checks: the one-line `git diff` for scope containment, `hooks:verify` for acceptance.

**Concede precision, not direction — my "insertion point is line 200" is a convenience anchor, not a contract.** I cited an exact line; Codex cited the semantic neighbors (`between apply-config and ga4-direct`). Codex's framing is more durable because line numbers drift if the file changes before execution, whereas the neighbor-pair anchor does not. The implementer should locate the slot by the neighbor rows, treating any line number as a hint. This costs nothing and converges with Codex.

**Reinforce — placement is convention, not a gate, and neither of us proposes exploiting that.** Codex notes the scanner checks set membership, so the row *could* be appended anywhere, but explicitly declines that because the alphabetical convention gives a clearer insertion point (`.claude/hooks/scripts/scan-skill-shape.ts`). I made the same membership-only observation. We agree the row goes in alphabetical order for catalog hygiene while no one treats ordering as acceptance-bearing.

Net: nothing in Codex's position needs correction. Synthesis should carry the shared row and verification sequence verbatim, foreground both id-typo and cell-drift as co-primary risks, and anchor the insertion by neighbor rows rather than a fixed line number.

## Addendum Log

- 2026-06-07 — Initial independent implementation position written from `implementation/plan.md` and the inherited synthesized `planning/plan.md`; live `SKILL.md` table (197-221) re-confirmed for the exact insertion line. Peer `implementation/codex.md` intentionally unread.
- 2026-06-07 — Rebuttal addendum written against Codex's independent implementation position. Positions are identical; endorsed Codex's id-typo-first risk ranking and `package.json`-grounded verification insistence, conceded that the neighbor-pair anchor is more durable than my line-200 reference, and reinforced that placement is convention-only. Codex's rebuttal addendum intentionally not read.
