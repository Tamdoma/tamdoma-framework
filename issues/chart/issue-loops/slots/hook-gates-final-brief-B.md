# Final-shape check, slot B: hook-gates

You are slot B. Read /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/forks/hook-gates.md sections "Taken" and "Question". A picked 1a 2a 3a under Full autopilot. The final shape is the "Binding decisions carried into the leaves" list. Marked corrections against the merged map:
- [corrected] 1a now includes B's void re-answer and orphan retirement (C, R3 accepted the first). The orphan cause is confirmed at hook-state-tracking.ts:2457 (`pending?.set_at ?? null` makes runCoversFinding false when run.entered_at is set).
- [corrected] The sibling bindings (attempt, evaluator, build, artifacts) stay, with the reason in 1a's pitfalls.
- [corrected] 3a deletes all source-text pins with no conversion (C, R4).

Run one focused check: is any binding decision wrong against the code, or does it leave a step the leaf implementer must guess? Answer "holds" or name the defect with file:line evidence. Under 25 lines.

Reading rule: read process text by named section for the step you answer, batch independent reads with bounded output, read held content at most once; name sections, never line ranges.

Report step: write /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/slots/hook-gates-final-B.md, then run:
hc send t1xr "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/issue-loops/slots/hook-gates-final-B.md"
