# Design: block-ledger-codes

## Binding decisions, verbatim

### Signposts (issues/chart/framework-lean/forks/signposts.md, copy in issues/chart/lean-scoreboard/forks/signposts.md)

## Taken

Operator, 2026-12-03, verbatim:

1a | 2a | 3a | 4a - The deterministic code only goes where the deterministic code is actually useful and augments the probabilistic nature of agents. It shouldn't stop or frustrate the process. It should stop behavior that can objectively be recognized like classification, yes or no booleans, exists doesn't exist etc. Do you understand? | 5a | 6a | 7a | 8a | n2 - there is no speed goal, but the parallelization that works today I like, we can improve it if possible. | n4 yes, you can. Most of them are outdated on the PC, but they're updated on Github |

Reading of the 4a addition (A's, operator may correct): deterministic code stays or is added only where it decides something objectively checkable (a classification with a fixed answer set, a yes/no fact, a thing exists or not) and so supports the agent; deterministic code that judges quality, wording or style, or that stops a run on something a model must judge, goes. This applies to every chart, not only tests.

What the session prioritizes and gives up: it measures first and cuts the biggest sources of wrong stops and repair rounds before tokens; it may merge or delete whole workspaces, blueprints and other parts; it rebuilds walk control; it removes form checks by class; it writes a local deliverable record for the portal. It gives up keeping every existing part, per-check operator decisions for form checks, and new permanent tests per cut.

Correction, operator 2026-12-03 (eleventh message, verbatim in INTAKE.md): "I'd rather have fewer key e2e headless tests that are fast and cheap to prove something, than thousands of pointless tests. Deterministic code and tests where it's actually needed, like we discussed. BUt kept to minimum and for important things like linting, etc." Binding for 4a: the main proof is a small set of fast, cheap headless end-to-end tests; deterministic tests stay only where needed and objective (lint, types, schemas and similar), kept to a minimum. Replaces "one proof per behaviour at the cheapest layer".

### Readers fork, question 3 (issues/chart/lean-scoreboard/forks/readers.md)

## Taken

Operator, 2026-12-03, verbatim, in order: "1 - elid, I don't understand | 2a, you don't have to refix what's already been actually fixed | 3a |"; after re-asking: "1 - what button? what do you mean by button?"; after the explanation (a terminal command such as `akrogon scoreboard`, living in akrogon, versus a separate script here): "1a".

- 1a: seed akrogon for one command that prints repair rounds, first-run and final verify red, and merge red for a window; until it lands, the fix-loop baseline record holds the exact commands. Reason: akrogon writes and owns these records (8a one implementation per job). Foreclosed: 1b a repo script now.
- 2a: last 30 days for repair rounds and merge red; from 2026-11-23 for verify red; all and non-satellite; a change counts only beyond the two-sample range; only problems still present on today's code are planned as work (A's reading of the operator's addition, above). Foreclosed: 2b.
- 3a: fix the ledger gaps in this chart, log lines only. Foreclosed: 3b.

Binding avoidance mechanisms: first-run and final verify red always shown together; every number shows its n and range.

Exclusions: readers 1a (akrogon seed) and 2a (windows) belong to the chart's step on main (issues/chart/lean-scoreboard/baseline/fix-loop.py) and the akrogon seeds, not this leaf. The bench and false-stop forks bind stop-census and step-bench; this leaf only makes their input complete.

/home/ivan/.akrogon/releases/dbd2bc02cb7c63076db2b6d55967f0fe078765b5/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: each done-criterion is proven by the cheapest test at the real boundary (hook entry, script CLI, run-check launch); a model's choice (the mixed-code labels, which jobs a later chart touches) is recorded with its reason and read by the reviewing seat, never tested by expected value; scripts decide only what has one right answer (a code, a count, a timestamp order, a bound named by the operator).

## Leaf architecture

Owned surfaces: `.claude/hooks/index.ts` (where every Write/Edit validator result is ledgered under `failedHook?.hook`), the Write/Edit validators whose refusal messages lack the prefix (`validation/validate-spec-path.ts` messages and returned code, `validate-state-transition.ts`, `validate-batch.ts`, `validate-partner-identity.ts`) (B L4), `.claude/hooks/pretool/pretool-personal-browser.ts`, `.claude/hooks/userprompt/typed-entry.ts`, and their tests. Ledger writes go through `appendLedgerLine` / `exitBlock` in `.claude/hooks/infrastructure/block-ledger.ts` and `hook-logger.ts`; no second writer.

Consumers of the changed state: the ledger row shape (`HookBlockRecord`: rule, code, skill, session, attempt, file, diagnostic) stays the same; only the `code` value changes for the rows above. `run-satellite-live-replay.ts` reads the ledger (`contracts-verify.ts` only writes it, C 3): Open for the plan: whether it keys on `code == "orchestrator-work"` or `"spec-path"`.

Open for the plan: `validateOrchestratorWork` returns `type` values (`artifact`, `qa`, `browser-automation`, `log`), not the bracket code; how `index.ts` obtains the bracket code for the ledger row (a result field, or the bracket code of the message), never the `type` value, which the class table does not hold (B L3).

The spec-path codes are the literal list in criterion 2; stop-census and step-bench class them by that list, so the names are not the plan's to change (B L6, C 2).

`pretool-personal-browser.ts` and `typed-entry.ts` exit 0 with a JSON answer and print the bracket code on stderr; they call `appendLedgerLine` directly, never `exitBlock` (which exits 2). Open for the plan: whether their JSON `reason` / `permissionDecisionReason` gains the prefix or stays unchanged with the prefix on stderr and in the ledger only (C 4).

Open for the plan: about 52 test references match the `BLOCKED:` text of spec-path messages; criterion 2 keeps that text after the new prefix so substring matches hold; tests that pin the whole message change with it. Open for the plan: `typed-entry.ts` is a UserPromptExpansion hook; how it reaches the git common dir and the session id for the ledger row.

Exclusions: what any check allows or blocks (lean-check-classes, lean-walk-control); the census reader (stop-census); `session-lease` already writes the ledger through `pretool-skill.ts` (map-merged E2).
