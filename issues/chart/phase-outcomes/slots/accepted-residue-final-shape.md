# accepted-residue: proposed final shape (A)

Operator answer verbatim: see forks/accepted-residue.md (2026-10-06 partial).

T1. When a step ends unfinished, the orchestrator stops and reports each problem in plain words: what failed, where (artifact path and location, the checker id or the worker's residue line), what it affects downstream, and its recommendation: "fix" (with why the fix is worth it) or "harmless" (with why). Evidence is cited from the actual log or checker output, never paraphrased from memory.
T2. The operator answers per problem in plain words: good enough, or fix. Only the operator's answer creates an accepted outcome; the orchestrator's recommendation is advisory and recorded beside it. Fix routes to the normal repair or rerun path.
T3. No per-checker marking. Hard breaks are classified in code, not by the orchestrator, and are never offered as acceptable: missing required downstream inputs, malformed contracts or schemas, missing evidence of what ran (killed run), context-delivery failure, execution failure, effort violations. For those the orchestrator reports "must fix".
T4. Scope, two readings to put to the operator:
  - T4-B (operator "leaning towards B"): only worker-reported leftovers (Coverage residue) are acceptable; a failed checker is reported with the same triage but its only answers are fix or an existing excuse path.
  - T4-wide: leftovers and failed quality checkers both get the triage and can be accepted, judged per occurrence instead of per-checker flags.
T5. Unchanged from the round: separate accepted outcome (1a), record-and-advance in one checked operation (3a), skipped checks run before close, one scope-aware disposition read by close, admission and reconciliation, acceptance voided by changed artifacts or re-entry.

Questions for the check:
- Can T3's hard-break classes be decided in code at HEAD from what completion and gate failure records carry? Cite.
- What does T4-wide need that T4-B does not, given HEAD gate state (hook-state-core.ts:72-79)?
- Any pitfall in T1/T2 (orchestrator bias toward "harmless", stale evidence, batching many problems).
