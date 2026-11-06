# Seat B: attempt outcome territory map

Systems lens: the stocks are dispatch and preserved attempt records (`completion_outcome`, `failure_evidence`) and triage hard-break facts. The completion hook records evidence and finalizes an outcome; recheck replays completion and updates the outcome; `hardBreakReplaced` and `attemptEvidenceClear` judge replacement; phase close reads triage and dispatch records. Recheck can leave the fields disagreeing, so a passed later attempt cannot replace an execution break. Execution breaks cannot be accepted, leaving manual editing or redispatch as the observed exits.

## Material forks

- F1: Which field decides current success? Pick `completion_outcome` for the rejudged attempt; keep `failure_evidence` as historical diagnostic text and remove its competing success derivations. Cost: audit direct readers and legacy records. Clearing text on successful recheck is smaller but maintains two success representations, risks losing diagnostics, and does not repair an already-passed record when recheck refuses it. Matching `GATE_UNRUN` text is brittle and conflicts with the prior halt-prose-match 3a decision not to clear stored evidence by wording.
- F2: How should attempts without an outcome behave? Preserve existing legacy and acceptance behavior for absent outcomes, while a blocked/unrechecked attempt must not gain success just because evidence is absent. Cost: an explicit compatibility path remains until legacy producers are accounted for. Requiring `passed` universally could strand historical clean attempts or accepted residue; treating absent as passed could admit failures.
- F3: Does `passed` override all triage? No. A passed attempt can establish its own completion result, but replacement must retain completed time, same-window opening after the break, cross-window phase/skill/blueprint/unit matching, and protection against a break attributable to the attempt. Blindly returning true before these guards could erase a real later hard break. Accepted non-hard-break residue remains governed by current acceptance and freshness rules.
- F4: Where should repair occur? Pick existing close and triage readers interpreting the stored result on rerun, including other decision readers that can still block this record. No migration or new operator command. Cost: fixtures must cover previously stored contradictory fields. Replaying recheck alone fails because `eligibility` rejects already-passed records; hand-editing state loses auditability.
- F5: Which evidence readers change? Classify each as decision, diagnostic, historical retention, or execution-specific identity before editing. Only decision readers should stop treating stale text as current failure. Preserving diagnostic and audit readers avoids losing evidence; changing just `attemptEvidenceClear` leaves phase-close filters and other direct decisions capable of refusing a passed attempt.

## Practitioner questions and proof

- Q1: Can a `passed` outcome coexist with a genuinely new hard break recorded at or after that attempt opened? Test this independently; do not let an earlier pass erase a later failure. Check same-window and cross-window timing and scope.
- Q2: What exact guarantees do each producer and recheck replay provide for `passed`, `blocked`, and missing outcome? Preserve accepted residue and legacy clean records without making blocked or unfinished attempts clear.
- Q3: Exercise the reported sequence with framework fixtures: execution hard break, later same-key GATE_UNRUN, passing recheck, existing advance command closes; repeat advance against an already-stored passed record with stale text. Include failed/unrechecked, wrong scope, same attempt, and later real hard break refusals, plus accepted residue and legacy cases.
- Q4: Audit close paths for non-unit, unit and gate records, plus `stillWaiting`, checkpoint retention, stop diagnostics and context acceptance. Decide each from its function; avoid replacing a historical/audit use with a current verdict.
- Q5: No external service operation identified in the proposed fix. If implementation introduces one, perform a real proof call before handoff.

## Evidence, read 2026-11-05

- Operator: intake #563 reports the observed failure and expected rerun repair; `issues/chart/attempt-outcome-record/INTAKE.md` (report is unverified in this workspace).
- Operator/session: `forks/signposts.md` Taken locks one outcome, no broader passing, framework fixtures only, and existing-command repair. Prior `issues/chart/halt-prose-match/forks/halt-signal.md` Taken 3a forbids clearing evidence by wording for that chart.
- Better-than-training: `.claude/hooks/infrastructure/hook-state-tracking.ts` `recordDispatchFailure`, `finalizeDispatch` write evidence and outcome independently; `.claude/hooks/posttool/skill-completion.ts` `finalizeDispatchRecord` finalizes replay outcome.
- Better-than-training: `.claude/hooks/infrastructure/residue-triage.ts` `attemptEvidenceClear`, `candidateClear`, `hardBreakReplaced` prove the stale-evidence rejection and timing/scope gates; `.claude/hooks/scripts/recheck-completion.ts` `eligibility`, `stillWaiting` show already-passed rejection and another direct evidence decision.
- Better-than-training: `.claude/workflow/scripts/advance-phase.ts` `recordSupersededByRerun`, `recordSuperseded` and close loops use evidence and eligibility; `.claude/hooks/infrastructure/hook-state-checkpoint.ts` phase cleanup retains failed attempt history by evidence. `hook-state-core.ts` declares both fields optional.
- Practitioner: no independent practitioner consulted. Model knowledge: no external claims required.

Fog: Which replay branches can stamp `passed` while a separate, still-current attributed failure exists, and which legacy outcome-less records are safe to consider clear, remain unproved. The fixture should settle both before selecting the exact shared verdict.
