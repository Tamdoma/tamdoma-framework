# Fork notes, early-check, slot A (2026-11-12)

## Q1 Where

- Pick: `init.ts` calls one check at its end on both paths (fresh and existing ledger), for affected sites whose domain is not ready. Fresh path: after the D1 hosting assign, so the assigned accounts are known. Existing path: update cycles add sites whose names come from config, also known at init. A halt reruns init, which takes the existing-ledger path and runs the check again, so the "init only on the fresh path" gap (map-D K3b) does not apply once the check runs on both paths. The same check runs as a standalone script any time (repair, before the gate).
- Rejected: a new blueprint phase (dispatch machinery for one script call); network-plan only (after the research session, so a missing token still costs a research run); init fresh path only (misses update cycles).
- Evidence: arch-plan-satellite-network SKILL.md Route init (fresh vs existing paths, `--env-file=<framework>/.env` already loaded), `init.ts` runInit (effective-domain check, D1 assign), read 2026-11-12.

## Q2 What and with which identity

- Pick: one script `dev-cf-domain-purchase/scripts/check-domains.ts`, whose function init imports. Step 1, local: every assigned account's `api_token_env` is set (all missing names listed at once, no call made while any is missing). Step 2: per assigned account, one domain-check of its `new`-mode planned names with that account's own token (batched, up to 20). Taken, premium, unpriced and a 401/403 (token lacks Registrar access) are all listed in one result, with each price printed. Same reader and same registrable rule as the purchase command (purchase-command Q1); no caps (none exist before the gate).
- Rejected: presence only (leaves #606); one shared token for all names (does not prove each assigned token has Registrar access, so a scope failure still waits for phase 16).
- Pitfall: an early "available" goes stale. The purchase command re-checks right before paying (purchase-command Q4), so a later loss still halts with no charge. The early check only moves the common case earlier.

## Q3 Stop or report

- Pick: stop (N4 domain-lane item). A report the walk continues past still ends at phase 16. The handoff waits on N4 like any pending row. If the operator declines N4, the contract is cut to the standalone script plus a printed report at init, and #602/#606 stay partly open (named at the handoff review).

## Q4 What it replaces

- Pick: `validation/preflight.md`'s readiness-report prose points at the script; `phases/dry-run-availability.md` keeps its route name (an operator may type it, signpost 3a) and runs the script; candidate generation prose goes with it if nothing else routes to it. `buildOperatorReadinessReport` (test-only, reads `token_env` that the pool entry lacks) and `data/operator-readiness.schema.json` go; the script's own result replaces them. Other test-only core helpers go only where the purchase or check command makes them unreachable.
- Pitfall: deleting helpers another route's prose still names. Removed by grepping prose readers before deletion and naming what still catches each failure.

## Not asked

- Should the gate print the early prices beside the caps? Out of this chart (the gate records caps, not prices); record only.
- Token setup doc: `.claude/docs/secret-env-operator-setup.md` never names `CF_<acct8>_API_TOKEN` (map-D P7). The halt names the variables and the doc gets one section.
