---
phase: check.review
slot: B
verdict: nits
base: cfd5029ca21fc0681076b438ac56f8f443f2d183
head: 71fe71aa9
---

# Review B — astro-assembly-and-seo

## Scope

Diff `cfd5029ca...71fe71aa9`: 26 files, +521/-114. Reviewed against plan.md decisions D1–D5, brief done-criteria 1–7, and live contracts. No AREA.md files in the diff. Debate artifacts absent as expected (`debate: no`).

## Criteria check

- C1 batch join: `make-batch-handoffs.sh` exits 1 naming unmatched `unit_id`s before emitting any handoff; warns on unassigned manifest units; `dev-assemble-batch` documents slug-keyed joins and the `Unrendered keys` log line. Fixtures prove both paths.
- C2 typed nav: `component-build` Step 3 mandates the kit templates; `component-coverage` greps `data-nav-panel-type`/`data-nav-panel-label` in instantiated nav sources. Markers confirmed present in `typed-header-template.astro`/`typed-mobile-nav-template.astro`, so instantiation carries them.
- C3 finalize outputs: `outputs_written` declares 404/robots.txt/.indexability-intent.json; `json_ld_routes` output plus Step 7 presence grep; LBW prose bullets deleted.
- C4 noIndex: layout emits bare `noindex`, suppresses canonical and `og:url`; finalize stamps `noIndex={true}` and prohibits `slot="head"` robots meta. `verify-archetype-intent` checks built HTML for `noindex` substring, so bare noindex satisfies it; `verify-404` does not check robots content.
- C5 CSP/spa_mode: `security-hints` decides `unsafe-inline` once and renders `security.headers`; `deploy-core` copies it verbatim into `public/_headers` under the `/*` block (Astro copies `public/` into `dist/` at build, where Workers assets read `_headers`). `spa_mode` derived in `apply-config` from `astro:transitions` references; kit layout imports `ViewTransitions` unconditionally with `enableViewTransitions = true`, so kit projects derive `true`, and mockup builds keep the synthetic `astro:page-load` listener path as documented.
- C6 deployment-intake: blueprint phase `manual`/`checkpoint`/`actor: user` at index 21, count 38, Phase Contracts row added; quickref documents the partial seed. `builds` is the only `required` owned region and `builds: {}` satisfies presence, so the seed loads as claimed.
- C7 verification: `bun run hooks:verify` exit 0 (typecheck, selftest 1457, parity, libraries, mojibake, image-prop-wiring); `bun run contracts:verify` ok; `bun run test:cf-workers-deploy` 140 pass; sitemap-finalizer, sitemap-shape, nonindexable-archetypes, analytics-apply-gate, analytics-id-gate, verify-404, archetype-intent self-tests all pass. Three test fixtures updated for the new phase (cadence set, phase count 38, advancement indices 37/38 and 39/40 with the two-phase extension) — arithmetic verified against the extension's two inserted phases.

## Findings

- N1 (nit): `loadAnalyticsHeaders` in `deploy-core.ts` rethrows a raw `ENOENT` when `analytics_config_path` points at a missing file, while malformed YAML and malformed `security.headers` both halt `INVALID_CONFIG` naming `config_path`. The run still fails loudly; only the error shape is inconsistent with the subroutine's own contract.
- N2 (nit): `write-deliverables.md` template table row for `{csp_header_value}` has three columns where every sibling row has two; the third column is orphaned.
- N3 (nit): the `unassigned manifest units` warning in `make-batch-handoffs.sh` fires for disk-complete units legitimately absent from batch assignments, so a normal rerun can emit noise on a passing path. Non-fatal by design; the message could name the exclusion later if it confuses operators.

No Fix findings: every done criterion has evidence, all blocking checks pass, and no broken contract or wrong behavior was found.

## Verdict

nits — request `merge`.
