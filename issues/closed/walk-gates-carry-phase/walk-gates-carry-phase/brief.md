# Brief: walk-gates-carry-phase

## What

A mini-blueprint walk review phase whose skill and route match a blueprint repairs phase runs as that phase, so its findings become routed repair units like in a blueprint run.

- One lookup function takes a handoff's skill and route and the workspace state's effective blueprint. It returns one of three answers: an earlier match (the unique phase with that skill and route that declares `repairs_with`, before the current slot), a current-or-later match, or none. With no current slot (`current_phase_index` null, or the finished state `phase: completed`), every phase counts as earlier. `handoff-resolver.ts` `draft` and `gate-repairs.ts` `runDir` both import it.
- `draft`, for a draft with `--mode direct` and no `--phase`: an earlier match writes that phase's `mode: blueprint`, `blueprint`, `phase` and `scope` only, and injects no blueprint phase inputs. A current-or-later match is refused, naming the phase. No match leaves the draft direct. `--mode blueprint` drafts behave as today.
- `validate-phase-sequence.ts` `validateResolvedTarget` accepts the finished state as past every slot instead of blocking it as out of range.
- `runDir` on a direct handoff: an earlier match exits 1 naming the phase the handoff should carry. A current-or-later match exits 1 with the same refusal `draft` prints. No match, or no blueprint state, prints `NOT_REPAIRS_GATE`.
- `.claude/workflow/orchestrator/mini-blueprint-plan.md`: every walk phase handoff is drafted through `draft --mode direct`, except the "Design Request Walk", which keeps its own "Walk rules". A walk review closes under `workflow/orchestrator/parallel.md` "Repair Lane", on a fresh run that writes `repairs: []`, never through `advance-phase.ts`. For review phases, that pointer replaces "auto-advances after deterministic verification passes".

## Why

Every Buffalo walk handoff was `mode: direct`, so `gate-repairs.ts run-dir` refused all 13 walk review runs (`handoff mode "direct" is not "blueprint"`). The orchestrator turned 347 findings into hand-written objectives, and finding classes were lost between rounds (Tamdoma/tamdoma-framework#816). The skill and route already identify the blueprint phase uniquely. The batch handoffs of the same walk already ran in blueprint mode for an earlier phase without changing state. A walk on a finished site would also be blocked today, because `validateResolvedTarget` reads the finished state as out of range.

## Done-criteria

1. Seed decision #816 "Fix this in the framework, not only on this site": with a fixture workspace in blueprint mode on `local-business-website` at `site-client-review` and `blueprint_bindings: {}`, drafting a test-verify `render` walk handoff through `draft --mode direct` gives `mode: blueprint`, `phase: development-render-verify` and its scope, with the handoff's inputs exactly as drafted (no `page_mockups_path` or other injected key). `gate-repairs.ts run-dir` on it prints the run directory. `write-findings` then `emit` on a failing findings fixture print `WRITTEN` with the repair units. `batch-lane.ts repair` on that envelope writes `dev-assemble-batch` repair handoffs, and each passes `validate-handoff-schema.ts` and the phase-sequence check.
2. Two distinct drafted handoffs of the same gate run in sequence, each through admission, bind and completion, then `run-dir`, `write-findings` and `emit`. Both succeed.
3. The completion of a drafted earlier-phase handoff leaves the workspace `state.md` unchanged.
4. The same draft on a fixture state in the finished state (`phase: completed`) gives the same identity. The phase-sequence check admits it and its repair handoffs.
5. `draft --mode direct` refuses a walk handoff whose match is the current slot or a later phase, naming the phase. A walk phase with no repairs match (dev-build-astro `apply-change`) stays direct with no `blueprint` key. The existing `--mode blueprint` resolver tests, including the active-phase derivation cases, pass unchanged.
6. `run-dir` on a committed copy of Buffalo handoff `83a62e88` (direct, render), with the fixture state, exits 1 naming `development-render-verify`. On a state whose current slot is `development-render-verify` or earlier, it exits 1 with the slot refusal. With no blueprint state, it prints `NOT_REPAIRS_GATE` and exits 0.
7. `mini-blueprint-plan.md` states the drafting rule, its Design Request Walk exception and the close rule.
