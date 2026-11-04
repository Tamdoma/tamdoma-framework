# Seat B independent territory map
Read date for all evidence: 2026-11-04. Scope: #545. No other seat's map read.
Locked: structured records decide outcomes, prose does not; retain real failure protection.

Q1. What replaces the genuine failure information currently carried only in prose?
O1: tighten/anchor the regex. Low cost, but wording still controls outcome and negated/quoted examples remain dangerous. Reject under 4a.
O2: delete both HALT and status:failed reply vetoes and rely on log facts alone. Smallest code change, but currently admits DONE-log plus genuine terminal-HALT combinations that tests explicitly reject.
O3: use existing log facts and structured host failures, and provide a schema-validated terminal failure declaration only for real stops those records cannot represent. Pick O3 if the producer audit finds such stops; otherwise O2.
Reason/cost: reuse existing records first. Trace actual producers before introducing a terminal schema. Migrate any real prose-only failure producer before removing its veto. New schema means changes to emitters, live completion and replay.
Pitfall: a JSON fragment found by regex inside free prose is still prose matching. Terminal failure data must be an actual parsed record with dispatch attribution.
Evidence E1, E2, E3, E4. The current clean-log/HALT tests make unconditional regex deletion insufficient under the lock.

Q2. Can a halt without an execution log remain blocked without reply parsing?
O1: require an execution log even for early HALTs and reuse FAILED facts. Pick where the worker can write.
O2: accept a typed, attempt-bound early-stop record when execution cannot write a log. Pick only where E3's existing host failure channel cannot express the stop.
O3: treat absent log as success or infer success from a final reply. Reject.
Reason/cost: NO_LOG already blocks both a declared-but-missing log and no named log. Preserve that behavior and diagnostics. Never manufacture a passing log on failure.
Pitfall: a reused DONE log can conceal a later early stop. Establish log attribution/freshness on reachable retry paths before claiming log-only failure preservation.
Evidence E1, E3, E4. Missing-input detail currently comes from prose; decide whether structured failure detail must retain its file/field information.

Q3. Does the existing false-positive attempt need recovery, or only future attempts?
O1: use the sanctioned fresh dispatch that supersedes the false attempt. Pick as the minimal safe recovery unless same-attempt recovery is required. Cost: another verify run.
O2: let recheck recompute and retire only the invalid derived failure and its associated triage record after full current verification. Lower run cost, larger lifecycle change.
O3: clear failure_evidence generally, classify it by words, or accept a passing result while leaving stale blockers. Reject: erases real failures or leaves advance blocked.
Evidence E5, E6. Current successful finalization does not delete failure_evidence. Recheck alone is not proof that phase advance can close.
Pitfall: stored evidence is text without a dedicated “prose-derived false positive” provenance field. Do not invent a reliable migration discriminator from its wording.

Q4. Where must the new outcome rule apply?
O1: fix only the inline PostToolUse reply. Reject: fork stop and replay feed the same text through terminalEvidence.
O2: keep one outcome evaluator for inline, forked, held-stop drain, deferred and recheck paths. Pick.
Reason/cost: change the shared evaluator and transport only structured failure facts where needed. Preserve dispatch claims, effort/context delivery checks, terminal attribution, verification gates and idempotent finalization.
Pitfall: inline recheck calls completion without terminal text; fork replay reconstructs it. Outcomes must not change merely because a different completion route ran.
Evidence E1, E3, E5, E7.

Q5. What remains of analyzeToolOutput/recordSkillHalt?
O1: keep them as a terminal veto or source of inferred missing-input facts. Reject under 4a.
O2: remove the completion dependency and obtain necessary diagnostics from structured failures. Pick. Retain unrelated warning behavior only if an actual caller still needs it.
Reason/cost: recordSkillHalt currently supplies detail, while haltOrFailedMatch supplies the veto. Fixing only one leaves inconsistent behavior or prose-derived fields.
Pitfall: the invented/missing-data warning in analyzeToolOutput is advisory. Do not turn it into a new acceptance rule or widen this leaf into warning-system cleanup.
Evidence E1, E8.

A1. Verification must pair the reported benign prose with genuine structured failures.
Cover “no halt:”, quoted HALT examples and prose mentioning “status: failed” over valid DONE facts. Their wording cannot affect state, gate consumption or advancement.
Cover FAILED, PARTIAL/residue, malformed or contradictory facts, NO_LOG, host failure, context-delivery failure and failed/unrun gates. They must remain blocked with recorded evidence.
Run inline and fork completion plus recheck/advance behavior. Keep a real missing-input stop case. Migrate existing prose-veto fixtures to genuine structured failures rather than deleting their safety assertions.
Evidence E2, E4, E7. This map is source inspection, not a claim that tests were run.

Evidence register
E1 [better-than-training, inspected code] .claude/hooks/posttool/skill-completion.ts: completeDispatchResult, resolveSkillLogPath, recordSkillHalt, finalizeDispatchRecord. Both prose vetoes bypass gates/progression and persist failure evidence; log outcomes already veto independently.
E2 [better-than-training, inspected code] .claude/hooks/tests/dispatch-outcome.test.ts: HALT terminal evidence and status:failed tests deliberately combine a complete log with a terminal failure reply.
E3 [better-than-training, inspected code] .claude/hooks/posttool/posttool-failure-skill.ts: main passes skillFailure from PostToolUseFailure separately from reply prose; posttool-skill.ts carries fork handback/last-message evidence into shared completion.
E4 [better-than-training, inspected code] .claude/hooks/infrastructure/log-facts.ts: parseLogFacts, checkContradictions, convertOldFormatLog, convertJsonLog. Current facts support DONE/PARTIAL/FAILED. JSON logs have no skill and fail a non-null dispatch context. Legacy conversion has its own validation behavior.
E5 [better-than-training, inspected code] .claude/hooks/scripts/recheck-completion.ts: main, replayForkCompletion; .claude/hooks/infrastructure/hook-state-tracking.ts: recordDispatchFailure, finalizeDispatch. Replayed passes do not clear stored failure evidence.
E6 [better-than-training, inspected code] .claude/workflow/scripts/advance-phase.ts: dispatchClear, recordSupersededByRerun; .claude/hooks/infrastructure/residue-triage.ts: attemptEvidenceClear, candidateClear. Failure evidence still needs current acceptance or a qualifying replacement.
E7 [better-than-training, inspected code] .claude/hooks/tests/fork-terminal-stop.test.ts: successful-handback HALT test; .claude/hooks/tests/phase-advance-replays.test.ts: not-offered fork-completion/deferred replay test. Both currently assert prose veto behavior.
E8 [better-than-training, inspected code] .claude/hooks/posttool/posttool-core.ts: analyzeToolOutput, HALT_MISSING_INPUT_PATTERN. It parses missing fields from prose and separately emits advisory invented-data warnings.
E9 [operator, recorded observation] issues/chart/halt-prose-match/INTAKE.md: #545 Observation/Urgency. Passing gate falsely blocked; fresh-round workaround recorded. Source report already read this session.
E10 [practitioner contract, inspected] .claude/skills/_shared/common-boilerplate.md: Execution Log Requirements and HALT Protocol. All skills owe logs, but HALT is currently taught as reply text, including INCOMPLETE.

Practitioner questions and fog
F1. Not yet inspected: every actual HALT producer, including pre-log input validation. Their structured coverage determines Q1's O2 versus O3 and the required instruction changes.
F2. Not yet proved: whether admission universally prevents a previous DONE log from being reused by a new early-stopped attempt.
F3. No original failing transcript/hook-state snapshot inspected. The precise live recovery state and which triage records it carries remain unverified.
F4. No external practitioner evidence collected. The questions above arise from the local lifecycle and tests, not claims about host guarantees.
