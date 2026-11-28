# Design: gate-token-proof

## Binding decisions, verbatim

### Gate token lifetime (#901) (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/forks/token-lifetime.md, `## Taken` and chosen option)

- 2a (recommended) A separate token duration `"8760h"` passed explicitly; the app session stays 24 h.

Pitfalls avoided: recovery failing after 24 h (both); a second client method and recovery step (2a).

A's pick under full autopilot, not operator words: 2a. Reason: operator instruction (fewer moving parts) and signpost 1a (remove the cause instead of guarding it). Gates already open on 24 h tokens are consumer state (signpost 4a). Standing dissent: C (2b).

### Authed probe verdict (#902) (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/forks/authed-probe.md, `## Taken` and chosen option)

- 3a (recommended) An authed probe passes only on a status below 400 that is not the Access redirect; the path plan's authed probe for the `/_emdash/api` allow path targets `/_emdash/api/health`.

Pitfalls avoided: a rejected token passing (3a, 3c); an honest probe failing on EmDash's own 401 (3a targets the public route); an older EmDash without the route (none: kit pinned 1.0.1).

A's pick under full autopilot, not operator words: 3a. Reason: one rule covers Access 302, strict 401/403 and origin errors with no new verdict (operator instruction, fewest lines). Standing dissent: none.

### Signposts (/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-launch-fleet/forks/signposts.md, `## Taken`, items that apply)

- 1a: one home per fact; remove the cause and delete what it makes redundant, add only what removal cannot prevent; fix once at the layer that owns the invariant; a deterministic test at the real boundary over fixtures and recorded output, live runs only where a fixture cannot hold the defect; new walks and builds only, no migration of live state.
- 4a: framework fixes reach new builds and walks; repairing a consumer's live state or records is consumer work, recorded only.
- 5a: done-criteria run over recorded responses or local wrangler/workerd; an outside contract a leaf relies on is observed once at charting by the smallest read-only call; no live change.

Operator instruction in force (door message 2026-11-28, whole handed list): "Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance."

/home/ivan/.akrogon/releases/54387e430cb8d2ad8d660e460509451348a9eec1/skills/chart-issues/assets/standing-design.md

Interpretation: each change has one right answer per input; proofs run over stubbed Cloudflare and site responses shaped like charting proofs P2, P3 and P5, with no live gate. Outdated expectations (24 h token, authed `/_emdash/api` probe URL, `--recover-gate-close` without `--registry`) are changed with the decision as their reason. No fallback: the registry comes from the flag, and recovery halts without it.

## Held disagreements

- not a decision, the decision stands. Against 2a's one-year token: C holds that a token left by a crashed or abandoned gate stays a valid Access credential for up to a year, and that `assertRecoveryProbesInert` still spends its retry budget on a revoked token without naming expiry. Fact: P2 shows two expired framework gate tokens left on the account from 2026-10-02; with 2a such a token would stay valid for a year. Consequence: a leftover token passes that gate's Access apps until it expires or is deleted. Raised by C (issues/chart/emdash-launch-fleet/slots/map-rebuttal-C.md S2 #901). State: unanswered (A's pick under autopilot).

## Leaf architecture

- Owned: `dev-cf-workers-deploy/scripts/libraries/access-gate.ts` (token duration, verdict and `satisfied`, `proveGate`), `dev-cf-workers-deploy/scripts/run-access-gate.ts` (record write removed), `dev-build-emdash/scripts/launch-core.ts` (prove call, recovery `--registry`, `discoverSiblingRegistry` and the placeholder `?? deployConfigPath` removed), `dev-build-emdash/scripts/run-upgrade.ts` (prove call); the probe target lives in `access-gate.ts` `probeExpectations` (B,C), `dev-build-emdash/subroutines/launch/gate-close-recovery.md`; tests named in the brief.
- Consumers: `run-access-gate.ts` path plans take the probe target from `probeExpectations` (B); `launch-core.ts` recovery probes (`assertRecoveryProbesInert`) keep working past 24 h; `run-upgrade.ts` writes `record.prove` into the upgrade record as today.
- Read-only: `dev-build-emdash/scripts/libraries/upgrade-plan.ts` `FREEZE_ALLOW_PATHS` (Access app destinations; changing it would ungate `/_emdash/api` during the freeze). The anonymous `/_emdash/api` probes in `probeExpectations` (manifest, content POST) keep their targets.
- `proveGate` stubs with the old parameter list: `spine.ts`, `test/upgrade.test.ts`, `test/launch-recovery.test.ts`, `test/route-cli.test.ts`, `access-gate.test.ts` callers (B,C). Open for the plan: whether `spine.ts`'s replay changes with the new parameter.
- Excluded: the two expired gate tokens and three Access apps for `emdash-upgrade-v1.tamdoma.ai` on the account (consumer state, signposts 4a); gates already open on 24 h tokens (consumer state).
