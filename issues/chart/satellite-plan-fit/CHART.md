# Chart: satellite-plan-fit

## Destination
A satellite network plan produces sites that fit their niche and pass their own checks: brand names match domains, personas pass their schema, identities and writing templates fit the niche, each page cites on-topic dilutors, hub pages link their child pages, and build-pools --check fails exactly when network-plan's draws would fail.

Route: lifecycle, debate no, usage unmeasured (seats.yaml has a null session). Leaves replay-cases, page-draw-preview, dilutor-fit, pool-parity, neutral-identities, brand-override, hub-child-links. persona-text-bounds (#281) waits on the operator's Q-cap answer.

Leaf review: [B's review](slots/leaf-review-B.md) F1-F8 applied, [final check](slots/leaf-final-B.md) agrees on all eight.

Transferred 2026-10-17: page-draw-preview, brand-override. Held: replay-cases, dilutor-fit, pool-parity, neutral-identities, hub-child-links until the Sonnet launch probe below is recorded. Drafts stay in the session scratchpad `sp/`.

Live-run review (estimate): replay-cases 1 full replay, dilutor-fit 1, neutral-identities 2 side by side, hub-child-links 1. Each replay runs its sessions in phase order with batch slots in parallel. Timeout basis 1,800,000 ms per session (`.claude/workflow/scripts/lib/session-trace.ts:14`), no measured full-replay case recorded, so elapsed time is unknown and the worst case is 30 min per session in sequence.

## Forks taken
- [capacity-check](forks/capacity-check.md): one read-only draw calculation shared by network-plan and the check (A,B)
- [dilutor-fit](forks/dilutor-fit.md): judged per-page eligibility, count kept, reuse allowed, updates in their own leaf (A,B)
- [brand-override](forks/brand-override.md): optional site `business_name_override` (B, A adopts)
- [replan](forks/replan.md): frozen networks are not rewritten (A,B)
- [live-proofs](forks/live-proofs.md): replay-cases prerequisite, hub links on the existing replay (A, B R4)

## Open forks
None. [persona-cap](forks/persona-cap.md) taken 2026-10-18 by the operator (1a).

## Fog
None.

## Off route
- Dilutor fit for appended pages and swaps on the update path: the cadence engine runs no model judgment and the update replay has no local stop, so a producer and its capture are new work. Referred to the operator as a new seed ([dilutor-fit](forks/dilutor-fit.md) correction).
- `working_title` is required by the persona schema and read by nothing. Offered to the operator as a seed, not this chart.

## Pending steps
- Sonnet 5.5 high launch probe recorded 2026-10-18 by the operator ([live-proofs](forks/live-proofs.md) Proof records). replay-cases, dilutor-fit, pool-parity, neutral-identities, hub-child-links transfer.
- Q-cap answered 2026-10-18 by the operator: 1a, remove both caps ([persona-cap](forks/persona-cap.md)). persona-text-bounds transferred 2026-10-18.

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c (systems map) and 01a14ad0-9af1-7b03-828a-abef37155db7 (rebuttal). C (wA:pTE) is not a consultant in this mode.
- route: lifecycle, debate set at the handoff review

## Handoff
- 2026-10-18: transferred at origin/main 10aa51d88 to `issues/open/satellite-plan-fit/` (new EPIC.md, earlier leaves closed): replay-cases, hub-child-links, dilutor-fit, neutral-identities, pool-parity, after the Sonnet 5.5 high probe record. Citations refreshed against origin/main (dilutor-fit `network-plan.ts:819`, `:332`, `:348`). Gaps empty, no collisions. persona-text-bounds is next. Usage unmeasured (null session).
- 2026-10-18: persona-text-bounds transferred to `issues/open/satellite-plan-fit/` at origin/main 10aa51d88, debate no, sources Tamdoma/tamdoma-framework#281, blocked-by satellite-no-inert-form (both freeze the next renderer version). B F1 adopted, F2 (fold into the forms leaf) held in its design, final agree (slots/ptb-review-B.md, ptb-final-B.md).
Handed off 2026-10-18
