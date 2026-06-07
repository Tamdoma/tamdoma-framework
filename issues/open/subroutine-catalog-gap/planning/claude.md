# Position

This is a single-row catalog repair, and the seed has diagnosed it correctly. The `dev-build-astro` skill is partitioned, and `scan-skill-shape.ts` classifies every subroutine living under a partition folder as `catalogued: true` (scan-skill-shape.ts:189-192). `analytics/consent-lifecycle` sits under `subroutines/analytics/`, so it is in the catalogued set and is therefore *required* to have a matching row in the `## Subroutines` table. `checkIdSurjection` walks the catalogued disk subroutines and emits `Subroutine missing from catalog: <id>` for any id absent from the catalog row map (scan-skill-shape.ts:424-426). The finding is real, the check is correct, and the catalog — not the subroutine — is the broken half. The fix is exactly the missing half of commit `84f70d0b`: the subroutine file and its `apply-config` dispatch wiring (apply-config.md:35, 55, 63, 184) landed, but the catalog row did not.

The host codebase already provides the exact primitive needed: the `## Subroutines` markdown table with four established `analytics/*` rows. No new convention, file, or abstraction is warranted — the change is to populate the existing index with the existing pattern. The sibling rows (`analytics/apply-config`, `analytics/ga4-direct`, `analytics/gtm` at SKILL.md:199-201) fix the column shape: `multi-fit: ordered-only`, `key inputs: -`, `key outputs: see subroutine outputs`, and a trigger-family `use when` of "Analytics implementation or provider configuration is requested." Following that shape keeps the catalog internally consistent and the surjection check satisfied.

# Recommended Direction

Add one row to the `dev-build-astro` `## Subroutines` table, placed in analytics-partition order alongside the existing `analytics/*` rows:

- `id`: `analytics/consent-lifecycle`
- `purpose`: Shared Consent Mode v2 lifecycle contract used by `analytics/gtm` and `analytics/ga4-direct`; owns consent defaults and reachable grant paths. (Faithful to the subroutine's own `## Purpose`, consent-lifecycle.md:3-9.)
- `use when`: Analytics implementation or provider configuration is requested. (Same trigger family as the siblings, since `apply-config` dispatches to it in order.)
- `multi-fit`: `ordered-only` (it is dispatched in order by `apply-config`, not independently selected — matching the other `analytics/*` rows).
- `key inputs`: `-`
- `key outputs`: see subroutine outputs

Then run `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun issues/.scripts/lifecycle.ts --audit-bridge` to confirm the surjection finding is cleared and no new findings appear.

# Risks

- **Wrong `multi-fit` value.** `consent-lifecycle` is a shared contract consumed by two providers, which could tempt a `yes` (independently selectable) classification. That would be inaccurate: it is dispatched in fixed order by `apply-config`, not selected on its own. `ordered-only` matches both the runtime reality and the sibling rows. Low risk if the sibling convention is followed.
- **Table malformation.** A mismatched column count or broken pipe alignment would either fail the markdown parse or shift adjacent cells. Mitigation: copy a sibling row's structure verbatim and only change the cell contents.
- **Scope creep into the subroutine or scanner.** The constraints forbid editing the subroutine, its wiring, or `scan-skill-shape.ts`. The check is behaving correctly; the only defect is the absent index row. Staying inside the one table is the whole risk-management strategy.
- **Negligible regression surface.** This is a documentation-table row with no runtime path; the only way to introduce a new finding is to mis-shape the row, which the regression checklist catches.

# Simpler Alternative

There is no simpler correct alternative than the one-row addition — the surjection invariant is binary and the catalog is the single authoritative index. The only "simpler" move would be deleting or relocating the subroutine out of the partition to drop it from the catalogued set, but that would revert working, dispatched behavior and is explicitly out of scope. The proposed direction is already the minimal change.

# Checklist

- [ ] Insert the `analytics/consent-lifecycle` row into `.claude/skills/dev-build-astro/SKILL.md` `## Subroutines`, adjacent to rows 199-201, in analytics-partition order.
- [ ] Mirror the sibling rows' column shape exactly (`ordered-only` / `-` / `see subroutine outputs`).
- [ ] Keep `purpose` faithful to consent-lifecycle.md `## Purpose`.
- [ ] Confirm the id string matches the on-disk subroutine id exactly so no `Catalog id missing on disk` finding appears.
- [ ] Change nothing outside the one table.
- [ ] `bun run hooks:typecheck`.
- [ ] `bun run hooks:verify` — surjection finding cleared, no new findings.
- [ ] `bun issues/.scripts/lifecycle.ts --audit-bridge`.

## Rebuttal Addendum

Pending rebuttal addendum from Claude.

## Addendum Log

- 2026-06-07 — Initial independent planning position. Planning-grill signal was present in the invocation; the five-surface fuzz scan (scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture) found no material ambiguity, so the grill terminated with zero questions and this position was written instead.
