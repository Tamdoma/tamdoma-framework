# Seeded Framework Issue

## User Intent Snapshot

Restore a green `bun run hooks:verify` by closing the `dev-build-astro` skill-shape surjection failure: the `analytics/consent-lifecycle` subroutine exists on disk but is missing from the skill's subroutine catalog.

## Observed Symptom

`bun run hooks:verify` reports a non-green skill-shape finding on both worktree and control root:

```
dev-build-astro — surjection — Subroutine missing from catalog: analytics/consent-lifecycle
```

The finding is emitted by `scan-skill-shape.ts` because a subroutine file is present under the skill's `subroutines/` tree with no matching row in the `SKILL.md` catalog table.

## Expected Behavior

Every subroutine file on disk under a skill is also listed as a row in that skill's `## Subroutines` catalog table, so the skill-shape surjection check passes and `hooks:verify` is green. Adding a new subroutine to `dev-build-astro` should always include its catalog row in the same change.

## Violated Framework Intent

The skill-shape contract requires the subroutine catalog to be surjective over the on-disk subroutine set: the catalog is the single authoritative index of a skill's subroutines, and an uncatalogued on-disk subroutine is an incomplete skill shape. The `analytics/consent-lifecycle` subroutine was added (and is actively dispatched by `analytics/apply-config`) without its catalog row, leaving the `dev-build-astro` skill shape invalid.

## Why This Is Framework-Owned

The defect is entirely inside the framework's own `dev-build-astro` skill definition. The subroutine file, the catalog table, and the enforcing check are all framework surfaces (`.claude/skills/dev-build-astro/...` and `.claude/hooks/scripts/scan-skill-shape.ts`). No consumer-app internals are needed to reproduce or fix it. The surjection check itself is working correctly — it detected the gap; what is broken is the skill content it guards.

## Broken Systemic Contract

The `dev-build-astro` subroutine catalog must list every subroutine present under the skill's `subroutines/` tree (surjection invariant enforced at `scan-skill-shape.ts:426`). The consent-lifecycle implementation (commit `84f70d0b`, "Implement consent lifecycle gate") added `subroutines/analytics/consent-lifecycle.md` and wired it as a dispatch target inside `subroutines/analytics/apply-config.md`, but never added the corresponding catalog row to `SKILL.md`. The catalog is therefore no longer surjective over the on-disk subroutine set.

## Scope Of The Framework Problem

- The single framework defect: the `dev-build-astro` `## Subroutines` catalog table in `SKILL.md` is missing the `analytics/consent-lifecycle` row.
- The fix is the missing half of the consent-lifecycle change: add one catalog row so the skill shape is surjective again.

## Recommended Direction

Add one row for `analytics/consent-lifecycle` to the `dev-build-astro` `## Subroutines` catalog table in `SKILL.md`, matching the shape of the existing `analytics/*` rows (`analytics/apply-config`, `analytics/ga4-direct`, `analytics/gtm` at SKILL.md:199–201):

- `id`: `analytics/consent-lifecycle`
- `purpose`: the shared Consent Mode v2 lifecycle contract used by `analytics/gtm` and `analytics/ga4-direct` — owns consent defaults and reachable grant paths (per the subroutine's own `## Purpose`).
- `use when`: analytics implementation or provider configuration is requested (same trigger family as the sibling analytics subroutines, since `apply-config` dispatches to it).
- `multi-fit`: `ordered-only` (matching the other `analytics/*` rows; it is dispatched in order by `apply-config`, not independently selected).
- `key inputs` / `key outputs`: follow the sibling rows' convention (`-` / `see subroutine outputs`).

Then re-run `bun run hooks:typecheck`, `bun run hooks:verify`, and `bun issues/.scripts/lifecycle.ts --audit-bridge` to confirm the surjection finding is cleared and the suite is green.

## Acceptance Criteria

- The `dev-build-astro` `## Subroutines` catalog table contains a row whose `id` is `analytics/consent-lifecycle`, consistent with the existing `analytics/*` rows.
- `scan-skill-shape.ts` reports no `Subroutine missing from catalog: analytics/consent-lifecycle` finding for `dev-build-astro`.
- `bun run hooks:verify` is green (no new findings introduced).
- No subroutine file content, dispatch wiring, or runtime behavior is changed — only the catalog index gains the missing row.

## Constraints And Exclusions

- Do not edit `subroutines/analytics/consent-lifecycle.md`, `apply-config.md`, the provider subroutines, the consent verification script, or the verification-gates definitions; the subroutine and its wiring are already correct — only the catalog index is out of sync.
- Do not modify `scan-skill-shape.ts` or the surjection rule; the check is behaving correctly.
- Out of scope: investigating why the `consent-lifecycle-gap` issue's own checking phase did not catch the missing catalog row before merge. That process question, if pursued, is a separate systemic issue, not part of this catalog fix.
- Keep the change to the single `SKILL.md` catalog table.

## Sanitized Evidence Summary

During `hooks:verify`, the skill-shape scanner found an on-disk `dev-build-astro` subroutine (`analytics/consent-lifecycle`) that was actively dispatched by a sibling subroutine but absent from the skill's authoritative subroutine catalog, violating the catalog-surjection invariant. The subroutine was introduced by the consent-lifecycle implementation without its catalog row; the surjection check correctly flagged the incomplete skill shape.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md` (catalog table at `## Subroutines`, rows 199–201)
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` (uncatalogued on-disk subroutine)
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` (dispatches to `analytics/consent-lifecycle`)

### Documentation

- None consulted during the seed grounding pass.

### Workflow

- None consulted during the seed grounding pass.

### Principles

- None consulted during the seed grounding pass.

### Root Artifacts

- `.claude/hooks/scripts/scan-skill-shape.ts` (surjection check at line 426)

## Doc/Code Tensions

None observed.
