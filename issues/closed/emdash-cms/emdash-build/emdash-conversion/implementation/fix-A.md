# Brief fix-A: conversion-input correctness (F2 + F4 + F9)

## 1. Goal

Repair review-B findings F2 (registry lookup), F4 (analytics/consent preservation), F9 (targeted rerun) in
`write-profile.ts` and its inputs. Plan check.fix notes F2/F4/F9; design runtime-shape 2a, content-authority 1a.

## 2. Numbered acceptance criteria

1. F2: `write-profile` resolves the registry from the shared `.spec/shared/infrastructure/deploy-accounts.yaml`
   by walking up from `--deploy-config` (same derivation as deploy-core `specRootForConfig`/`joinRegistryPath`)
   when no sibling registry exists; explicit `--registry` still wins; sibling-registry behavior unchanged. A test
   with a production-shaped layout (config under `.spec/workspaces/<ws>/infrastructure/`, registry under
   `.spec/shared/infrastructure/`) exits 0 without `--registry`.
2. F4: converting a deny-first GTM static build preserves its approved implementation on the EmDash side: consent
   defaults from the analytics config (not hardcoded `granted`), the standard `gtm.start`/`event: gtm.js` init,
   the existing grant path, direct GA4 markup, and other approved layout scripts. The kit layout emits no
   fixture-specific tracking (no hardcoded granted default, no `/gtm.js` stub). Reference: approved GTM +
   consent-lifecycle implementation and what the consent/analytics-id/script-execution gates assert.
3. F4 fixture: the committed fixture becomes an approved deny-first GTM build (analytics config + BaseLayout +
   `dist/` all consistent); the real chain + `run-gates` + crawl compare stay green with zero issues.
4. F9: rerunning `write-profile` on its own converted output succeeds (own generated `middleware.ts` recognized
   via a marker comment, already-moved `dist-static/`, already-rewritten layout tolerated); genuinely
   hand-written `middleware.ts` still fails `MIDDLEWARE_EXISTS` (existing negative stays green). A test proves
   convert-then-rerun on one project, and `apply-change.md` documents the supported rerun path.
5. `bun test` on owned/touched paths + full skill dir green; kit suite green (layout touched); section 7 green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `review-B.md` F2/F4/F9 (traces + line numbers) and `plan.md` check.fix notes
- `scripts/write-profile.ts` (registry ~105-112/318-325, layout replace ~392-408, middleware guard ~308-315)
- `deploy-core.ts` `specRootForConfig`/`joinRegistryPath` (~1392) and the registry it reads
- Approved GTM/consent implementation: `dev-build-astro/subroutines/analytics/gtm.md`, `consent-lifecycle.md`,
  and the three gate verifiers' assertions
- Kit `pattern-emdash-layout.astro` GTM block (~49-58); fixture `BaseLayout.astro`, `inputs/analytics-config.yaml`

## 4. Change list and needed interfaces

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/emdash-conversion-ufix-a` (fresh, detached
at lane HEAD; already in it). Owned paths: `scripts/write-profile.ts`, kit `pattern-emdash-layout.astro` ONLY,
`subroutines/targeted/apply-change.md` (rerun path only), fixture analytics files
(`inputs/analytics-config.yaml`, `src/layouts/BaseLayout.astro`, `src/data/analytics.public.json`,
`public/gtm.js`, `dist/*` analytics markup), `test/write-profile.test.ts`, `test/fixture-structure.test.ts`,
`test/negative/write-profile/` (updates only). Landed prerequisites: full lane HEAD.

## 5. Do-not, reasons and exceptions

- Do not edit `convert.md`/`import.md` (owned by fix-B this wave; same-file conflicts). Exception: none.
- Do not change any CLI shape or receipt shape (fix-D owns receipts). Exception: none.
- Do not weaken `MIDDLEWARE_EXISTS`, `ENV_MISSING`, or `DATA_IMPORT_REMAINS` negatives. Exception: none.
- Do not touch `adapters.ts`, `build-seed.ts`, `fill-local.ts`, `export.ts`, `import.ts`, normalizer, or e2e spec.
- Do not add a registry skill input; the fallback is automatic. Exception: none.
- If `/tmp` fails (inodes), use a scratch dir under `$HOME` outside any git repo.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief
  from A authorizing that change.
- Restated: convert.md/import.md belong to fix-B, CLIs and receipts frozen, negatives honest, no new inputs;
  mismatches come back to A.

## 6. Ordered steps

1. `bun install` in the worktree; reproduce F2 (production-shaped layout halts `INVALID_CONFIG`), F9 (second
   run halts `MIDDLEWARE_EXISTS`), and F4 (kit emits granted + stub) (all criteria).
2. Registry fallback + rerun marker/tolerance with tests first (C1, C4).
3. Analytics preservation: carry the approved implementation through (config-driven kit block or static-markup
   preservation, whichever is smaller and keeps gates honest) + fixture lift + dist consistency (C2, C3).
4. Real chain + run-gates + owned tests + skill dir + kit suite + section 7 (C5).
Advisory size: about 12 files, under 40 turns. Real runs take minutes; record wall time.

## 7. Commands

```sh
export AKROGON_BASE=3ba38d7d8c563f033026a14cf6dba91110c9dcc7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Plus `bun test` on owned test paths for red/green evidence (per plan IN7).

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted results (wall time), real-chain + run-gates outputs, and suites +
section 7. Commit only owned paths with message "emdash-conversion fix-A: registry, analytics, rerun"; return
the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
