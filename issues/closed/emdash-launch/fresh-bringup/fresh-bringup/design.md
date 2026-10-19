# Design: fresh-bringup

## Binding decisions, verbatim

### Launch order
Verbatim from [launch-order](../../../../chart/emdash-launch/forks/launch-order.md) `## Taken`:

A's pick in autopilot (not an operator answer), 2026-10-18. Sources: [forks-merged](../slots/forks-merged.md), [forks-rebuttal-B](../slots/forks-rebuttal-B.md) R3, R4.

- Inputs (#234): the local EmDash build gets `SITE=emdash.site_url` in its child env, overriding any parent SITE, and keeps its diagnostics. Deterministic checks that refuse after Access opens today (conversion receipt, package path and package existence, prep's entry, build-script, upload-scope, hostname and schema checks) run before the first external mutation. Prep moves whole before `openGate`, so its local config and evidence writes move with it. External mutations keep their order, and `commitExactFiles` stays after the gate proof. Reuse the existing checks, do not write a second set. (A,B; B leaf-review F1, F4)
- Wiring (#236): a missing repo connection or production trigger on a first launch is provisioned with the static flow's calls (connectRepository, production createBuildTrigger, persistBuildResource), reusing recorded ids, with no preview trigger. No enabled trigger exists before Access is proven: it is created disabled and enabled after the gate proof, or created after it. (A,B R4)
- Sensors (#237): before claim, setup readiness with Access headers and no redirect follow, a redirect is a failure. Configured content liveness runs after the verified import and before gate close, with no login redirect accepted. `liveness_routes` keeps its meaning. (A,B R3)
- Split: inputs is local and transfers. Wiring and sensors share one live proof, a fresh EmDash bring-up on a disposable Worker under a recorded grant (P3 plus the gated HTTP captures), pending. (A; B R3 agreed to the split)
- `require is not defined` stays unreproduced. The inputs leaf proves the full kit build with its pinned dependencies and SITE set. (B P1)

Rejected: create connection and trigger before the gate (an enabled trigger can serve unclaimed setup before protection, B R4). Rewriting `liveness_routes` to the setup URL (B).

### Other emdash-launch decisions
Excluded: owned by the sibling leaves launch-inputs, admin-csp, d1-location, launch-recovery.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stages: launch-core sequencing, the Builds wiring code and the sensors, with stubbed Cloudflare and fetch for criteria 1-4. One real first launch on tamdoma-primary under widened G4 for criteria 5-6.
- The live run creates a private throwaway GitHub repo, which G4 did not name: granted as G4c/G1c by the operator 2026-10-18 (Q5 yes).
- Deliberate breaks: create the trigger before the gate proof (criterion 2 red), follow redirects in setup readiness (criterion 3 red), run liveness before import (criterion 4 red).
- Session estimate: one live launch (build, claim, import) plus cleanup, about 10 to 20 minutes. Worst case is bounded by the existing build poll and liveness timeouts in deploy-core. Estimate, not a timeout.

## Leaf architecture
Owned surfaces: `.claude/skills/dev-build-emdash/scripts/launch-core.ts` (order around bring-up, claim, import and close), `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` EmDash bring-up (repo-connection halt around `:2518`, trigger use around `:2526-2532`, liveness around `:2546`), the matching tests, a live proof script under `.claude/skills/dev-build-emdash/test/live/`.

Literal interfaces: PUT `/builds/repos/connections`, POST `/builds/triggers`, `builds.repo_connection_uuid`, `builds.production_trigger_uuid`, `worker.liveness_routes`, `CF-Access-Client-Id` and `CF-Access-Client-Secret`, registry `github_provider_account_id` and `github_owner`.

States and their consumers: the recorded connection and trigger ids in deploy config, consumed by launch-recovery and later deploys.

Exclusions: preview triggers, recovery after a failed bring-up (launch-recovery), D1 location code (d1-location; this leaf's live fixture uses its `worker.emdash.location` intake), SITE and pre-gate checks (launch-inputs).

Dependencies: d1-location. The live fixture needs bring-up allocation to create D1 with the requested location (`deploy-core.ts:2786` and `launch-core.ts:538-565` carry no location at the reviewed baseline). launch-recovery and cache-proof are blocked by this leaf. (A; B F4)

Open for the plan: none.
