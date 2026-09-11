# What is in the epic, and which of the seven leftover reports join the intake?

## Question
The seed mixes lane-swap work (A1-A16, F5-F11, F15-F20), dispatch-contract work (F14, F16-F18) and per-phase skill defects from one client run (F13, F21-F40). Which kinds belong to this epic? And do the seven Agent-lane execution-cost reports join the intake?

### Carries
- Operator 2026-09-12: "chart all those related issues for me that turn Agent into skill with subcommands? It can also be an epic if needed."
- Operator 2026-09-12: "My intent is to get the costs down because of all the problems in those issues, and get the precision of tasked assignments up."
- unscoped-library-load.md is owned by hooks-reports-import. bash-pretool-command-substitution-crash.md (seed A12/F8) is owned by hooks-reports-import.

## Findings
- (both) F13, F21, F23, F29, F40 are framework defects unrelated to the lane swap.
- (A) F22-F40 are mostly skill-content findings from dr-maintenance, with A47-A107 attached. Charting them here triples the epic.
- (A) Six of the seven leftover reports describe Agent-lane batch-writer behaviour the swap deletes by design: import as record, closed by the epic.
- (B, R1) dispatch-lane-mismatch belongs here: a composed command mandates the agent-plus-handoff lane for a unit that cannot validate on it, and the fix surface is A2/A4/DB4. A had proposed keeping it separate.

## Resolution
Operator 2026-09-12: "1a - but the bug must become their own chart later, so remember that. In fact, you can create the territory immediately, and we chart it later | 2a". Epic holds lane and dispatch work only (F5-F20, A1-A46). Per-phase defects from the dr-maintenance run (F13, F21-F40, A47-A107) get their own chart territory now at issues/chart/dr-maintenance-run-defects/, charted later. All seven leftover reports join this intake and close with the epic. Foreclosed: pulling the client-run defects into this epic; keeping dispatch-lane-mismatch separate.
Operator, same message: "Make sure we're doing the fixes across all website blueprints." Every blueprint-level change in this epic applies to all website blueprints (local-business-website, national-brand-website, ecommerce-website), not only the one the reference run used.
