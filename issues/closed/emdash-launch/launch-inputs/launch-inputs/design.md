# Design: launch-inputs

## Binding decisions, verbatim

### Launch order
Verbatim from [launch-order](../../../../chart/emdash-launch/forks/launch-order.md) `## Taken`:

A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../../../../chart/emdash-launch/slots/forks-merged.md), [forks-rebuttal-B](../../../../chart/emdash-launch/slots/forks-rebuttal-B.md) R3, R4.

- Inputs (#234): the local EmDash build gets `SITE=emdash.site_url` in its child env, overriding any parent SITE, and keeps its diagnostics. Deterministic checks that refuse after Access opens today (conversion receipt, package path and package existence, prep's entry, build-script, upload-scope, hostname and schema checks) run before the first external mutation. Prep moves whole before `openGate`, so its local config and evidence writes move with it. External mutations keep their order, and `commitExactFiles` stays after the gate proof. Reuse the existing checks, do not write a second set. (A,B; B leaf-review F1, F4)
- Wiring (#236): a missing repo connection or production trigger on a first launch is provisioned with the static flow's calls (connectRepository, production createBuildTrigger, persistBuildResource), reusing recorded ids, with no preview trigger. No enabled trigger exists before Access is proven: it is created disabled and enabled after the gate proof, or created after it. (A,B R4)
- Sensors (#237): before claim, setup readiness with Access headers and no redirect follow, a redirect is a failure. Configured content liveness runs after the verified import and before gate close, with no login redirect accepted. `liveness_routes` keeps its meaning. (A,B R3)
- Split: inputs is local and transfers. Wiring and sensors share one live proof, a fresh EmDash bring-up on a disposable Worker under a recorded grant (P3 plus the gated HTTP captures), pending. (A; B R3 agreed to the split)
- `require is not defined` stays unreproduced. The inputs leaf proves the full kit build with its pinned dependencies and SITE set. (B P1)

Rejected: create connection and trigger before the gate (an enabled trigger can serve unclaimed setup before protection, B R4). Rewriting `liveness_routes` to the setup URL (B).

### Other emdash-launch decisions
Excluded: owned by the sibling leaves admin-csp, fresh-bringup, launch-recovery, d1-location.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stages: the local build spawn and the kit site build with its pinned dependencies (criterion 2). Install runs through the configured `setup`, never a global install.
- Outside stages: none. Access and Cloudflare stay the existing launch-sequence stubs (`dev-build-emdash/test/launch-sequence.test.ts:351`). No live call.
- The ordering change edits the expected call order in `launch-sequence.test.ts`, with a `Test-Change:` trailer citing this brief.
- Deliberate breaks: drop the env override (criterion 1 red), move prep back after `openGate` (criterion 3 red).

## Leaf architecture
Owned surfaces: `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `buildEmdashProject` signature and its `runEmdashBringUp` call site (`:2805`), `.claude/skills/dev-build-emdash/scripts/launch-core.ts` `runLaunch` order (prep, the conversion-receipt block and the package-existence check before `openGate`), the package-existence check's export from `dev-build-emdash/scripts/import.ts` if it is not already callable, `dev-build-emdash/test/launch-sequence.test.ts`, the deploy-core EmDash build test, the launch subroutine docs that state the order.

Literal interfaces: `runPrep` handoff fields (`.claude/skills/dev-build-emdash/scripts/launch-core.ts:576-605`), `openGate`, `launch.json` keys `preflight, gate, prep, bringup, claim, import, gateClose, version`.

States and their consumers: none new. `recoverGateClose` reads the same keys.

Exclusions: liveness and setup checks, repo wiring and recovery (sibling leaves), the D1 location field.

Dependencies: none.

Open for the plan: whether the conversion-receipt parse moves as one block or becomes a function called before the gate.
