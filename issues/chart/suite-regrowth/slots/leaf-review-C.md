# Leaf Review: suite-regrowth (slot C)

Date: 2026-11-21 · Implementer-perspective review of the six draft leaves under `/tmp/claude-1000/-home-ivan-Work-infra-akrogon/1bf33f67-033f-4cd7-874f-8da5ff6fbae5/scratchpad/draft/suite-regrowth/` against `forks/suite-cuts.md` (`## Taken`) and framework `main`.

## Defects

### 1. `wiring-checks-cheap/brief.md` Criterion 2 — Unpassable against `verify-aliases.test.ts` on framework `main`
- **Evidence**: Criterion 2 states: `In a leaf worktree, a deliberate unwired script (a test:* script no verify list reaches) makes bun run framework:verify:cheap exit non-zero, and removing it makes it pass.` Inspected `.claude/hooks/tests/verify-aliases.test.ts:488-585` (`framework:verify closure preserves fast steps, base verify files and base verify names` / `unwiredNewTests`): it fails on `missingCheap`, `orphaned` (dropped base test files), `missingNames` (dropped base verify scripts), and `unwired` (**new tracked test files** under `.claude/` or `integrations/` absent from `AKROGON_BASE` and unreached by `framework:verify`). It does **not** fail on an arbitrary unwired `test:*` script in `package.json` (`package.json:24-25,32,132,224-226` already has unwired `test:*` scripts).
- **Consequence**: Planting a new unwired `test:*` script exits 0 under `framework:verify:cheap`, making Criterion 2 impossible to satisfy as written.
- **Proposed rewrite** (`wiring-checks-cheap/brief.md`, Criterion 2):
  > 2. In a leaf worktree, a deliberate unwired tracked test file (a new tracked test file under `.claude/` that no verify list reaches, or removing an existing verify member from `package.json`) makes `bun run framework:verify:cheap` exit non-zero, and reverting it makes it pass.

### 2. `satellite-test-waits` — Wrong library path (`.ts` vs `.mjs`/`.d.mts`), missing `audit-core.ts` ownership, and Criterion 4 names a test file
- **Evidence**:
  - `satellite-test-waits/design.md` (`## Leaf architecture`) names `.claude/skills/_shared/libraries/page-measure*.ts` and `"the audit runner's probe timeout"`. On framework `main`, `page-measure*.ts` matches only test files (`page-measure*.test.ts`); the actual library files are `.claude/skills/_shared/libraries/page-measure.mjs` and `.claude/skills/_shared/libraries/page-measure.d.mts`. The 20 s dilutor probe timeout is hardcoded as `const DILUTOR_TIMEOUT_MS = 20000;` in `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1093,1149` (no timeout option exists yet).
  - `satellite-test-waits/brief.md` Criterion 4 writes `and the run-fixtures.ts /hang case's time`, naming a test file (`run-fixtures.ts`), which fails the shapes audit (`shapes.md`, `## Preflight and validation`: no done-criterion names a test file).
- **Consequence**: The implementer lacks explicit ownership of `page-measure.mjs`, `page-measure.d.mts`, and `audit-core.ts` to add the timeout injection seams, and Criterion 4 fails preflight validation.
- **Proposed rewrite**:
  - `satellite-test-waits/design.md` (`## Leaf architecture`, Owned):
    > Owned: the four named test files and, where a short bound needs a seam, `.claude/skills/_shared/libraries/page-measure.mjs`, `.claude/skills/_shared/libraries/page-measure.d.mts`, and `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`DILUTOR_TIMEOUT_MS` probe timeout option).
  - `satellite-test-waits/brief.md` (Criterion 4):
    > 4. Each shortened timeout or sleep case runs solo in the leaf worktree in less time after the change than before (bun-printed test times and timestamps around the dilutor `/hang` timeout case), both recorded in the implementation report; the solo script times before and after are recorded too.

### 3. `updater-history-walk/brief.md` (`What` & Criterion 5) — Contradicts `Taken Q1` and lacks `fixture-harness.ts` ownership
- **Evidence**: `.claude/skills/admin-factory-update/test/project-wrangler.fixtures.ts:36,42-57,141` uses a file-local `SPAWN_TIMEOUT_MS = 600000` in its own `spawnBun` / `spawnSync` calls, while `.claude/skills/admin-factory-update/test/fixture-harness.ts:43` declares `const SPAWN_TIMEOUT_MS = 120000;` unexported. `brief.md` `What` owns only `.claude/skills/admin-factory-update/test/ fixture files` (not `fixture-harness.ts`), yet Criterion 5 says `under the harness's standard 120000 ms spawn bound, with no spawn bound of its own` — contradicting `forks/suite-cuts.md` (`## Taken`, Q1: `the 120000 harness value applies (local or exported, plan's choice)`).
- **Consequence**: The implementer cannot eliminate the local spawn constant without editing unowned `fixture-harness.ts`, and a local `120000` (explicitly allowed by `Taken Q1`) would fail Criterion 5's `"with no spawn bound of its own"`.
- **Proposed rewrite**:
  - Add `.claude/skills/admin-factory-update/test/fixture-harness.ts` (if exporting `SPAWN_TIMEOUT_MS`) to `What` owned paths, and rewrite Criterion 5:
    > 5. The project-wrangler fixture case completes with its 600000 ms spawn override removed and the standard 120000 ms harness bound in effect (exported from the harness or set locally).

### 4. `emdash-dev-waits/brief.md` (`What`) & `design.md` (`## Leaf architecture`) — `startLocalEmDash` returns no pid and sibling files have no artificial sleeps
- **Evidence**: `.claude/skills/dev-build-astro/kit/emdash/local-dev.ts:62-65,117-120` (`startLocalEmDash`) returns `{ origin, stop }` with no `pid` field and throws `Error` on deadline rejection; `local-dev-deadline.test.ts:63-76,145` *already* proves process absence by scanning `/proc/<pid>/cwd` (`expect(processesIn(root.fixtureDir)).toEqual([])`). In addition, `local-dev.test.ts` and `local-dev-replace.test.ts` contain real `astro dev` boots with no artificial sleeps (`local-dev-replace.test.ts:37` sets `deadlineMs = 120_000` as an upper ceiling, not a wait), and `local-dev.test.ts:71` asserts the kit copy of `local-dev.ts` is byte-identical.
- **Consequence**: Reading `"with the absence proven by pid"` can mislead the implementer into changing `kit/emdash/local-dev.ts` (a consumer-copied kit file) or searching for non-existent sleeps in sibling files.
- **Proposed rewrite** (`emdash-dev-waits/brief.md` `What` and `design.md` `## Leaf architecture`):
  > Note that `local-dev-deadline.test.ts:145` already proves process-table absence via `processesIn(root.fixtureDir)` (`/proc/<pid>/cwd`), so dropping the trailing 46 s sleep (`:146`) and shortening the deadline-rejection test's config wait needs no change to `kit/emdash/local-dev.ts`; shrink waits in `local-dev-replace.test.ts` and `local-dev.test.ts` only if any non-boot wait exists.

### 5. All six `design.md` files (`## Binding decisions, verbatim`) — Extra fork sections pasted under `## Taken`
- **Evidence**: Every draft `design.md` pastes `### Carries`, `## Findings`, and `### Proofs` from `forks/suite-cuts.md` before `## Taken` under the heading `### suite-regrowth forks/suite-cuts.md ## Taken`, introducing top-level `## Findings` and `## Taken` headings inside `## Binding decisions, verbatim`.
- **Consequence**: Breaks the `design.md` section hierarchy (`shapes.md`, `## Leaf files`) and duplicates ~8 KB of non-decision fork prose into every leaf design.
- **Proposed rewrite**: Under `### suite-regrowth forks/suite-cuts.md ## Taken` in all six `design.md` files, keep only the `## Taken` body from `forks/suite-cuts.md`.

### 6. `suite-lanes/brief.md` Criterion 3 — Unspecified derivation for split `test:audit-satellite-network` in pre-leaf `Done in` logs
- **Evidence**: Criterion 3 computes both the before-layout and new-layout longest core member/rest list `from the same recorded post-cut merge-run Done in lines`. In the cut leaves' merge logs, `test:audit-satellite-network` still ran as one `&&` script (one combined `Done in` line, with `bun test`'s `Ran N tests ... [Xs]` line giving the `:unit` half), and `--parallel` flags were not yet active.
- **Consequence**: If unsplit `test:audit-satellite-network` sits above the rebalanced rest lists in the raw `Done in` lines, Criterion 3 leaves ambiguous how the split `:fixtures` / `:unit` halves enter the new-layout arithmetic.
- **Proposed rewrite** (`suite-lanes/brief.md`, Criterion 3):
  > 3. The implementation report shows, from the same recorded post-cut merge-run logs (deriving `test:audit-satellite-network:unit` from its bun-printed test time and `:fixtures` from `Done in` minus `:unit`, with `--parallel` solo ratios reported alongside), the longest core member or rest list for the layout before this leaf and for the new layout, and the new one is shorter; the report also states the run time outside the cheap and core stages from those logs.

---

## Pre-existing Parts Verified on Framework `main` (2026-11-21)
- `updater-history-walk`: `readShippedTuples`, `runReleaseRunner`, `runUpdateWithGenesis`, `GIT_MAX_BUFFER` (`.claude/skills/admin-factory-update/scripts/run-factory-update.ts:23,573,713,756`); `project-wrangler.fixtures.ts:36` (`SPAWN_TIMEOUT_MS = 600000`) and `fixture-harness.ts:43` (`SPAWN_TIMEOUT_MS = 120000`, unexported).
- `emdash-dev-waits`: `startLocalEmDash` (`.claude/skills/dev-build-astro/kit/emdash/local-dev.ts:117`, accepts `deadlineMs`); `processesIn` and 46 s `Bun.sleep` (`.claude/skills/dev-build-astro/test/emdash-kit/local-dev-deadline.test.ts:63,145-146`).
- `deploy-core-waits`: `captureSite` with `settleTimeout?: number` default 30 s (`.claude/skills/dev-cf-workers-deploy/scripts/libraries/unchanged-output.ts:13,101`, inside owned `scripts/`); `deploy-core.test.ts:8674` and `:10860`.
- `satellite-test-waits`: `DILUTOR_TIMEOUT_MS = 20000` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1093,1149`); `page-measure.mjs` / `page-measure.d.mts` (`.claude/skills/_shared/libraries/`); `fontFixtureSite` (`.claude/workspaces/seo/satellite-network/test/chain-font-fixture.ts`).
- `wiring-checks-cheap`: `bunTestInvocations` / `expandScriptFiles` / `unwiredNewTests` / `findAliasConflicts` (`.claude/hooks/tests/verify-aliases.test.ts:181-245,488-635`); `validate-handoff-schema.test.ts` and `blueprint-resolution.test.ts` under `.claude/hooks/tests/`.
- `suite-lanes`: `isCompositionAlias` and `expandScriptFiles` (`verify-aliases.test.ts:72-87,235-245,574-610`) confirm splitting `test:audit-satellite-network` into `:fixtures` + `:unit` with a composition alias satisfies both `missingNames` and `each top-level shared-libraries test file is run by exactly one package script`; `akrogon log` exists (`akrogon/src/AREA.md`).
