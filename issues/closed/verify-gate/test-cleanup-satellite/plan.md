# Plan: test-cleanup-satellite

Synthesis from brief + design (debate off). Scope: judge every tracked test file and every owned `framework:verify:core` step in the satellite group; migrate by verdict with old-to-new proof mapping; make first-failure runners report all failures.

## Decisions

- **D1 — Ownership enumeration.** Owned files: every tracked file under `.claude/workspaces/seo/satellite-network/**`, `.claude/skills/*satellite*/**`, `.claude/skills/write-network-link-plan/**`, `.claude/skills/arch-discover-providers/**`, `.claude/skills/arch-define-entity/**` that is a test or test harness (`test/**`, `*.test.ts`, fixture runners, `test/fixture*/**` helpers). Owned `verify:core` steps are exactly those whose command names paths only inside owned folders: `test:satellite-fixture-network`, `test:content-prep-live-plan`, `test:satellite-vocabulary-enums`, `test:satellite-ledger-write-paths`, `test:satellite-ledger-instructions`, `test:satellite-ledger-concurrency`, `test:render-satellite`, `test:renderer-colour`, `test:renderer-expectations`, `test:cast-satellite-status-report`, `test:audit-satellite-network`, `test:satellite-update-discard`, `test:satellite-shutdown-proof`.
  - Not owned despite satellite names (sibling leaves): `test:satellite-network-blueprint` names `.claude/workflow/scripts/` → test-cleanup-shared; `test:satellite-network-paths` names `.claude/hooks/tests/` → test-cleanup-hooks; `test:migrate-deploy-workers:typecheck` names decommission plus other-group scripts → shared; `skills:typecheck`, `fingerprint:typecheck`, `lint` are locked multi-group policy steps → shared. Playwright `test:e2e:*` specs live under `.claude/browser-core/` → not this leaf.
- **D2 — Verdict artifact.** Each unit writes one fragment `implementation/verdicts-<unit>.md` under the leaf folder, one row per file/step: `| check | verdict | evidence | surviving-or-replacement proof | advisory consumer | seeded break |`. `open` rows name the missing evidence. `implementation/report.md` folds the fragments into the verdict table and the old-to-new proof mapping the brief requires.
- **D3 — Replacement order.** The replacement or surviving proof lands and passes before the old check is removed, inside the same unit. Undecided rows keep running unchanged. Mixed files split by outcome into the smallest moved block. A `re-record` names the requirement that changed.
- **D4 — Runner aggregation.** First-failure custom runners get the collect-all pattern already used by `admin-satellite-network-decommission/test/run-fixtures.ts` (collect `{name,status,detail}` rows, print each, exit non-zero listing every failure). Applies to: `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`executeSteps` throws on first error), `.claude/skills/admin-satellite-network-decommission/test/shutdown-proof.ts` (sequential `for` loop + catch/exit), `.claude/skills/dev-render-satellite/test/record-expectations.ts` (`verifyVersion` loop throws). Each changed runner gains a `.test.ts` that drives the aggregation seam with two injected failing cases and asserts both are named plus non-zero result. Already-aggregating runners (`test-audit-satellite-network/test/run-fixtures.ts`, decommission `run-fixtures.ts`, `cast-satellite-status-report/test/run-fixtures.ts`, `verify-satellite-vocabulary-enums.ts`, `check-colour-allowlist.ts`) record `keep` with the evidence line.
- **D5 — Orphan wiring.** Tracked test files with no `package.json` wiring are judged by the same verdict question. `keep` requires wiring (script entry plus `verify:core` segment, applied by U7); `delete` removes; `open` stays as-is with the manual-run note in the row. `write-network-link-plan/test/live.ts` stays operator-run (`WRITE_NETWORK_LINK_PLAN_LIVE=1`, needs Chrome + WebSearch quota) per the `.claude/skills/AREA.md` ad-hoc-suite precedent; `fixture.ts` is a blocking-contract candidate for wiring. Measured red-at-base orphans (evidence, not a verdict): `v2-parallel.test.ts`, `appended-page-records-e2e.test.ts`, `one-client-link-e2e.test.ts`, `acceptance.test.ts`, `page-records-e2e.test.ts`, `question-records.test.ts`, `phase-close.test.ts`, `readable-outbound-links-e2e.test.ts`. Red at base feeds the verdict row; it is never silently repaired.
- **D6 — `package.json` is one unit.** Every script entry and `verify:core` chain-segment edit lands in U7 (wave 3). Verdict units return the script names their `keep` verdicts need; no other unit touches `package.json`, so worker worktrees never conflict on it.
- **D7 — Exact-output checks.** `asserters/byte-identical.ts` and exact-diff assertions block only where a named contract or consumer requires that representation (frozen renderer byte equality, ledger/domain-key persistence are named candidates); otherwise the row converts to a parsed-field or meaning assertion, or goes advisory naming the consumer. Each row must name its contract/consumer.
- **D8 — Held item stays out.** The SKILL.md line-budget question (`scan-skill-shape.ts:410-419`) is held for the step-4 audit; that script is also outside owned folders. No row, no edit.
- **D9 — Restart boundaries.** The leaf's slow runs are `test:audit-satellite-network` (~4–6 min measured) and `test:satellite-fixture-network` (full double fixture build, unknown). Units process files alphabetically and append each verdict row to their fragment immediately; a resumed unit continues at the first file without a row. Slow runs execute once per unit and their output is reused for later rows.

## Read-first

- `docs/reference-index.md` then `.claude/skills/AREA.md` (ad-hoc-suite precedent line) and `.claude/workspaces/seo/satellite-network/README.md` + `runbook.md`.
- `learnings/LESSONS.md`: 2026-09-13 `bun test` needs `./` prefix; 2026-09-13 satellite skill-enumeration drift; 2026-09-13 fixture-shim exec bit; 2026-09-26 doc-gate misses second stale claim.
- `admin-satellite-network-decommission/test/run-fixtures.ts` — the collect-all runner pattern to copy.
- `package.json` scripts block — step ownership map and `verify:core` segment order.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/` — phase harness (`phases.ts`, `negative-suite.ts`, `phase-lib.ts`) behind `run-fixture-network.ts`.

## Needed interfaces

- `executeSteps(stepList, ctx, afterStep?)` and `steps`/`FixtureStep` in `run-fixture-network.ts` — the aggregation seam for its test.
- `steps` list / a `runSteps` export in `shutdown-proof.ts`; `verifyVersion` loop in `record-expectations.ts`.
- Read-only imports already used by tests: `hooks/tests/harness/satellite-config-fixture`, `workspaces/seo/satellite-network/lib/network-paths`, `_shared/libraries/satellite-review-records`, `satellite-site-capture`. Shared test resource: `satellite-config-fixture` + `test/fixture-network/` fixtures — read-only; only the unit that owns a fixture folder mutates it.
- Script naming convention: `test:<area>` → `bun test ./<dir>/` (must carry the `./` prefix) or `bun <runner>`.

## Waves

| Wave | Unit | Owns | Must land first | Shared test resource |
|---|---|---|---|---|
| 1 | U1 workspace + runner | `.claude/workspaces/seo/satellite-network/test/**`, `.claude/workspaces/seo/satellite-network/scripts/verify-satellite-vocabulary-enums.ts` | — | `satellite-config-fixture` (read-only) |
| 1 | U4 audit + status suite | `.claude/skills/test-audit-satellite-network/test/**`, `.claude/skills/cast-satellite-status-report/test/**` | — | `blueprint-integration-fixture` stubs (read-only) |
| 1 | U6 decommission suite | `.claude/skills/admin-satellite-network-decommission/test/**`, `.claude/skills/admin-satellite-discard/test/**` | — | teardown-fixture dirs (own) |
| 2 | U2 arch suite | `arch-plan-satellite-network/test/**`, `arch-differentiate-satellite-anatomy/test/**`, `arch-discover-providers/test/**`, `arch-define-entity/test/**` | — | none |
| 2 | U3 write suite | `write-satellite-content/test/**`, `write-satellite-publish-cadence/test/**`, `write-network-link-plan/test/**` | — | none |
| 2 | U5 render suite | `dev-render-satellite/test/**`, `dev-render-satellite/scripts/check-colour-allowlist.ts` (verdict only), `test-rendered-satellite-batch/**`, `write-satellite-batch/**`, `admin-satellite-*/**` remaining SKILL.md-only folders (verdict: no test surface) | — | renderer fixtures (own) |
| 3 | U7 wiring | `package.json` only | U1–U6 verdict fragments | — |

Notes for U5/U6: `test-rendered-satellite-batch`, `write-satellite-batch` and the single-SKILL.md `admin-satellite-*` folders ship no tests; the verdict row records "no test surface" in one line each, not per-file. `dev-render-satellite/test/record-expectations.ts` aggregation is U5; `shutdown-proof.ts` is U6; `run-fixture-network.ts` is U1.

## File/criterion checklist

- Criterion 1 (every owned script exits 0 alone): U7 adds/adjusts entries so every `keep` verdict is runnable; proof runs each owned script solo.
- Criterion 2 (fail-first proof for each removed/replaced/advisory check): every verdict unit records the seeded break that its surviving test catches; report carries the old→new mapping.
- Criterion 3 (changed runners name both of two failures): one new `.test.ts` per changed runner (U1, U5, U6).
- Criterion 4: `bun run contracts:verify && bun run hooks:parity` (the configured `test` check).
- Docs: `write-network-link-plan/test/README.md` — update the run command if `fixture.ts` is wired. `implementation/report.md` — verdict table + old→new proof mapping. `.claude/skills/AREA.md` — one line only if a wired ad-hoc suite's wording goes stale. No agent manifests touched.

## Verification map

| Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `for s in <owned scripts incl. new>: bun run $s` solo; list fixed after U7 | a broken/dead owned script | seconds each; `test:audit-satellite-network` minutes; `test:satellite-fixture-network` unknown | diff under owned folders or `package.json` |
| 2 | per row: surviving test file run with the recorded seeded break (must fail) and without (must pass); command recorded per row in the verdict table | removed checks that protected a real guarantee | seconds–minutes per row | touched test file or the file it guards |
| 3 | `bun test` on the three new runner-aggregation test files | a runner that exits on first failure again | seconds | diff to the three runners |
| 4 | `bun run test` (= `hooks:parity` + `contracts:verify`) | contract/parity regression | ~minutes | any landed diff |

## Credentials

None: `readiness.yaml` lists no inputs/grants and `akrogon status` prints no `Missing:` lines. No `.env` involvement.

## Open limitations

- The eight red-at-base orphans' verdicts are unresolved until their units judge them; the plan does not pre-decide keep vs delete.
- `test:satellite-network-blueprint` (workflow paths) and `test:satellite-network-paths` (hooks paths) carry satellite names but belong to sibling leaves; flagged for review so no verdict is recorded twice.
- `fixture-network` double-run and `test:audit-satellite-network` are the slow proofs; sizes recorded at first run.
