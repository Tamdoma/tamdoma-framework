# Intake: business-write-grant

## Scope
Agents cannot write /.spec/shared/business/ by default, and an explicit operator instruction during info-gathering opens a sanctioned write lane without hand-editing the root sentinel. One standalone issue, completion owner for #109.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#109
- Operator: 2026-10-01 chart-issues answer "1a | 2a | 3a - but this needs to be solved. does it need its own chart? if yes, let's chart it |"

## Source: Tamdoma/tamdoma-framework#109
# Operator-authorized business-data writes during info-gathering have no sanctioned lane

Source: Tamdoma/tamdoma-framework#109
URL: https://github.com/Tamdoma/tamdoma-framework/issues/109

Unverified intake.

## Observation
During the `info-gathering` phase (actor `user`), the `user-phase-write` rule in `.claude/hooks/validation/validate-orchestrator-work.ts` blocks every agent write under `/.spec/shared/business/`:

```
[tamdoma][BLOCK][user-phase-write] Phase "info-gathering" requires user action. Cannot write to user-owned business data during this phase.
```

In consumer Stopsol, the operator had already supplied all business material in `/.spec/shared/business/from-client/` (a 134-line `client-info.md` with USP, address, full site structure and URLs, plus 45 photos and a video). The blank template files that business-data discovery reads (`info.md`, `usp.md`, `services/categories.md`, `goals/*.md`, `team/overview.md`, `media/photos/`) stayed empty, and the operator explicitly told the agent to move the data into them. The hook gives no path for an operator-authorized transfer.

Workaround used: set the root sentinel `.spec/orchestrator/state.md` from `workspace: website` to `workspace: null`, wrote the files, then restored `workspace: website`. The workspace phase stayed `info-gathering`, index 1.

## Location
Consumer project Stopsol, workspace `website`, blueprint `local-business-website`, phase `info-gathering`. Rule: `user-phase-write` in `.claude/hooks/validation/validate-orchestrator-work.ts`.

## Reproduction
1. Put a workspace at `info-gathering` with raw client material under `/.spec/shared/business/from-client/`.
2. Ask the agent to move that material into the structured business files.
3. Every write under `/.spec/shared/business/` is blocked.

## Expected behavior
Operator's requirement: agents must NOT be able to edit `/.spec/shared/business/` by default in any phase or sub-phase. Only when the operator explicitly tells the agent to update business data during the `info-gathering` phase should the framework provide a sanctioned lane: temporarily park the workspace (or an equivalent explicit operator grant), let the agent write, then restore the workspace exactly to its prior state. The operator wants this available by default in the framework instead of hand-editing the sentinel.

Related: #106 (the same park-and-restore need for framework updates).

## Urgency
Every consumer who hands raw client material to the agent during info-gathering hits this. Workaround: hand-park the root sentinel as described above.

## Source: operator 2026-10-01
1a | 2a | 3a - but this needs to be solved. does it need its own chart? if yes, let's chart it |

## Agent findings
