# Review A — about-identity-title

Base: `c660cdb05e`. Reviewed head: `3d909c506` (worktree
`/home/ivan/.akrogon/worktrees/framework/about-identity-title`).
Diff judged against plan.md (incl. the 2026-11-04 Gate-after-repair
amendment), design.md exclusions, report.md, and live contracts.

## Verification evidence

- `check fixture-network-spine: 0 ...-953971.log` — full spine green on
  the reviewed head (contract, boundary, negatives, pools, chain).
- `check about-title-plan: 0 ...-951965.log` — preview/plan parity +
  replan criteria green.
- `check exp-verify: 0 ...-948669.log` — all frozen-bundle expectations,
  source drift, both scenarios.
- `akrogon verify` receipt: `verify leaf 6b0b0520: green` (pre-citation
  head; the two citation commits are trailer-only).

## Fixes

- **F1 — SKILL.md title-source claim stale in two places.**
  `.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md` :115 and
  its Step-5 mirror state "slug-pool kinds keep titleize(slug)". `about`
  draws its slug from a slug pool (`our-story`, `awards-and-recognition`
  are pool entries) and its `display_title` now comes from
  `persona.editorial_identity?.about_title ?? titleize(slug)`
  (generate-sitemap.ts :671). Realistic source: any maintainer reading
  the skill doc to edit or extend title rules gets the wrong rule for
  about; consequence today: the doc contradicts shipped behavior in the
  only place that documents per-kind title sourcing; gap: "no documented
  behavior changed" fails. Fix is a doc edit — `about` takes the identity
  `about_title`, falling back to `titleize(slug)` — in both sentences.

## Handed to A

- **The plan amendment's red-first test for gate-after-repair is
  missing.** plan.md "Amendment 2026-11-04" prescribes: seam verify
  whose first round returns `cross_site_heading_repeat` on a named unit
  plus two unnamed non-baseline units, and whose post-repair round
  returns none → reaches write-back; plus the still-flagging variant →
  fails with fixture unchanged. `fixture-weave-recorder-repair.test.ts`
  has no such test (F1 flags only outside units, so the refusal still
  fires; nothing exercises the repair-clears-outside-findings arm the
  amendment exists for). Named proof under the plan-issue proof-command
  rule; the existing recorder tests + machinery stay as they are.

## Nits

- **N1 — preview mirrors the plan's pre-existing 1.0.0-kept-persona
  TypeError.** `site-draws.ts` :624 adds
  `previewReservedIds.add(doc.editorial_identity.identity_id)` without
  optional chaining; a snapshot-covered site whose recorded persona is
  schema 1.0.0 throws and is reported as `SNAPSHOT_READ_FAILED`. This
  mirrors plan's `reservedIdentityIds.add` at network-plan.ts :697,
  which is pre-existing (same crash predates the leaf) — so the preview
  accurately predicts the plan's behavior, and parity demands it. The
  root gap (1.0.0 kept personas unplannable) is real but predates the
  leaf on the plan side. Reproduction: update-cycle a network whose
  kept site carries a pre-editorial-identity persona. Promotes to a Fix
  if a production network holds such personas and the plan-side crash
  gets fixed without the preview following.
- **N2 — dead outside-entry check inside `runRepairWave`.**
  `unitIds` is already `allowedUnit`-filtered, so `bad` is always empty;
  harmless, left for tidiness.

## Operator actions

- **Grant overspend on the recorder invocation.** grants[2] bound was
  ≤11 sessions per invocation; invocation 2 consumed 13 because the copy
  repair wave emits one session per handoff while the grant's formula
  counts the wave as one (recorded in `implementation/report.md`). The
  spend is already incurred — no retroactive action exists; noted here
  so the operator can amend the grant record or accept the variance.

## Doc check

README.md line added naming the re-record set — matches diff.
PROVENANCE.md stamps updated per its own recipe — matches diff.
No `AREA.md` touched. SKILL.md finding is F1 above.

## Verdict

`fix` — F1 is a doc-truth defect in the shipped surface; the missing
amendment test goes to A as the named proof case.
