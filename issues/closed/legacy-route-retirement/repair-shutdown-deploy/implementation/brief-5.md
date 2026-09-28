# Brief U5: Teardown shutdown wiring

## 1. Goal

Rewire teardown-core to the normalized shutdown contract with new handoffs and anchor-absence live verify. Implements plan D1, D8, D9, step 10. Covers C1, C2, C3, C5 wiring. Deploy code stays untouched.

## 2. Numbered acceptance criteria

AC1. Deploy handoffs built from `resolveShutdownRoutes` carry exactly `mode`, `site_id`, `site_root`, `deploy_log_path`, `dry_run`, `routes`, with restore adding `restore_source_dist`. No `public_path`, `client_payload_signature`, `link_bearing_urls`, or `simulate_live_verify_failure` keys appear in deploy handoffs.
AC2. A `ok: false` resolution maps to `TeardownHalt` with the returned code, detail, and context.
AC3. Live verify navigates each route `live_url` and evals a presence expression per client href, keeping halt-on-true, the existing mock contract, and the `simulate_live_verify_failure` force-failure behavior. Zero routes halts `LIVE_VERIFY_FAILED`.
AC4. `TeardownInputs` gains optional boolean `dry_run`, parsed from the handoff and forwarded to both deploy handoffs, default false.
AC5. Stage 2, abort without restore, cancel pending, ledger, and snapshot logic are untouched. The diff touches only removal, restore, verify, handoff builder, and input parse regions.
AC6. The section 7 command passes in the worker worktree.

## 3. Read-first list

- Leaf plan `../../plan.md` D1, D4, D8, D9 plus Needed interfaces
- Landed `scripts/link-resolution.ts` (`ShutdownResolution` shape, 0.1.0 only finding)
- `scripts/teardown-core.ts` in full plus `scripts/contracts.ts`
- Migrated fixture site `test/fixtures/teardown-fixture/sites/site-1` for link plan, sitemap, dist, and receipt field names
- `test/fixtures/peer-skill-mocks/browser-core-mock.ts` for the eval contract
- Skill folder `ponytail.md`
- Open the repo index only if a path above is missing.

## 4. Change list and needed interfaces

Prerequisites landed: U1 handoff JSON field names per D1, U2 `ShutdownResolution` result union with `resolveShutdownRoutes(siteRoot, deployLogPath)`, U3 fixture shape with sites `site-1` to `site-3`, dist routes, and receipt `live_url`. Frozen finding: only link plan 0.1.0 exists, accepted by the resolver.
Paths this unit owns:
- `.claude/skills/admin-satellite-network-decommission/scripts/teardown-core.ts`
- `.claude/skills/admin-satellite-network-decommission/scripts/contracts.ts` (sequential follow-up to landed U2: `TeardownInputs` addition only)
Shared test resource or consumed output: none. U6 consumes the kept handoff file names `deploy-link-removed__<site>` and `restore-link__<site>`.

Specs. Delete the 0.2.0 `LinkPlan` interface, the 0.2.0 recognized version const, `readLinkPlan`, and the old handoff interfaces. Import the `ShutdownResolvedRoute` type from `./link-resolution` (no runtime cycle: that module imports nothing from teardown-core). New removal inputs are `mode` link-removal-only, `site_id`, `site_root` from `siteRoot`, `deploy_log_path` for the site receipt, `dry_run` from the teardown handoff defaulting false, and `routes` from the resolver. Restore adds `restore_source_dist` at `snapshot/sites/<site>/07-build/dist`, stat-checked before the handoff with a missing path halting `INVALID_HANDOFF`. Removal and restore map resolution failure to `throw new TeardownHalt(code, detail, context)`. Live verify resolves per site, navigates each route `live_url`, evals ``document.querySelector(`a[href=${JSON.stringify(href)}]`) !== null`` per client href with the existing mock env flag, and halts `LIVE_VERIFY_FAILED` with site, url, and href when stdout is true. Remove all `readLinkPlan` call sites in stage 1 and abort. Keep connector file names and every other code path identical.

## 5. Do-not, reasons and exceptions

DN1. Do not touch deploy files or the landed resolver. Reason: U4 owns deploy and U2 owns the resolver. Exception: none.
DN2. Do not change stage 2, cancel, ledger, or snapshot code. Reason: this unit rewires removal paths only. Exception: none.
DN3. Do not reintroduce signature, bearing URL, or `public_path` handling. Reason: the plan retires all three. Exception: none.
DN4. Do not change peer mock contracts. Reason: U6 owns the test suite. Exception: none.
DN5. Do not change scope or an interface on surprise. Reason: the plan is the contract. Exception: return a mismatch naming the conflicting requirement, the actual code, and the smallest brief fix, then stop. A revised brief from B is the only authorization to change.

Restated: reasons are unit ownership and behavior preservation. The only exception path is a mismatch return followed by a revised brief.

## 6. Ordered steps

S1. Add `dry_run` to `TeardownInputs` and the handoff parser for AC4.
S2. Replace handoff interfaces and builders for AC1.
S3. Rewrite removal and restore payload functions with resolution mapping for AC1 and AC2.
S4. Rewrite live verify for AC3.
S5. Update stage 1 and abort call sites, then review the full diff for AC5.
S6. Run the section 7 command for AC6 and paste output, then commit only the two owned paths with message `repair-shutdown-deploy u5: teardown shutdown wiring`.

Advisory size: 2 files with one large rewrite, under 16 turns. Work clearly beyond it returns a mismatch, not a hard cutoff.

## 7. Commands

```sh
export AKROGON_BASE=58f3701efdbd29ea2381cf6e6d6c6d02b16350a9
bun run hooks:parity && bun run contracts:verify
```

Run in the worker worktree after `bun install`. This is the only test command.

## 8. Done-when, evidence and report

Done when AC1 to AC6 hold. Evidence is the pasted section 7 output, the commit ID, and the diff region summary for AC5. No end-to-end artifact is owed by this unit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
