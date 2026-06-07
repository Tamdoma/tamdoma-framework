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
- `checkIdSurjection` (scan-skill-shape.ts:417-436) iterates catalogued disk subroutines; any whose `id` is absent from the catalog row map emits `Subroutine missing from catalog: <id>` at line 426. This exactly matches the observed finding. The check tests **set membership only** — it builds a map of catalog ids and flags absent ones, with no row-order assertion.
- There are exactly **three** existing `analytics/*` rows today — `analytics/apply-config`, `analytics/ga4-direct`, `analytics/gtm` (SKILL.md:199-201, confirmed live); adding `analytics/consent-lifecycle` makes the analytics group four rows total. They establish the column convention: `multi-fit: ordered-only`, `key inputs: -`, `key outputs: see subroutine outputs`, and a trigger-family `use when` of "Analytics implementation or provider configuration is requested."
- The catalog table is strictly alphabetical by full `id` (SKILL.md:199-221, confirmed live); within the analytics group the order is `apply-config` → `ga4-direct` → `gtm`, so `consent-lifecycle` sorts **between `analytics/apply-config` and `analytics/ga4-direct`**.
- The fix is the missing half of commit `84f70d0b`: the subroutine and its dispatch wiring landed; the catalog row did not.

## Decision Framing

The only open question is the exact wording and placement of the new row's columns, and the seed plus the sibling rows already constrain both tightly. No architectural fork exists. The decision is whether to accept the row exactly as the sibling-row convention dictates.

Proposed row (insert **between `analytics/apply-config` and `analytics/ga4-direct`** to preserve the catalog's alphabetical order):

| column | value |
|---|---|
| `id` | `analytics/consent-lifecycle` |
| `purpose` | Shared Consent Mode v2 lifecycle contract used by `analytics/gtm` and `analytics/ga4-direct`; owns consent defaults and reachable grant paths. |
| `use when` | Analytics implementation or provider configuration is requested. |
| `multi-fit` | `ordered-only` |
| `key inputs` | `-` |
| `key outputs` | see subroutine outputs |

## Judge Synthesis

Both consultants reached the same material conclusion — one added `SKILL.md` catalog row, no change to subroutine content, dispatch wiring, provider subroutines, or `scan-skill-shape.ts` — and proposed an identical row (same `purpose`, `use when`, `ordered-only`, `-`, `see subroutine outputs`). There was no architectural fork. Three small refinements were resolved in synthesis:

- **Row placement (resolved → Codex).** Claude said "adjacent to rows 199-201, in analytics-partition order"; Codex specified "between `analytics/apply-config` and `analytics/ga4-direct`." The live table is strictly alphabetical (SKILL.md:199-221), so Codex's exact placement is correct and is the better instruction. Adopted into the row above and the checklist.
- **Placement is convention, not a gate (kept from Claude).** `checkIdSurjection` tests set membership only (scan-skill-shape.ts:417-426) — row order cannot change whether `hooks:verify` passes; only the row's presence and exact `id` string can. The alphabetical placement is followed for catalog hygiene, but implementation must not treat ordering as acceptance-bearing. The gate is "a row exists with id `analytics/consent-lifecycle`."
- **Row count (resolved → Codex).** Claude's "four established `analytics/*` rows" was off by one: there are three today (apply-config, ga4-direct, gtm), four after this addition. Corrected in Findings so the plan does not imply a fourth sibling already exists.
- **Verification description (resolved → Codex, adopted by both).** `bun run hooks:verify` is not a single opaque gate; it exercises `hooks:typecheck`, hook self-tests, parity checks, library verification, the mojibake scan, and image-prop-wiring verification through the package script. That is why local diff review alone is insufficient — the suite must run.
- **`ordered-only` (reinforced, no dispute).** Claude grounds it in runtime reality (`apply-config` dispatches it in fixed order, not independently selectable); Codex grounds it in sibling-convention reuse. Same conclusion from two directions.

## Decision

Add exactly one row to the `dev-build-astro` `## Subroutines` table in `.claude/skills/dev-build-astro/SKILL.md`, with the column values above, inserted between `analytics/apply-config` and `analytics/ga4-direct`. Change nothing else in any file. Verify with `bun run hooks:typecheck`, then `bun run hooks:verify` (the acceptance gate), then `bun issues/.scripts/lifecycle.ts --audit-bridge`. The planning phase is converged and awaiting approval to advance to implementation planning.

## Detailed Checklist

- [ ] Open `.claude/skills/dev-build-astro/SKILL.md` at the `## Subroutines` table.
- [ ] Insert the `analytics/consent-lifecycle` row between `analytics/apply-config` (199) and `analytics/ga4-direct` (200), preserving the table's strict alphabetical order. (Placement is catalog hygiene, not a surjection gate — the check tests membership only.)
- [ ] Match the markdown table column count and the sibling rows' `multi-fit`/`key inputs`/`key outputs` conventions exactly.
- [ ] Keep `purpose` faithful to the subroutine's own `## Purpose` (consent defaults + reachable grant paths, shared by GTM and GA4-direct).
- [ ] Change nothing else in `SKILL.md` or any other file.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Run `bun run hooks:verify` (exercises typecheck, hook self-tests, parity, library verification, mojibake scan, image-prop wiring); confirm no `Subroutine missing from catalog: analytics/consent-lifecycle` finding and no new findings.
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
- 2026-06-07 — Planning synthesis. Both consultant positions plus rebuttals converged on the one-row repair. Adopted Codex's exact placement (between `apply-config` and `ga4-direct`), corrected the analytics row count (three existing, four after) and the verification enumeration, and kept Claude's note that placement is convention-only (set-membership check). Findings, Decision Framing, Judge Synthesis, Decision, and the checklist updated. Phase converged; awaiting approval to advance to implementation planning.
