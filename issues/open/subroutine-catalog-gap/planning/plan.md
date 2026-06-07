# Planning Brief

Imported seed: `issues/open/subroutine-catalog-gap.md`

## User Intent Snapshot

- **Requested change**: Add the missing `analytics/consent-lifecycle` row to the `dev-build-astro` `## Subroutines` catalog table in `SKILL.md`.
- **Outcome sought**: A green `bun run hooks:verify` — the skill-shape surjection check stops flagging `Subroutine missing from catalog: analytics/consent-lifecycle` because the catalog is again surjective over the on-disk subroutine set.
- **Why this matters now**: The non-green finding appears on both the worktree and control root; it gates the framework's own verification suite. The consent-lifecycle subroutine is already on disk and actively dispatched, so the skill shape is currently invalid.
- **Constraints and exclusions**: Touch only the single `SKILL.md` catalog table. Do not edit the subroutine file, its dispatch wiring, the provider subroutines, the verification script, the verification-gates definitions, or `scan-skill-shape.ts`.
- **Decision trigger**: Approve once the consultant positions converge on the row's column values and confirm no scope beyond the one catalog row is warranted.

## Scope

- Single surface: the `## Subroutines` catalog table in `.claude/skills/dev-build-astro/SKILL.md` (existing `analytics/*` rows at SKILL.md:199-201).
- One added row whose `id` is `analytics/consent-lifecycle`, shaped to match the sibling `analytics/*` rows.

## Non-Goals

- No change to subroutine file content, dispatch wiring, or runtime behavior.
- No change to `scan-skill-shape.ts` or the surjection rule — the check is correct.
- No investigation of why the upstream `consent-lifecycle-gap` checking phase missed the catalog row before merge; that process question is a separate systemic issue if pursued.

## Deliverables

- One new catalog row in `dev-build-astro/SKILL.md` `## Subroutines`.
- A green `bun run hooks:verify` with the surjection finding cleared.

## Inputs Reviewed

- `issues/open/subroutine-catalog-gap.md` (imported seed).
- `.claude/skills/dev-build-astro/SKILL.md` (catalog rows 199-201, confirmed live).
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` (uncatalogued on-disk subroutine, `## Purpose` confirmed).
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` (dispatches `analytics/consent-lifecycle`, confirmed lines 35/55/63/184).
- `.claude/hooks/scripts/scan-skill-shape.ts` (surjection emit at line 426; partition subroutines marked `catalogued: true` at lines 189-192).

## Findings

- The scanner marks every subroutine under a partition folder (e.g. `subroutines/analytics/`) as `catalogued: true` (scan-skill-shape.ts:189-192). `analytics/consent-lifecycle` therefore *requires* a catalog row; it is not an exempt loose subroutine.
- `checkIdSurjection` (scan-skill-shape.ts:417-436) iterates catalogued disk subroutines; any whose `id` is absent from the catalog row map emits `Subroutine missing from catalog: <id>` at line 426. This exactly matches the observed finding.
- The four sibling `analytics/*` rows establish the column convention: `multi-fit: ordered-only`, `key inputs: -`, `key outputs: see subroutine outputs`, and a trigger-family `use when` of "Analytics implementation or provider configuration is requested."
- The fix is the missing half of commit `84f70d0b`: the subroutine and its dispatch wiring landed; the catalog row did not.

## Decision Framing

The only open question is the exact wording of the new row's columns, and the seed plus the sibling rows already constrain it tightly. No architectural fork exists. The decision is whether to accept the row exactly as the sibling-row convention dictates.

Proposed row:

| column | value |
|---|---|
| `id` | `analytics/consent-lifecycle` |
| `purpose` | Shared Consent Mode v2 lifecycle contract used by `analytics/gtm` and `analytics/ga4-direct`; owns consent defaults and reachable grant paths. |
| `use when` | Analytics implementation or provider configuration is requested. |
| `multi-fit` | `ordered-only` |
| `key inputs` | `-` |
| `key outputs` | see subroutine outputs |

## Detailed Checklist

- [ ] Open `.claude/skills/dev-build-astro/SKILL.md` at the `## Subroutines` table.
- [ ] Insert the `analytics/consent-lifecycle` row adjacent to the existing `analytics/*` rows (199-201), preserving alphabetical/grouped order within the analytics partition.
- [ ] Match the markdown table column count and the sibling rows' `multi-fit`/`key inputs`/`key outputs` conventions exactly.
- [ ] Keep `purpose` faithful to the subroutine's own `## Purpose` (consent defaults + reachable grant paths, shared by GTM and GA4-direct).
- [ ] Change nothing else in `SKILL.md` or any other file.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify`; confirm no `Subroutine missing from catalog: analytics/consent-lifecycle` finding and no new findings.
- [ ] Run `bun issues/.scripts/lifecycle.ts --audit-bridge`.

## Acceptance Criteria

- The `dev-build-astro` `## Subroutines` table contains a row whose `id` is `analytics/consent-lifecycle`, consistent with the existing `analytics/*` rows.
- `scan-skill-shape.ts` reports no `Subroutine missing from catalog: analytics/consent-lifecycle` finding for `dev-build-astro`.
- `bun run hooks:verify` is green with no new findings.
- No subroutine file content, dispatch wiring, or runtime behavior is changed — only the catalog index gains the missing row.

## Done Means

`hooks:verify` is green, the surjection finding is gone, and the only diff is one added catalog row in `dev-build-astro/SKILL.md`.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md` — `## Subroutines` catalog table, sibling `analytics/*` rows 199-201.
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` — uncatalogued on-disk subroutine; `## Purpose` sourced the proposed row text.
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` — dispatches `analytics/consent-lifecycle` (lines 35, 55, 63, 184).

### Documentation

- `.claude/docs/reference-index.md` — configured `grounding.index`; confirms `consent-lifecycle.md` is a registered `dev-build-astro` subroutine surface.

### Workflow

- None consulted during the planning grounding pass.

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `.claude/hooks/scripts/scan-skill-shape.ts` — surjection emit at line 426; partition-subroutine `catalogued: true` classification at lines 189-192.

## Doc/Code Tensions

None observed during the planning grounding pass. The seed's cited contracts (catalog rows 199-201, surjection at scan-skill-shape.ts:426, `apply-config` dispatch of `consent-lifecycle`) were each re-resolved against the live surfaces and confirmed.

## Addendum Log

- 2026-06-07 — Imported from seed `issues/open/subroutine-catalog-gap.md` via consult-issue. Planning-grill signal present; five-surface scan found no material fuzz (scope, decision triggers, acceptance criteria, non-goals, risk/rollout posture all clean), so the grill terminated with zero questions and the initial Claude planning position was written instead.
