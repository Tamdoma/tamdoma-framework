# Implementation report: ia-skill-revamp

Slot A, implement, 2026-11-17. Base `56d2a89186f800c01114336fdd1d7b22d8d667f8`.

## Run grant count lines

Grant `grants[0]` (readiness.yaml): at most 10 recorded skill test runs. Prior use by this leaf: 0. Wave 1 (U1-U3) launched no paid session. U4 (brief-4.md) may launch up to the remaining 10, one count line per launch, below.

- grants[0] launch 1/10: buffalo 2026-11-17T03:40:56Z (prior 0)
- grants[0] launch 2/10: national 2026-11-17T03:48:41Z (prior 1)
- grants[0] launch 3/10: ecommerce 2026-11-17T03:52:14Z (prior 2)
- grants[0] launch 4/10: titles 2026-11-17T03:56:36Z (prior 3)
- grants[0] launch 5/10: audit accept 2026-11-17T04:01:08Z (prior 4)
- grants[0] launch 6/10: audit refuse 2026-11-17T04:02:31Z (prior 5)
- grants[0] launch 7/10: keyword-intent 2026-11-17T04:03:54Z (prior 6)

Grant use: 7 of 10, no retry used. Costs and wall times from each recording's `meta.json`: buffalo $2.2173 / 286 s, national $1.4038 / 193 s, ecommerce $1.6352 / 233 s, titles $0.8670 / 112 s, audit accept $0.5238 / 66 s, audit refuse $0.4799 / 67 s, keyword-intent $1.4409 / 211 s. Total $8.57. Each launch ran through `akrogon run-check` and exited 0 (`check u4-<case>: 0 .../implementation/check-u4-<case>-*.log`).

## Base and head

- Planning base `56d2a89186`, test commit `9eabae4cd1` (rebased: `86f1328959`).
- Refresh at implement end: base `56d2a89186` -> `2c4eb98406` (origin/main, one commit: test-only changes and `package.json`), head `1d8aa7163c` -> `b8bb1a1292`. No conflicts. Setup rerun.
- Committed head handed to review: `4cfb50cbf2` (cc78c4f76a lint fix, then trailer-only commits 8a4ffdc23b and 4cfb50cbf2; same tree 3f95b7cb71, verify receipt 5ad147b7 reused).

## Units and changed files

Delegated, wave 1 = U1, U2, U3 in parallel, wave 2 = U4. Worker worktrees removed.

1. U1 `7835a93dde` scripts (D2-D11): `arch-create-ia/scripts/ia-plan.ts` (shared selection and check logic), `plan-pages.ts` (merges, unread, geo pages, suggestion check CLI), `check-page-plan.ts` (page plan check CLI, exit 0/1 with `<CODE> <detail>` lines).
2. U2 `3992878511` skill (D1, D7, D9, D11-D17, D19, D23): SKILL.md v4.0.0 (inputs `phrases_path`, `competition_report_path`, `business_data_path`; routes; five outputs; Page Plan Check step; Handoff Notes Decisions/Open). New subroutines `detection/competitors`, `mapping/title-suggestions`, `mapping/local-pages`. Removed `detection/business-scope`, `detection/business-type`, `mapping/plb-locations`, `mapping/sab-service-areas`. Kit, templates, other subroutines and `geo-hierarchy-guide.md` rewritten to match. `skill-dependencies.yaml` and `context-loading-coverage.md` regenerated.
3. U3 `ddd53ef581` docs (D10, D14-D16, D18, D19): three blueprints (IA outputs, ecommerce Phase 2 sequence, IA checkpoint line), `test-audit-deliverable/libraries/rules/architecture.md` (five-column tree, Page Plan rule, geo URL depth exemption), `.claude/docs/{creating-components,llm-context,framework-overview}.md`, meta-create-blueprint quickref and subroutine-scanning, write-content `extract-unit-specs.md` Step 5b geo line.
4. U4 recordings (D20, D21): `fixtures/ia-spine/scripts/capture-ia.ts` driver, `fixtures/ia-spine/ia/{buffalo,national,ecommerce,titles}/`, `fixtures/ia-spine/audit/{accept,refuse}/`, re-recorded `fixtures/keyword-intent/` (catalog.md deleted), `stages.json` row 4, ia-spine README stage 4 section, keyword-intent README. Files outside `session/` are byte-for-byte session output.

## Test changes by A

Each in its own commit with a `Test-Change:` trailer. None weakens a criterion.

1. `4463b01d88` `ia-spine.test.ts` `handoffSection` returned `#` for a `###` heading. Real output: Buffalo `ia.md:139` `### Open`. Fixes `[ia-c4]` Buffalo and `[ia-c10]`.
2. `dfa4402f1b` `[ia-c6]` hard-coded `volume: null`. D7 rule kept: term volume from `phrases.yaml`, else null. Real output: titles `suggestions.yaml` term "bed bug treatment" (210) after the brand word "heat" (Heat Bros) was stripped as `mapping/title-suggestions.md` says.
3. `a92e38930a` keyword-intent criterion 1 no longer requires a BUYING-GUIDE row. Real output: `fixtures/keyword-intent/output/log.md:47`. The D21 inputs hold 2 products and `mapping/buying-guides.md:44` plans no guide under 5.
4. `cc78c4f76a` `ia-spine.test.ts:2312` forEach callback braced. Biome error rule failed the blocking `cheap` check. No expectation changed.
5. `b8bb1a1292` trailer-only commit for the U4 fixture changes (keyword-intent recording files, `stages.json`, two READMEs).

No proof command was corrected.

## Proofs

All ran on `b8bb1a1292` unless noted. All are replays or scripts (seconds).

| Criterion | Command | Result | Log |
|---|---|---|---|
| [ia-c1]-[ia-c15], [ia-c13a] (stage 4) | `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts --test-name-pattern 'stage 4'` | 0, 19 pass | `check-final-stage4-1794888697251-1279419.log` |
| full ia-spine (stages 1-4) | `bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` | 0, 76 pass | `check-final-spine-1794888695844-1275611.log`; on cc78c4f76a's tree: `check-lint-fix-spine-1794888791836-1292906.log` 0 |
| [ia-c12] keyword-intent | `bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts` | 0, 15 pass, 2 skip | `check-final-kwi-1794888697395-1280045.log` |
| D23 | `bun test ./.claude/hooks/tests/map-unit-types.test.ts` | 0, 15 pass | `check-final-map-1794888697753-1280121.log` |
| context loading | `bun .claude/hooks/tests/scan-context-loading.ts --check` | 0 | `check-final-scan-1794888698050-1280367.log` |
| skill-dependencies sync | `bun run contracts:verify` | 0 | `check-final-contracts-1794888699080-1280444.log` |
| D19 URL depth | `bun test --isolate ./.claude/hooks/tests/architecture-url-depth.test.ts` | 0, 4 pass | `check-final-url-1794888699210-1280530.log` |
| typecheck | `bunx tsc --noEmit -p tsconfig.hooks.json` | 0 | `check-final-tsc-1794888702585-1280609.log` |
| repo `checks` | `akrogon verify` on `b8bb1a1292` | red: biome `useIterableCallbackReturn` at `ia-spine.test.ts:2312` (`check-cheap-1794888741831-1281500.log`, `check-lint-diag-1794888765168-1292205.log`) | fixed in cc78c4f76a |
| repo `checks` | `akrogon verify` on `cc78c4f76a` | green, 21 s | `check-lint-fix-1794888783208-1292749.log` (lint alone, 0) |

All logs are in `implementation/`.

## Limitations

1. The 2 keyword-intent skips pre-date this leaf. They wait on the schema-spine `producer-ecommerce` recording (operator cut 2026-11-13, `keyword-intent.test.ts:161`).
2. The resolver leaves `output_path` unresolved, and `business_info_path` when a case has no `business/info.md`. `capture-ia.ts` supplies them as operator values. SKILL.md still lists `business_info_path` as required although the new flow does not read it. This is left unchanged because any edit would make the recordings stale.
3. The titles case runs the whole `default` route, because handoffs cannot name a subroutine subset (plan Implementation notes).
4. Audits run in direct mode with `route: default`, because `validate-handoff` requires a route on a direct handoff.
5. Folded worker notes:
   - U1 reuses the codes `GEO_READ_MISSING` and `MERGE_REFUSED` across the plan and suggestion checks.
   - U2 shows a one-city geo example in `local-pages.md` and keeps the PLB/SAB frontmatter as the design states.
   - U3 also updated the later-phase input lists that named the old IA file names (D15).

## Unverified criteria

None. Every criterion proof is green on the handed-off tree.

## check.fix after red merge (2026-11-17)

- Rejected run: merge attempt `f0808da7`, verify run `6cfcf32f`, `bun run framework:verify`, exit 1. Base `2c4eb98406`, head `5a26de02a6`. Log `implementation/check-verify-1794890762247-1372316.log`. Findings F4-F6 in review-B.md.
- Refresh: origin/main is still `2c4eb98406`, so no rebase. Before head `5a26de02a6`, after head `34a89738c7`.

1. **F4. url-rule 3-segment scan (cause in this leaf).**
   - Reproducing command: `bun test --isolate ./.claude/hooks/tests/url-rule.test.ts --test-name-pattern 'route with 3 or more segments'`.
   - Red on `5a26de02a6`: `check a-f4-repro: 1 implementation/check-a-f4-repro-1794890952518-1686549.log`. The hits are `kit/architecture-template-service-area-business.md:29` `/locations/[office]/[area-slug]` and `subroutines/mapping/local-pages.md:57` `/locations/buffalo-ny/kenmore`.
   - Repair `34a89738c7`, an expectation correction with a `Test-Change:` trailer. The form now exempts exactly `/locations/<location>/<area>[/]`, the one 3-level form `kit/contracts.md:71` permits (brief Geo-area pages, design J4, plan D19).
   - Guard: a 4-segment `/locations` route, `/services/x/y` and `/shop/a/b` are still refused, while two-segment routes and the two geo forms are not (`check a-f4-guard: 0 implementation/check-a-f4-guard-1794891031904-1689293.log`, scratch script deleted).
   - After: `check a-f4-after: 0 implementation/check-a-f4-after-1794891032072-1689359.log` (whole url-rule file). Rerun on `34a89738c7`: `check a-f4-rerun: 0 implementation/check-a-f4-rerun-1794891101800-1700833.log`.
2. **F5. skills-typecheck-switch fixed-list lesson (base red, no cause in this leaf).** The leaf diff touches neither `learnings/` nor the test.
   - Head `5a26de02a6`: `check a-f5-repro: 1 implementation/check-a-f5-repro-1794890952652-1686619.log`.
   - Retry: `check a-f5-retry: 1 implementation/check-a-f5-retry-1794890999850-1688308.log`.
   - Same command on base `2c4eb98406` (detached worktree, since removed): `check a-f5-base: 1 check-a-f5-base-1794891001462-1688461.log` (leaf folder root). It shows the same failing title and assertion, `LESSONS.md must no longer name the fixed-list history file`, expected false, received true.
   - Cause: `learnings/LESSONS.md:291` on base. `8f7d680b12` "add issues" brought back the line `eed335d93c` had retired.
   - Filing: the seed-issue lookup found open report https://github.com/Tamdoma/tamdoma-framework/issues/640 covering the same mechanism, so nothing was posted.
     - Last operation: found report https://github.com/Tamdoma/tamdoma-framework/issues/640
     - Next: none existing report found
   - This red is left to the merge turn's `akrogon verify --attempt <id> --known-red` judgment. Not repaired here, since the lesson file is outside the leaf.
3. **F6. remote-image `[FAIL]` line (not a failure).**
   - `bun run test:remote-image` on `5a26de02a6`: `check a-f6-repro: 0 implementation/check-a-f6-repro-1794890955092-1686693.log`, 3 s.
   - The `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` and `1 assertion(s) failed` lines come from `proxy-control.js:35-48`. That control deliberately runs `run.js` with a build-time fetch and asserts it exits 1. The script prints `remote-image: all assertions passed` and exits 0 here, and it shows the same lines in the merge log. Nothing to repair.

Proofs on `34a89738c7`:
- F4 changed only `url-rule.test.ts`. No done-criterion proof reads it, so B's green criterion proofs on tree `9e5031ba44` stand (`check-b-repair-stage4`, `check-b-repair-spine`, `check-b-repair-keyword-intent` and the rest, cited in review-B.md).
- `akrogon verify` on `34a89738c7`: green, 21 s.
