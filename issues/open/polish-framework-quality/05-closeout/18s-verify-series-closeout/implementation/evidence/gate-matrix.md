# Gate Matrix — verify-series-closeout

Derived live from `package.json` at commit `1f49871ea8f38f628ae55edeb2a00f06e2650048` (2026-07-05), before any lane ran.
Umbrella composition expanded transitively; classification reflects actual reachability, not the top-level script list.
Browser-core is a structurally separate lane: root scripts delegate into `.claude/browser-core`, whose package defines its own `test` / `test:integration` (`.claude/browser-core/package.json`).

Pre-run tree state: primary checkout on `main` at the derivation commit, with pre-existing dirty files unrelated to this leaf
(`.claude/hooks/tests/context-loading-coverage.md`, four `issues/open/**/plan.md`/`codex.md` consult artifacts, untracked `issues/open/wire-lens-review/04-upload-integration/`). Recorded here so baseline facts are attributable.

## Classification

- **umbrella-covered** — reachable from `bun run framework:verify` (directly or transitively); executed once via the umbrella.
- **supplemental** — a gate lane in the script table not reachable from `framework:verify`; executed individually.
- **identity-parity** — the three closeout identity contracts (not npm lanes).
- **browser-core** — delegated lanes under `.claude/browser-core`'s own package; environment-dependent.
- **excluded-action** — script-table entries that are actions/generators/cleaners, not verification gates; not run as gates (reason per row).

## Umbrella: `framework:verify` (transitive expansion)

`framework:verify` = `hooks:verify` && test-workspace-paths && `contracts:verify` && `docs:audit-drift` && `docs:classify-merge` && lifecycle `--self-test` && `docs:check-merge-recipe-coverage` && `skills:scan` && `sections:scan` && 6 validator lanes && 17 `test:*` lanes && `integrations:verify` && `test:satellite-network-blueprint`.

`hooks:verify` = `hooks:typecheck` && `hooks:selftest` (70 hook test files, includes `test-analytics-config-contracts.ts`, `test-workflow-forbidden-phrases.ts`, `test-normalize-agent-canonicalization.ts`) && `hooks:parity` && `hooks:verify-libraries` && `hooks:verify-mojibake` && `test:image-prop-wiring`.

| # | Lane | Class | Notes |
|---|------|-------|-------|
| U1 | hooks:typecheck | umbrella-covered | via hooks:verify |
| U2 | hooks:selftest | umbrella-covered | via hooks:verify; 70 test files |
| U3 | hooks:parity | umbrella-covered | via hooks:verify |
| U4 | hooks:verify-libraries | umbrella-covered | via hooks:verify |
| U5 | hooks:verify-mojibake | umbrella-covered | via hooks:verify |
| U6 | test:image-prop-wiring | umbrella-covered | via hooks:verify |
| U7 | test-workspace-paths.ts | umbrella-covered | direct bun invocation inside umbrella |
| U8 | contracts:verify | umbrella-covered | |
| U9 | docs:audit-drift | umbrella-covered | `--self-test` only; NOT the real tree audit (Phase 3a runs ref-range mode) |
| U10 | docs:classify-merge | umbrella-covered | `--self-test` |
| U11 | lifecycle.ts --self-test | umbrella-covered | |
| U12 | docs:check-merge-recipe-coverage | umbrella-covered | validates BOTH mirrors' merge-issue SKILL.md; needs `~/.claude` + `~/.codex` |
| U13 | skills:scan | umbrella-covered | |
| U14 | sections:scan | umbrella-covered | |
| U15 | validators:rule-consistency | umbrella-covered | |
| U16 | validators:verify-fixtures | umbrella-covered | |
| U17 | validators:verify-mockup-coverage-fixtures | umbrella-covered | |
| U18 | validators:verify-image-slot-coverage-fixtures | umbrella-covered | |
| U19 | validators:verify-secret-env | umbrella-covered | |
| U20 | validators:verify-secret-env-index | umbrella-covered | |
| U21 | test:ahrefs-env-runner | umbrella-covered | bun test |
| U22 | test:index-urls-runner | umbrella-covered | bun test |
| U23 | test:content-quality | umbrella-covered | |
| U24 | test:local-business-coverage | umbrella-covered | |
| U25 | test:markdown-field-coverage | umbrella-covered | |
| U26 | test:canonical-section-coherence | umbrella-covered | node; regex matcher surface (exclusion-filter relevant) |
| U27 | test:section-required-fields | umbrella-covered | |
| U28 | test:canonical-data-sources | umbrella-covered | frozen vocabulary surface |
| U29 | test:n1-content-source | umbrella-covered | |
| U30 | test:analytics-id-gate | umbrella-covered | `--self-test` |
| U31 | test:schema-conformance | umbrella-covered | `--self-test` |
| U32 | test:sitemap-shape | umbrella-covered | `--self-test` |
| U33 | test:nonindexable-archetypes | umbrella-covered | `--self-test` |
| U34 | test:section-traceability | umbrella-covered | |
| U35 | integrations:verify | umbrella-covered | verify only, not the full `integration` runner |
| U36 | test:audit-design-impeccable | umbrella-covered | |
| U37 | test:factory-update-delta-scan | umbrella-covered | |
| U38 | test:apply-framework-update-reconcile | umbrella-covered | |
| U39 | test:satellite-network-blueprint | umbrella-covered | |

## Supplemental lanes (not reachable from the umbrella)

| # | Lane | Class | Notes |
|---|------|-------|-------|
| S1 | hooks:analytics-contracts | supplemental | alias note: its single test file is also inside hooks:selftest; run individually anyway |
| S2 | hooks:test-git | supplemental | 4 git-ops test files |
| S3 | hooks:git-drain | supplemental (conditional) | queue drain of `.hook-state.json` git_queue; no-op exit 0 on empty/absent queue; it can COMMIT if queue non-empty — run only after confirming empty queue |
| S4 | integration | supplemental | full `integrations/_runner.ts`; slow |
| S5 | browser-core:test | browser-core | `cd .claude/browser-core && npm test` |
| S6 | browser-core:test-render | browser-core | `npm run test:integration`; skips/fails without live Chrome — a skip is recorded as skipped, never green |
| S7 | browser-core:install-verify | browser-core | `verify-install.mjs`; checks installed mirror form |
| S8 | test:audit-pbn-network | supplemental | |
| S9 | test:audit-pbn-network:integration | supplemental | `--integration` |
| S10 | test:cast-pbn-status-report | supplemental | |
| S11 | test:cast-draft-changelog | supplemental | |
| S12 | test:pbn-network-teardown | supplemental | |
| S13 | test:proper-noun-consistency | supplemental | |
| S14 | test:migrate-deploy-workers:typecheck | supplemental | tsc strict over 7 entry files |
| S15 | skills:generate-schemas | supplemental (generator-drift) | generator; gate form = run + assert `git status` unchanged afterward |

## Identity contracts

| # | Contract | Method |
|---|----------|--------|
| I1 | Role-swap-normalized mirror diff, 8 SKILL.md pairs (broadcast/check/consult/explain/implement/init/merge/seed-issue) | diff `~/.claude/skills/<x>/SKILL.md` vs `~/.codex/skills/<x>/SKILL.md` after normalizing the leaf-17-documented swaps: Claude↔Codex role names, `.claude`↔`.codex` paths, `AskUserQuestion`↔`request_user_input`, Standard Review Sequence reorder (consult-issue). `.env` excluded as secret state. Expected from leaf-17 record: explain/init/merge/seed byte-identical; broadcast ×3 path swaps; check ×3 role swaps; implement ×1; consult many + reorder + tool-name line. |
| I2 | `issues:pull-init-payload` byte-identity | READ-ONLY three-way byte diff: repo `issues/.scripts/*.ts` vs `~/.claude/skills/init-issues/payload/issues/.scripts/*.ts` vs `~/.codex/skills/init-issues/payload/issues/.scripts/*.ts`. The npm lane itself is a write (sync copies payload over repo) and is therefore not run as a verification; divergence found by diff is the finding. |
| I3 | Browser-core mirror `diff -r` | shipped form (SKILL.md + scripts/*.mjs) of `.claude/browser-core` vs `~/.claude/skills/browser-core/` vs `~/.codex/skills/browser-core/`, per install.mjs's copy manifest. |

## Excluded actions (not gates)

| Script | Reason |
|--------|--------|
| browser-core:install / browser-core:uninstall | mutating install actions |
| issues:pull-init-payload | write lane (payload→repo copy); contract I2 covers its identity claim read-only |
| generate:deps | generator action (no verification semantics) |
| clean:state / clean:scratch / clean:all | cleaners |
| hooks:verify, framework:verify | umbrellas themselves (composition recorded above) |

## Baseline run (Phase 2) — per-lane execution facts

Ref context: primary checkout `main` @ `1f49871e`, untouched merged tree (pre-existing unrelated dirty consult artifacts noted above). All lanes RAN (nothing skipped) unless noted. Date: 2026-07-05.

| Lane | Command | Exit | Facts |
|------|---------|------|-------|
| U1–U39 (umbrella) | `bun run framework:verify` | **0** | full transitive chain green in one pass; includes both-mirror merge-recipe coverage (needs `~/.claude` + `~/.codex`, both present) |
| S1 hooks:analytics-contracts | `bun run hooks:analytics-contracts` | 0 | |
| S2 hooks:test-git | `bun run hooks:test-git` | 0 | |
| S3 hooks:git-drain | `bun run hooks:git-drain` | 0 | queue confirmed empty (`.spec/orchestrator/.hook-state.json` = `{}`) before run; executed as no-op drain |
| S4 integration | `bun run integration` | 1 | **reclassified excluded-action**: `integrations/_runner.ts` is a parameterized runner (`Usage: <integration> <command>`); exits 1 with no args by design. The gate form is `integrations:verify` (U35, green). Not counted red. |
| S5 browser-core:test | `bun run browser-core:test` | **1** | INHERITED RED. `tests/integration/render.launch.test.mjs:61` deepStrictEqual: telemetry event key order — actual has `channel` at index 4, expected has it last; `render.parity` and `render.pipeline` fail downstream of the same event shape. Chrome present (tests executed, not skipped). Disposition: report as inherited (leaf-16 browser-bridges surface); not a Part III one-line class (event-shape/test contract), escalate via CLOSEOUT residual risks + deferred ledger. |
| S6 browser-core:test-render | `bun run browser-core:test-render` | **1** | same failure as S5 (integration subset); same disposition |
| S7 browser-core:install-verify | `bun run browser-core:install-verify` | 0 | |
| S8 test:audit-pbn-network | `bun run test:audit-pbn-network` | **1** | INHERITED RED. `AuditHalt LIGHTHOUSE_SAMPLE_DRIFT`: recorded fixture page order `…,page-3,page-4` vs computed `…,page-4,page-3` (`audit-core.ts:669`) — sample-order nondeterminism (fs enumeration order on Windows) between recorded fixture and live draw. Disposition: report inherited; ordering fix is a behavioral change, deferred-ledger candidate. |
| S9 test:audit-pbn-network:integration | `bun run test:audit-pbn-network:integration` | 0 | integration variant green (different fixture path) |
| S10 test:cast-pbn-status-report | `bun run test:cast-pbn-status-report` | 0 | |
| S11 test:cast-draft-changelog | `bun run test:cast-draft-changelog` | 0 | |
| S12 test:pbn-network-teardown | `bun run test:pbn-network-teardown` | **1** | ENVIRONMENT CAVEAT RED. `TeardownHalt CONNECTOR_FAILED`: connector entrypoint `.spec/workspaces/seo/fixtures/peer-skill-mocks/cf-workers-delete-mock.ts` ENOENT — lane depends on a workspace fixture absent from this checkout (`.spec/` is project state, untracked). Recorded as environment-dependent failure, not counted green, not a code regression. |
| S13 test:proper-noun-consistency | `bun run test:proper-noun-consistency` | 0 | |
| S14 test:migrate-deploy-workers:typecheck | `bun run test:migrate-deploy-workers:typecheck` | 0 | |
| S15 skills:generate-schemas | `bun run skills:generate-schemas` + `git status` | 0 | generator exits 0; rewrote `dev-cf-pages-deploy/data/deploy-error.schema.json` with LF endings (status `M`, `git diff --stat` empty = EOL-only, autocrlf). Working copy restored via `git checkout --`. Content identity holds. |
| I1 mirror role-swap diff | line-paired diff + documented swap normalization (Claude↔Codex, claude↔codex, AskUserQuestion↔request_user_input), 8 pairs | **green** | broadcast 3/3, check 3/3, consult 33/33, implement 1/1 diff lines swap-explained; explain/init/merge/seed byte-identical; matches leaf-17 documented classification exactly; `.env` excluded |
| I2 payload byte-identity | `cmp` all 8 `issues/.scripts/*.ts` vs `~/.claude` and `~/.codex` payloads | **green** | 16/16 comparisons byte-identical (read-only check; the npm sync lane is a write and was not invoked) |
| I3 browser-core mirror `diff -r` | shipped form (SKILL.md + scripts/) vs both mirrors | **red (EOL-only) → content-verified** | Initial finding: repo dev-home had 3 stray CRLF lines vs mirrors' LF at the same spots. Phase 3 investigation (CR counts + `git show` + `git ls-files --eol`): git blobs are pure LF; mirrors are mostly-CRLF files (111/139 CRs — Windows-materialized working copy at leaf-16 install time); mirrors byte-identical to EACH OTHER; `diff -r --strip-trailing-cr` green against both mirrors → CONTENT IDENTITY HOLDS for the full shipped form. Byte identity is not stably definable on this surface: `core.autocrlf=true` with no `.gitattributes` eol pin makes working-copy bytes machine-dependent (the same phantom-M class leaves 13/14 ledgered for `context-loading-coverage.md`). Repo working copy normalized to the committed LF bytes (git diff empty — git-invisible change). Disposition: INHERITED environment materialization artifact, reported; durable fix (`.gitattributes` eol pin for the browser-core payload, or reinstall-on-checkout convention) is a config-behavior decision → deferred-findings ledger. |

## Final run (Phase 4) — per-lane execution facts and attribution diff

Ref context: primary checkout `main` @ `a85da1d8` (HEAD advanced from `1f49871e` mid-leaf: nine commits, all from the parallel `wire-lens-review`/`partner-activation` consult lifecycle, `git diff 1f49871e..a85da1d8 --name-only` contains ONLY `issues/**` — no framework surface changed), plus this leaf's uncommitted writes (`patterns.md`, `framework-overview.md`, `reference-index.md` +2 rows, browser-core EOL normalization). Date: 2026-07-05.

**Inventory re-derivation diff (Phase 1 vs Phase 4):** `package.json` and `.claude/browser-core/package.json` byte-identical across the range — zero inventory drift; the Phase 1 classification stands.

| Lane | Exit | vs baseline |
|------|------|-------------|
| U1–U39 `framework:verify` | **0** | green in both |
| S1 hooks:analytics-contracts | 0 | green in both |
| S2 hooks:test-git | 0 | green in both |
| S3 hooks:git-drain | 0 | green in both (empty-queue no-op) |
| S5 browser-core:test | 1 | **red in BOTH → inherited** (same `render.launch.test.mjs:61` event-key-order assertion; leaf-16 ledgered pre-existing failure class) |
| S6 browser-core:test-render | 1 | **red in BOTH → inherited** (same cause as S5) |
| S7 browser-core:install-verify | 0 | green in both |
| S8 test:audit-pbn-network | 1 | **red in BOTH → inherited** (same `LIGHTHOUSE_SAMPLE_DRIFT` ordering nondeterminism) |
| S9 test:audit-pbn-network:integration | 0 | green in both |
| S10 test:cast-pbn-status-report | 0 | green in both |
| S11 test:cast-draft-changelog | 0 | green in both |
| S12 test:pbn-network-teardown | 1 | **red in BOTH → environment caveat** (same missing untracked workspace fixture; leaf-06 provisioning note) |
| S13 test:proper-noun-consistency | 0 | green in both |
| S14 test:migrate-deploy-workers:typecheck | 0 | green in both |
| S15 skills:generate-schemas | 0 | green in both; same EOL-only churn on `deploy-error.schema.json`, restored via `git checkout --` both times |
| I1 mirror role-swap diff | **green** | green in both (all pairs swap-explained or byte-identical) |
| I2 payload byte-identity | **green** | green in both (16/16) |
| I3 browser-core mirror diff | **content-verified** | same disposition as baseline (EOL materialization artifact, ledgered) |

**Attribution verdict:** red-in-both = 4 lanes (S5, S6, S8, S12) — all inherited or environmental, each with a recorded disposition in the baseline table and the deferred-findings ledger (Groups D and G). Red-only-in-final = **0** — this leaf's writes introduced no regression. The final record is green-or-fully-dispositioned. This table is the gate record CLOSEOUT.md publishes.
