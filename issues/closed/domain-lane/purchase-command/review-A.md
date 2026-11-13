# review-A — purchase-command check.review

Base `b0af639281` → reviewed head `a3af04e48` (product `d5766c3888` + test citations `11f51a2e16`, `a3af04e48`, test-first `d02eb02fa8`).

## Evidence

- `akrogon verify` receipt recorded by A on `d5766c3888`: green (bun install + guard own-modules + framework:verify:cheap). Head `a3af04e48` adds two empty citation commits only; the verify receipt covers the same tree.
- `check impl-unit-purchase-tests: 0` — 35 pass / 0 fail across `purchase-domains.test.ts` + `purchase-approval.test.ts`.
- `check impl-run-fixtures: 0` (32 PASS), `check impl-meta-test: 0`, `check impl-handoff-schema-test: 0` (294 pass), `check impl-skills-scan: 0`, `check impl-skills-typecheck: 0`, `check impl-own-modules: 0`, `check impl-lint: 0`, `check impl-cheap-suite: 0` — all in `implementation/`.
- Read: brief.md, design.md, plan.md, implementation/report.md, full worktree diff, live surfaces (validate-handoff-schema `resolveRouteEntries`/`phaseRouteForSkill`, subroutine-registry, run-satellite-update-replay, satellite-ledger, site-state).

## Findings

### Fix

- **F1 — Blueprint `per-site-domain-purchase` phase keeps `route: per-site`, which now resolves to a subroutine requiring `site_id` that no purchase handoff carries.** Source: `resolveRouteEntries` in `.claude/hooks/infrastructure/subroutine-registry.ts` maps the phase's `route:` key to SKILL.md `routes.per-site` → `phases/per-site`; the diff rewrote `subroutines/phases/per-site.md` to require `site_id`, while the blueprint phase and all three `run-satellite-update-replay.ts` purchase handoffs carry only `{network_config_path, ledger_path, network_root}` for a network-wide run. Consequence today: an executor following the declared route loads the site-scoped subroutine and either halts `INVALID_HANDOFF` for the missing `site_id` or runs a site-scoped pass that ignores the other approved pending sites — the `per-site-domain-purchase` phase was always network-wide. Criterion hit: brief done-criterion 6 / design C7(c) route behavior (the phase runs the command for the network). The route should be `per-network`, or `site_id` should stay optional in `per-site.md` with the network-wide fallback documented. Note this lands inside the skill's own `KNOWN_REQUIRED_OPTIONAL_CONFLICTS` entry (`dev-cf-domain-purchase/phases/per-site:site_id`), which the diff added precisely because the conflict exists.

### Nits

- **N1 — `parseDomainCheckDomains` accepts a `success:false` envelope when `result.domains[]` is present.** `parseRegistrationStatus` requires `success === true` but the domain-check parser does not; a 200 `success:false` reply with a populated `domains` array is treated as authoritative pricing input. No path produces it today (`cfApiRequest` returns non-2xx as errors) and no test exercises it; evidence to promote: a recorded or crafted 200 `success:false` reply flowing through `runPurchase`'s check call.
- **N2 — adopted existing sites get `domain.status: 'purchased'` rather than `'configured'`.** `markPurchased` writes `'purchased'` for every terminal-log site, matching criterion 3's letter; `adoptExistingZone`'s prior contract wrote `'configured'` for adopted domains. All readiness consumers accept both (`DOMAIN_READY_STATUSES`), so no behavior changes; promoting evidence: a consumer asserting `'configured'` specifically.
- **N3 — `accountFor` resolves before the existing-mode branch, so an existing-mode-only work set with an empty `cf_hosting_pool` halts `PURCHASE_ACCOUNT_UNASSIGNED`.** Existing sites skip registration and need no account unless a log exists; the pre-ordered lookup makes `sitesNeedingPurchase`-empty-pool networks fail instead of skipping. Reproduction requires a config with no pool, which the schema does not forbid on read paths.
- **N4 — `DomainPurchaseHalt` message now embeds the code and `purchase-domains.ts` log facts print `code: message`, so log lines carry the code twice.** Cosmetic; no test asserts message shape.
- **N5 — plan.md lacks the `## Implementation notes` entry the implement rule asks for** when A refines plan decisions (per-site domain-check vs. the plan's one-per-run wording; ready-state split for `PURCHASE_LOG_MISSING`; rethrow-first-site-halt run semantics). The refinements are recorded in `implementation/report.md`, so the information exists; the notes section convention is still unmet.

## Docs check

`per-network.md`, `per-site.md`, `dry-run-availability.md`, `cf-registrar-register.md`, `preflight.md`, `verify-activation.md`, `post-purchase.md`, `operator-approve.md`, `check-availability.md`, `adopt-existing-zone.md`, `SKILL.md`, `quickref.md` all describe the diffed behavior accurately except the route-selection consequence under F1. No AREA.md files in the diff. Deletion list (`generate-slug-candidates.md`, legacy files/schemas, traceability-matrix.md) matches design D18 and the C6 grep test confirms zero remaining references.

## Test judgment

Tests run at the real boundary (fetcher stub replaying recorded Registrar fixtures + fixture networks on disk). Removed-surface deletions cite design D17/D18 in `Test-Change:` trailers; the `accountOf` fixture correction is cited against `pickHostingAccount`'s round-robin. No skipped/filtered planned tests; the 27 criterion tests cover C1–C6 as plan.md names them.

## Verdict

**fix** — one blocking finding (F1).
