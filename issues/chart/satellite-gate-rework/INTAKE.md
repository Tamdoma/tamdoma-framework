# Intake: satellite-gate-rework

## Scope

Destination: A satellite network at network-human-gate has a sanctioned path back to the earliest phase whose inputs changed, and reaches the gate again with current evidence. Grouped by shared outcome in the autopilot split of #336, #342-#356 (A's pick, see [handback-offer-withdrawn](../handback-offer-withdrawn/CHART.md) Autopilot).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#347
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

Start the new autopilot for all issues. watch-framework tab is the watcher. Consult with both consultants.

## Source: Tamdoma/tamdoma-framework#347

# Satellite network at network-human-gate has no supported way back to content phases, so operator-found copy or design defects after review cannot be fixed through the workflow

Source: Tamdoma/tamdoma-framework#347
URL: https://github.com/Tamdoma/tamdoma-framework/issues/347

Origin repo: MDConsultingNY/sanara-medicine

Unverified intake.

## Observation

Network `sanara-lodi-2026-q4` (satellite-network-v2) reached `network-human-gate` with every gate passing. Operator preview then found defects that need content and renderer changes: literal section-id headings on home bodies (#343), the 404 repeat (#346), and the design problems in #344. The home `.body.md` headings were edited. Finishing that edit needs `write-review-copy` (satellite lane: rebind evidence draft hashes, `assemble-page.ts` to `ASSEMBLY_OK`, `finalize-network.ts`, `check-review-edit.ts`).

Dispatching `write-review-copy` from the gate is refused:

```
[tamdoma][BLOCK][user-phase-gate] Phase "network-human-gate" is a user phase. ... Do not spawn tasks or skills during this phase.
```

The blueprint declares `entry_phases: [review-prep]` only, so `enter-blueprint.ts --at` cannot re-enter `content-review`, `content-finalize` or `network-build` inputs upstream of review-prep. `/satellite-reject` with no sites resolves the gate with `stop` and gives no re-entry either. The only remaining routes are hand edits of phase state or hook bypasses.

## Location

`.claude/workspaces/seo/blueprints/satellite-network-v2.md` (`entry_phases`, `network-human-gate`), `.claude/workflow/scripts/enter-blueprint.ts` (`--at`, `ENTRY_PHASE_NOT_DECLARED`), `.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts`, pretool `user-phase-gate`.

## Reproduction

1. Run satellite-network-v2 to `network-human-gate`.
2. Find a copy defect in a reviewed body.
3. Try to rerun `write-review-copy` or re-enter at `content-review`.

Frequency: every time a defect is found at the human gate that is upstream of rendering.

## Expected behavior

A sanctioned path from the human gate (reject or rework) back to the earliest phase whose inputs changed, so the review chain reruns with honest evidence.

## Urgency

Blocks shipping any network where the human gate finds a content or design defect. Workaround: none sanctioned. The operator rejected the network with `stop` to keep the record clean.

## Suspected cause

The blueprint treats the human gate as approve-or-stop and declares `review-prep` as the only re-entry, which only covers renderer-side changes to an unchanged content set. No phase models "rework from content". `resolve-gate.ts` returns `reenter: 'review-prep'` at most, and only on the update-cycle path.
Whose view: agent.
Files read: satellite-network-v2.md lines 10, 70-112; enter-blueprint.ts usage and `--at` parsing; admin-satellite-reject/scripts/resolve-gate.ts; admin-satellite-reject/SKILL.md.
Not inspected: whether `enter-blueprint.ts` would accept an earlier phase if `entry_phases` were extended, and whether ledger state from a stopped gate can be reopened.
Related reports: Tamdoma/tamdoma-framework#326 (post-gate content edits cannot re-record hashes at photo gate, different phase), #333 (user-phase hook blocks needed writes, different phase). Searched "entry_phases re-enter", "human gate rewind content", "content-review rerun", "edit content after review", "satellite reject reenter", "review-prep entry phase", state all, limit 8-10.

## Agent findings

Opening map (A, B, C, 2026-10-21, main bdf91be0b): every suspected cause holds at main; details in [handback-offer-withdrawn/slots/map-merged.md](../handback-offer-withdrawn/slots/map-merged.md).
