# Intake: copy-judgment-convergence

## Scope

framework, autopilot pass of 2026-10-30 over the 3 open pulled reports, split at the shared opening map (A,B; ../capture-settle-order/slots/map-merged.md). This chart: #505. Related handed-off chart archetype-templates (fork heading-repeats delivered the deterministic cross_site_heading_repeat floor and left convergence to #505).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#505
- Operator: door pane wA:pMT, 2026-10-29T23:28Z

## Source: operator 2026-10-29T23:28Z

check the 3 new pulled issues. Consult with slot b and c (active herdr panes already here in this herdr tab), and run on autopilot. Nudge watch-framework tab (watcher agent) when you're done, so it can kick off the production.

## Source: Tamdoma/tamdoma-framework#505

# content-verify cross-site copy judgment never converges: repair rounds grow from 2 to 101 flagged pages because each judge pass finds new shapes and per-site repair batches cannot see each other

Source: Tamdoma/tamdoma-framework#505
URL: https://github.com/Tamdoma/tamdoma-framework/issues/505

Origin repo: Tamdoma/tamdoma-framework consumer (Albert Yang Facial Plastic Surgery project)

Unverified intake.

## Observation

Network ayang-pbn-2026-q4 (10 sites, 284 pages), release 985ab996, phase content-verify after a content-review rework. Consecutive verify runs, each followed by a full `batch-lane.ts repair` round with `write-satellite-batch`:

| verify run | repair entries |
|---|---|
| r1 (mechanical floor only) | 49 |
| r2 | 2 |
| r3 (first copy judgment) | 39 (10 findings) |
| r4 | 96 (41 findings) |
| r5 | 101 (37 findings, 111 passages) |

Every repair round resolved the passages it was given (all units ASSEMBLY_OK). The next judgment pass then flagged new, finer-grained shapes in the rewritten copy: heading shapes such as "Reading on <topic>", "Questions to ask about …", "… in writing", "Back to <topic>", openings such as "<City> readers weighing facial surgery", and opening claim structures on shared question pages. The judge also re-judges the whole network each pass, so a stricter reading appears as the obvious repeats disappear. Each round costs roughly 1–1.5M tokens.

## Location

`.claude/skills/write-satellite-content/subroutines/phases/verify.md` (copy judgment step writing `00-network/copy-verdict.json`), `scripts/verify-network.ts`, `subroutines/shared/cross-site-copy-rule.md`, and `.claude/skills/_shared/scripts/batch-lane.ts repair` (per-site repair batches for `write-satellite-batch`).

## Reproduction

1. A 10-site network whose copy has many cross-site framing repeats (here after a self-reference and template-heading rewrite).
2. Run content-verify, run the repair round, rerun content-verify. Repeat.
3. The repair count does not fall. Seen on four consecutive judged runs.

## Expected behavior

Repair rounds converge: a page repaired for a finding is not re-flagged for a newly chosen shape each pass, or the phase has a bounded round count with an operator disposition for residual framing findings.

## Urgency

Blocks the network at content-verify with no accept path, since a non-empty `repairs` list holds the gate. Workaround attempted: one coordinated network-wide rewrite plan that sees every site's flagged passages at once, applied by the repair batches.

## Suspected cause

Supported hypothesis (agent view): two conditions combine. (1) The copy judgment is an open-ended, non-deterministic read of shape similarity over the whole network on every pass, with no memory of earlier verdicts and no round bound (the former `VERIFY_COPY_REPAIR_LIMIT` no longer appears in the scripts). (2) `batch-lane.ts repair` groups repairs by site and writers run in parallel with only their own site's brief, so independent rewrites of the same finding converge on new shared shapes that the next pass flags.
Files read: verify.md phase procedure, cross-site-copy-rule.md, the five verify run logs and copy-verdict.json, round-17 to round-20 batch handoffs.
Not inspected: how the judge prompt is assembled inside verify-network.ts.
Related reports: #464 (self-describing copy, closed), #428 and #465 (copy floor false findings and repair-limit counting, closed) are related but describe different defects. Searched all states for "copy-verdict converge", "cross_site_copy_review", "copy verdict repair rounds", "content-verify repairs increase", "VERIFY_COPY_VERDICT_STALE", "copy judgment repair loop", "VERIFY_COPY_REPAIR_LIMIT".

## Agent findings

Shared opening map (A, B, 2026-10-30, HEAD be6bb957cf): ../capture-settle-order/slots/map-merged.md.

- Mechanism confirmed (A,B): `verify-network.ts` collectCopyEvidence binds the verdict to a hash over every page body, so any repair invalidates it; the judge is session work (verify.md "Judge") with no memory of earlier verdicts; loadCopyVerdict/routeCopyVerdict carry no round count; repairs group by `site_id` and batch-lane partitions by that group; writers see the colliding peer passage in the item detail but not peers' replacements.
- Bound only in prose (A,B): `_shared/common-boilerplate.md` HALT Protocol (two rounds per check per artifact); no counter in verify or batch code. b6c428d8e6 (2026-10-28) removed the per-page COPY_REPAIR_LIMIT citing that prose bound (A).
- No accept or disposition path for residual cross_site_copy_review findings; `operator_dispositions` exist only for development-render-verify and rendered_review (`_shared/scripts/gate-repairs.ts`) (A,B).
- Consumer counts (2 to 101) not reproduced on this host (B).
- LESSONS.md 2026-10-29 cross-site repeat fix layer (history/2026-10-29-cross-site-repeat-fix-layer.md) and 2026-10-29 blocking verdict with no legal recovery (history/2026-10-29-veto-recovery-illegal-after-advance.md) are observations bearing on this chart.
