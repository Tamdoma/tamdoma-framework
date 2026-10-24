# Opening map: review-gate-log (slot A)

## Mechanism (inspected 2026-10-21, better-than-training)

- verify-rendered-review.ts (end of verifyRenderedReview, after runPerNetwork) writes `outputs.log_path` as one JSON line `{status, gate, gate_handoff_id, repairs}`, no frontmatter.
- log-facts.ts parseLogFacts: no frontmatter → convertJsonLog, which returns `skill: ''` (doc comment above convertJsonLog says a JSON log carries no skill name, so any non-null context check rejects it). checkContext then throws `skill is "" but the dispatched skill is ...`. So the rejection is the documented design: JSON logs are only accepted where no dispatch context exists.
- skill-completion.ts calls readLogFacts with contextFromHandoff → LOG_FACTS_UNRESOLVED → failure_evidence on the record.
- write-satellite-content/scripts/verify-network.ts already writes facts frontmatter (`skill`, `result`, `coverage: complete`) for its gate log. That is the in-repo precedent.
- batch-lane.ts repair reads the gate log with `parseLogFacts(gateLog, null)` after HALT/failed regexes; a facts frontmatter with DONE+complete passes there too, so the repair lane keeps working.
- advance-phase.ts recordSuperseded: a failed record is superseded by a later clean run (same skill, blueprint, phase, opened after the failed one closed). Once one run completes clean, earlier failed records stop blocking. The reporter's r4 workaround (frontmatter added by the worker) closed the phase, which confirms this. No change needed there.
- audit-core.ts per-site and network-comparison also write JSON logs, but those routes are called in-process by render-sites.ts and dev-cf-pages-deploy scripts, not dispatched through the Skill completion hook, so they do not hit checkContext. Out of this chart.

## Forks

F1 Where does the fix live?
- 1a (pick) verify-rendered-review.ts writes the facts frontmatter (`skill: test-audit-satellite-network`, `result: DONE`, `coverage: complete`) like verify-network.ts. Removes the cause at the producer, one file, follows existing precedent. Cost: skill name constant in the script.
- 1b convertJsonLog fills `skill` from context. Rejected: any JSON-shaped log would then pass as any dispatched skill, reverses a documented guard, and widens a shared parser for every skill.
- 1c Subroutine tells the worker to rewrite the log (the r4 workaround). Rejected: depends on model behavior every run, and the script overwrites the worker's log anyway if order changes.

F2 Does recordSuperseded need a change? No (see mechanism). Not a question.

F3 Subroutine text: step 6 and the `gate_handoff_path` input description say the script "stamps" the log. Update to say it writes the facts log, so workers write no second log. Part of the same leaf, not a fork.

## Pitfalls

- Body text containing `HALT:` or `status: failed` would trip batch-lane's regexes; body must carry neither on success. Removed by a done-criterion over batch-lane repair reading the new log.
- Skill name drift if the skill is renamed: the test reads the log through parseLogFacts with the real dispatch context, so a mismatch fails.
- HALT path writes no log (by design, step 6). Unchanged; out of scope.

## Proof

Bug fix: a test runs verifyRenderedReview on a fixture network and parses the written log with parseLogFacts using the dispatch context for test-audit-satellite-network; red before (LOG_FACTS_UNRESOLVED skill), green after. No live run, no outside call, no grants.

## Shape

One issue, one leaf. Debate no (very small).
