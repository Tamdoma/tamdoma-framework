# Chart: review-gate-log

## Destination

A rendered-review-verify run whose verifier exits 0 is recorded as a clean completion, so advance-phase closes network-review-verify without hand-edited hook state.

Route: lifecycle (debate no)

## Forks taken

- [gate-log-contract](forks/gate-log-contract.md): verify-rendered-review.ts writes facts frontmatter (skill, result DONE, coverage complete) over the kept JSON stamp, DONE whatever the repair count; no parser or advance-phase change (A's pick, B,C agree)

## Open forks

None.

## Fog

None.

## Off route

- audit-core.ts per-site and network-comparison JSON logs: not blueprint-dispatched; a direct-mode dispatch by `inputs.mode` still reaches them and would hit the same context rejection (C). Not in #341; recorded only.
- Envelope written before STATUS, so "no file is written on any HALT" is stronger than the code (B,C). Pre-existing, not in #341.
- Shared facts-log writer for gate scripts (C). Not needed for this destination.
- recordSuperseded and gate acceptance: unchanged; one clean run after the fix supersedes earlier failed records (r4 evidence).

## Pending steps

None.

## Mode record

- mode 2026-10-21T07:19:46Z wA:pMT c93356a7-44d3-49fb-a661-9369b6fa1c82: on; handed #313-#341 split into 18 charts (list in issues/chart/resumed-agent-completion/CHART.md); consultants B wA:pMS (codex), C wA:pTE (pi)
- mode 2026-10-21T07:23:49Z wA:pMT c93356a7-44d3-49fb-a661-9369b6fa1c82: handover 2026-10-21T07:23:49Z /tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/c93356a7-44d3-49fb-a661-9369b6fa1c82/scratchpad/door-reset-2026-10-21T07:23:49Z.log: handed review-gate-log, accepted-residue-phase, repair-batch-phase, effort-failure-reruns, denied-dispatch-scan, business-write-orchestrator, rewrite-candidate, update-lockfile, dilutor-liveness, satellite-page-fit, satellite-layout-spread, satellite-name-checks, satellite-page-titles, satellite-identity-spread, spider-triage-rows, hsts-header, seo-fix-call; consultants none (B and C dropped at first restart, see resumed-agent-completion)
- mode 2026-10-21T07:24:23Z wA:pMT c614408d-2240-4197-8321-bd6d46311514: continue autopilot (handover 2026-10-21T07:23:49Z)
- mode 2026-10-21T07:26:35Z wA:pMT c614408d-2240-4197-8321-bd6d46311514: changed list: consultants restored by operator ("bring them back / it's a must", "And consult with them across all charts."); B wA:pMS (codex), C wA:pTE (pi) for every remaining handed chart

## Autopilot

- switch-on: [INTAKE.md](INTAKE.md) Source: operator 2026-10-21 wA:pMT
- consultant: B wA:pMS and C wA:pTE dropped 2026-10-21 at first restart (peer-restart refused: seat B argv restores history); this chart runs single slot
- consultant: 2026-10-21T07:26Z operator restored B and C in this pane; C restarted by peer-restart.ts (state restarted); B restarted by hand with the same stop/start steps, launched fresh from the machine `harnesses.codex` template for slot b (`-m gpt-6.1-sol -c model_reasoning_effort=medium -a never -s danger-full-access`) because its live argv was `codex resume <id>`, which peer-restart refuses
- friction: peer-restart.ts cannot restart a codex seat launched with `resume`; the door had no in-skill path to restore it, so the operator saw slot B idle
- friction: operator asked mid-pass (2026-10-21) "are you running on autopilot? Why are you asking me?" — printed rounds read as questions; keep in-pane rounds short and label the A pick up front
- route: lifecycle, debate no (very small, one leaf; A's pick at the handoff review, consultants agree)
- handed off: review-gate-log/gate-log-facts (plan.synthesis, sources Tamdoma/tamdoma-framework#341); leaf drafts reviewed by B (one correction on HALT wording, taken as (A,B)) and C (none)
- main step: lesson written to learnings/LESSONS.md and learnings/history/2026-10-21-null-context-log-reader-masks-hook-rejection.md (judgment lesson, nothing seeded)
- recorded only: destination seed Tamdoma/tamdoma-framework#340 matched on "rendered-review" but is a different outcome (photo placement types), owned by its own handed chart
- friction: the leaf-review exchange ran before A wrote the handoff review; contents were unchanged by the review
- usage: chart review-gate-log - operator wait 13.6 min, operator turns 6; A=27072, C=22235, B=8236 output (USAGE.md)

Handed off 2026-10-21
