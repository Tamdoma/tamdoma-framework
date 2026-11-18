# Map brief: completion-false-stops, slot B

You are slot B, mapping independently. Do not read any other slot's map file (`map-*.md` in this folder) until told.

## Task

Write the opening territory map for this chart. Outcome sought: finished framework work is never reported as stalled or blocked. Four reports, each a phase or dispatch that did its work but was stopped, suspended or refused by the completion machinery:

- #685: a forked phase whose background children crashed stays `suspended` with no notice.
- #688: the effort guard reports model-mismatch when a worker transcript contains a `<synthetic>` assistant turn, blocking every later dispatch.
- #691: every write-satellite-content display-copy dispatch stops GATE_UNRUN although the gate passed; the gate run was recorded under phase `direct-mode`.
- #702: network-homepage-design cannot close with `advance-phase --manifest` after a normal run, because design-prep pruned the handoffs the records point to.

Intake (read in full, it holds each report verbatim): /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-false-stops/INTAKE.md

Live surface (repo /home/ivan/Work/infra/tamdoma/framework at HEAD, read-only). Starting points named by the reports; verify each at HEAD, the reports may have been read on an older installed copy:
- #685: `.claude/hooks/posttool/subagentstop-skill.ts`, `.claude/hooks/infrastructure/hook-state-tracking.ts` (evaluateAgentStopOnMap, evaluateAgentStopBefore), `.claude/hooks/scripts/recheck-completion.ts`.
- #688: `.claude/hooks/infrastructure/effort-evidence.ts` (collectObserved, mismatchReason), `.claude/hooks/infrastructure/effort-guard.ts` (classifyEvidence).
- #691: `.claude/hooks/posttool/skill-completion.ts` (consumeVerificationGates, the unrun notice), `.claude/skills/write-satellite-content/verification-gates.json`, `.claude/skills/design-satellite-homepage/`.
- #702: `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (pruneHandoffs), `.claude/workflow/scripts/advance-phase.ts` (blueprintPhaseRecords, checkManifestRule), `.claude/skills/design-satellite-homepage/SKILL.md`.
- Prior charts on completion and recovery (read only what you need; each folder's CHART.md first): /home/ivan/Work/infra/tamdoma/framework/issues/chart/{completion-evidence-gate,lost-completion-replay,recheck-child-paths,pruned-child-recovery,effort-failure-reruns,resumed-agent-completion,design-prep-reruns,mockup-lane-false-stops,phase-outcomes,split-phase-gates}/, plus `learnings/LESSONS.md` and `issues/closed/` leaves found by grep.
- Client checkouts, if a report's origin repo is present, live under /home/ivan/Work/personal/MDConsultingNY/ (read-only).

Locks (session signposts): /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-false-stops/forks/signposts.md, sections `## Taken` and `## Needs`. In short: delete a check that cannot prove its claim and name what still catches the failure (2a); add a check only with owner, evidence, failure and recovery (3a); self-tests are one passing and one failing case on the property (4a); a missing artifact gets a named recovery, never a silent pass or dead end (5a); reproduce each seed at head, close a seed already fixed (6a); one leaf per root mechanism (7a). Hard limits: charting proofs and leaves read client repos read-only; no live client writes, deploys or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains.

Operator instruction for every map of this session (verbatim): "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."

You may run read-only commands and existing tests (for example `bun test --isolate <file>`) and write scratch fixtures under /tmp/completion-false-stops-b/ only; write nothing in the repo. Run no CPU load generators and no `framework:verify`; other landings share this host.

## Map parts

1. Reproduction at head: for each report, does the defect exist at HEAD, and how did you show it (command or inspected path:line, result, date)? Say if a report is already fixed and by what.
2. Mechanism: the cause of each, with path:line, and which reports share a root mechanism.
3. Systems: the loops and stocks that keep producing false stops in completion machinery (for example each new evidence source or gate adding a new way to refuse finished work), and what removing one part would fix the class.
4. Forks: each material decision with options, what each could break or invite later, and your pick. Include the leaf split.
5. Pitfalls and what removes each.
6. Outside the intake: related findings recorded, not leaves.

Every claim carries path:line or a command result. Mark low confidence. Keep the map under 120 lines.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-false-stops/slots/map-B.md, then run:

hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/completion-false-stops/slots/map-B.md"
