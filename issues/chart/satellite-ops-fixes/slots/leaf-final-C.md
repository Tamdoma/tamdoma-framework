# Leaf Final Check, Slot C: satellite-ops-fixes

## All three changed `design.md` files (verbatim decision copies)
`proposal-binding-scope/design.md` (`## Binding decisions, verbatim`), `redesign-carries-reason/design.md` (`## Binding decisions, verbatim`), and `domain-ready-command/design.md` (`## Binding decisions, verbatim`) omit the `Correction 2026-11-19` paragraphs appended to `forks/binding-scope.md`, `forks/redesign-reason.md`, and `forks/domain-ready.md`. Consequence: `design.md` contradicts itself internally (`redesign-carries-reason/design.md` still quotes *"reaches the handoff and spec"* against `brief.md` Criterion 5; `domain-ready-command/design.md` still quotes *"Open for the plan: which"* against `## Leaf architecture`). Copy each fork's `Correction 2026-11-19` paragraph into its `design.md`.

## proposal-binding-scope
No other disagreement.

## redesign-carries-reason
No other disagreement.

## domain-ready-command
1. **Route `outputs.log_path` wording (`design.md`, `## Leaf architecture` bullet 1) risks a premature `DONE` on the dispatched handoff.** Saying *"the command takes its own handoff with its own `outputs.log_path`; purchase-domains.ts keeps its handoff and log unchanged"* leaves the dispatched route handoff's `outputs.log_path` with `purchase-domains.ts`, which writes `DONE` at `registered` (`purchase-domains.ts:571-581`) before zone/NS checks run, satisfying skill-completion hooks even if the new command exits `NETWORK_INCOMPLETE`. Consequence: the route can close unready. Clarify that `purchase-domains.ts` receives a separate log path in its handoff JSON (no code change: `purchase-domains.ts:547,553` writes to whatever `outputs.log_path` is passed) and the dispatched route's `outputs.log_path` is written only by the finishing command (or the skill's `## Final Step` after it succeeds).
2. **Settle `design.md` (`## Leaf architecture` bullet 3):** the ledger function behind `write-site-domain` is already known on `main` — `writeSiteDomain` in `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (invoked at `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger-cli.ts:18,65-70`).
