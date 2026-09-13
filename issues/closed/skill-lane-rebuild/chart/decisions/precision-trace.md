# How is a dispatched assignment made exact, and how is its execution proven afterwards?

## Question
Precision of assignment: the route is declared per phase (route-source.md), the injector prints exactly the documents for that route, per-unit documents load on data conditions, and the objective is a file the generator reads. Proof after the fact: seed D9/A34/A35/A41: a `Route` line in the skill log naming subroutines executed, a replay-injection script that reproduces the exact injected prompt from a handoff, an analytics column `subroutines_read`. Also D6/A28: what the orchestrator posts while a 2-concurrency queue drains, and A44: how the phase advances after a fork completes.

### Carries
- Seed F17: no framework-level record of which subroutines ran. Only `/tmp` task output shows it.

## Findings
- (A, F18 addendum) Replaying every `!` line against a past handoff reproduces the exact context the fork received. Replay over 62 handoffs showed every declared document injected.
- (B, P7) Forked skills produce no PostToolUse event. Today phase advance after a fork is manual state editing (A44).
- (A, F14) Twelve forks queued two at a time, orchestrator silent for 23 minutes.
- (A, F10) Two operator slips: sync-manifest.sh with wrong second argument reset 188 units, workers wrote logs to a dated name instead of `outputs.log_path`. Both are precision failures a script or a one-line rule prevents (A20).
- (A) posttool/posttool-skill.ts exists and is wired in settings.json PostToolUse. It sets checkpoint_gate from the phase snapshot. It runs when the Skill tool call returns, which for a background fork is at launch, not at completion.
- (A) issues/history/learnings-2026-09-08/analytics/ holds collect-analytics.sh and agent-runs.tsv. Runs without a handoff show as "(no handoff)", so today a run cannot always be tied to its phase.

## Resolution
Operator 2026-09-12: "32a | 33a | 34a | 35a". Route line in the skill log, `subroutines_read` analytics column, replay-injection script. Orchestrator advances the phase after the DONE log and the hook accepts the next phase in sequence. One line per completed batch while a queue drains. One named validator error per rule, never truncated, full list in the tool result.
