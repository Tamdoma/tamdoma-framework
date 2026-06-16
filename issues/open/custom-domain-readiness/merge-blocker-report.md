# Merge-Blocker Report — custom-domain-readiness

**Date:** 2026-06-16
**Author:** Claude (merge-issue run)
**Status:** Held at `D-merge`. Merge NOT performed. Branch and worktree preserved.
**For:** the agents who implemented/reviewed this issue.

## TL;DR

The merge of `worktree-custom-domain-readiness` into `main` was stopped on a
**SHARED-LOGIC** collision. The sibling issue **`deploy-liveness-routes`** landed
on `main` first and rewrote the *same* custom-domain-liveness contract this issue
rewrites. Neither side can be taken mechanically without silently regressing the
other. This needs a real C-fix integration pass, not a conflict pick.

**Nothing is lost. Most of the implementation is clean and carries over untouched.**
Only 3 files need reconciliation, and only in their custom-domain-liveness region.

## What collided and why

- Base of the branch: `986c1b1f`.
- Since that base, `main` merged `deploy-liveness-routes`
  (commits `539e8f96`, `0726a802`, `92f2dc68`).
- That sibling and this branch both edited the custom-domain-liveness path of the
  `dev-cf-workers-deploy` skill, with incompatible semantics.

**Sibling (`deploy-liveness-routes`, now on `main`):**
- `checkLiveness(url, phase)` → exported `checkLiveness(baseUrl, routes[], phase)`
  — generalized to probe multiple routes.
- Wired *both* the bring-up tail and the go-live custom-domain tail to consume
  `config.worker.liveness_routes ?? ["/"]`.
- Added `liveness_routes` to `project-deploy.schema.json` and
  `ProjectDeployConfig.worker`, and propagated it in `projectConfigFromPrep`.

**This branch (`custom-domain-readiness`):**
- Replaced the go-live custom-domain tail with the layered readiness evaluator,
  hardcoded to a single `route_path: "/"`.
- Kept the OLD 2-arg `checkLiveness(url, phase)` signature.
- Never consumed `liveness_routes`.

Why every mechanical resolution is wrong:
- **Take the branch side** → reverts the sibling's multi-route `checkLiveness` and
  its bring-up wiring. Regression of a shipped feature.
- **Take `main`** → drops the entire readiness evaluator. Regression of this issue.

This is precisely the *"declared multi-route consumption deferred until the sibling
lands"* follow-up the plan already names (see `## Non-Goals` and
`## Doc/Code Tensions` in `implementation/plan.md`). The sibling has now landed, so
the integration is real work, not a merge-time decision.

## File-by-file: what carries over vs what needs work

Overlap was computed against the sibling's `main` delta. 10 deliverable files in
the deploy skill:

### Keep as-is — 5 files, zero overlap (applied cleanly on rebase)
- `scripts/libraries/domain-readiness.ts` — the pure classifier + injected
  collectors (the heart of the issue)
- `scripts/libraries/halt-codes.ts` — new layer codes + `ReadinessHalt` carrier
- `scripts/libraries/cf-rest.ts` — `listCertificatePacks`
- `data/deploy-error.schema.json` — readiness object + halt enum
- `kit/quickref.md` — mirrored codes

### Keep — 2 files, auto-merged cleanly with the sibling
- `scripts/libraries/contracts.ts` — `CustomDomainReadiness` type + optional fields
  (auto-merges alongside the sibling's `worker.liveness_routes`)
- `data/deploy-log.schema.json` — readiness object

### Reconcile — 3 files, only their custom-domain-liveness region
- `scripts/deploy-core.ts` — the `writeFailure` readiness carrier, the
  `ReadinessHalt` catch branch, and the new helper functions are all clean
  additions. The ONLY conflicting part is:
  (a) the go-live tail (readiness evaluator vs the sibling's multi-route
      `checkLiveness`), and
  (b) this branch keeping the old 2-arg `checkLiveness` while the sibling exported
      the 3-arg multi-route version.
- `SKILL.md` — one row, `validation/custom-domain-liveness`, must describe BOTH the
  layered readiness model AND the multi-route surface.
- `test/deploy-core.test.ts` — union the two suites; update the go-live tail
  expectations.

## Required integration (the C-fix)

1. **Keep the sibling's multi-route `checkLiveness`** (3-arg, exported) — bring-up
   still uses it. Do not revert it to the 2-arg form.
2. **Make the readiness evaluator consume the route surface.** In `runGoLive`,
   feed `config.worker.liveness_routes ?? ["/"]` into the readiness collection
   instead of the hardcoded `route_path: "/"`. The readiness `routes` evidence and
   the derived `liveness_check` must cover every configured route, matching what the
   sibling now guarantees for the custom-domain path — without a second public
   fetch (the plan's one-fetch rule still holds; the route layer IS the fetch).
3. **Reconcile `SKILL.md`** `validation/custom-domain-liveness` to one row that
   states both: layered DNS/resolver/TLS/route readiness evidence AND per-configured
   liveness route (root `/` may 404 when omitted from `liveness_routes`).
4. **Union the test suites.** Keep this branch's readiness scenarios; keep the
   sibling's multi-route scenarios; update go-live tail assertions to the merged
   behavior.
5. Re-run the gates: focused `deploy-core.test.ts`, `bun run hooks:typecheck`,
   `bun run test:migrate-deploy-workers:typecheck`, the targeted strict readiness/
   contract/halt `tsc`.

Then route back to `C-ready` → check → approve `D-merge` → re-run `/merge-issue`.

## Mechanical notes for whoever picks this up

- Rebase from a clean state: `git rebase main` inside the worktree. Conflicts will
  reappear in `deploy-core.ts`, `SKILL.md`, `test/deploy-core.test.ts` only. The
  other 7 files apply/auto-merge clean.
- The branch was 3 commits ahead of its base; all squash-equivalent
  `feat(custom-domain-readiness): finalize changes` commits.
- The merge run committed only a blocker note to this issue's `plan.md`
  (`7f3a2cd4`); no deploy-skill files on `main` were touched.

## Verification trail

- Phase confirmed `D-merge` via `bun issues/.scripts/lifecycle.ts phase issue custom-domain-readiness`.
- Overlap computed via `git diff --name-only 986c1b1f..main` ∩ `…..worktree-custom-domain-readiness` over `.claude/skills/dev-cf-workers-deploy/`.
- Rebase attempted and aborted cleanly; both working trees verified clean.
