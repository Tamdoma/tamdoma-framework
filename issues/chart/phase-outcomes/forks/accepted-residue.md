# Operator-accepted residue

## Question
Q1: Is operator-accepted residue a valid terminal outcome, and if so how is it scoped and recorded?

### Carries
- L02.
- forks/selection.md answer (orchestrator-recorded operator decisions).

## Findings
- B C02-Q2: keep invalid, or a separate accepted-residue outcome scoped to named obligations, artifact hashes and accepting operator; must not impersonate `Coverage: complete` or skip unrelated gates.
- A F1.2: decision home options state.md frontmatter, .hook-state.json, userprompt control.
- Round 3 exchange (2026-10-06): B blind round slots/accepted-residue-B.md, merged slots/accepted-residue-merged.md, B rebuttal slots/accepted-residue-rebuttal-B.md.
- Q1 1a separate accepted-residue outcome (A,B). Q3 3a record and attempt the allowed transition in one checked operation (A,B).
- Q2 disagreement: B recommends 2a residue only; A recommends 2b also named failed gates/HALTs, narrowed after rebuttal to gates whose registry entry declares failures operator-acceptable, because HEAD pending-gate state carries no quality/contract classification (hook-state-core.ts:72-79; B F1). Existing audit waivers cover audit findings only (test-audit-design-impeccable SKILL.md:145-148; B F2). The selection answer is not consent to waive gates (B F3); 2b is A's recommendation only.
- Binding under either Q2 option (B F4, F5): skipped required gates run against the accepted revision before close and resolve independently; one scope-aware disposition check is consulted by close, Skill admission (pending-halt.ts:23-30, verification-gate-failure.ts:26-46) and reconciliation (effort-evidence-reconcile.ts:145-155) under the state boundary; acceptance is never recorded as retirement.
- Operator 2026-10-06 (partial, fork stays open): "1a | 2 - I'm leaning more towards B, but this needs to be automated. I'm not gonna go through every single checker myself. In fact, what I want to do is I want the orchestrator to tell me where the mistake was and then I just answer whether it's good enough so we can go or whether we should fix it. The orchestrator should just suggest to me whether the fix is worth anything or if the whole thing is harmless. | 3a |"
- Q1 = 1a and Q3 = 3a answered. Q2 answer adds a mechanism (orchestrator triage per occurrence, no per-checker marking); its scope (leftovers only vs also failed checkers) is not yet explicit. Proposed shape: slots/accepted-residue-final-shape.md.
- B shape check slots/accepted-residue-final-check-B.md F1-F5, accepted by A as binding for either scope: hard-break classes need structured facts recorded at their originating boundary (contract/input validity, context delivery, execution, effort), never inferred from checker names or stderr wording (skill-completion.ts:118-147, 721-741; hook-state-core.ts:72-79, 129-142); triage keeps every observed problem before compression (gate runner stops at first failure and truncates to 2,000 chars, skill-completion.ts:510-517, 728-741) and reports unrun checks as unknown; each reported problem has a saved identity and evidence revision, and acceptance rechecks walk, entry, attempt, requirements and artifacts under the state boundary; batched replies map to listed problems, ambiguous ones stay open; "harmless" states its evidence and uncertainty, and unproven harmlessness means recommending a fix. T4-wide additionally needs per-finding gate identity (singleton gate record replaced on write, hook-state-tracking.ts:900-911) and an operator-accepted gate/repair branch in admission and close (verification-gate-failure.ts:26-46, advance-phase.ts:347-388).
- Q2 scope (T4-B vs T4-wide) put to the operator in a follow-up round.

## Taken
Operator 2026-10-06: "1a | 2 - I'm leaning more towards B, but this needs to be automated. I'm not gonna go through every single checker myself. In fact, what I want to do is I want the orchestrator to tell me where the mistake was and then I just answer whether it's good enough so we can go or whether we should fix it. The orchestrator should just suggest to me whether the fix is worth anything or if the whole thing is harmless. | 3a |"
Follow-up 2026-10-06: "1b" (checker complaints are acceptable per occurrence, T4-wide).

Reason (operator): no manual checker review; the orchestrator triages, the operator decides, and a wrong checker never traps the project.

Binding decisions:
- Q1-1a: accepted residue is its own terminal outcome, scoped to named obligations, the artifact revision and the accepting operator. It never impersonates `Coverage: complete` and never skips unrelated gates.
- Q3-3a: recording the acceptance and attempting the allowed transition happen in one checked operation under the state boundary.
- Q2 triage (T1, T2): when a step ends with problems, the orchestrator reports every problem in plain words: what failed, where (artifact path, checker id or residue line), what it affects downstream, and a recommendation of "fix" or "harmless" with the evidence and uncertainty behind it. Unproven harmlessness means recommending a fix. Only the operator's per-problem answer ("good enough" or "fix") creates acceptance; the recommendation is recorded beside it. Batched replies map to listed problems and ambiguous ones stay open. Fix routes to the normal repair or rerun path.
- Q2 scope (T4-wide): both worker-reported leftovers and failed checker complaints are acceptable per occurrence. No per-checker acceptability flag. An accepted checker complaint is recorded as operator-accepted, never as passed. Requires per-finding gate identity (the singleton gate record replaced on write, hook-state-tracking.ts:900-911, becomes per-finding) and an operator-accepted gate/repair branch consulted by Skill admission and close (verification-gate-failure.ts:26-46, advance-phase.ts:347-388).
- Hard breaks (T3, B F1): classified in code from structured facts recorded at their originating boundary (contract or input validity, context delivery, execution, effort), never inferred from checker names or stderr wording, and never offered as acceptable.
- Completeness (B F2): triage keeps every observed problem before compression; the gate runner no longer stops at the first failure or truncates evidence before triage (skill-completion.ts:510-517, 728-741). Checks that did not run are reported as unknown, never as passed.
- Freshness (B F3): each problem has a saved identity and evidence revision. Acceptance rechecks walk, entry, attempt, requirements and artifacts under the state boundary, and a changed artifact or re-entry voids it.
- Unchanged from the round (T5): skipped required checks run against the accepted revision before close; one scope-aware disposition check is read by close, Skill admission and effort reconciliation; acceptance is never recorded as retirement.

Foreclosed: residue stays invalid (1b); leftovers-only acceptance (T4-B); per-checker acceptability flags; orchestrator-created acceptance without an operator answer.
