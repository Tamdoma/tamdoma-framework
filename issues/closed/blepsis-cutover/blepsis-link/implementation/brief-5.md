# Brief 5 — W2U2: static validators + schema follow the blepsis cutover

## 1. Goal

Validators and their tests that name `browser-core` now name `blepsis`, and the ops contract gains `extract_text_style_evidence` (plan D8). The connector doc + blueprint landed by wave 1: `**Entrypoint (both runtimes):**` = `` `blepsis` ``, ops table = 33 rows, `invoke/browser-pack.md` contains `BLEPSIS_QUIET=1`, blueprint phases use `skill: blepsis` and `pr-blepsis-recording`. Your job is making the validators agree.

## 2. Numbered acceptance criteria

1. `.claude/hooks/infrastructure/pack-manifest-shared.ts`: `CANONICAL_BROWSER_OPS` gains `'extract_text_style_evidence'` (insert before `render_pdf` matching the connector table order — verify against `browser-automation.md`'s Render table in the worktree).
2. `pack-registry.ts` `checkInvokeBrowserPackDocContract`: required literal `BROWSER_CORE_QUIET=1` → `BLEPSIS_QUIET=1` (string + message). Any other `browser-core` strings in the file → `blepsis` equivalents.
3. `pack-registry.test.ts`: DELETE the two tests reading `.claude/browser-core/scripts/cdp-core.mjs` (`observe-only network implementation still reads performance resource entries`, `request interception runtime is still absent from cdp-core`) — the file is deleted upstream; cite deletion + the fact that engine internals are now blepsis-repo scope, not framework-verifiable. Connector-parity test keeps passing unchanged.
4. `default-browser-policy.ts`: remove `.claude/browser-core/` from `ALLOWLIST_PREFIXES` (the tree is gone; keeping it is dead config). Keep `.claude/hooks/tests/fixtures/` prefix. Ensure no `browser-core` strings remain in the file.
5. `default-browser-policy.test.ts`: the repo-tree scan test (`repo tree has zero default-browser-policy violations`) must pass — i.e. no scanned file may carry a `node …browser-core`/`blepsis.mjs` line or other scanner pattern after wave 1; if a residual violation appears in a file outside your owned list, report it in the worker report (don't fix foreign files).
6. `validate-handoff-schema.ts`: `h.skill !== 'browser-core'` → `'blepsis'` in `validateDataLedPrResearchBuildHandoff` (:1148 area). `validate-handoff-schema.test.ts`: fixtures using `skill: 'browser-core'` for the pr-research-build phase → `skill: 'blepsis'`; if fixture handoffs name `pr-browser-core-recording`, update to `pr-blepsis-recording` to match the landed blueprint.
7. `validate-spec-path.test.ts:152`: its `browser-core` reference → `blepsis` equivalent (check what the test pins).
8. All owned tests pass: `bun test ./.claude/hooks/tests/pack-registry.test.ts ./.claude/hooks/tests/default-browser-policy.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/validate-spec-path.test.ts` and `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` (if runnable — check its invocation convention; it is a test script).
9. `git grep -n 'browser-core\|browser_core\|BROWSER_CORE' -- .claude/hooks/infrastructure/pack-manifest-shared.ts .claude/hooks/infrastructure/pack-registry.ts .claude/hooks/infrastructure/default-browser-policy.ts .claude/hooks/validation/validate-handoff-schema.ts` → empty (except permitted literals like `browser-core-<id>.sock`, which you shouldn't have).

## 3. Read-first list

- `pack-manifest-shared.ts:9-42` (ops list), `pack-registry.ts:311-415` (doc-contract checks), `pack-registry.test.ts:535-560`
- `default-browser-policy.ts:32-42` (allowlist) + its test's snapshot/fixture behavior
- `validate-handoff-schema.ts:1144-1160` + its test's pr-research-build fixtures
- `validate-spec-path.test.ts:140-160`
- `browser-automation.md` + `invoke/browser-pack.md` + `data-led-pr-campaign.md` in the worktree (landed wave-1 contracts — read them, don't edit)
- `ponytail.md`.

## 4. Change list and needed interfaces

Owned: `.claude/hooks/infrastructure/pack-manifest-shared.ts`, `pack-registry.ts`, `default-browser-policy.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/tests/{pack-registry,default-browser-policy,validate-handoff-schema,validate-spec-path}.test.ts`.

Interfaces: `CANONICAL_BROWSER_OPS` is `as const` — `checkConnectorDocMatchesAdapter` requires the doc table to equal it exactly; wave 1's doc has all 33.

## 5. Do-not, reasons and exceptions

- Do NOT edit `browser-policy.ts`, `browser-default-chain.ts`, browser-policy fixture JSONs — W2U1 owns them.
- Do NOT edit `test-satellite-network-blueprint.ts`, the renamed fixture stub, or any docs — W1U3 owns them; the landed state is your input.
- Do NOT relax validator strictness beyond the named changes (e.g. don't drop `checkConnectorDocMatchesAdapter` itself).
- Do NOT delete assertions without the cited reason (the two cdp-core tests: file deleted upstream + internals moved to blepsis repo).
- Return a mismatch with evidence instead of widening scope; exception: revised brief from A.
- Restating: owned files only; validator strictness preserved; deletions carry citations; foreign violations are reported not fixed; conflicts come back as mismatch.

## 6. Ordered steps

1. `pack-manifest-shared.ts` + `pack-registry.ts` literals (AC1-2); run `bun test ./.claude/hooks/tests/pack-registry.test.ts` — expect the two cdp-core tests red (they read a deleted file), then delete them (AC3) and rerun green.
2. `default-browser-policy.ts` allowlist (AC4); run its test file (AC5) — report foreign violations if any.
3. `validate-handoff-schema.ts` + test fixtures (AC6).
4. `validate-spec-path.test.ts` (AC7).
5. `test-satellite-network-blueprint.ts` run (AC8).
6. Sweep (AC9) + `test_changed`; commit. `Test-Change:` trailers for all four `.test.ts` files (reasons: "blepsis cutover: validator contract D8" / "cdp-core.mjs deleted upstream; internals now blepsis-repo scope").

Advisory size: ~8 files, under 45 turns.

## 7. Commands

```
AKROGON_BASE=89714d0ae240fee67b54db5d9d0f5585e83a4a0a && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/pack-registry.test.ts ./.claude/hooks/tests/default-browser-policy.test.ts ./.claude/hooks/tests/validate-handoff-schema.test.ts ./.claude/hooks/tests/validate-spec-path.test.ts
```
Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/blepsis-link-u5` — `bun install --frozen-lockfile` first.

## 8. Done-when, evidence and report

ACs hold; pasted outputs; commit ID(s).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
