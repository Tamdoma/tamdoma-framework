# Brief: script-outcome-sidecar

## What

`writeLogFacts` writes a script's outcome facts (result, coverage, units) to a sidecar file beside the log, stamped with the run's handoff id, and the log keeps only the free body. `readLogFacts` reads the sidecar when it exists and refuses one whose handoff id differs from the dispatch's. The completion hook, `batch-lane.ts repair` and every other direct `parseLogFacts` reader of a script-written log read through `readLogFacts`; the repair lane skips its `matchHaltSignal` body scan when a sidecar exists; `validate-log-route.ts` does not parse facts from the body of a log that has a valid sidecar; `pretool-skill.ts` reads the already-DONE status through `readLogFacts`. `verify-network.ts` moves onto `writeLogFacts` and its hand-written frontmatter is deleted. verify.md says the script owns the outcome and the agent's notes go in the log body. Agent-written logs keep today's frontmatter path unchanged.

## Why

Tamdoma/tamdoma-framework#877: the content-verify agent rewrote verify-network's script-written log frontmatter from DONE/complete to PARTIAL with a residue, so `batch-lane.ts repair` refused with `GATE_LOG_HALTED` and the completion hook blocked phase close. A fact a script computes must live where only the script writes it, and readers must read only that.

## Done-criteria

1. For a fixture verify-network run: the script writes the sidecar with the handoff id and a log without facts frontmatter; after an agent-style edit that adds residue text or a `HALT:` line to the log body, `batch-lane.ts repair` dispatches the repairs and the completion hook completes the dispatch without `LOG_RESIDUE` or `LOG_FACTS_UNRESOLVED`. Proof: own test (red before, green after).
2. A sidecar with result FAILED makes `batch-lane.ts repair` refuse with `GATE_LOG_HALTED`, a sidecar whose handoff id differs from the dispatch's is refused by `readLogFacts` naming both ids, and on a retry of the same handoff a sidecar older than the dispatch's open time is stale to the completion hook even when the agent touched the log. Proof: own test.
3. An agent Write or Edit of free text to the body of a log that has a valid sidecar is allowed by `validate-log-route.ts`; a second dispatch over a log whose sidecar says DONE is refused by `pretool-skill.ts` as today. Proof: own tests at the hook boundary.
4. Agent-authored gate logs (no sidecar) keep today's halt behavior: a FAILED or residue frontmatter still refuses repair with `GATE_LOG_HALTED`. Proof: the existing gate-repairs adapter and log-facts tests pass.
5. `verify-network.ts` holds no hand-written log frontmatter and writes its outcome only through `writeLogFacts`, with the halt code in `facts.halt` on a halt verdict; every other `writeLogFacts` caller passes its handoff id and its facts read back through `readLogFacts`. Proof: the existing verify-network, log-facts, domain-purchase, deploy and rendered-review tests pass, switched to read facts through `readLogFacts`.
6. verify.md states that the script owns the outcome and that the agent's notes go in the log body. Proof: the reviewing seat reads the text.
