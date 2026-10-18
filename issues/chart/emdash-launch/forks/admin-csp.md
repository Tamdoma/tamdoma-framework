# Admin CSP

## Question
Q1: On `/_emdash` responses, which Content-Security-Policy does the kit Worker wrapper send?

### Carries
- #274. Closed leaf emdash-convert-fit/emdash-header-parity kept the replacement "as today" without deciding it.

## Findings
- The wrapper sets the site CSP on every response after the app runs (`dev-build-astro/kit/emdash/pattern-emdash-worker.ts:68`), while it already skips the other security headers on `/_emdash` (`:62`) (A,B).
- EmDash core 1.0.1 sets `buildEmDashCsp` in production only on the bearer-token branch and the normal auth branch (`node_modules/emdash/src/astro/middleware/auth.ts:304-338`). Setup HTML, public APIs, plugin paths and early errors return before it (`:100-303`). Media routes set a stricter sandbox CSP (B).

## Taken
A's pick in autopilot (not an operator answer), 2026-10-18. Option O10 (A; B withdrew O7 for it in [forks-rebuttal-B](../slots/forks-rebuttal-B.md) R1).

- On the exact `/_emdash` and `/_emdash/...` paths the wrapper keeps a CSP the upstream response already carries, and sets the site CSP only when the response has none. Outside that namespace nothing changes. Preview noindex is unchanged. (A,B)
- No copy of core's CSP builder and no merging of directives in the kit. (A,B)
- Proof: the existing Miniflare wrapper test with upstream-present, upstream-absent, media sandbox and namespace-boundary cases, where the upstream admin policy is the pinned core's real `buildEmDashCsp` output. A real admin browser session is not claimed by the leaf. (A,B)
- Amendment 2026-10-18, A's pick in autopilot: no production-mode core runtime proof. No local runner serves the built kit site with core's production middleware today (`astro dev` only, `kit/emdash/local-dev.ts:82`), and building one for a one-condition wrapper change is out of proportion. Which core responses carry a CSP is read from core's source (`auth.ts:304-338`), not proven at runtime, and the leaf says so as a limit. Dissent: B wanted a production-mode proof, or the runner as a prerequisite leaf ([leaf-review-B](../slots/leaf-review-B.md) F5).

Rejected: skip the site CSP on the whole namespace (leaves setup HTML and early errors with no CSP, B). Merge directives (no correct merge, second owner of core's policy, B). Keep replacing (drops core's admin allowances and media sandbox, A,B).
