# Plan: test-cleanup-shared

Scope: every tracked test file, runner and fixture under `.claude/skills/_shared/**`, `.claude/workflow/**`, `.claude/browser-core/**`, `integrations/**`, every path no other test-cleanup leaf names (root `tsconfig.*`, `.claude/scripts/test-preview-server.ts`), and every `framework:verify:core` step naming no path or paths in several groups. `debate: no`, so this plan derives directly from brief + design.

## Decisions

- D1: Judge per assertion/scenario with the locked question (would a broken real guarantee be caught?). Verdicts: keep / merge-replace / advisory (named signal user) / delete / open. Each unit writes its verdict rows plus evidence and old-to-new proof mapping into its own fragment `implementation/verdicts-<unit>.md` (artifact under the `leaf=` folder, never the worktree `issues/` tree). W3 merges fragments into `implementation/report.md`. Exact-output checks keep blocking only for a named contract or consumer; otherwise check meaning or go advisory. The SKILL.md line budget in `scan-skill-shape.ts:410-419` is held open and keeps running unchanged.
- D2: Step-ownership boundary. `skills:scan`, `sections:scan`, `hooks:verify-libraries`, `hooks:verify-mojibake` scripts live under `.claude/hooks/` but the brief assigns "scans" and no-path chain steps to this leaf. This leaf records the step verdict only; editing script internals under `.claude/hooks/` is the hooks leaf's job. `test:image-prop-wiring` inside `hooks:verify:core` names a `dev-build-astro` path: site-build's. `hooks:selftest`/`hooks:parity` name `.claude/hooks` paths: hooks'. Locked policy steps that are ours to judge (`lint`, `skills:typecheck`, `fingerprint:typecheck`, `hooks:typecheck`, `hooks:typecheck:state-fixtures`, `skills:generate-schemas`, `ahrefs:typecheck`, `test:migrate-deploy-workers:typecheck`) get verdict `keep` by lock; no re-judgment.
- D3: Shared-owned `framework:verify:core` steps (verdicts recorded by W1U2/U3):
  no-path: `hooks:verify:core` (delegation), `skills:typecheck`, `fingerprint:typecheck`, `lint`;
  scripts in shared folders: `contracts:verify`, `skills:scan`, `sections:scan`, `validators:rule-consistency`, `validators:verify-fixtures`, `validators:verify-mockup-coverage-fixtures`, `validators:verify-render-coverage-fixtures`, `validators:verify-image-slot-coverage-fixtures`, `validators:verify-repo-paths-fixtures`, `validators:verify-motion-vocabulary-fixtures`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, `test:font-inputs`, `integrations:verify`, `test:integrations`, `test:satellite-network-blueprint`, `test:ahrefs-env-runner` (script lives under `_shared`-adjacent `test-audit-backlink-portfolio/scripts/test/` but the runner target group assignment belongs to the audit), `test:ahrefs-client` (`_shared` + `test-audit-journey-strategy`, several groups), `test:redirect-continuity` (redirects + audit + verify skills, several groups), `test:motion-coverage` (dev-build-astro + dev-create-pitch), `test:script-execution-gate`, `test:mockup-prefix`, `test:index-urls-runner`.
  Not shared steps (foreign-owned): every step whose command names a path inside a single non-shared group (`test:content-quality`, `test:report-coverage`, `test:consent-jurisdiction`, `test:factory-update`, `test:schema-version-bumps`, `test:satellite-network-paths`, `test:font-delivery`, `test:sitemap-*`, `test:render-satellite`, `test:renderer-*`, `test:satellite-*`, `test:audit-*`, `test:cast-*`, `test:cf-*`, `test:lens-connector`, `test:local-business-coverage`, `test:markdown-field-coverage`, `test:stem-sampling`, `test:mockup-refine`, `test:token-contrast`, `test:variant-plan`, `test:canonical-*`, `test:section-*`, `test:n1-*`, `test:analytics-*`, `test:gtm-*`, `test:nav-*`, `test:nonindexable-*`, `test:extract-template-family`, `test:page-map`, `test:image-prop-wiring`, `test:motion-coverage`'s dev-build-astro half, `test:satellite-fixture-network`, `test:content-prep-live-plan`, `test:satellite-ledger-*`, `test:satellite-vocabulary-enums`, `test:satellite-tokens`, `test:satellite-update-discard`, `test:satellite-shutdown-proof`).
- D4: Fail-fast runners to convert to collect-all-then-report (audit-confirmed in Wave 1 before editing): `integrations/verify.ts` (confirmed: throws on first missing doc/profile/command), plus candidates `.claude/skills/_shared/libraries/repo-paths/scripts/verify-fixtures.ts`, `motion-vocabulary/scripts/verify-fixtures.ts`, `secret-env/scripts/verify-secret-env-index.ts`, `humanizer-validator/scripts/verify-rule-consistency.ts`, `sanctions-register/scripts/verify-fixtures.js`, `.claude/workflow/scripts/run-satellite-update-replay.test.ts`'s runner if it wraps a fail-fast loop. Conversion pattern: collect `assertResult`-style `{name, pass, detail}` rows, print all, throw once naming every failure (pattern already in `test-satellite-network-blueprint.ts:663-669`). `contracts-verify.ts` already reports all findings per category; keep.
- D5: Criterion-3 proof shape. For each runner changed in D4, add a co-located proof that feeds it two failing cases and asserts both names appear in output plus non-zero exit. `integrations/verify.ts` has no test file today: add `integrations/tests/verify.test.ts` building a temp registry fixture with two broken integrations. `_shared` runners get failing-fixture pairs added under their existing `fixtures/` or `kit/fixtures/` dirs driven through their verify script.
- D6: `integrations/_internal/ssh.test.ts` is tracked but unreachable (`test:integrations` runs `./integrations/tests/` only). Audit it; if keep, widen the script to `bun test ./integrations/` so `_internal` is covered, else delete.
- D7: Multi-group chain-step verdicts never edit foreign files. If a step like `test:ahrefs-client` is judged worth splitting, the shared-owned `package.json` entry is rewritten to name only shared paths and the report flags the foreign half to its owning leaf; no file outside this leaf's folders is touched.
- D8: Mixed files split in place, same directory, suffixed by concern (e.g. `*-contract.test.ts` vs `*-output.test.ts`); the surviving name keeps the contract proof.
- D9: `bun run --sequential --no-exit-on-error` exists (verified `bun run --help`), so no core-chain composition work is needed here; alias composition stays with verify-aliases per the design exclusion. Overlapping `package.json` hunks with sibling leaves are rebase work, not dependencies.

## Implementation notes

- 2026-10-03, refines D3: re-reading the group rule against the live `package.json`, several steps D3 listed as shared are single-group and foreign-owned: `test:ahrefs-env-runner` and `test:ahrefs-client`'s second file are content-design (`test-audit-*`), `test:index-urls-runner`, `test:script-execution-gate`, `test:mockup-prefix`, `test:motion-coverage` are site-build (dev-index-urls / dev-build-astro / dev-create-pitch, all one group). Genuinely shared multi-group steps are `test:ahrefs-client` (`_shared` + `test-audit-journey-strategy`) and `test:redirect-continuity` (dev-build-redirects + test-audit-technical-seo + test-verify). No-path steps stay shared: `lint`, `skills:typecheck` (spans groups), `fingerprint:typecheck` and the `hooks:typecheck*` scopes (root `tsconfig.*`, unclaimed paths), `bun run hooks:verify:core` (delegation, verdict keep).

## Read first

- `docs/reference-index.md`, `.claude/skills/AREA.md`, `.claude/workflow/AREA.md` (worker/dispatch surfaces behind `contracts-verify.ts`), `integrations/docs/README.md`, `integrations/docs/integration-contract.md`, `.claude/browser-core/tests/README.md`, `integrations/seo-spider/docs/test-guide.md`, `learnings/LESSONS.md`.
- Relevant lessons: `2026-09-12-checkpoint-gate-worktree-destruction` (never run real hooks against the live worktree in tests), `2026-09-29-bare-consumer-missing-deps`, `2026-09-28-fail-fast-sorted-versions-mask-later` (collect-all precedent), `2026-09-30-missing-deps-poison-tsc-baseline` (run `bun install` before trusting typecheck verdicts), `2026-09-13-bun-test-path-needs-dot-slash` (quote `./` prefixes when proving script runs).

## Interfaces

- No new exported interfaces. Reuse the `assertResult(name, pass, detail)` collector pattern from `.claude/workflow/scripts/test-satellite-network-blueprint.ts` inside converted runners.
- `integrations/tests/verify.test.ts` imports nothing new beyond `bun:test`, `fs`, `path`, `os` and spawning `bun integrations/verify.ts` with `cwd` pointed at a fixture root (same spawn pattern as `integrations/tests/runner.test.ts`).

## Waves

### Wave 1 — audit and migrate (3 units, disjoint owned paths)

- U1 `.claude/skills/_shared/**` plus `.claude/scripts/test-preview-server.ts` and `.claude/workflow/.spec-template/**` stray test-adjacent files.
  Owns: all `_shared` test/fixture/verify files listed in audit, `.claude/scripts/test-preview-server.ts`, `test:migrate-deploy-workers:typecheck` verdict, `test:sanctions-register` verdict, `test:font-inputs` verdict, all `validators:*` step verdicts.
  Writes `implementation/verdicts-shared.md`.
- U2 `.claude/workflow/**` plus root/no-path `framework:verify:core` steps.
  Owns: `contracts-verify.ts`, `test-satellite-network-blueprint.ts`, `run-satellite-update-replay.test.ts`, `fixtures/satellite-*/`, `replay:satellite-update`, `generate:deps`, `clean:*` script verdicts, `lint`/`skills:typecheck`/`fingerprint:typecheck`/`hooks:typecheck*`/`ahrefs:typecheck` step verdicts, `skills:scan`/`sections:scan`/`hooks:verify-*` scan-step verdicts (verdict only, D2 boundary).
  Writes `implementation/verdicts-workflow.md`.
- U3 `.claude/browser-core/**` plus `integrations/**`.
  Owns: all browser-core unit/integration/e2e specs and `browser-core:test*` script verdicts (e2e scripts judged, likely `open`/`advisory` since they need live replay evidence dirs), `integrations/verify.ts` audit, all `integrations/tests/*` and `_internal/ssh.test.ts` (D6), `integration`/`integrations:verify`/`test:integrations`/`test:e2e:satellite-*` verdicts, multi-group steps `test:ahrefs-client`, `test:redirect-continuity`, `test:motion-coverage`, `test:index-urls-runner`, `test:ahrefs-env-runner`, `test:script-execution-gate`, `test:mockup-prefix` (verdict only per D7).
  Writes `implementation/verdicts-browser-integrations.md`.
  Shared test resource note: browser-core unit tests run `node --test` in `.claude/browser-core/`; integrations tests spawn `bun`; no shared live fixture, account or port between U1/U2/U3.

Wave-1 per-verdict rule: for every merge-replace / delete / advisory verdict, land the replacement or surviving proof and run its seeded break (criterion 2) before removing the old check; record both commands and observed output in the fragment. Rows lacking evidence stay `open` and unchanged.

### Wave 2 — fail-fast runner repairs + criterion-3 proofs (2 units)

- U4 Convert confirmed fail-fast runners under `integrations/` and `_shared` to collect-all (D4 list minus workflow items) and add criterion-3 proofs (D5).
  Owns: `integrations/verify.ts`, `integrations/tests/verify.test.ts` (new), the `_shared` runner files confirmed in W1, their fixture dirs.
  Depends on: W1U1, W1U3 verdicts.
- U5 Convert confirmed fail-fast runners under `.claude/workflow/` (if W1U2 flags any) and add two-failure proofs; if none flagged, instead sweep-run every shared-owned script standalone and record exit codes in `implementation/verdicts-workflow.md` (early criterion-1 evidence).
  Owns: `.claude/workflow/scripts/**`.
  Depends on: W1U2.

### Wave 3 — report assembly and gate proof (1 unit)

- U6 Merge verdict fragments into `implementation/report.md` (full verdict table + old-to-new proof mapping + every seeded-break transcript reference), apply any doc updates, run the criterion battery below end-to-end.
  Depends on: all Wave-1 and Wave-2 units.

## Verification (done-criterion → proof)

| Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. every owned area script exits 0 alone | `for s in contracts:verify skills:scan sections:scan validators:rule-consistency validators:verify-fixtures validators:verify-mockup-coverage-fixtures validators:verify-render-coverage-fixtures validators:verify-image-slot-coverage-fixtures validators:verify-repo-paths-fixtures validators:verify-motion-vocabulary-fixtures validators:verify-secret-env validators:verify-secret-env-index test:font-inputs test:sanctions-register test:satellite-network-blueprint test:ahrefs-client test:redirect-continuity test:ahrefs-env-runner test:index-urls-runner test:motion-coverage test:script-execution-gate test:mockup-prefix integrations:verify test:integrations test:migrate-deploy-workers:typecheck ahrefs:typecheck fingerprint:typecheck lint skills:typecheck; do bun run "$s" >/tmp/$s.log 2>&1 || echo "FAIL $s"; done` plus `(cd .claude/browser-core && npm test)` | Broken wiring, missing fixture, wrong cwd | minutes | any owned file or `package.json` hunk changes |
| 2. each removed/replaced/advisory check has a fail-first proof | Per-verdict rows: seed the guarded break, run the named kept/added test, assert failure; restore, assert pass. Recorded verbatim in report.md | Silent coverage loss | minutes each | replacement test edited |
| 3. changed runners name both failures | `bun test ./integrations/tests/verify.test.ts` plus each `_shared`/`workflow` proof added in Wave 2; each asserts two seeded failures appear and exit != 0 | Fail-fast regression | seconds | runner file edited |
| 4. `bun run contracts:verify && bun run hooks:parity` | run verbatim in worktree | Contract/parity drift | seconds | final gate, always |

Restart boundaries: each unit is idempotent; a resume skips units whose fragment file exists and whose owned paths diff clean against the fragment's recorded HEAD.

## Docs affected (one line each)

- `integrations/seo-spider/docs/test-guide.md` — update if `test:integrations` coverage or runner behavior changes (D5/D6).
- `.claude/browser-core/tests/README.md` — update if spec verdicts delete or rename suites.
- `docs/reference-index.md` — update only if script names in `package.json` change.
- `implementation/report.md` (leaf artifact) — verdict table + old-to-new mapping per brief.

## Notes for review

- Brief/design agree; no conflicts found.
- Real open limitation preserved: SKILL.md line-budget gate (`scan-skill-shape.ts:410-419`) keeps running unchanged; held for step 4's audit row.
- No credentials are named by the design; `akrogon status` shows no `Missing:` lines. E2E replay scripts require `SATELLITE_*_EVIDENCE_DIR` but are not `framework:verify:core` steps and their verdict is expected `open`/`advisory`.
