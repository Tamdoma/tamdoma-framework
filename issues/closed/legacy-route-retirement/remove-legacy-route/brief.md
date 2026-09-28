# Brief: remove-legacy-route

## What
The legacy satellite route (the `dev-anonymize-dom` route driven by the v1 `satellite-network` blueprint) is removed. No instruction, skill or executable entry point offers it as a way to build, resume, rebuild or update a satellite network. Frozen 0.3.0 networks stay live untouched and can still be shut down through the repaired decommission path.

## Why
The legacy route keeps producing defects (Tamdoma/tamdoma-framework#69, #74, #85). The operator retired it: old networks are frozen as deployed, both are live, and the old way is deleted and never mentioned again (chart legacy-route-retirement, 2026-09-28).

## Credentials
None.

## Done-criteria
1. Deleted:
   - `.claude/skills/dev-anonymize-dom/`, and `test:legacy-scoped-style` removed from `package.json` and from `framework:verify:core`.
   - The v1 blueprint `.claude/workspaces/seo/blueprints/satellite-network.md`.
   - The v1 phase handling and Astro handoff resolver in `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts`, and its v1-only `phase-input-map.json`.
   - The force-reset mode of `admin-satellite-resume`: `scripts/force-reset.ts`, its `--from-phase` text in `SKILL.md:31-42` and `runbook.md:87,104`. Every phase it allows is v1, and v2 recovers through `admin-satellite-discard`.
   - The legacy per-site and dry-run-feasibility routes of `write-satellite-content` (`SKILL.md:22,79,117,131`) with their route contracts and exclusive callers. Shared helpers used by v2 prep, finalize, verify and batch workers stay.
   - Legacy branches in the audit skill (`test-audit-satellite-network`: anonymizer summary inputs, the 2.0.0 per-site comparison payload, `audit-core.ts:313-314,538-540`). Frozen networks are not audited again.
   - Every sentence that describes the legacy route, in `.claude/workspaces/seo/satellite-network/runbook.md`, `README.md`, `satellite-network-v2.md:110`, `arch-discover-page-schema/process.md`, `write-satellite-publish-cadence/SKILL.md:65`, and any satellite SKILL.md or `.claude/docs` page found by criterion 3.
2. Kept, because other routes use them, with every legacy-route mention removed from their text: `dev-build-astro` (website, landing-pages and technical-seo-fix blueprints), `write-network-link-plan` (v2 `arch-plan-satellite-network/scripts/link-allocator.ts:115` reads its schemas) and `design-bootstrap-image-slots` (v2 `dev-render-satellite/scripts/site-dist.ts:19`). The implementation report lists each caller by path, and records a caller audit for every other deletion candidate.
3. A search of `.claude/` and `package.json` for `dev-anonymize-dom`, `blueprints/satellite-network.md`, `per-site-dom-anonymize`, `per-site-build`, `anonymizer-summary`, `anonymizer-report`, `legacy-anonymizer` and `legacy`/`anonymiz` under `.claude/workspaces/seo` and `.claude/skills/*satellite*` is classified in the implementation report. Allowed hits are only the shutdown keep-set of criterion 4, the ledger type and schema, and negative tests that prove refusal. The command and output are in the report.
4. The `repair-shutdown-deploy` 0.3.0 and 0.4.0 shutdown fixtures pass unchanged after the deletion. The legacy code left is only what those fixtures exercise, expected to be: the 0.3.0 branch of `ledgerBuildContract` (`_shared/libraries/build-record.ts`), the 0.3.0 baseline reads in `dev-cf-pages-deploy` preflight that the shutdown operation calls, and 0.3.0 in the ledger type (`satellite-ledger.ts`) and `ledger.schema.json`.
5. No code path knows the v1 blueprint, its phase ids or its skill names. Selecting a blueprint named `satellite-network` fails with the same unknown-blueprint error as any other missing manifest. `admin-satellite-resume` offers no force-reset mode and refuses `--from-phase`. Republish (`admin-satellite-republish/scripts/republish.ts`), content generation and cadence mutation (`write-satellite-publish-cadence/scripts/run-drip-cadence.ts:919-921`) refuse a 0.3.0 ledger, tested through direct script entry. Frozen networks accept only the shutdown commands.
6. Tests that assert v1 behaviour are removed or rewritten: the v1 cases in `.claude/workflow/scripts/test-satellite-network-blueprint.ts`, `.claude/hooks/tests/orchestrator-wrapper.test.ts`, the legacy cases in `v2-resume.test.ts`, and `dev-cf-pages-deploy/test/anonymize-deploy-contract.test.ts` (replaced by the checked-in 0.3.0 shutdown fixture). v2 tests pass unchanged.
7. The configured `checks` commands from `issues/config.yaml` pass.
