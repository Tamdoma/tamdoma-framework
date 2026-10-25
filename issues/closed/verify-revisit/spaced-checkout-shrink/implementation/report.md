# Report: spaced-checkout-shrink

## Changed files

- `.claude/skills/test-verify/test/spaced-checkout.test.ts` — rewritten at commit `e6143b544` (rebased head `5bcb27a9`): the clone+install+consumer-suite proof is replaced by a chain-only spaced witness. Six files (`fixture-harness.ts`, `release-publisher.ts`, `run-with-genesis.ts`, `release-build.ts`, `root-files.ts`, `run-factory-update.ts`) are copied into `mkdtemp` + `"factory witness #1%+"`; the copied harness is imported via `pathToFileURL().href` and `RUNNER_PATH`/`GENESIS_RUNNER_PATH`/`WORKTREE_ROOT` are asserted inside the copy. Second test plants the historical `.pathname` revert inside the copy and proves the load fails. No other product file changed; no reader needed a seam.

## Criterion 1 — no clone/install/suite; reader loaded from spaced chain-only dir

- Proof: `bun test ./.claude/skills/test-verify/test/spaced-checkout.test.ts` — green, 2 tests. Log: `check-witness-rebase-1792865885733-1835854.log` (head `5bcb27a9`), plus synthesis run `check-witness-green-and-break-1792865822776-1771876.log`. The test contains no `git clone`, `bun install`, or consumer-suite spawn; the temp dir holds only the six chain files.
- Lane walls on this host (32 cores, load avg ~26-34 during runs):
  - before: `check-lane-before-1792865771627-1200373.log` — `bun run test:meta-content-coverage` = **206 s**, green, at base `22bd7438b`.
  - after: `check-lane-after-1792866020736-1856495.log` — **48 s**, green, at head `5bcb27a9`.
  - full-run before: kept clean verify log `check-verify-1792859803083-2861540.log` (387 s, 2026-10-24, path `issues/open/satellite-binding-seed/audit-ledger-seed/implementation/`). Full-run after = this leaf's merge verify, read by the door.

## Criterion 2 — every reached reader, its catcher, planted evidence

Plant = reverting the migrated `fileURLToPath(new URL(..., import.meta.url))` site back to `new URL(..., import.meta.url).pathname`. Named kept blocking check for the scan arm: `bun test ./.claude/skills/test-verify/test/file-url-lint.test.ts` (member of `test:meta-content-coverage` inside `framework:verify:core`); for multiline sites the Biome plugin arm runs as `bun run lint` inside `framework:verify:cheap`. Every plant was reverted after its run; never committed.

| Reader | Site(s) | Catcher | Planted evidence (check log, exit 1) |
|---|---|---|---|
| `.claude/skills/admin-factory-update/test/fixture-harness.ts` | `RUNNER_PATH`/`GENESIS_RUNNER_PATH`/`WORKTREE_ROOT` (mod-scope) | leaf witness `spaced-checkout.test.ts` (deliberate-break test) + `file-url-lint.test.ts` | witness red on planted copy (second test, green run log `check-witness-rebase-...`); `check-file-url-lint-planted-1792865392070-806930.log` names `fixture-harness.ts:22` |
| `.claude/skills/dev-build-emdash/test/gates/conversion-dist-root.test.ts` | `fixture`, `verify404` | `file-url-lint.test.ts` | `check-plant-scan-conversion-dist-root-1792865895272-1836775.log` names `:9` |
| `.claude/skills/dev-build-emdash/test/gates/script-dist-binding.test.ts` | `verifier`, `wrapper` | `file-url-lint.test.ts` | `check-plant-scan-script-dist-binding-1792865895828-1837112.log` names `:8` |
| `.claude/skills/dev-build-emdash/test/gates/script-execution-base-url.test.ts` | `GATE`, `STUB_BIN_DIR` (multiline) | `bun run lint` (Biome plugin, in `framework:verify:cheap`) | `check-plant-lint-file-script-exec-1792865955794-1852055.log`: plugin `Use fileURLToPath` at `:8:14`; full lint red only under plant (`check-plant-lint-script-exec-base-url-1792865912255-1842314.log`) vs green baseline `check-lint-baseline-1792865936579-1848682.log` |
| `.claude/skills/dev-build-emdash/test/gates/sitemap-emdash.test.ts` | `GATE`, `PASS` | `file-url-lint.test.ts` | `check-plant-scan-sitemap-emdash-1792865896404-1837679.log` names `:8` |
| `.claude/skills/dev-build-emdash/test/fixture-structure.test.ts` | `HERE` | `file-url-lint.test.ts` | `check-plant-scan-fixture-structure-1792865963340-1853930.log` names `:9` |
| `.claude/skills/dev-build-emdash/test/helpers/copy-fixture.test.ts` | `HERE` (+ `helpers/index.ts:7`) | `file-url-lint.test.ts` | `check-plant-scan-copy-fixture-1792865896882-1838287.log` names `:8` |
| `.claude/skills/dev-build-emdash/test/upgrade.test.ts` | readers in `run-upgrade.ts:771,844,1093,1124` | `file-url-lint.test.ts` | `check-plant-scan-upgrade-reader-1792865963868-1854473.log` names `run-upgrade.ts:771` |
| `.claude/hooks/tests/fixture-install.test.ts` | `REPO_ROOT` (:19), `createFixtureRoot` path (:99) | `file-url-lint.test.ts` | `check-plant-scan-fixture-install-1792865897336-1838595.log` names `:19` and `:99` |

## Criterion 3 — reverting the harness special-path handling turns a named check red

- `check-file-url-lint-planted-1792865392070-806930.log`: worktree `fixture-harness.ts` reverted to raw `.pathname` → `bun test ./.claude/skills/test-verify/test/file-url-lint.test.ts` exit 1, hit `fixture-harness.ts:22`. Reverted after run; same head carries the witness whose second test is green exactly because the planted load fails.

## Commands run

- `bun test ./.claude/skills/test-verify/test/spaced-checkout.test.ts` — green (logs above).
- `bun test ./.claude/skills/test-verify/test/file-url-lint.test.ts` — red under each plant, green clean (baseline implied by the lane after run and `lint-baseline` for `bun run lint`).
- `bun run lint` — green clean (`check-lint-baseline-1792865936579-1848682.log`), red under multiline plant.
- `bun run test:meta-content-coverage` — 206 s before / 48 s after, both green.
- `akrogon verify` on head `5bcb27a9` — green (`check-cheap-1792866068420-1872794.log`).

## Base / head

- Base (origin/main merge-base at implement start): `22bd7438b`; refreshed by rebase onto `origin/main` = `448d255fe`; leaf head `5bcb27a9` (single test commit `e6143b544` rebased).

## Limitations / unverified

- The witness covers the `fileURLToPath` defect class on the harness chain only; other readers' coverage rests on the two lint arms (per-reader plant evidence above). An aliased-URL construction (`const u = new URL(...); u.pathname`) would evade the text-scan arm but is still caught by the Biome plugin arm; none exists in the reached readers today.
- No agent or human doc is affected by this diff.
