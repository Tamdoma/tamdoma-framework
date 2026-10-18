# Chart: satellite-frozen-read

## Destination
Frozen 0.3.0 satellite networks can still render status and run the shutdown lane from their recorded configs, and workspaces naming the renamed blueprint still dispatch.

Route: lifecycle, issue frozen-status-read.
- frozen-status-read (#194): status checks only the six config fields it reads, shows teardown state, the frozen-lane wrappers draft direct handoffs and report a failed refresh, and a labelled synthetic frozen case joins the status and shutdown proofs. Real-network acceptance waits (see Waiting).

## Forks taken
- [Frozen loader](forks/frozen-loader.md): status validates only what it reads by `$ref` into the writer schema, no rewrite, no loader (A's pick in autopilot, 2026-10-18).
- [Blueprint alias](forks/blueprint-alias.md): no alias or migration, frozen-lane wrappers use direct mode (A's pick in autopilot, 2026-10-18).

## Open forks
None.

## Fog
None.

## Waiting
- Real frozen-network acceptance for #194 (cross-chart R3), owner operator, pending: after frozen-status-read merges, run `/satellite-status` on a frozen network in its consumer and record the source revision and provenance of its inputs, the status invocation and input paths, complete site cards with no fallback, and unchanged config bytes. #194 is not closed by the leaf alone. No shutdown run is needed.

## Off route
- Live shutdown also needs account-access from satellite-deploy-truth (whoami in shutdown preflight). The local proof here does not.

## Mode record
- mode 2026-10-17T17:04:09Z wA:pMT 773ba851-3d2f-4491-861b-1432f9e5c45a: on, handed list seeds #269 to #295, #297 and #298 plus the 17 open charts, consultant B (wA:pMS, codex), C not used

## Autopilot
- switch-on: [INTAKE.md](INTAKE.md) `## Source: operator 2026-10-17 autopilot`
- consultant: B (wA:pMS, codex), sessions 01a13578-96c9-7ec3-b4f7-6adfe5193e3c (systems map) and 01a14ad0-9af1-7b03-828a-abef37155db7 (rebuttal). C (wA:pTE) is not a consultant in this mode.
- route: lifecycle, debate set at the handoff review

## Handoff
- Peer exchange: [leaf-review-B](slots/leaf-review-B.md) F1 to F5 applied, [leaf-final-B](slots/leaf-final-B.md) F1 and F2 applied (Taken amendment, Waiting hold), [leaf-final-B-2](slots/leaf-final-B-2.md) agree.
- Transferred 2026-10-18 at origin/main a050863d7: frozen-status-read (#194). No live criteria, no grants. #194 stays open until the Waiting acceptance is recorded.
Handed off 2026-10-18
