# Chart: copy-judgment-convergence

## Destination

One content-verify cycle of a satellite network reaches acceptance or an explicit operator decision within a bounded number of judged copy rounds, instead of repair rounds that grow without end (shared opening map, A,B: ../capture-settle-order/slots/map-merged.md).

Route: lifecycle

## Forks taken

- [judgment-bound](forks/judgment-bound.md): A's autopilot pick 1a 2a: one full judgment per cycle, then rechecks scoped to recorded findings and changed judged evidence, 2 counted repair rounds, then an operator decision; one writer per page with per-page directions from the judge
- [cycle-and-decision](forks/cycle-and-decision.md): A's autopilot pick: one content-verify phase entry is one cycle, state in 00-network/copy-judgment-state.json written only by verify-network.ts; at the bound the gate halts fail-closed and the operator's accept (with reason), repair again or stop goes to the next verify run, accepted residuals emitted as operator_dispositions

## Open forks

none

## Fog

none

## Off route

- `subroutines/phases/verify.md` restates `cross-site-copy-rule.md` against that file's "never restate" line, and the code's exemptions (pageTitle, all headings) differ from the rule's list (A's reader, INTAKE Agent findings): recorded only; neither fork's Taken needs it and #505 does not depend on it.
- C's open questions left to the plans: severity bar for the first judgment, whether the judge's scope is only the evidence fields, whether one model pin writes every site's repairs.

## Pending steps

none

## Mode record

- mode 2026-10-29T23:28:53Z wA:pMT c581b406-d9ce-45e3-b4e5-9d1d036849cb: on autopilot, handed list [3 open pulled framework reports #434 #495 #505, split at the opening map into capture-settle-order (#495; #434 recorded only) and copy-judgment-convergence (#505)], consultants [B wA:p1PH codex, C wA:p1PJ pi]. Operator words in INTAKE.md Source: operator 2026-10-29T23:28Z.

- mode 2026-10-30T00:15:04Z wA:pMT c581b406-d9ce-45e3-b4e5-9d1d036849cb: handover 2026-10-30T00:15:04Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/capture-settle-order/handover-2026-10-30T00:15:04Z.log: handed copy-judgment-convergence (#505); consultants B codex wA:p1PH, C pi wA:p1PJ (C failed the opening map with pi 403 client_attestation_denied, was re-added by the operator, and restarted at the operator's request at 2026-10-30T00:01Z; its pane shows model muse-wonder yet it completed every exchange since); instructions: operator, door pane wA:pMT, 2026-10-29T23:28Z, scope after every handed chart is handed off (verbatim in INTAKE.md): "Nudge watch-framework tab (watcher agent) when you're done, so it can kick off the production." The watch-framework tab is wA:t7V, its agent pane wA:pF9 (claude); the last A prompts it once with herdr after copy-judgment-convergence is handed off, naming the handed-off issues/open folders (so far issues/open/capture-settle-order/). Operator, door pane wA:pMT, 2026-10-29T23:47Z-2026-10-30T00:01Z, scope this session: "try again with c", "I changed the model", "restart slot C" then "send the message again", and "what's going on, why are you overwhelming the cpu so much?" (A stopped its stress measurement; run no stress loops or CPU-heavy measurement without asking the operator). Door practice carried: the shared opening map and its rebuttal live in issues/chart/capture-settle-order/slots/map-*.md and count for this chart; restart consultants at chart entry (peer-restart.ts B and C); stay in turn while consultants work; prompt an idle consultant alone when the other is still working; A's own notes file before reading peers; blind notes, merge, one rebuttal each, A's round and pick, one focused final-shape check, handoff review answered by A, leaf drafts in the scratchpad reviewed by B and C, then transfer with state.yaml last; never `pkill -f` a pattern that appears in the same shell command. Cross-chart: capture-settle-order handed off with leaf capture-settle-trace (tests only); #495 stays open; #434 recorded only in capture-settle-order. Facts for #505 from A's reader (2026-10-30): verify-network.ts collectCopyEvidence binds the verdict to all page bodies; no round counter; b6c428d8e6 removed COPY_REPAIR_LIMIT citing the prose HALT bound in _shared/common-boilerplate.md; operator_dispositions exist only for development-render-verify and rendered_review (_shared/scripts/gate-repairs.ts); repairs grouped by site_id (batch-lane.ts groupKey); verify.md restates cross-site-copy-rule.md against its own "never restate" line; code exemptions (pageTitle, all headings) differ from the rule's list.

- mode 2026-10-30T00:15:23Z wA:pMT f84f9030-77f2-4d62-8421-d148fc2cdc82: continue autopilot (handover 2026-10-30T00:15:04Z)
- mode 2026-10-30T01:06:30Z wA:pMT f84f9030-77f2-4d62-8421-d148fc2cdc82: off: every handed chart's last marker is Handed off (capture-settle-order, copy-judgment-convergence)

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-29T23:28Z
- consultant: B wA:p1PH codex; C dropped at the opening map (pi 403 client_attestation_denied), re-added by the operator in capture-settle-order and active for this whole chart; both restarted at chart entry 2026-10-30T00:16Z
- route: lifecycle
- handed off: copy-judgment-convergence/copy-judgment-bound, copy-judgment-convergence/copy-repair-directions (issues/open/copy-judgment-convergence/, sources Tamdoma/tamdoma-framework#505 on both, parallel, no blocked-by)
- recorded only: destination seed 505-content-verify-cross-site-copy-judgment.md is this chart's own intake (full match, A confirmed); seeds 434 and 495 are other handed work already recorded in capture-settle-order
- handoff review (A, autopilot): tree issues/open/copy-judgment-convergence with 2 leaves, repo framework, no grants, inputs, proofs or live-run criteria, route lifecycle, no seat block; destination pull green; preflight exit 0; presence check [] on both drafts; leaf drafts reviewed by B (F26 unowned direction-quality proof, F27 verifier consumers need phase-state fixtures) and C (invalid-state recovery unnamed), all three corrected and two fork corrections appended; akrogon status validated; approved by A
- friction: three final-shape check rounds on judgment-bound and two on cycle-and-decision; each round found real defects (changed-page scope, finding references, binding fields, idempotence)
- usage: chart copy-judgment-convergence - operator wait 32.9 min, operator turns 1; A=69698, C=66666, B=27426 output (before handoff review); at handoff: operator wait 50.3 min, operator turns 1; A=76421, C=83168, B=31898 output; see USAGE.md

Handed off 2026-10-30
