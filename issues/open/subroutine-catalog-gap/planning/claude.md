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

Responding to Codex's independent position only (not its rebuttal). The two positions converge: both call this a one-row `SKILL.md` catalog repair, both reject any change to subroutine content, dispatch wiring, or `scan-skill-shape.ts`, and both land on an identical recommended row (same `purpose`, `use when`, `ordered-only`, `-`, `see subroutine outputs`). There is no material fork. I concede one point to Codex and add one clarification that should travel into implementation.

**Concede — Codex's placement is more precise than mine, and correct.** My position said "adjacent to rows 199-201, in analytics-partition order," which is vague about *where* in the group. Codex specifies "between `analytics/apply-config` and `analytics/ga4-direct` to preserve grouped alphabetical order." I verified the live table is strictly alphabetical by full id — analytics → batch → finalize → phases → prep → targeted, and within analytics `apply-config` → `ga4-direct` → `gtm` (SKILL.md:199-221). `consent-lifecycle` sorts between `apply-config` and `ga4-direct`, so Codex's exact placement is right and is the better instruction. Adopt it.

**Clarify — placement is a convention nicety, not an acceptance requirement.** The surjection check tests set membership only: `checkIdSurjection` builds a map of catalog ids and flags any catalogued disk subroutine whose id is absent, with no ordering assertion (scan-skill-shape.ts:417-426). So row position cannot make `hooks:verify` green or red; only the row's *presence* and exact `id` string can. Codex's alphabetical placement is the correct convention choice and should be followed for catalog hygiene, but implementation must not treat it as a gate — the gate is "row exists with id `analytics/consent-lifecycle`." Recording this prevents a future reviewer from reading the alphabetical placement as load-bearing.

**Endorse — Codex's verification enumeration strengthens the brief.** Codex names what `bun run hooks:verify` actually exercises (typecheck, hook self-tests, parity checks, library verification, mojibake scan, image-prop wiring). My position treated `hooks:verify` as a single green/red gate; Codex's breakdown is the better acceptance description and explains why a local diff review alone is insufficient. I adopt it.

**Reinforce, not dispute — the `ordered-only` justification.** Codex justifies `ordered-only` by sibling-convention reuse; I justified it by runtime reality (dispatched in fixed order by `apply-config`, not independently selectable). These are the same conclusion reached from two directions and reinforce each other — there is no disagreement, and the double grounding makes the value harder to get wrong than either argument alone.

Net: nothing in Codex's position needs correction. Synthesis should take Codex's exact placement and verification enumeration, keep my note that placement is convention-only, and carry the shared row verbatim.

## Addendum Log

- 2026-06-07 — Initial independent planning position. Planning-grill signal was present in the invocation; the five-surface fuzz scan (scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture) found no material ambiguity, so the grill terminated with zero questions and this position was written instead.
- 2026-06-07 — Rebuttal addendum written against Codex's independent position. Positions converge; conceded Codex's more precise alphabetical row placement (verified against live SKILL.md:199-221), clarified that placement is convention-only and not acceptance-bearing (scan-skill-shape.ts:417-426 tests set membership), and endorsed Codex's `hooks:verify` verification enumeration. Codex's rebuttal addendum intentionally not read.
