# Design: admin-csp

## Binding decisions, verbatim

### Admin CSP
Verbatim from [admin-csp](../../../../chart/emdash-launch/forks/admin-csp.md) `## Taken`:

A's pick in autopilot (not an operator answer), 2026-10-18. Option O10 (A; B withdrew O7 for it in [forks-rebuttal-B](../../../../chart/emdash-launch/slots/forks-rebuttal-B.md) R1).

- On the exact `/_emdash` and `/_emdash/...` paths the wrapper keeps a CSP the upstream response already carries, and sets the site CSP only when the response has none. Outside that namespace nothing changes. Preview noindex is unchanged. (A,B)
- No copy of core's CSP builder and no merging of directives in the kit. (A,B)
- Proof: the existing Miniflare wrapper test with upstream-present, upstream-absent, media sandbox and namespace-boundary cases, where the upstream admin policy is the pinned core's real `buildEmDashCsp` output. A real admin browser session is not claimed by the leaf. (A,B)
- Amendment 2026-10-18, A's pick in autopilot: no production-mode core runtime proof. No local runner serves the built kit site with core's production middleware today (`astro dev` only, `kit/emdash/local-dev.ts:82`), and building one for a one-condition wrapper change is out of proportion. Which core responses carry a CSP is read from core's source (`auth.ts:304-338`), not proven at runtime, and the leaf says so as a limit. Dissent: B wanted a production-mode proof, or the runner as a prerequisite leaf ([leaf-review-B](../../../../chart/emdash-launch/slots/leaf-review-B.md) F5).

Rejected: skip the site CSP on the whole namespace (leaves setup HTML and early errors with no CSP, B). Merge directives (no correct merge, second owner of core's policy, B). Keep replacing (drops core's admin allowances and media sandbox, A,B).

### Other emdash-launch decisions
Excluded: owned by the sibling leaves launch-inputs, fresh-bringup, launch-recovery, d1-location.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real stage: the kit wrapper in Miniflare and the pinned core's real `buildEmDashCsp` (criterion 4). The upstream adapter stays the test's stub (`worker-response.test.ts:58-76`). No production-mode core runtime, no deployed site and no browser session. Limits stated in the report: which core responses carry a CSP is read from core's source (`node_modules/emdash/src/astro/middleware/auth.ts:304-338`), not run, and the admin UI effect is not claimed. (A; B F5 dissent recorded in the fork)
- The wrapper test (`dev-build-astro/test/emdash-kit/worker-response.test.ts:204-220`) asserts the replacement today. Its expectation changes with a `Test-Change:` trailer citing #274 and this brief, and it gains the upstream-present, upstream-absent, media and namespace-boundary cases.
- Deliberate break: restore the unconditional CSP set (criteria 1 and 4 red).

## Leaf architecture
Owned surfaces: `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts` `wrapResponse`, its generated copy `dev-build-astro/test/emdash-kit/site/src/worker.ts:55-68` through the existing kit publication path, `worker-response.test.ts`.

Literal interfaces: `cspPolicyJson.header`, the `emdashOwned` test at `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-worker.ts:61`, core's `buildEmDashCsp` (read only).

States and their consumers: none.

Exclusions: core's middleware, the site CSP compiler (`_shared/libraries/csp`), merging directives, other security headers.

Dependencies: none.

Open for the plan: none.
